import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const userFilter = searchParams.get("userId");
    const urlFilter = searchParams.get("storeUrl");

    // Parse dates with proper validation
    let startDate: Date;
    let endDate: Date;

    try {
      startDate = from ? new Date(from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Default: 30 days ago
      endDate = to ? new Date(to) : new Date();
      
      // Validate dates
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        throw new Error("Invalid date format");
      }
      
      // Set end date to end of day for inclusive filtering
      endDate.setHours(23, 59, 59, 999);
    } catch {
      return NextResponse.json({ error: "Invalid date format" }, { status: 400 });
    }

    // Get current user with role and permissions - SECURE ROLE CHECKING
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Use permission system instead of role name comparison to prevent spoofing
    const userPermissions = currentUser.role.permissions.map((rp) => rp.permission.name);
    const canViewAllUsers = hasPermission(userPermissions, ["user:view_all"], "any");
    const canViewDashboard = hasPermission(userPermissions, ["dashboard:view"], "any");

    // Check basic dashboard access permission
    if (!canViewDashboard && !canViewAllUsers) {
      return NextResponse.json({ 
        error: "Forbidden - Insufficient permissions to access dashboard" 
      }, { status: 403 });
    }

    if (canViewAllUsers) {
      // ============ ADMIN DASHBOARD ============
      const baseWhere = {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        ...(userFilter && { userId: userFilter }),
        ...(urlFilter && { storeUrl: { contains: urlFilter, mode: 'insensitive' as const } }),
      };

      // Calculate week range for "Scans This Week"
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const [
        totalUsers,
        totalScans,
        scansThisWeek,
        scansWithUsers,
        brokenLinksData,
        creditTransactions,
        featureBreakdown,
        topUsersWithCredits,
      ] = await Promise.all([
        // Total Users
        prisma.user.count(),

        // Total Scans (filtered by date and optional filters)
        prisma.scan.count({ where: baseWhere }),

        // Scans This Week
        prisma.scan.count({
          where: {
            createdAt: {
              gte: startOfWeek,
              lte: now,
            },
            ...(userFilter && { userId: userFilter }),
            ...(urlFilter && { storeUrl: { contains: urlFilter, mode: 'insensitive' as const } }),
          },
        }),

        // Scans with user info for calculations
        prisma.scan.findMany({
          where: baseWhere,
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        }),

        // Broken links data for error rate calculation
        prisma.scan.findMany({
          where: baseWhere,
          select: {
            id: true,
            brokenLinkErrors: true,
            _count: {
              select: {
                brokenLinks: true,
              },
            },
          },
        }),

        // Total credits used (scan transactions in date range)
        prisma.creditTransaction.aggregate({
          where: {
            reason: "SCAN",
            createdAt: {
              gte: startDate,
              lte: endDate,
            },
            ...(userFilter && { userId: userFilter }),
          },
          _sum: {
            amount: true,
          },
        }),

        // Feature usage breakdown (filtered by date)
        prisma.feature.groupBy({
          by: ["featureName"],
          where: {
            lastScaned: {
              gte: startDate,
              lte: endDate,
            },
            ...(userFilter && { userId: userFilter }),
          },
          _count: {
            featureName: true,
          },
        }),

        // Top users with credits data - Enhanced for Task 3
        prisma.user.findMany({
          where: userFilter ? { id: userFilter } : {},
          include: {
            scans: {
              where: {
                createdAt: {
                  gte: startDate,
                  lte: endDate,
                },
                ...(urlFilter && { storeUrl: { contains: urlFilter, mode: 'insensitive' as const } }),
              },
            },
            creditTransactions: {
              where: {
                createdAt: {
                  gte: startDate,
                  lte: endDate,
                },
                reason: "SCAN",
              },
            },
          },
        }),
      ]);

      // Calculate metrics with proper error handling
      const uniqueUsers = new Set(scansWithUsers.map(scan => scan.userId).filter(Boolean));
      const averageScansPerUser = uniqueUsers.size > 0 ? totalScans / uniqueUsers.size : 0;

      // Calculate link error rate more accurately
      const totalBrokenLinksCount = brokenLinksData.reduce((acc, scan) => 
        acc + (scan._count.brokenLinks || 0), 0);
      const totalScannedLinks = brokenLinksData.reduce((acc, scan) => 
        acc + (scan.brokenLinkErrors || 0), 0);
      const linkErrorRate = totalScannedLinks > 0 
        ? (totalBrokenLinksCount / totalScannedLinks) * 100 
        : 0;

      // Enhanced Top Users calculation with credits (Task 3 implementation)
      const topUsersData = topUsersWithCredits
        .map(user => {
          const scanCount = user.scans.length;
          const creditsSpent = user.creditTransactions.reduce((sum, tx) => 
            sum + Math.abs(tx.amount), 0);
          
          return {
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
            },
            scanCount,
            creditsRemaining: user.credits,
            creditsSpent,
          };
        })
        .filter(userData => userData.scanCount > 0) // Only include users with scans
        .sort((a, b) => b.scanCount - a.scanCount)
        .slice(0, 5);

      return NextResponse.json({
        role: "admin",
        data: {
          totalUsers,
          totalScans,
          scansThisWeek,
          averageScansPerUser: Math.round(averageScansPerUser * 100) / 100,
          topUsers: topUsersData, // Enhanced with credits data
          linkErrorRate: Math.round(linkErrorRate * 100) / 100,
          totalCreditsUsed: Math.abs(creditTransactions._sum.amount || 0),
          featureBreakdown: featureBreakdown.map(f => ({
            featureName: f.featureName,
            count: f._count.featureName,
          })),
        },
      });
    } else {
      // ============ REGULAR USER DASHBOARD ============
      const userId = session.user.id;

      // Validate user filter - users can only filter by their own ID
      if (userFilter && userFilter !== userId) {
        return NextResponse.json({ 
          error: "Forbidden - Cannot filter by other user's data" 
        }, { status: 403 });
      }

      const [userScans, userCredits, userTransactions] = await Promise.all([
        // User's scans in date range with URL filter
        prisma.scan.count({
          where: {
            userId: userId,
            createdAt: {
              gte: startDate,
              lte: endDate,
            },
            ...(urlFilter && { storeUrl: { contains: urlFilter, mode: 'insensitive' as const } }),
          },
        }),

        // Current user credits
        prisma.user.findUnique({
          where: { id: userId },
          select: { credits: true },
        }),

        // User's scan transactions in date range to calculate average cost
        prisma.creditTransaction.findMany({
          where: {
            userId: userId,
            reason: "SCAN",
            createdAt: {
              gte: startDate,
              lte: endDate,
            },
          },
          select: { amount: true },
        }),
      ]);

      // Calculate average credits per scan more accurately
      const totalScanTransactions = userTransactions.length;
      const totalCreditsSpent = userTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
      const averageCreditsPerScan = totalScanTransactions > 0 
        ? totalCreditsSpent / totalScanTransactions 
        : 1; // Default to 1 if no scan data available

      // Calculate estimated scans left
      const currentCredits = userCredits?.credits || 0;
      const estimatedScansLeft = averageCreditsPerScan > 0 
        ? Math.floor(currentCredits / averageCreditsPerScan) 
        : currentCredits;

      return NextResponse.json({
        role: "user",
        data: {
          totalScansPerformed: userScans,
          remainingTokens: currentCredits,
          estimatedScansLeft,
          averageCreditsPerScan: Math.round(averageCreditsPerScan * 100) / 100,
        },
      });
    }
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
} 