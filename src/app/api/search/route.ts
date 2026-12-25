import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const state = searchParams.get("state") || undefined;
  const category = searchParams.get("category") || "ALL";
  const sort = searchParams.get("sort") || "relevance";

  if (!q && !state && category === "ALL") {
    const [popularStates, featuredAttractions] = await Promise.all([
      prisma.state.findMany({
        orderBy: { displayOrder: "asc" },
        select: { id: true, slug: true, name: true, tagline: true, heroImage: true, type: true },
      }),
      prisma.attraction.findMany({
        where: { isFeatured: true },
        take: 8,
        include: { state: { select: { slug: true, name: true } } },
      }),
    ]);
    return NextResponse.json({
      query: "",
      results: {
        states: popularStates,
        cities: [],
        attractions: featuredAttractions,
        hotels: [],
        experiences: [],
        restaurants: [],
        transport: [],
      },
      suggestions: featuredAttractions.map((a) => ({
        label: a.name,
        type: "Attraction",
        href: `/places/${a.slug}`,
      })),
    });
  }

  const stateWhere = state ? { state: { slug: state } } : {};

  const [states, cities, attractions, hotels, experiences, restaurants, airports, stations] =
    await Promise.all([
      category === "ALL" || category === "STATES"
        ? prisma.state.findMany({
            where: {
              ...(state ? { slug: state } : {}),
              ...(q
                ? {
                    OR: [
                      { name: { contains: q } },
                      { tagline: { contains: q } },
                      { capital: { contains: q } },
                    ],
                  }
                : {}),
            },
            orderBy: { displayOrder: "asc" },
          })
        : [],
      category === "ALL" || category === "CITIES"
        ? prisma.city.findMany({
            where: {
              ...stateWhere,
              ...(q ? { OR: [{ name: { contains: q } }, { description: { contains: q } }] } : {}),
            },
            include: { state: { select: { slug: true, name: true } } },
            take: 20,
          })
        : [],
      category === "ALL" ||
      ["ATTRACTIONS", "HERITAGE", "SPIRITUAL", "WILDLIFE", "HILL_STATION", "BEACH", "ADVENTURE"].includes(
        category
      )
        ? prisma.attraction.findMany({
            where: {
              ...stateWhere,
              ...(category === "HERITAGE" ? { category: "Heritage" } : {}),
              ...(category === "SPIRITUAL" ? { category: "Spiritual" } : {}),
              ...(category === "WILDLIFE" ? { category: "Wildlife" } : {}),
              ...(category === "HILL_STATION" ? { category: "Hill Station" } : {}),
              ...(category === "BEACH" ? { category: "Beach" } : {}),
              ...(category === "ADVENTURE" ? { category: "Adventure" } : {}),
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
              state: { select: { slug: true, name: true } },
              city: { select: { slug: true, name: true } },
            },
            orderBy: sort === "name" ? { name: "asc" } : [{ isFeatured: "desc" }, { isUnesco: "desc" }],
            take: 40,
          })
        : [],
      category === "ALL" || category === "HOTELS"
        ? prisma.hotel.findMany({
            where: {
              ...stateWhere,
              ...(q
                ? {
                    OR: [
                      { name: { contains: q } },
                      { address: { contains: q } },
                      { category: { contains: q } },
                    ],
                  }
                : {}),
            },
            include: {
              state: { select: { slug: true, name: true } },
              city: { select: { slug: true, name: true } },
            },
            take: 20,
          })
        : [],
      category === "ALL" || category === "EXPERIENCES"
        ? prisma.experience.findMany({
            where: {
              ...stateWhere,
              ...(q ? { OR: [{ title: { contains: q } }, { description: { contains: q } }] } : {}),
            },
            include: { state: { select: { slug: true, name: true } } },
            take: 20,
          })
        : [],
      category === "ALL" || category === "RESTAURANTS"
        ? prisma.restaurant.findMany({
            where: {
              ...stateWhere,
              ...(q
                ? {
                    OR: [
                      { name: { contains: q } },
                      { cuisineType: { contains: q } },
                      { specialtyDishes: { contains: q } },
                    ],
                  }
                : {}),
            },
            include: { state: { select: { slug: true, name: true } } },
            take: 20,
          })
        : [],
      category === "ALL" || category === "TRANSPORT"
        ? prisma.airport.findMany({
            where: {
              ...stateWhere,
              ...(q ? { OR: [{ name: { contains: q } }, { iataCode: { contains: q } }] } : {}),
            },
            include: { state: { select: { slug: true, name: true } } },
            take: 15,
          })
        : [],
      category === "ALL" || category === "TRANSPORT"
        ? prisma.railwayStation.findMany({
            where: {
              ...stateWhere,
              ...(q ? { OR: [{ name: { contains: q } }, { stationCode: { contains: q } }] } : {}),
            },
            include: { state: { select: { slug: true, name: true } } },
            take: 15,
          })
        : [],
    ]);

  const suggestions = [
    ...states.slice(0, 3).map((s) => ({
      label: `${s.name} (${s.type === "UNION_TERRITORY" ? "UT" : "State"})`,
      type: "State",
      href: `/states/${s.slug}`,
    })),
    ...attractions.slice(0, 6).map((a) => ({
      label: `${a.name} — ${a.state.name}`,
      type: a.category,
      href: `/places/${a.slug}`,
    })),
    ...hotels.slice(0, 3).map((h) => ({
      label: `${h.name} — ${h.state.name}`,
      type: "Hotel",
      href: `/hotels?state=${h.state.slug}`,
    })),
  ];

  return NextResponse.json({
    query: q,
    results: {
      states,
      cities,
      attractions,
      hotels,
      experiences,
      restaurants,
      transport: [
        ...airports.map((a) => ({ ...a, transportKind: "Airport" })),
        ...stations.map((r) => ({ ...r, transportKind: "Railway Station" })),
      ],
    },
    suggestions,
  });
}
