import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
export async function GET() {
  const session = await getServerSession(authOptions)

  if (!session) return NextResponse.json("Unauthorized", {status: 401})

  const roles = await prisma.role.findMany();

  return NextResponse.json(roles);
}
