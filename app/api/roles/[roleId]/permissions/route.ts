import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/authOptions"
import { hasPermission } from "@/utils/permissions"

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ roleId: string }> }
) {
  try {
    const { roleId } = await context.params
    const { permissionIds } = await req.json()

    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email! },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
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

    if (!Array.isArray(permissionIds)) {
      return NextResponse.json({ error: "permissionIds must be an array" }, { status: 400 })
    }

    const role = await prisma.role.findUnique({ where: { id: roleId } })
    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 })
    }

    // Clear existing permissions
    await prisma.rolePermission.deleteMany({ where: { roleId } })

    // Add new permissions
    if (permissionIds.length) {
      await prisma.rolePermission.createMany({
        data: permissionIds.map((pid: string) => ({ roleId, permissionId: pid })),
      })
    }

    const updated = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: { include: { permission: true } } },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH /api/roles/[roleId]/permissions failed", error)
    return NextResponse.json(
      { error: "Failed to update role permissions" },
      { status: 500 }
    )
  }
}


