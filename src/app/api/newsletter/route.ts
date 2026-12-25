import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/database/prisma";

const NewsletterSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  preferredRegion: z.string().max(60).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = NewsletterSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing) {
      return NextResponse.json({
        subscriber: existing,
        message: "You are already subscribed to verified travel advisories.",
      });
    }

    const subscriber = await prisma.newsletterSubscriber.create({
      data: {
        email: parsed.data.email,
        preferredRegion: parsed.data.preferredRegion ?? "All India",
      },
    });

    return NextResponse.json(
      {
        subscriber,
        message: "Subscribed successfully to Tourist Guide India advisories.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Subscription service temporarily unavailable." },
      { status: 500 }
    );
  }
}
