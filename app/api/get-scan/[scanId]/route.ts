import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ scanId: string }> }
) {
  try {
    const scanId = (await context.params).scanId;

    if (!scanId)
      return NextResponse.json({ error: "No scan ID" }, { status: 403 });

    const brokenLinks = await prisma.brokenLink.findMany({
      where: { scanId: scanId },
      orderBy: { createdAt: "desc" },
      include: {
        occurrences: true,
      },
    });

    const externalLinks = await prisma.externalLink.findMany({
      where: { scanId: scanId },
      orderBy: { createdAt: "desc" },
      include: {
        occurrences: true,
      },
    });

    return NextResponse.json({ brokenLinks, externalLinks });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "Failed to fetch Scans" },
      { status: 500 }
    );
  }
}
