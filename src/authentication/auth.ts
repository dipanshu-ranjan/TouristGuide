import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/database/prisma";
import { checkRateLimit } from "@/integrations/cache-rate-limit";
import { extractClientIp, verifySameOrigin } from "./security";
import {
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./session-token";

export { signSessionToken, verifySessionToken, type SessionPayload };

const SESSION_COOKIE_NAME = "tgi_session";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        preferredLanguage: true,
        travelPreferences: true,
        homeCity: true,
        accountStatus: true,
        tokenVersion: true,
        lastLoginAt: true,
        loginCount: true,
        createdAt: true,
      },
    });
    if (!user || user.accountStatus === "SUSPENDED") {
      return null;
    }
    if ((payload.tokenVersion ?? 1) !== user.tokenVersion) {
      return null;
    }
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        preferredLanguage: user.preferredLanguage,
        travelPreferences: user.travelPreferences,
        homeCity: user.homeCity,
        accountStatus: user.accountStatus,
        lastLoginAt: user.lastLoginAt,
        loginCount: user.loginCount,
        createdAt: user.createdAt,
      },
      tokenVersion: user.tokenVersion,
      issuedAt: payload.iat ?? null,
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const session = await getCurrentSession();
  return session?.user ?? null;
}

export async function requireAdmin(
  req?: NextRequest,
  options?: { requireFreshMinutes?: number; rateLimitKey?: string; maxRequests?: number }
) {
  if (req) {
    const method = req.method.toUpperCase();
    if (["POST", "PATCH", "PUT", "DELETE"].includes(method) && !verifySameOrigin(req)) {
      return {
        user: null,
        issuedAt: null,
        error: NextResponse.json(
          { error: "Cross-origin admin request blocked." },
          { status: 403 }
        ),
      };
    }

    const ip = extractClientIp(req);
    const key = options?.rateLimitKey || "admin-api";
    const maxReqs = options?.maxRequests || 90;
    const rl = checkRateLimit(`${key}:${ip}`, maxReqs, 60_000);
    if (!rl.allowed) {
      return {
        user: null,
        issuedAt: null,
        error: NextResponse.json(
          { error: "Too many admin requests. Please wait before retrying." },
          { status: 429 }
        ),
      };
    }
  }

  const session = await getCurrentSession();
  if (!session?.user) {
    return {
      user: null,
      issuedAt: null,
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (session.user.role !== "ADMIN") {
    return {
      user: null,
      issuedAt: null,
      error: NextResponse.json({ error: "Admin access required" }, { status: 403 }),
    };
  }

  if (options?.requireFreshMinutes) {
    const nowSec = Math.floor(Date.now() / 1000);
    const maxAgeSec = options.requireFreshMinutes * 60;
    if (!session.issuedAt || nowSec - session.issuedAt > maxAgeSec) {
      return {
        user: null,
        issuedAt: session.issuedAt,
        error: NextResponse.json(
          {
            error: `Fresh login required within the last ${options.requireFreshMinutes} minutes before modifying admin credentials. Please sign in again.`,
            requiresReauth: true,
          },
          { status: 401 }
        ),
      };
    }
  }

  return { user: session.user, issuedAt: session.issuedAt, error: null };
}
