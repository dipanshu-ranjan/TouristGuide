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

export async function getCurrentUser() {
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
        lastLoginAt: true,
        loginCount: true,
        createdAt: true,
      },
    });
    if (!user || user.accountStatus === "SUSPENDED") {
      return null;
    }
    return user;
  } catch {
    return null;
  }
}

export async function requireAdmin(req?: NextRequest) {
  if (req) {
    const method = req.method.toUpperCase();
    if (["POST", "PATCH", "PUT", "DELETE"].includes(method) && !verifySameOrigin(req)) {
      return {
        user: null,
        error: NextResponse.json(
          { error: "Cross-origin admin request blocked." },
          { status: 403 }
        ),
      };
    }

    const ip = extractClientIp(req);
    const rl = checkRateLimit(`admin-api:${ip}`, 90, 60_000);
    if (!rl.allowed) {
      return {
        user: null,
        error: NextResponse.json(
          { error: "Too many admin requests. Please slow down." },
          { status: 429 }
        ),
      };
    }
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (user.role !== "ADMIN") {
    return {
      user: null,
      error: NextResponse.json({ error: "Admin access required" }, { status: 403 }),
    };
  }

  return { user, error: null };
}
