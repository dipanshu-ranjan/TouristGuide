import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, setSessionCookie, signSessionToken } from "@/authentication/auth";
import { recordAdminSecurityAudit } from "@/authentication/security";
import { prisma } from "@/database/prisma";

export async function GET(req: NextRequest) {
  const { user, issuedAt, error } = await requireAdmin(req, {
    rateLimitKey: "admin-security-audit",
    maxRequests: 40,
  });
  if (error || !user) return error;

  const nowSec = Math.floor(Date.now() / 1000);
  const sessionIsFresh = Boolean(issuedAt && nowSec - issuedAt <= 15 * 60);

  const logs = await prisma.adminSecurityAuditLog.findMany({
    where: { adminUserId: user.id },
    orderBy: { createdAt: "desc" },
    take: 25,
    select: {
      id: true,
      action: true,
      status: true,
      detail: true,
      ipAddress: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    admin: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
    },
    sessionIssuedAt: issuedAt ? new Date(issuedAt * 1000).toISOString() : null,
    sessionMaxFreshMinutes: 15,
    sessionIsFresh,
    logs,
  });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin(req, {
    requireFreshMinutes: 15,
    rateLimitKey: "admin-revoke-sessions",
    maxRequests: 10,
  });
  if (error || !user) return error;

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { tokenVersion: { increment: 1 } },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      emailVerified: true,
      tokenVersion: true,
    },
  });

  await recordAdminSecurityAudit({
    adminUserId: user.id,
    action: "SESSIONS_REVOKED",
    status: "SUCCESS",
    detail: "All previous admin JWT sessions invalidated via tokenVersion increment.",
    req,
  });

  const freshToken = await signSessionToken({
    userId: updated.id,
    email: updated.email || updated.id,
    name: updated.name,
    role: updated.role,
    verified: updated.emailVerified,
    tokenVersion: updated.tokenVersion,
  });
  await setSessionCookie(freshToken);

  return NextResponse.json({
    revokedPreviousSessions: true,
    message: "All other active admin sessions have been signed out.",
  });
}
