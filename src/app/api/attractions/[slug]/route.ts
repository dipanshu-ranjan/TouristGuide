import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/database/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const attraction = await prisma.attraction.findUnique({
    where: { slug },
    include: {
      state: true,
      city: true,
      reviews: {
        where: { status: "APPROVED" },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!attraction) {
    return NextResponse.json({ error: "Attraction not found" }, { status: 404 });
  }

  return NextResponse.json({ attraction });
}
