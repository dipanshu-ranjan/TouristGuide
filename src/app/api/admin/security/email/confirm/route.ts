import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  requireAdmin,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from "@/authentication/auth";
import { maskEmailForAudit, recordAdminSecurityAudit } from "@/authentication/security";
import { prisma } from "@/database/prisma";
import { sendAdminSecurityAlertEmail } from "@/integrations/notifications";

const ConfirmEmailChangeSchema = z
  .object({
    currentPassword: z.string().min(1),
    newEmail: z.string().trim().email().toLowerCase().max(120),
    otp: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit OTP."),
  })
  .strict();

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin(req, {
    requireFreshMinutes: 15,
    rateLimitKey: "admin-email-confirm",
    maxRequests: 10,
  });
  if (error || !user) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = ConfirmEmailChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Current password, valid new email, and 6-digit OTP are required." },
      { status: 400 }
    );
  }

  const { currentPassword, newEmail, otp } = parsed.data;

  const adminRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, email: true, role: true, passwordHash: true },
  });

  if (!adminRecord || !(await verifyPassword(currentPassword, adminRecord.passwordHash))) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "EMAIL_CHANGE_FAILED",
      status: "FAILED",
      detail: "Current password verification failed during email change confirmation.",
      req,
    });
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  const duplicate = await prisma.user.findFirst({
    where: { email: newEmail, NOT: { id: user.id } },
    select: { id: true },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: "That email address is already registered to another account." },
      { status: 409 }
    );
  }

  const otpRecord = await prisma.otpVerification.findFirst({
    where: {
      target: newEmail,
      channel: "EMAIL",
      purpose: "ADMIN_EMAIL_CHANGE",
      verifiedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "EMAIL_CHANGE_FAILED",
      status: "FAILED",
      detail: "Missing or expired email-change OTP.",
      req,
    });
    return NextResponse.json(
      { error: "OTP expired or not requested for this email address." },
      { status: 400 }
    );
  }

  if (otpRecord.attempts >= 5) {
    return NextResponse.json(
      { error: "Maximum OTP verification attempts exceeded. Request a new code." },
      { status: 429 }
    );
  }

  const otpValid = await verifyPassword(otp, otpRecord.codeHash);
  if (!otpValid) {
    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "EMAIL_CHANGE_FAILED",
      status: "FAILED",
      detail: "Invalid OTP entered during admin email change.",
      req,
    });
    return NextResponse.json({ error: "Incorrect OTP code." }, { status: 401 });
  }

  const oldEmail = adminRecord.email;

  const [, updatedAdmin] = await prisma.$transaction([
    prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { verifiedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: adminRecord.id },
      data: {
        email: newEmail,
        emailVerified: true,
        tokenVersion: { increment: 1 },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        tokenVersion: true,
      },
    }),
  ]);

  await recordAdminSecurityAudit({
    adminUserId: adminRecord.id,
    action: "EMAIL_CHANGED",
    status: "SUCCESS",
    detail: `Admin email updated from ${maskEmailForAudit(oldEmail)} to ${maskEmailForAudit(newEmail)}. Previous sessions revoked.`,
    req,
  });

  if (oldEmail) {
    await sendAdminSecurityAlertEmail({
      toEmail: oldEmail,
      subject: "Security Alert: Tourist Guide India Admin Email Changed",
      headline: "Admin Registered Email Address Changed",
      message: `Your Tourist Guide India Admin account email was changed from ${oldEmail} to ${newEmail}, and all previous sessions were signed out.`,
    });
  }

  const freshToken = await signSessionToken({
    userId: updatedAdmin.id,
    email: updatedAdmin.email || updatedAdmin.id,
    name: updatedAdmin.name,
    role: updatedAdmin.role,
    verified: updatedAdmin.emailVerified,
    tokenVersion: updatedAdmin.tokenVersion,
  });
  await setSessionCookie(freshToken);

  return NextResponse.json({
    updated: true,
    email: updatedAdmin.email,
    message:
      "Admin email updated and verified. Previous sessions were invalidated and your old email has been notified.",
  });
}
