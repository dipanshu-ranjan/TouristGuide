import { prisma } from "@/database/prisma";
import { ExploreClient } from "@/frontend/components/explore/ExploreClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Explore India Interactive Map",
  description:
    "Interactive Leaflet + OpenStreetMap India tourism explorer with GeoJSON boundaries, attraction markers, hotels, and transit hubs.",
};

export default async function ExploreIndiaPage() {
  const states = await prisma.state.findMany({
    orderBy: { displayOrder: "asc" },
    include: {
      cities: { select: { id: true, slug: true, name: true, bestSeason: true } },
      attractions: {
        select: {
          id: true,
          slug: true,
          name: true,
          category: true,
          isUnesco: true,
          latitude: true,
          longitude: true,
          imageUrl: true,
        },
        orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
      },
      hotels: {
        select: {
          id: true,
          name: true,
          category: true,
          indicativePriceMinInr: true,
          bookingUrl: true,
          latitude: true,
          longitude: true,
        },
      },
      airports: {
        select: { id: true, iataCode: true, name: true, latitude: true, longitude: true },
      },
      railwayStations: {
        select: { id: true, stationCode: true, name: true, latitude: true, longitude: true },
      },
    },
  });

  return <ExploreClient states={states} />;
}
