import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { hasPermission } from "@/utils/permissions";

interface updateData {
  name?: string;
  email?: string;
  credits?: number;
  hashedPassword?: string;
  roleId?: string;
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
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
    
    // Check if user has permission to update users
    if (!hasPermission(userPermissions, ["user:update"], "any")) {
      return NextResponse.json({ 
        error: "Forbidden - Insufficient permissions to update users" 
      }, { status: 403 });
    }

    const id = (await context.params).id;
    const data = await req.json();
    const { name, email, credits, password, roleId } = data;

    const updatedData: updateData = {};

    if (name !== undefined) updatedData.name = name;
    if (email !== undefined) updatedData.email = email;
    if (credits !== undefined) updatedData.credits = credits;
    if (roleId !== undefined) updatedData.roleId = roleId;

    if (password && password.trim().length > 0) {
      const hashedPassword = await bcrypt.hash(password, 12);
      updatedData.hashedPassword = hashedPassword;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updatedData,
      include: {
        role: true,
      },
    });

    // Remove sensitive information from response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { hashedPassword, ...safeUser } = updated;

    return NextResponse.json(safeUser);
  } catch (error) {
    console.error("PATCH user error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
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
    
    // Check if user has permission to delete users
    if (!hasPermission(userPermissions, ["user:delete"], "any")) {
      return NextResponse.json({ 
        error: "Forbidden - Insufficient permissions to delete users" 
      }, { status: 403 });
    }

    const id = (await context.params).id;

    // Prevent users from deleting themselves
    if (id === session.user.id) {
      return NextResponse.json({ 
        error: "Cannot delete your own account" 
      }, { status: 400 });
    }

    const deleted = await prisma.user.delete({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    return NextResponse.json(deleted);
  } catch (error) {
    console.error("DELETE user error:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
