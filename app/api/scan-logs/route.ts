import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userPermissions = currentUser.role.permissions.map((rp) => rp.permission.name);
    
    // Check if user has permission to view scan logs (admin only)
    if (!hasPermission(userPermissions, ["user:delete"], "any")) {
      return NextResponse.json({ 
        error: "Forbidden - Insufficient permissions to view scan logs" 
      }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const skip = parseInt(searchParams.get("skip") || "0");
    const take = parseInt(searchParams.get("take") || "10");
    const search = searchParams.get("search")?.toLowerCase() || "";

    const includeRunning = skip === 0;
    const userFilter = search
      ? {
          user: {
            is: {
              name: { contains: search, mode: Prisma.QueryMode.insensitive },
            },
          },
        }
      : {
          user: {
            isNot: null,
          },
        };

    const [running, others, total] = await Promise.all([
      includeRunning
        ? prisma.scan.findMany({
            where: {
              status: "running",
              ...userFilter,
            },
            orderBy: { createdAt: "desc" },
            include: {
              user: {
                select: { name: true, email: true },
              },
            },
          })
        : Promise.resolve([]),

      prisma.scan.findMany({
        where: {
          status: { not: "running" },
          ...userFilter,
        },
        orderBy: { completedAt: "desc" },
        skip,
        take,
        include: {
          user: {
            select: { name: true, email: true },
          },
        },
      }),

      prisma.scan.count({
        where: {
          status: { not: "running" },
          ...userFilter,
        },
      }),
    ]);

    const logs = [...running, ...others];

    return NextResponse.json({
      logs,
      total: total + running.length,
      hasMore: others.length === take,
    });
  } catch (error) {
    console.error("Scan logs API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch scan logs" },
      { status: 500 }
    );
  }
}
