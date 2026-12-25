import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/database/prisma";
import { setSessionCookie, signSessionToken, verifyPassword } from "@/authentication/auth";
import { extractClientIp, recordLoginAttempt, verifySameOrigin } from "@/authentication/security";
import { checkRateLimit } from "@/integrations/cache-rate-limit";

const LoginSchema = z.object({
  identifier: z.string().trim().min(3).max(120).optional(),
  email: z.string().trim().min(3).max(120).optional(),
  password: z.string().min(1),
});

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s-()]/g, "");
  if (digits.startsWith("+")) return digits;
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  return `+${digits}`;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = extractClientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    const rawId = (parsed.success ? parsed.data.identifier || parsed.data.email : "")?.trim();

    if (!parsed.success || !rawId) {
      return NextResponse.json(
        { error: "Please enter a valid email or mobile number and password." },
        { status: 400 }
      );
    }

    const isEmail = rawId.includes("@");
    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: rawId.toLowerCase() }
        : { phone: normalizePhone(rawId) },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      await recordLoginAttempt({
        userId: user?.id || null,
        attemptedEmail: rawId,
        method: "PASSWORD",
        status: "FAILED",
        failureReason: user ? "INVALID_PASSWORD" : "ACCOUNT_NOT_FOUND",
        req,
      });
      return NextResponse.json(
        { error: "Invalid email/mobile number or password." },
        { status: 401 }
      );
    }

    if (user.accountStatus === "SUSPENDED") {
      await recordLoginAttempt({
        userId: user.id,
        attemptedEmail: user.email || rawId,
        method: "PASSWORD",
        status: "FAILED",
        failureReason: "ACCOUNT_SUSPENDED",
        req,
      });
      return NextResponse.json(
        { error: "This account has been suspended by an administrator." },
        { status: 403 }
      );
    }

    await recordLoginAttempt({
      userId: user.id,
      attemptedEmail: user.email || user.phone || rawId,
      method: "PASSWORD",
      status: "SUCCESS",
      req,
    });

    const token = await signSessionToken({
      userId: user.id,
      email: user.email || user.phone || user.id,
      name: user.name,
      role: user.role,
      verified: Boolean(user.emailVerified || user.phoneVerified),
      tokenVersion: user.tokenVersion,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        preferredLanguage: user.preferredLanguage,
        homeCity: user.homeCity,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Authentication failed." },
      { status: 500 }
    );
  }
}
