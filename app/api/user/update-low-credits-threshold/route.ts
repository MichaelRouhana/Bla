import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { updateUserLowCreditsThreshold } from "@/lib/lowCreditsNotification";

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { threshold, userId: overrideUserId } = await req.json();

    if (typeof threshold !== 'number' || threshold < 1 || threshold > 100) {
      return NextResponse.json(
        { error: "Invalid threshold value. Must be between 1 and 100." },
        { status: 400 }
      );
    }

    const userId = overrideUserId ?? session?.user.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await updateUserLowCreditsThreshold(userId, threshold);

    return NextResponse.json({ success: true, threshold });
  } catch (error) {
    console.error("[UPDATE_THRESHOLD_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to update low credits threshold" },
      { status: 500 }
    );
  }
} 