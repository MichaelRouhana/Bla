// app/api/credits/deduct/route.ts
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { pusherServer } from "@/lib/pusher";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  const { userId, amount } = await req.json();

  if (!userId || amount == null) {
    return NextResponse.json(
      { error: "Missing userId or amount" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user || user.credits <= 0) {
    return NextResponse.json({ error: "Not enough credits" }, { status: 403 });
  }

  // Deduct 1 credit and log it

  await pusherServer.trigger(`private-user-${userId}`, "credits:update", {
    credits: user.credits - amount,
  });

  await prisma.user.update({
    where: { id: userId },
    data: {
      credits: { decrement: 1 },
      creditTransactions: {
        create: {
          type: "consume",
          amount: amount,
          reason: "SCAN",
        },
      },
    },
  });

  return NextResponse.json({ success: true });
}
