import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const SUPPORTED_LANGS = ["en", "fr", "de", "nl", "it", "es", "da", "cs"] as const;
type SupportedLang = typeof SUPPORTED_LANGS[number];

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, "-");
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const search = url.searchParams.get("search") || "";
    const missingOnly = url.searchParams.get("missingOnly") === "true";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};

    if (search) {
      where.OR = [
        { key: { contains: search, mode: "insensitive" } },
        { label: { contains: search, mode: "insensitive" } },
        ...SUPPORTED_LANGS.map((l) => ({ [l]: { contains: search, mode: "insensitive" } })),
      ];
    }

    if (missingOnly) {
      where.OR = [
        ...(where.OR || []),
        { en: null },
        { fr: null },
        { de: null },
        { nl: null },
        { it: null },
        { es: null },
        { da: null },
        { cs: null },
      ];
    }

    const rows = await prisma.descriptionExpression.findMany({
      where,
      orderBy: { key: "asc" },
    });

    return NextResponse.json(rows);
  } catch (error) {
    console.error("[DESC_EXPRESSIONS_GET]", error);
    return NextResponse.json({ error: "Failed to fetch expressions" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { key, label, language, value } = await req.json();

    if (typeof key !== "string" || typeof language !== "string") {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const lang = language as SupportedLang;
    if (!SUPPORTED_LANGS.includes(lang)) {
      return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
    }

    const normalizedKey = normalizeKey(key);

    const updated = await prisma.descriptionExpression.upsert({
      where: { key: normalizedKey },
      update: { [lang]: typeof value === 'string' ? value : null, ...(label ? { label } : {}) },
      create: { key: normalizedKey, label: label ?? key, [lang]: typeof value === 'string' ? value : null },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[DESC_EXPRESSIONS_POST]", error);
    return NextResponse.json({ error: "Failed to upsert expression" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { key, language } = await req.json();

    if (typeof key !== "string") {
      return NextResponse.json({ error: "Key is required" }, { status: 400 });
    }

    const normalizedKey = normalizeKey(key);

    // If no language provided → delete entire row
    if (language === undefined || language === null || language === "") {
      await prisma.descriptionExpression.delete({ where: { key: normalizedKey } });
      return NextResponse.json({ success: true });
    }

    // Otherwise, clear a specific language cell
    const lang = String(language) as SupportedLang;
    if (!SUPPORTED_LANGS.includes(lang)) {
      return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
    }

    const updated = await prisma.descriptionExpression.update({
      where: { key: normalizedKey },
      data: { [lang]: null },
    });

    // Auto-delete the row if no language values remain
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hasAnyValue = SUPPORTED_LANGS.some((l) => (updated as any)[l] != null);
    if (!hasAnyValue) {
      await prisma.descriptionExpression.delete({ where: { key: normalizedKey } });
      return NextResponse.json({ success: true, deleted: true });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[DESC_EXPRESSIONS_DELETE]", error);
    return NextResponse.json({ error: "Failed to delete expression or clear value" }, { status: 500 });
  }
}