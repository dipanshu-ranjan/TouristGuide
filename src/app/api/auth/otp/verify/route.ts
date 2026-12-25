import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/database/prisma";
import {
  getCurrentUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/authentication/auth";
import { checkRateLimit } from "@/integrations/cache-rate-limit";
import { recordLoginAttempt, verifySameOrigin } from "@/authentication/security";

const VerifyOtpSchema = z.object({
  channel: z.enum(["EMAIL", "SMS"]).default("EMAIL"),
  target: z.string().trim().min(4).max(120),
  otp: z.string().trim().length(6),
  mode: z.enum(["VERIFY_ONLY", "SIGN_IN"]).default("VERIFY_ONLY"),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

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
    if (channel !== "EMAIL") {
      return NextResponse.json(
        { error: "Phone/SMS OTP is disabled. Please verify using Email OTP only." },
        { status: 400 }
      );
    }

    const target = parsed.data.target.toLowerCase();

    const record = await prisma.otpVerification.findFirst({
      where: {
        target,
        channel: "EMAIL",
        verifiedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      if (mode === "SIGN_IN") {
        const existingUser = await prisma.user.findFirst({
          where: { email: target },
          select: { id: true },
        });
        await recordLoginAttempt({
          userId: existingUser?.id || null,
          attemptedEmail: target,
          method: "EMAIL_OTP",
          status: "FAILED",
          failureReason: "OTP_EXPIRED_OR_MISSING",
          req,
        });
      }
      return NextResponse.json(
        { error: "OTP expired or not requested. Please request a new code." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      if (mode === "SIGN_IN") {
        const existingUser = await prisma.user.findFirst({
          where: { email: target },
          select: { id: true },
        });
        await recordLoginAttempt({
          userId: existingUser?.id || null,
          attemptedEmail: target,
          method: "EMAIL_OTP",
          status: "FAILED",
          failureReason: "MAX_OTP_ATTEMPTS",
          req,
        });
      }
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
      if (mode === "SIGN_IN") {
        const existingUser = await prisma.user.findFirst({
          where: { email: target },
          select: { id: true },
        });
        await recordLoginAttempt({
          userId: existingUser?.id || null,
          attemptedEmail: target,
          method: "EMAIL_OTP",
          status: "FAILED",
          failureReason: "INVALID_OTP",
          req,
        });
      }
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
          where: { email: target },
        });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      });
    }

    if (mode === "SIGN_IN" && !user) {
      await recordLoginAttempt({
        userId: null,
        attemptedEmail: target,
        method: "EMAIL_OTP",
        status: "FAILED",
        failureReason: "ACCOUNT_NOT_FOUND",
        req,
      });
      return NextResponse.json(
        { error: "No account found for this email. Please sign up first." },
        { status: 404 }
      );
    }

    if (user && user.accountStatus === "SUSPENDED") {
      await recordLoginAttempt({
        userId: user.id,
        attemptedEmail: target,
        method: "EMAIL_OTP",
        status: "FAILED",
        failureReason: "ACCOUNT_SUSPENDED",
        req,
      });
      return NextResponse.json(
        { error: "This account has been suspended by an administrator." },
        { status: 403 }
      );
    }

    if (user && mode === "SIGN_IN") {
      await recordLoginAttempt({
        userId: user.id,
        attemptedEmail: user.email || target,
        method: "EMAIL_OTP",
        status: "SUCCESS",
        req,
      });
    }

    if (user && (mode === "SIGN_IN" || currentUser)) {
      const token = await signSessionToken({
        userId: user.id,
        email: user.email || user.phone || user.id,
        name: user.name,
        role: user.role,
        verified: Boolean(user.emailVerified || user.phoneVerified),
        tokenVersion: user.tokenVersion,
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
