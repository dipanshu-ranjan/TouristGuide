import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/integrations/cache-rate-limit";
import { sendEmailOtp, sendSmsOtp } from "@/lib/integrations/notifications";

const SendOtpSchema = z.object({
  channel: z.enum(["EMAIL", "SMS"]),
  target: z.string().trim().min(4).max(120),
  purpose: z.enum(["REGISTER", "LOGIN", "VERIFY"]).default("VERIFY"),
});

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s-()]/g, "");
  if (digits.startsWith("+")) return digits;
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  return `+${digits}`;
}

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
    const target =
      channel === "EMAIL"
        ? parsed.data.target.toLowerCase()
        : normalizePhone(parsed.data.target);

    if (channel === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      return NextResponse.json({ error: "Invalid email format." }, { status: 400 });
    }
    if (channel === "SMS" && !/^\+\d{10,15}$/.test(target)) {
      return NextResponse.json(
        { error: "Enter a valid mobile number (e.g., 9876543210 or +919876543210)." },
        { status: 400 }
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const codeHash = await hashPassword(otp);
    const expiresAt = new Date(Date.now() + 10 * 60_000);

    await prisma.otpVerification.create({
      data: {
        target,
        channel,
        purpose,
        codeHash,
        expiresAt,
      },
    });

    const delivery =
      channel === "EMAIL"
        ? await sendEmailOtp(target, otp, purpose)
        : await sendSmsOtp(target, otp);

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
      message:
        channel === "EMAIL"
          ? `6-digit verification code sent to ${target}.`
          : `6-digit OTP SMS sent to ${target}.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send verification code right now." },
      { status: 500 }
    );
  }
}
