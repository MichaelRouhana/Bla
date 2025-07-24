import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (await context.params).userId;

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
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
    const isAdmin = hasPermission(userPermissions, ["user:view_all"], "any");

    // Users can only access their own features unless they're admin
    if (!isAdmin && session.user.id !== userId) {
      return NextResponse.json({ error: "Forbidden - Cannot access other user's features" }, { status: 403 });
    }

    const features = await prisma.feature.findMany({
      where: { userId: userId }
    });

    return NextResponse.json(features);
  } catch (error) {
    console.error("Features API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Features" },
      { status: 500 }
    );
  }
}
