import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get("state") || undefined;
  const city = searchParams.get("city") || undefined;
  const category = searchParams.get("category") || undefined;
  const minStar = searchParams.get("star") ? Number(searchParams.get("star")) : undefined;
  const maxBudget = searchParams.get("maxBudget") ? Number(searchParams.get("maxBudget")) : undefined;
  const facility = searchParams.get("facility")?.trim() || undefined;
  const q = searchParams.get("q")?.trim() || undefined;

  const hotels = await prisma.hotel.findMany({
    where: {
      ...(state && state !== "ALL" ? { state: { slug: state } } : {}),
      ...(city && city !== "ALL" ? { city: { slug: city } } : {}),
      ...(category && category !== "ALL" ? { category } : {}),
      ...(minStar && !Number.isNaN(minStar) ? { starRating: { gte: minStar } } : {}),
      ...(maxBudget && !Number.isNaN(maxBudget)
        ? { indicativePriceMinInr: { lte: maxBudget } }
        : {}),
      ...(facility ? { facilities: { contains: facility } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { address: { contains: q } },
              { description: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      state: { select: { slug: true, name: true } },
      city: { select: { slug: true, name: true } },
      rooms: true,
    },
    orderBy: [{ isFeatured: "desc" }, { starRating: "desc" }, { name: "asc" }],
  });

  return NextResponse.json({
    hotels,
    amadeusConfigured: Boolean(
      process.env.AMADEUS_CLIENT_ID?.trim() &&
        process.env.AMADEUS_CLIENT_SECRET?.trim()
    ),
  });
}
