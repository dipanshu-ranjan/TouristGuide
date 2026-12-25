import { notFound } from "next/navigation";
import { Metadata } from "next";
import { prisma } from "@/database/prisma";
import { getDestinationWeather } from "@/integrations/providers";
import { StateDetailClient } from "@/frontend/components/states/StateDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const state = await prisma.state.findUnique({
    where: { slug },
    select: { name: true, tagline: true, introduction: true },
  });
  if (!state) return { title: "State Not Found" };
  return {
    title: `${state.name} Tourism Guide`,
    description: `${state.tagline}. ${state.introduction.slice(0, 140)}`,
  };
}

export default async function StateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const state = await prisma.state.findUnique({
    where: { slug },
    include: {
      cities: { orderBy: { isPopular: "desc" } },
      attractions: {
        include: { state: { select: { slug: true, name: true } } },
        orderBy: [{ isFeatured: "desc" }, { isUnesco: "desc" }, { name: "asc" }],
      },
      hotels: { orderBy: [{ isFeatured: "desc" }, { name: "asc" }] },
      airports: true,
      railwayStations: true,
      busStations: true,
      transportProviders: true,
      restaurants: true,
      experiences: true,
    },
  });

  if (!state) {
    notFound();
  }

  const weather = await getDestinationWeather(
    state.latitude,
    state.longitude,
    state.capital,
    state.weatherOverview
  );

  const serializedState = {
    ...state,
    lastVerifiedAt: state.lastVerifiedAt.toISOString(),
    lastUpdatedAt: state.lastUpdatedAt.toISOString(),
    createdAt: state.createdAt.toISOString(),
    attractions: state.attractions.map((a) => ({
      ...a,
      lastVerifiedAt: a.lastVerifiedAt.toISOString(),
      lastUpdatedAt: a.lastUpdatedAt.toISOString(),
      createdAt: a.createdAt.toISOString(),
    })),
  };

  return <StateDetailClient state={serializedState} weather={weather} />;
}
