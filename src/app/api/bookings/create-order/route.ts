import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

const CreateOrderSchema = z.object({
  bookingType: z.enum(["HOTEL", "EXPERIENCE"]),
  itemTitle: z.string().min(2).max(160),
  hotelId: z.string().optional(),
  experienceId: z.string().optional(),
  checkInDate: z.string().optional(),
  checkOutDate: z.string().optional(),
  guestsCount: z.number().int().min(1).max(12).default(2),
  amountInr: z.number().int().min(100).max(500_000),
  guestName: z.string().min(2).max(80),
  guestEmail: z.string().email(),
  guestPhone: z.string().max(20).optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to proceed with a booking." },
      { status: 401 }
    );
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const publicKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || keyId;

  if (!keyId || !keySecret || !publicKey) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "Razorpay payment gateway is not configured yet. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and NEXT_PUBLIC_RAZORPAY_KEY_ID in .env (Test or Live keys from dashboard.razorpay.com).",
      },
      { status: 503 }
    );
  }

  try {
    const parsed = CreateOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid booking details." }, { status: 400 });
    }

    const d = parsed.data;
    const bookingReference = `TGI-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const providerMode = keyId.startsWith("rzp_live_") ? "LIVE" : "TEST";

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: d.amountInr * 100, // paise
        currency: "INR",
        receipt: bookingReference,
        notes: {
          bookingType: d.bookingType,
          itemTitle: d.itemTitle,
          userId: user.id,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errBody = await rzpRes.text();
      return NextResponse.json(
        { error: `Razorpay order creation failed: ${errBody.slice(0, 180)}` },
        { status: 502 }
      );
    }

    const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };

    const booking = await prisma.booking.create({
      data: {
        bookingReference,
        userId: user.id,
        bookingType: d.bookingType,
        itemTitle: d.itemTitle,
        hotelId: d.hotelId ?? null,
        experienceId: d.experienceId ?? null,
        checkInDate: d.checkInDate ?? null,
        checkOutDate: d.checkOutDate ?? null,
        guestsCount: d.guestsCount,
        amountInr: d.amountInr,
        razorpayOrderId: rzpOrder.id,
        providerMode,
        guestName: d.guestName,
        guestEmail: d.guestEmail,
        guestPhone: d.guestPhone ?? null,
      },
    });

    return NextResponse.json({
      configured: true,
      razorpayKeyId: publicKey,
      orderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
      booking,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to initiate booking payment order." },
      { status: 500 }
    );
  }
}
