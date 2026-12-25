import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get("state") || undefined;
  const category = searchParams.get("category") || undefined;

  const experiences = await prisma.experience.findMany({
    where: {
      ...(state && state !== "ALL" ? { state: { slug: state } } : {}),
      ...(category && category !== "ALL" ? { category } : {}),
    },
    include: {
      state: { select: { slug: true, name: true } },
      city: { select: { slug: true, name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { title: "asc" }],
  });

  return NextResponse.json({ experiences });
}
