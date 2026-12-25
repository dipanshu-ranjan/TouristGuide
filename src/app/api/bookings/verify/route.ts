import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";
import { sendBookingConfirmationEmail } from "@/integrations/notifications";

const VerifyPaymentSchema = z.object({
  bookingId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return NextResponse.json({ error: "Razorpay secret not configured" }, { status: 503 });
  }

  const parsed = VerifyPaymentSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment verification payload" }, { status: 400 });
  }

  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    await prisma.booking.updateMany({
      where: { id: bookingId, userId: user.id },
      data: { paymentStatus: "FAILED" },
    });
    return NextResponse.json(
      { error: "Invalid payment signature. Payment rejected." },
      { status: 400 }
    );
  }

  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      razorpayPaymentId: razorpay_payment_id,
      paymentStatus: "PAID",
      bookingStatus: "CONFIRMED",
    },
  });

  const receiptResult = await sendBookingConfirmationEmail({
    toEmail: booking.guestEmail,
    guestName: booking.guestName,
    bookingReference: booking.bookingReference,
    itemTitle: booking.itemTitle,
    amountInr: booking.amountInr,
    paymentId: razorpay_payment_id,
    providerMode: booking.providerMode,
  });

  return NextResponse.json({
    verified: true,
    booking,
    emailReceiptSent: receiptResult.sent,
  });
}
