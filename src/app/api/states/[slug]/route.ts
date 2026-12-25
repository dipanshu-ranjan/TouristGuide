import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/database/prisma";
import { getDestinationWeather } from "@/integrations/providers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const state = await prisma.state.findUnique({
    where: { slug },
    include: {
      cities: { orderBy: { isPopular: "desc" } },
      attractions: {
        orderBy: [{ isFeatured: "desc" }, { isUnesco: "desc" }, { name: "asc" }],
      },
      hotels: { include: { rooms: true } },
      airports: true,
      railwayStations: true,
      busStations: true,
      transportProviders: true,
      transportRoutes: true,
      restaurants: true,
      experiences: true,
      statistics: { orderBy: { year: "asc" } },
    },
  });

  if (!state) {
    return NextResponse.json({ error: "State not found" }, { status: 404 });
  }

  const weather = await getDestinationWeather(
    state.latitude,
    state.longitude,
    state.capital,
    state.weatherOverview
  );

  return NextResponse.json({ state, weather });
}
