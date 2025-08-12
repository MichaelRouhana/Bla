// app/api/credits/topup/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { hasPermission } from "@/utils/permissions";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function POST(req: Request) {
  const permissions = ["topup:send"];
  const session = await getServerSession(authOptions);

  if (!session) return NextResponse.json("Unathorized", {status: 401})

  const user = await prisma.user.findUnique({
    where: {
      email: session?.user.email,
    },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    console.log("User not found");
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (
    !hasPermission(
      user.role.permissions.map((rp) => rp.permission.name),
      permissions
    )
  ) {
    console.log("Not enough permissions");
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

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

  // Log audit event for top-up completion
  try {
    // Get the recipient's name for the audit log
    const recipient = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true }
    });

    await prisma.auditLog.create({
      data: {
        action: "Top-up completed",
        details: JSON.stringify({
          amount: amount,
          payment_method: "Manual",
          target_user_id: userId,
          recipient_name: recipient?.name || "Unknown",
          recipient_email: recipient?.email || "Unknown",
        }),
        userId: session.user.id,
      },
    });
  } catch (error) {
    console.error("Error creating audit log:", error);
    // Don't fail the topup if audit logging fails
  }

  return NextResponse.json({ success: true });
}
