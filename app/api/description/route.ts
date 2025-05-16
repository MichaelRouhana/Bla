import { NextRequest, NextResponse } from "next/server";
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

export async function POST(req : NextRequest) {

  const session = getServerSession(authOptions);

  if(!session) return NextResponse.json("Unauthorized", {status: 401})

  const {word, language} = await req.json();

  if(!word) return NextResponse.json("Missing Word", {status: 404});
  if(!language) return NextResponse.json("Missing Language", {status: 404});

  try{
    await prisma.descriptionWord.create({ data : {
      word : word,
      language : language
    }});

    return NextResponse.json("Success", {status: 200})
  }
  catch{
    return NextResponse.json("Failed", {status: 401})
  }
}

export async function DELETE(req : NextRequest) {

  const session = getServerSession(authOptions);

  if(!session) return NextResponse.json("Unauthorized", {status: 401})

  const {word, language} = await req.json();

  if(!word) return NextResponse.json("Missing Word", {status: 404});
  if(!language) return NextResponse.json("Missing Language", {status: 404});

  try{
    await prisma.descriptionWord.deleteMany({where : {
      word : word,
      language : language
    }})

    return NextResponse.json("Success", {status: 200})
  }
  catch{
    return NextResponse.json("Failed", {status: 401})
  }
}