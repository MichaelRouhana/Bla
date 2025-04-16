import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const skip = parseInt(searchParams.get("skip") || "0");
  const take = parseInt(searchParams.get("take") || "10");
  const search = searchParams.get("search")?.toLowerCase() || "";

  const includeRunning = skip === 0;
  const userFilter = search
    ? {
        user: {
          is: {
            name: { contains: search, mode: Prisma.QueryMode.insensitive },
          },
        },
      }
    : {
        user: {
          isNot: null,
        },
      };

  const [running, others, total] = await Promise.all([
    includeRunning
      ? prisma.scan.findMany({
          where: {
            status: "running",
            ...userFilter,
          },
          orderBy: { createdAt: "desc" },
          include: {
            user: {
              select: { name: true, email: true },
            },
          },
        })
      : Promise.resolve([]),

    prisma.scan.findMany({
      where: {
        status: { not: "running" },
        ...userFilter,
      },
      orderBy: { completedAt: "desc" },
      skip,
      take,
      include: {
        user: {
          select: { name: true, email: true },
        },
      },
    }),

    prisma.scan.count({
      where: {
        status: { not: "running" },
        ...userFilter,
      },
    }),
  ]);

  const logs = [...running, ...others];

  return NextResponse.json({ logs, total });
}
