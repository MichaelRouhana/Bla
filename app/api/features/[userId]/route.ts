import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const userId = (await context.params).userId;

    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const features = await prisma.feature.findMany({
      where: { userId: userId }
    });

    return NextResponse.json(features);
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "Failed to fetch Features" },
      { status: 500 }
    );
  }
}
