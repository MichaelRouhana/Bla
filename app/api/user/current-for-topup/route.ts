import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has topup:send permission
    const user = await prisma.user.findUnique({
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

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const userPermissions = user.role.permissions.map((rp) => rp.permission.name);
    
    if (!hasPermission(userPermissions, ["topup:send"])) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    // Return only the current user's data
    return NextResponse.json([{
      id: user.id,
      name: user.name,
      email: user.email,
      credits: user.credits,
      lowCreditsThreshold: user.lowCreditsThreshold,
      roleId: user.roleId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      emailVerified: user.emailVerified,
      image: user.image,
      hashedPassword: null, // Don't expose password
    }]);

  } catch (error) {
    console.error("Error fetching current user for topup:", error);
    return NextResponse.json(
      { error: "Failed to fetch user data" },
      { status: 500 }
    );
  }
} 