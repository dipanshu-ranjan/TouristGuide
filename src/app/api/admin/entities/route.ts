import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

const EntityPatchSchema = z.object({
  entityType: z.enum(["STATE", "ATTRACTION", "HOTEL"]),
  id: z.string().min(1),
  updates: z.object({
    isFeatured: z.boolean().optional(),
    entryFeeIndian: z.string().optional(),
    entryFeeForeign: z.string().optional(),
    openingHours: z.string().optional(),
    bestTimeToVisit: z.string().optional(),
    verificationStatus: z.enum(["VERIFIED", "PENDING_REVIEW"]).optional(),
    indicativePriceMinInr: z.number().int().optional(),
    indicativePriceMaxInr: z.number().int().optional(),
  }),
});

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const parsed = EntityPatchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const { entityType, id, updates } = parsed.data;

  if (entityType === "ATTRACTION") {
    const updated = await prisma.attraction.update({
      where: { id },
      data: {
        ...(updates.isFeatured !== undefined ? { isFeatured: updates.isFeatured } : {}),
        ...(updates.entryFeeIndian !== undefined
          ? { entryFeeIndian: updates.entryFeeIndian }
          : {}),
        ...(updates.entryFeeForeign !== undefined
          ? { entryFeeForeign: updates.entryFeeForeign }
          : {}),
        ...(updates.openingHours !== undefined ? { openingHours: updates.openingHours } : {}),
        ...(updates.verificationStatus
          ? { verificationStatus: updates.verificationStatus, lastVerifiedAt: new Date() }
          : {}),
        updatedById: user.id,
      },
    });
    return NextResponse.json({ updated });
  }

  if (entityType === "HOTEL") {
    const updated = await prisma.hotel.update({
      where: { id },
      data: {
        ...(updates.isFeatured !== undefined ? { isFeatured: updates.isFeatured } : {}),
        ...(updates.indicativePriceMinInr !== undefined
          ? { indicativePriceMinInr: updates.indicativePriceMinInr }
          : {}),
        ...(updates.indicativePriceMaxInr !== undefined
          ? { indicativePriceMaxInr: updates.indicativePriceMaxInr }
          : {}),
        ...(updates.verificationStatus
          ? { verificationStatus: updates.verificationStatus, lastVerifiedAt: new Date() }
          : {}),
        updatedById: user.id,
      },
    });
    return NextResponse.json({ updated });
  }

  const updated = await prisma.state.update({
    where: { id },
    data: {
      ...(updates.isFeatured !== undefined ? { isFeatured: updates.isFeatured } : {}),
      ...(updates.bestTimeToVisit !== undefined
        ? { bestTimeToVisit: updates.bestTimeToVisit }
        : {}),
      ...(updates.verificationStatus
        ? { verificationStatus: updates.verificationStatus, lastVerifiedAt: new Date() }
        : {}),
      updatedById: user.id,
    },
  });
  return NextResponse.json({ updated });
}

const CreateAttractionSchema = z.object({
  stateId: z.string().min(1),
  name: z.string().min(3),
  category: z.string().min(2),
  summary: z.string().min(10),
  fullLocation: z.string().min(3),
  latitude: z.number(),
  longitude: z.number(),
  openingHours: z.string().min(2),
  entryFeeIndian: z.string().min(1),
  entryFeeForeign: z.string().min(1),
  officialInfoUrl: z.string().url(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const parsed = CreateAttractionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid attraction fields" }, { status: 400 });
  }

  const d = parsed.data;
  const state = await prisma.state.findUnique({ where: { id: d.stateId } });
  if (!state) {
    return NextResponse.json({ error: "State not found" }, { status: 404 });
  }

  const slug =
    d.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Date.now().toString().slice(-4);

  const created = await prisma.attraction.create({
    data: {
      stateId: state.id,
      slug,
      name: d.name,
      category: d.category,
      summary: d.summary,
      historicalBackground: d.summary,
      culturalImportance: `Added to ${state.name} verified tourism directory by admin curator.`,
      fullLocation: d.fullLocation,
      latitude: d.latitude,
      longitude: d.longitude,
      openingHours: d.openingHours,
      entryFeeIndian: d.entryFeeIndian,
      entryFeeForeign: d.entryFeeForeign,
      photographyRules: "Follow site signage and heritage guidelines.",
      nearestRailwayStation: "Verify nearest rail hub on Transport page",
      nearestAirport: "Verify nearest airport on Transport page",
      busConnectivity: "State RTC & local transit",
      recommendedDuration: "2 hours",
      bestSeason: state.bestTimeToVisit,
      officialInfoUrl: d.officialInfoUrl,
      imageUrl: state.heroImage,
      gallery: JSON.stringify([{ url: state.heroImage, caption: d.name, attribution: state.heroAttribution }]),
      imageAttribution: state.heroAttribution,
      nearbyAttractions: JSON.stringify([]),
      sourceName: "Admin Verified Entry",
      sourceUrl: d.officialInfoUrl,
      attribution: "Admin Verified Entry",
      updatedById: user.id,
    },
  });

  return NextResponse.json({ attraction: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType");
  const id = searchParams.get("id");
  if (!id || !entityType) {
    return NextResponse.json({ error: "Missing entityType or id" }, { status: 400 });
  }
  if (entityType === "ATTRACTION") {
    await prisma.attraction.delete({ where: { id } });
  } else if (entityType === "HOTEL") {
    await prisma.hotel.delete({ where: { id } });
  } else {
    return NextResponse.json({ error: "Unsupported delete type" }, { status: 400 });
  }
  return NextResponse.json({ deleted: true });
}
