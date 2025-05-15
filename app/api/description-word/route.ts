import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

export async function GET() {

  const session = getServerSession(authOptions);

  if(!session) return NextResponse.json("Unauthorized", {status: 401})

    try {
      const links = await prisma.descriptionWord.findMany({});
      return NextResponse.json(links);
    } catch (error) {
      console.error("GET description words error:", error);
      return NextResponse.json(
        { error: "Failed to fetch description words" },
        { status: 500 }
      );
    }
  }