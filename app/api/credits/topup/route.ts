// app/api/credits/topup/route.ts
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  const { userId, amount } = await req.json();

  if (!userId || !amount || amount < 1) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      credits: { increment: amount },
      creditTransactions: {
        create: {
          type: "add",
          amount,
          reason: "TOPUP",
        },
      },
    },
  });

  return NextResponse.json({ success: true });
}
