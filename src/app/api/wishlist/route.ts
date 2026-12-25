import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await prisma.wishlist.findMany({
    where: { userId: user.id },
    include: {
      attraction: { include: { state: { select: { slug: true, name: true } } } },
      hotel: { include: { state: { select: { slug: true, name: true } } } },
      experience: { include: { state: { select: { slug: true, name: true } } } },
      state: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

const WishlistCreateSchema = z.object({
  itemType: z.enum(["ATTRACTION", "HOTEL", "EXPERIENCE", "STATE"]),
  targetId: z.string().min(1),
  notes: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to save items to your wishlist." },
      { status: 401 }
    );
  }

  const parsed = WishlistCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid wishlist item" }, { status: 400 });
  }

  const { itemType, targetId, notes } = parsed.data;
  const whereMatch =
    itemType === "ATTRACTION"
      ? { userId: user.id, itemType, attractionId: targetId }
      : itemType === "HOTEL"
      ? { userId: user.id, itemType, hotelId: targetId }
      : itemType === "EXPERIENCE"
      ? { userId: user.id, itemType, experienceId: targetId }
      : { userId: user.id, itemType, stateId: targetId };

  const existing = await prisma.wishlist.findFirst({ where: whereMatch });
  if (existing) {
    return NextResponse.json({ item: existing, alreadySaved: true });
  }

  const created = await prisma.wishlist.create({
    data: {
      userId: user.id,
      itemType,
      attractionId: itemType === "ATTRACTION" ? targetId : null,
      hotelId: itemType === "HOTEL" ? targetId : null,
      experienceId: itemType === "EXPERIENCE" ? targetId : null,
      stateId: itemType === "STATE" ? targetId : null,
      notes: notes ?? null,
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const targetId = searchParams.get("targetId");

  if (id) {
    await prisma.wishlist.deleteMany({
      where: { id, userId: user.id },
    });
    return NextResponse.json({ deleted: true });
  }

  if (targetId) {
    await prisma.wishlist.deleteMany({
      where: {
        userId: user.id,
        OR: [
          { attractionId: targetId },
          { hotelId: targetId },
          { experienceId: targetId },
          { stateId: targetId },
        ],
      },
    });
    return NextResponse.json({ deleted: true });
  }

  return NextResponse.json({ error: "Missing id or targetId" }, { status: 400 });
}
