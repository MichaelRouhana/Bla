import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user has permission to view audit logs (admin only)
    if (!session.user.permissions?.includes("user:delete")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get distinct actions from audit logs
    const actions = await prisma.auditLog.findMany({
      select: {
        action: true,
      },
      distinct: ["action"],
      orderBy: {
        action: "asc",
      },
    });

    const actionList = actions.map(item => item.action);

    return NextResponse.json(actionList);
  } catch (error) {
    console.error("[AUDIT_LOG_ACTIONS_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to fetch audit log actions" },
      { status: 500 }
    );
  }
} 