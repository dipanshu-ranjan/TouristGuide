import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie, signSessionToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/integrations/cache-rate-limit";
import { sendEmailOtp } from "@/lib/integrations/notifications";

const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  password: z.string().min(8).max(100),
  homeCity: z.string().trim().max(80).optional(),
});

function normalizePhone(raw?: string): string | null {
  if (!raw || !raw.trim()) return null;
  const digits = raw.trim().replace(/[\s-()]/g, "");
  if (digits.startsWith("+")) return digits;
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  return `+${digits}`;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input. Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhone(parsed.data.phone);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: parsed.data.email },
          ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
        ],
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: normalizedPhone,
        passwordHash,
        role: "USER",
        homeCity: parsed.data.homeCity || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        preferredLanguage: true,
        homeCity: true,
      },
    });

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      verified: false,
    });
    await setSessionCookie(token);

    // Send real email verification OTP if SMTP is configured
    const otp = String(crypto.randomInt(100000, 999999));
    const codeHash = await hashPassword(otp);
    await prisma.otpVerification.create({
      data: {
        target: user.email,
        channel: "EMAIL",
        purpose: "REGISTER",
        codeHash,
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });
    const emailDelivery = await sendEmailOtp(user.email, otp, "REGISTER");

    return NextResponse.json(
      {
        user,
        emailVerificationSent: emailDelivery.sent,
        emailVerificationNote: emailDelivery.sent
          ? `Verification OTP sent to ${user.email}.`
          : emailDelivery.error,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
