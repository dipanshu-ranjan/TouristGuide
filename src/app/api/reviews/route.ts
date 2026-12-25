import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const attractionId = searchParams.get("attractionId") || undefined;
  const stateId = searchParams.get("stateId") || undefined;

  const reviews = await prisma.review.findMany({
    where: {
      status: "APPROVED",
      ...(attractionId ? { attractionId } : {}),
      ...(stateId ? { stateId } : {}),
    },
    include: {
      user: { select: { name: true, homeCity: true } },
      attraction: { select: { name: true, slug: true } },
      state: { select: { name: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({ reviews });
}

const ReviewCreateSchema = z.object({
  attractionId: z.string().optional(),
  hotelId: z.string().optional(),
  stateId: z.string().optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(4).max(120),
  comment: z.string().trim().min(15).max(1200),
  visitDate: z.string().min(4).max(30),
  confirmedRealVisit: z.literal(true),
  ticketRefProvided: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to submit a verified traveler review." },
      { status: 401 }
    );
  }

  const parsed = ReviewCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "All fields including visit date and real-visit confirmation are required (comment min 15 chars).",
      },
      { status: 400 }
    );
  }

  const review = await prisma.review.create({
    data: {
      userId: user.id,
      attractionId: parsed.data.attractionId ?? null,
      hotelId: parsed.data.hotelId ?? null,
      stateId: parsed.data.stateId ?? null,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
      visitDate: parsed.data.visitDate,
      isVerifiedVisit: true,
      verificationMethod: parsed.data.ticketRefProvided
        ? "TICKET_REF_PROVIDED"
        : "USER_DECLARATION_CHECKED",
      status: "APPROVED",
    },
    include: { user: { select: { name: true, homeCity: true } } },
  });

  return NextResponse.json({ review }, { status: 201 });
}
