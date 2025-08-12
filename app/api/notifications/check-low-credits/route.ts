import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { checkAndSendLowCreditsNotification } from "@/lib/lowCreditsNotification";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sent = await checkAndSendLowCreditsNotification(userId);
    return NextResponse.json({ success: true, sent });
  } catch (error) {
    console.error("[CHECK_LOW_CREDITS]", error);
    return NextResponse.json({ error: "Failed to check low credits" }, { status: 500 });
  }
}

