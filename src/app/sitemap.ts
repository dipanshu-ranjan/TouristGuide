import type { MetadataRoute } from "next";
import { prisma } from "@/database/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const staticRoutes = [
    "",
    "/explore",
    "/states",
    "/places",
    "/hotels",
    "/transport",
    "/experiences",
    "/planner",
    "/about",
    "/search",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  try {
    const [states, attractions] = await Promise.all([
      prisma.state.findMany({ select: { slug: true, lastUpdatedAt: true } }),
      prisma.attraction.findMany({ select: { slug: true, lastUpdatedAt: true } }),
    ]);

    const stateRoutes = states.map((s) => ({
      url: `${baseUrl}/states/${s.slug}`,
      lastModified: s.lastUpdatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    }));

    const placeRoutes = attractions.map((a) => ({
      url: `${baseUrl}/places/${a.slug}`,
      lastModified: a.lastUpdatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

    return [...staticRoutes, ...stateRoutes, ...placeRoutes];
  } catch {
    return staticRoutes;
  }
}
