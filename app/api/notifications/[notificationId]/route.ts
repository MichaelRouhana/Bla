// app/api/notifications/[id]/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ notificationId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const notificationId = (await context.params).notificationId;
    const body = await req.json();
    const { read, status } = body;

    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: { 
        read: read !== undefined ? read : true,
        status: status || "read"
      },
    });

    // Log audit event when notification is marked as read
    if (read === true || status === "read") {
      await prisma.auditLog.create({
        data: {
          action: "Notification marked as read",
          details: JSON.stringify({
            notification_id: notificationId,
            title: updated.title,
          }),
          userId: session.user.id,
        },
      });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Failed to update notification" },
      { status: 500 }
    );
  }
}
