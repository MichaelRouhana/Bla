import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const { url } = await req.json();
  if (!url) return NextResponse.json({ error: "Missing URL" }, { status: 400 });
  const finalUrl = url.replace(/^https?:\/\//, "");

  try {
    await prisma.ignoredExternalLink.upsert({
      where: { url: finalUrl },
      update: {},
      create: { url: finalUrl },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { url } = await req.json();
  if (!url) return NextResponse.json({ error: "Missing URL" }, { status: 400 });

  try {
    await prisma.ignoredExternalLink.delete({ where: { url } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const links = await prisma.ignoredExternalLink.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(links);
  } catch (error) {
    console.error("GET external links error:", error);
    return NextResponse.json(
      { error: "Failed to fetch links" },
      { status: 500 }
    );
  }
}
