import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";

export async function GET() {
  try {
    const permissions = ["user:delete"]
    const session = await getServerSession(authOptions);
    const userId = session?.user.id;

    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const user = await prisma.user.findUnique({
      where: {
        email: session?.user.email,
      },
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
      console.log("User not found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
  
    if (
      !hasPermission(
        user.role.permissions.map((rp) => rp.permission.name),
        permissions
      )
    ) {
      console.log("Not enough permissions");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      include: {
        role: true,
        // scans: true,
      },
    });

    return NextResponse.json(users);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}
