import { notFound } from "next/navigation";
import { Metadata } from "next";
import { prisma } from "@/database/prisma";
import { PlaceDetailClient } from "@/frontend/components/places/PlaceDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const attraction = await prisma.attraction.findUnique({
    where: { slug },
    select: { name: true, summary: true, state: { select: { name: true } } },
  });
  if (!attraction) return { title: "Place Not Found" };
  return {
    title: `${attraction.name}, ${attraction.state.name}`,
    description: attraction.summary,
  };
}

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const attraction = await prisma.attraction.findUnique({
    where: { slug },
    include: {
      state: { select: { id: true, slug: true, name: true } },
      city: { select: { name: true } },
      reviews: {
        where: { status: "APPROVED" },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!attraction) {
    notFound();
  }

  return (
    <PlaceDetailClient
      attraction={{
        ...attraction,
        lastVerifiedAt: attraction.lastVerifiedAt.toISOString(),
        lastUpdatedAt: attraction.lastUpdatedAt.toISOString(),
        createdAt: attraction.createdAt.toISOString(),
      }}
    />
  );
}
