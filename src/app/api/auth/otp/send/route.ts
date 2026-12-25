import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/database/prisma";
import { hashPassword } from "@/authentication/auth";
import { checkRateLimit } from "@/integrations/cache-rate-limit";
import { sendEmailOtp } from "@/integrations/notifications";

const SendOtpSchema = z.object({
  channel: z.enum(["EMAIL", "SMS"]).default("EMAIL"),
  target: z.string().trim().min(4).max(120),
  purpose: z.enum(["REGISTER", "LOGIN", "VERIFY"]).default("VERIFY"),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`otp-send:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a minute before retrying." },
      { status: 429 }
    );
  }

  try {
    const parsed = SendOtpSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address or mobile number." },
        { status: 400 }
      );
    }

    const { channel, purpose } = parsed.data;
    if (channel !== "EMAIL") {
      return NextResponse.json(
        { error: "Phone/SMS OTP is disabled. Verification OTP is sent via Email only." },
        { status: 400 }
      );
    }

    const target = parsed.data.target.toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      return NextResponse.json({ error: "Invalid email format." }, { status: 400 });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const codeHash = await hashPassword(otp);
    const expiresAt = new Date(Date.now() + 10 * 60_000);

    await prisma.otpVerification.create({
      data: {
        target,
        channel: "EMAIL",
        purpose,
        codeHash,
        expiresAt,
      },
    });

    const delivery = await sendEmailOtp(target, otp, purpose);

    if (!delivery.sent) {
      return NextResponse.json(
        {
          delivered: false,
          missingConfig: Boolean(delivery.missingConfig),
          provider: delivery.provider,
          error:
            delivery.error ||
            "Real verification provider is not configured in .env.",
        },
        { status: delivery.missingConfig ? 503 : 502 }
      );
    }

    return NextResponse.json({
      delivered: true,
      provider: delivery.provider,
      target,
      message: `6-digit verification code sent to ${target}.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send verification code right now." },
      { status: 500 }
    );
  }
}
