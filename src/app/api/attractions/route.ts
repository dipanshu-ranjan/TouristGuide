import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const stateSlug = searchParams.get("state") || undefined;
  const category = searchParams.get("category") || undefined;
  const unesco = searchParams.get("unesco");
  const q = searchParams.get("q")?.trim() || undefined;
  const sort = searchParams.get("sort") || "featured";

  const attractions = await prisma.attraction.findMany({
    where: {
      ...(stateSlug ? { state: { slug: stateSlug } } : {}),
      ...(category && category !== "ALL" ? { category } : {}),
      ...(unesco === "true" ? { isUnesco: true } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { summary: { contains: q } },
              { fullLocation: { contains: q } },
              { category: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      state: { select: { slug: true, name: true, code: true } },
      city: { select: { slug: true, name: true } },
    },
    orderBy:
      sort === "name"
        ? { name: "asc" }
        : sort === "unesco"
        ? [{ isUnesco: "desc" }, { name: "asc" }]
        : [{ isFeatured: "desc" }, { isUnesco: "desc" }, { name: "asc" }],
  });

  return NextResponse.json({ attractions });
}
