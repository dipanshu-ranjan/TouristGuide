import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/database/prisma";
import { calculateOsmRoute } from "@/integrations/providers";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const state = searchParams.get("state") || undefined;
  const mode = searchParams.get("mode") || undefined;

  const stateWhere = state && state !== "ALL" ? { state: { slug: state } } : {};

  const [providers, routes, airports, railwayStations, busStations] = await Promise.all([
    prisma.transportProvider.findMany({
      where: {
        ...stateWhere,
        ...(mode && mode !== "ALL" ? { mode } : {}),
      },
      include: { state: { select: { slug: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.transportRoute.findMany({
      where: {
        ...stateWhere,
        ...(mode && mode !== "ALL" ? { mode } : {}),
      },
      include: {
        state: { select: { slug: true, name: true } },
        provider: { select: { name: true, mode: true } },
      },
    }),
    prisma.airport.findMany({
      where: stateWhere,
      include: { state: { select: { slug: true, name: true } } },
    }),
    prisma.railwayStation.findMany({
      where: stateWhere,
      include: { state: { select: { slug: true, name: true } } },
    }),
    prisma.busStation.findMany({
      where: stateWhere,
      include: { state: { select: { slug: true, name: true } } },
    }),
  ]);

  return NextResponse.json({
    providers,
    routes,
    airports,
    railwayStations,
    busStations,
  });
}

const RouteCalcSchema = z.object({
  fromLat: z.number(),
  fromLng: z.number(),
  toLat: z.number(),
  toLng: z.number(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = RouteCalcSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }
    const route = await calculateOsmRoute(
      parsed.data.fromLat,
      parsed.data.fromLng,
      parsed.data.toLat,
      parsed.data.toLng
    );
    return NextResponse.json({ route });
  } catch {
    return NextResponse.json({ error: "Route calculation failed" }, { status: 500 });
  }
}
