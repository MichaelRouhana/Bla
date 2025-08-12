// app/api/notifications/mark-all-read/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function PATCH() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const result = await prisma.notification.updateMany({
      where: { userId: session.user.id, read: false },
      data: { read: true, status: "read" },
    });

    // Log audit event for marking all notifications as read
    if (result.count > 0) {
      await prisma.auditLog.create({
        data: {
          action: "Notification marked as read",
          details: JSON.stringify({
            action_type: "mark_all_read",
            notifications_count: result.count,
          }),
          userId: session.user.id,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to mark notifications as read" },
      { status: 500 }
    );
  }
}
