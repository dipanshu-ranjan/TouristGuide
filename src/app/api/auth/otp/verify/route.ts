import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/integrations/cache-rate-limit";

const VerifyOtpSchema = z.object({
  channel: z.enum(["EMAIL", "SMS"]),
  target: z.string().trim().min(4).max(120),
  otp: z.string().trim().length(6),
  mode: z.enum(["VERIFY_ONLY", "SIGN_IN"]).default("VERIFY_ONLY"),
});

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s-()]/g, "");
  if (digits.startsWith("+")) return digits;
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  return `+${digits}`;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`otp-verify:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const parsed = VerifyOtpSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit OTP code." },
        { status: 400 }
      );
    }

    const { channel, otp, mode } = parsed.data;
    const target =
      channel === "EMAIL"
        ? parsed.data.target.toLowerCase()
        : normalizePhone(parsed.data.target);

    const record = await prisma.otpVerification.findFirst({
      where: {
        target,
        channel,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      return NextResponse.json(
        { error: "OTP expired or not requested. Please request a new code." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      return NextResponse.json(
        { error: "Maximum OTP attempts exceeded. Request a fresh code." },
        { status: 429 }
      );
    }

    const valid = await verifyPassword(otp, record.codeHash);
    if (!valid) {
      await prisma.otpVerification.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json({ error: "Incorrect OTP code." }, { status: 401 });
    }

    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { verifiedAt: new Date() },
    });

    const currentUser = await getCurrentUser();
    let user = currentUser
      ? await prisma.user.findUnique({ where: { id: currentUser.id } })
      : await prisma.user.findFirst({
          where: channel === "EMAIL" ? { email: target } : { phone: target },
        });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data:
          channel === "EMAIL"
            ? { emailVerified: true }
            : { phone: target, phoneVerified: true },
      });
    }

    if (mode === "SIGN_IN" && !user) {
      return NextResponse.json(
        { error: "No account found for this email/phone. Please sign up first." },
        { status: 404 }
      );
    }

    if (user && (mode === "SIGN_IN" || currentUser)) {
      const token = await signSessionToken({
        userId: user.id,
        email: user.email || user.phone || user.id,
        name: user.name,
        role: user.role,
        verified: Boolean(user.emailVerified || user.phoneVerified),
      });
      await setSessionCookie(token);
    }

    return NextResponse.json({
      verified: true,
      channel,
      target,
      user: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            emailVerified: user.emailVerified,
            phoneVerified: user.phoneVerified,
          }
        : null,
    });
  } catch {
    return NextResponse.json(
      { error: "OTP verification failed." },
      { status: 500 }
    );
  }
}
