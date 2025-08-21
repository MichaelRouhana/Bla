import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/authOptions"
import { hasPermission } from "@/utils/permissions"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const canManage = hasPermission(
      user.role.permissions.map((rp) => rp.permission.name),
      ["role:manage"],
      "any"
    )

    if (!canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const permissions = await prisma.permission.findMany({
      orderBy: { name: "asc" },
    })

    return NextResponse.json(permissions)
  } catch (error) {
    console.error("GET /api/permissions failed", error)
    return NextResponse.json(
      { error: "Failed to fetch permissions" },
      { status: 500 }
    )
  }
}


