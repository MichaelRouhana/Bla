// app/api/user/get-by-id/[userId]/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";

export async function GET(
  req: Request,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (await context.params).userId;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Get current user with role and permissions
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
      return NextResponse.json({ error: "Current user not found" }, { status: 404 });
    }

    const userPermissions = currentUser.role.permissions.map((rp) => rp.permission.name);
    const canViewAllUsers = hasPermission(userPermissions, ["user:view_all"], "any");

    // Users can only access their own profile unless they have admin permissions
    if (!canViewAllUsers && session.user.id !== userId) {
      return NextResponse.json({ 
        error: "Forbidden - Cannot access other user's profile" 
      }, { status: 403 });
    }

    // Find the requested user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        creditTransactions: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        _count: {
          select: {
            scans: true,
            notifications: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Remove sensitive information for non-admin users viewing their own profile
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      credits: user.credits,
      lowCreditsThreshold: user.lowCreditsThreshold,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      role: {
        id: user.role.id,
        name: user.role.name,
      },
      scanCount: user._count.scans,
      notificationCount: user._count.notifications,
      // Only include credit transactions for admins or the user themselves
      ...(canViewAllUsers || session.user.id === userId ? {
        creditTransactions: user.creditTransactions
      } : {}),
    };

    return NextResponse.json(safeUser);
  } catch (error) {
    console.error("Get user by ID error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
