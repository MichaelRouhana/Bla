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

    const scans = await prisma.scan.findMany({
      where: { userId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            brokenLinks: true,
            externalLinks: true,
          },
        },
      },
    });

    return NextResponse.json(scans);
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "Failed to fetch Scans" },
      { status: 500 }
    );
  }
}
