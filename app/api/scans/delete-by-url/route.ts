import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function DELETE(req: Request) {
  const { storeUrl, userId } = await req.json();

  if (!storeUrl || !userId) {
    return NextResponse.json(
      { error: "Missing storeUrl or userId" },
      { status: 400 }
    );
  }

  try {
    // 1. Get scans matching the user and storeUrl
    const scans = await prisma.scan.findMany({
      where: { storeUrl, userId },
      select: { id: true },
    });

    const scanIds = scans.map((s) => s.id);

    if (scanIds.length === 0) {
      return NextResponse.json({ success: true }); // nothing to delete
    }

    // 2. Get all brokenLink ids tied to those scans
    const brokenLinks = await prisma.brokenLink.findMany({
      where: {
        scanId: { in: scanIds },
      },
      select: { id: true },
    });

    const brokenLinkIds = brokenLinks.map((b) => b.id);

    // 3. Delete BrokenLinkOccurrence(s) first
    await prisma.brokenLinkOccurrence.deleteMany({
      where: {
        brokenLinkId: { in: brokenLinkIds },
      },
    });

    // 4. Delete BrokenLink(s)
    await prisma.brokenLink.deleteMany({
      where: {
        id: { in: brokenLinkIds },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("❌ Failed to delete broken links:", error);
    return NextResponse.json(
      { error: "Failed to delete broken links" },
      { status: 500 }
    );
  }
}
