import { prisma } from "@/lib/prisma";
import { HomepageClient } from "@/components/home/HomepageClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    states,
    popularCities,
    featuredAttractions,
    hotels,
    experiences,
    circuits,
    statsRaw,
    reviews,
    attractionCount,
    unescoCount,
    hotelCount,
    airportCount,
  ] = await Promise.all([
    prisma.state.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        slug: true,
        name: true,
        code: true,
        type: true,
        region: true,
        capital: true,
        tagline: true,
        heroImage: true,
        bestTimeToVisit: true,
        latitude: true,
        longitude: true,
        _count: { select: { attractions: true, cities: true, hotels: true } },
      },
    }),
    prisma.city.findMany({
      where: { isPopular: true },
      take: 8,
      include: { state: { select: { slug: true, name: true } } },
    }),
    prisma.attraction.findMany({
      where: { isFeatured: true },
      take: 12,
      include: { state: { select: { slug: true, name: true } } },
      orderBy: [{ isUnesco: "desc" }, { name: "asc" }],
    }),
    prisma.hotel.findMany({
      where: { isFeatured: true },
      take: 6,
      include: { state: { select: { slug: true, name: true } } },
    }),
    prisma.experience.findMany({
      where: { isFeatured: true },
      take: 6,
      include: { state: { select: { slug: true, name: true } } },
    }),
    prisma.travelCircuit.findMany(),
    prisma.tourismStatistic.findMany({
      include: { state: { select: { name: true, slug: true } } },
      orderBy: [{ year: "desc" }, { domesticVisits: "desc" }],
    }),
    prisma.review.findMany({
      where: { status: "APPROVED" },
      take: 4,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, homeCity: true } },
        attraction: { select: { name: true, slug: true } },
        state: { select: { name: true, slug: true } },
      },
    }),
    prisma.attraction.count(),
    prisma.attraction.count({ where: { isUnesco: true } }),
    prisma.hotel.count(),
    prisma.airport.count(),
  ]);

  const stats = statsRaw.map((s) => ({
    stateName: s.state.name,
    stateSlug: s.state.slug,
    year: s.year,
    domesticVisits: s.domesticVisits,
    foreignVisits: s.foreignVisits,
    totalVisits: s.totalVisits,
    growthPercent: s.growthPercent,
    categoryBreakdownJson: s.categoryBreakdownJson,
    sourceName: s.sourceName,
    sourceUrl: s.sourceUrl,
    lastUpdatedAt: s.lastUpdatedAt.toISOString(),
  }));

  const mapMarkers = [
    ...states.map((s) => ({
      id: `state-${s.id}`,
      title: s.name,
      subtitle: `${s._count.attractions} verified attractions • Capital: ${s.capital}`,
      category: s.type === "UNION_TERRITORY" ? "Union Territory" : "State",
      latitude: s.latitude,
      longitude: s.longitude,
      href: `/states/${s.slug}`,
      kind: "STATE" as const,
    })),
    ...featuredAttractions.slice(0, 10).map((a) => ({
      id: `attr-${a.id}`,
      title: a.name,
      subtitle: `${a.state.name} • ${a.category}`,
      category: a.isUnesco ? "UNESCO World Heritage" : a.category,
      latitude: a.latitude,
      longitude: a.longitude,
      href: `/places/${a.slug}`,
      kind: "ATTRACTION" as const,
    })),
  ];

  return (
    <HomepageClient
      states={states}
      popularCities={popularCities}
      featuredAttractions={featuredAttractions}
      hotels={hotels}
      experiences={experiences}
      circuits={circuits}
      stats={stats}
      reviews={reviews}
      mapMarkers={mapMarkers}
      totals={{
        attractions: attractionCount,
        unescoSites: unescoCount,
        hotels: hotelCount,
        airports: airportCount,
      }}
    />
  );
}
