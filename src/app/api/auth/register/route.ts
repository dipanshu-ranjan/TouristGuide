import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/database/prisma";
import { hashPassword, setSessionCookie, signSessionToken } from "@/authentication/auth";
import { checkRateLimit } from "@/integrations/cache-rate-limit";
import { sendEmailOtp } from "@/integrations/notifications";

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
        { error: "Invalid input. Name, valid email, and 8+ character password are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(parsed.data.phone);

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
        ],
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists. Please Sign In." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: normalizedEmail,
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
      email: user.email || user.phone || user.id,
      name: user.name,
      role: user.role,
      verified: false,
      tokenVersion: 1,
    });
    await setSessionCookie(token);

    const target = normalizedEmail;
    const otp = String(crypto.randomInt(100000, 999999));
    const codeHash = await hashPassword(otp);

    await prisma.otpVerification.create({
      data: {
        target,
        channel: "EMAIL",
        purpose: "REGISTER",
        codeHash,
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });

    const delivery = await sendEmailOtp(target, otp, "REGISTER");

    return NextResponse.json(
      {
        user,
        verificationChannel: "EMAIL",
        target,
        otpSent: delivery.sent,
        verificationNote: delivery.sent
          ? `6-digit Email OTP sent to ${target}.`
          : delivery.error,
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
