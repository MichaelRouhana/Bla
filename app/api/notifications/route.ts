import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import webpush from "@/lib/webpush";
import { pusherServer } from "@/lib/pusher";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user.id;

    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const notifications = await prisma.notification.findMany({
      where: { userId: userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(notifications);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const b = await req.json();
    const { title, body, userId: overrideUserId } = b;

    if (!title || !body) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const userId = overrideUserId ?? session?.user.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const notification = await prisma.notification.create({
      data: {
        title,
        body,
        userId,
      },
    });

    await pusherServer.trigger(`private-user-${userId}`, "notification:new", {
      id: notification.id,
      title: notification.title,
      body: notification.body,
      createdAt: notification.createdAt,
      read: false,
    });

    const pushSubs = await prisma.pushSubscription.findMany({
      where: { userId },
    });

    console.log("Subscriptions found:", pushSubs.length);

    for (const sub of pushSubs) {
      try {
        const notificationPayload = JSON.stringify({
          title,
          body,
        });

        console.log("Sending push notification to:", sub.endpoint);
        console.log("Payload:", notificationPayload);

        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          notificationPayload
        );
      } catch (err: unknown) {
        const error = err as {
          statusCode?: number;
          message?: string;
          stack?: string;
        };
        console.error("[WEB_PUSH_ERROR]");
        if (error.statusCode === 410 || error.statusCode === 404) {
          await prisma.pushSubscription.delete({
            where: { endpoint: sub.endpoint },
          });
        }
      }
    }

    return NextResponse.json(notification, { status: 201 });
  } catch {
    console.error("[NOTIFICATION_POST_ERROR]");
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 }
    );
  }
}
