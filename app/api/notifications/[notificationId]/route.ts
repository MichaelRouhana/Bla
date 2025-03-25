// app/api/notifications/[id]/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ notificationId: string }> }
) {
  const notificationId = (await context.params).notificationId;

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { read: true },
  });

  return NextResponse.json(updated);
}
