import { NextResponse } from "next/server";
import { prisma } from "@/database/prisma";

export async function GET() {
  const states = await prisma.state.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      _count: {
        select: {
          attractions: true,
          cities: true,
          hotels: true,
          experiences: true,
        },
      },
    },
  });
  return NextResponse.json({ states });
}
