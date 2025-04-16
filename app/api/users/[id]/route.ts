import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";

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
  const id = (await context.params).id;
  const data = await req.json();
  const { name, email, credits, password, roleId } = data;

  const updatedData: updateData = {
    name,
    email,
    credits,
    roleId,
  };

  if (password && password.trim().length > 0) {
    const hashedPassword = await bcrypt.hash(password, 12);
    updatedData.hashedPassword = hashedPassword;
  }

  try {
    const updated = await prisma.user.update({
      where: { id },
      data: updatedData,
    });

    return NextResponse.json(updated);
  } catch {
    console.error("PATCH error");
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
  const id = (await context.params).id;

  try {
    const deleted = await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json(deleted);
  } catch {
    console.error("DELETE error");
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
