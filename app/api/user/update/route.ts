import { NextResponse } from "next/server";
import getCurrentUser from "@/actions/getCurrentUser";
import prisma from "@/lib/prisma";

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name } = body;

    // Allow empty name but ensure it's a string
    if (name !== undefined && typeof name !== "string") {
      return NextResponse.json({ error: "Invalid name format" }, { status: 400 });
    }

    // If name is empty string, set it to null or use existing name
    const nameToUpdate = name && name.trim() ? name.trim() : user.name;

    await prisma.user.update({
      where: { id: user.id },
      data: { name: nameToUpdate },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
