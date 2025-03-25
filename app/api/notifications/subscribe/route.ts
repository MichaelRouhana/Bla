import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { endpoint, keys } = body;

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Upsert the subscription (avoid duplicates)
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: {
      auth: keys.auth,
      p256dh: keys.p256dh,
      userId: user.id,
    },
    create: {
      endpoint,
      auth: keys.auth,
      p256dh: keys.p256dh,
      userId: user.id,
    },
  });

  return NextResponse.json({ success: true });
}
