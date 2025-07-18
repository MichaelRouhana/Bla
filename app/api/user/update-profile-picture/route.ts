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
    const { image } = body;

    console.log("Received image URL:", image);

    if (!image || typeof image !== "string") {
      console.error("Invalid image URL:", image);
      return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { image },
    });

    console.log("Successfully updated user image for:", user.id);
    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Error updating profile picture:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
