import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const id = (await context.params).id;
  const data = await req.json();

  try {
    const updated = await prisma.user.update({
      where: { id },
      data, // 👈 Apply the updates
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
