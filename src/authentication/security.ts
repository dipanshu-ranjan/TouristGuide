import { NextRequest } from "next/server";
import { prisma } from "@/database/prisma";

export function extractClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const host = req.headers.get("host");
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  const allowedHosts = new Set<string>();
  if (host) allowedHosts.add(host.toLowerCase());
  if (configuredUrl) {
    try {
      allowedHosts.add(new URL(configuredUrl).host.toLowerCase());
    } catch {
      // Ignore malformed env URL
    }
  }

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (!allowedHosts.has(originHost)) return false;
    } catch {
      return false;
    }
  }

  if (!origin && referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      if (!allowedHosts.has(refererHost)) return false;
    } catch {
      return false;
    }
  }

  return true;
}

export async function recordLoginAttempt(params: {
  userId?: string | null;
  attemptedEmail?: string | null;
  method: "PASSWORD" | "EMAIL_OTP";
  status: "SUCCESS" | "FAILED";
  failureReason?: string | null;
  req: NextRequest;
}) {
  const ipAddress = extractClientIp(params.req);
  const userAgent = params.req.headers.get("user-agent")?.slice(0, 200) || null;
  const safeIdentifier = params.attemptedEmail
    ? params.attemptedEmail.trim().toLowerCase().slice(0, 120)
    : null;

  if (params.status === "SUCCESS" && params.userId) {
    const now = new Date();
    await prisma.$transaction([
      prisma.loginHistory.create({
        data: {
          userId: params.userId,
          attemptedEmail: safeIdentifier,
          method: params.method,
          status: "SUCCESS",
          failureReason: null,
          ipAddress,
          userAgent,
        },
      }),
      prisma.user.update({
        where: { id: params.userId },
        data: {
          lastLoginAt: now,
          loginCount: { increment: 1 },
        },
      }),
    ]);
    return;
  }

  await prisma.loginHistory.create({
    data: {
      userId: params.userId || null,
      attemptedEmail: safeIdentifier,
      method: params.method,
      status: "FAILED",
      failureReason: params.failureReason || "AUTHENTICATION_FAILED",
      ipAddress,
      userAgent,
    },
  });
}

export function maskEmailForAudit(email?: string | null): string {
  if (!email || !email.includes("@")) return "unknown";
  const [local, domain] = email.split("@");
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export async function recordAdminSecurityAudit(params: {
  adminUserId: string;
  action:
    | "EMAIL_CHANGE_OTP_REQUEST"
    | "EMAIL_CHANGED"
    | "EMAIL_CHANGE_FAILED"
    | "PASSWORD_CHANGE_OTP_REQUEST"
    | "PASSWORD_CHANGED"
    | "PASSWORD_CHANGE_FAILED"
    | "SESSIONS_REVOKED";
  status: "SUCCESS" | "FAILED";
  detail: string;
  req: NextRequest;
}) {
  await prisma.adminSecurityAuditLog.create({
    data: {
      adminUserId: params.adminUserId,
      action: params.action,
      status: params.status,
      detail: params.detail.slice(0, 240),
      ipAddress: extractClientIp(params.req),
      userAgent: params.req.headers.get("user-agent")?.slice(0, 200) || null,
    },
  });
}
