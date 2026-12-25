import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const shareCode = searchParams.get("share");

  if (shareCode) {
    const shared = await prisma.travelItinerary.findUnique({
      where: { shareCode },
      include: {
        days: {
          orderBy: { dayNumber: "asc" },
          include: {
            items: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    });
    if (!shared) {
      return NextResponse.json({ error: "Shared itinerary not found" }, { status: 404 });
    }
    return NextResponse.json({ itinerary: shared });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const itineraries = await prisma.travelItinerary.findMany({
    where: { userId: user.id },
    include: {
      days: {
        orderBy: { dayNumber: "asc" },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ itineraries });
}

const SaveItinerarySchema = z.object({
  title: z.string().min(3).max(160),
  startingCity: z.string(),
  destinationStates: z.array(z.string()),
  startDate: z.string(),
  endDate: z.string(),
  travelersCount: z.number().int().min(1),
  totalBudgetInr: z.number().int().min(0),
  interests: z.array(z.string()),
  preferredTransport: z.string(),
  hotelCategory: z.string(),
  estimatedTransportInr: z.number().int(),
  estimatedStayInr: z.number().int(),
  estimatedFoodInr: z.number().int(),
  estimatedEntryInr: z.number().int(),
  estimatedTotalInr: z.number().int(),
  days: z.array(
    z.object({
      dayNumber: z.number().int(),
      title: z.string(),
      dateLabel: z.string(),
      cityName: z.string(),
      summary: z.string(),
      items: z.array(
        z.object({
          sortOrder: z.number().int(),
          attractionId: z.string().nullable().optional(),
          title: z.string(),
          category: z.string(),
          startTime: z.string(),
          durationMinutes: z.number().int(),
          notes: z.string().nullable().optional(),
          latitude: z.number().nullable().optional(),
          longitude: z.number().nullable().optional(),
          estimatedCostInr: z.number().int().default(0),
        })
      ),
    })
  ),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const parsed = SaveItinerarySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid itinerary payload" }, { status: 400 });
  }

  const d = parsed.data;
  const shareCode = crypto.randomBytes(5).toString("hex");

  const created = await prisma.travelItinerary.create({
    data: {
      userId: user?.id ?? null,
      title: d.title,
      shareCode,
      startingCity: d.startingCity,
      destinationStates: JSON.stringify(d.destinationStates),
      startDate: d.startDate,
      endDate: d.endDate,
      travelersCount: d.travelersCount,
      totalBudgetInr: d.totalBudgetInr,
      interests: JSON.stringify(d.interests),
      preferredTransport: d.preferredTransport,
      hotelCategory: d.hotelCategory,
      estimatedTransportInr: d.estimatedTransportInr,
      estimatedStayInr: d.estimatedStayInr,
      estimatedFoodInr: d.estimatedFoodInr,
      estimatedEntryInr: d.estimatedEntryInr,
      estimatedTotalInr: d.estimatedTotalInr,
      isPublic: true,
      days: {
        create: d.days.map((day) => ({
          dayNumber: day.dayNumber,
          title: day.title,
          dateLabel: day.dateLabel,
          cityName: day.cityName,
          summary: day.summary,
          items: {
            create: day.items.map((item) => ({
              sortOrder: item.sortOrder,
              attractionId: item.attractionId ?? null,
              title: item.title,
              category: item.category,
              startTime: item.startTime,
              durationMinutes: item.durationMinutes,
              notes: item.notes ?? null,
              latitude: item.latitude ?? null,
              longitude: item.longitude ?? null,
              estimatedCostInr: item.estimatedCostInr ?? 0,
            })),
          },
        })),
      },
    },
    include: {
      days: {
        orderBy: { dayNumber: "asc" },
        include: { items: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  return NextResponse.json({ itinerary: created }, { status: 201 });
}
