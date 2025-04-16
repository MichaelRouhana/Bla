// /app/api/users/create/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, email, credits, password, roleId } = await req.json();

  if (!email || credits == null || isNaN(credits)) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return NextResponse.json({ error: "User already exists" }, { status: 409 });
  }

  const role = await prisma.role.findFirst({
    where: {
      name: "USER",
    },
  });

  if (!role)
    return NextResponse.json({ error: "Role not found" }, { status: 404 });

  const hashedPassword = await bcrypt.hash(password, 12);

  const newUser = await prisma.user.create({
    data: {
      email,
      name,
      hashedPassword,
      credits,
      roleId: roleId || role.id,
    },
  });

  return NextResponse.json({ user: newUser });
}
