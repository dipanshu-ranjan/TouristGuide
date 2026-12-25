import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  clearSessionCookie,
  hashPassword,
  requireAdmin,
  verifyPassword,
} from "@/authentication/auth";
import { recordAdminSecurityAudit } from "@/authentication/security";
import { prisma } from "@/database/prisma";
import { sendAdminSecurityAlertEmail } from "@/integrations/notifications";

const ConfirmPasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters long.")
      .max(120),
    otp: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit OTP."),
  })
  .strict();

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin(req, {
    requireFreshMinutes: 15,
    rateLimitKey: "admin-password-confirm",
    maxRequests: 10,
  });
  if (error || !user) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = ConfirmPasswordChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Current password, strong 10+ char new password, and 6-digit OTP are required.",
      },
      { status: 400 }
    );
  }

  const { currentPassword, newPassword, otp } = parsed.data;

  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: "New password must be different from your current password." },
      { status: 400 }
    );
  }

  const adminRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!adminRecord || !(await verifyPassword(currentPassword, adminRecord.passwordHash))) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "PASSWORD_CHANGE_FAILED",
      status: "FAILED",
      detail: "Current password verification failed during password change confirmation.",
      req,
    });
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  if (!adminRecord.email) {
    return NextResponse.json(
      { error: "Admin account has no registered email for OTP verification." },
      { status: 400 }
    );
  }

  const otpRecord = await prisma.otpVerification.findFirst({
    where: {
      target: adminRecord.email.toLowerCase(),
      channel: "EMAIL",
      purpose: "ADMIN_PASSWORD_CHANGE",
      verifiedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "PASSWORD_CHANGE_FAILED",
      status: "FAILED",
      detail: "Missing or expired password-change OTP.",
      req,
    });
    return NextResponse.json(
      { error: "OTP expired or not requested. Please request a new code." },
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
      action: "PASSWORD_CHANGE_FAILED",
      status: "FAILED",
      detail: "Invalid OTP entered during admin password change.",
      req,
    });
    return NextResponse.json({ error: "Incorrect OTP code." }, { status: 401 });
  }

  const newHash = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { verifiedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: adminRecord.id },
      data: {
        passwordHash: newHash,
        tokenVersion: { increment: 1 },
      },
    }),
  ]);

  await recordAdminSecurityAudit({
    adminUserId: adminRecord.id,
    action: "PASSWORD_CHANGED",
    status: "SUCCESS",
    detail: "Admin password updated with bcryptjs hash. All active JWT sessions invalidated.",
    req,
  });

  await clearSessionCookie();

  await sendAdminSecurityAlertEmail({
    toEmail: adminRecord.email,
    subject: "Security Alert: Tourist Guide India Admin Password Changed",
    headline: "Admin Account Password Changed",
    message:
      "Your Tourist Guide India Admin account password was successfully changed. All existing login sessions have been revoked—please sign in with your new password.",
  });

  return NextResponse.json({
    updated: true,
    sessionsInvalidated: true,
    message:
      "Admin password updated and all existing sessions have been signed out. Please sign in with your new password.",
  });
}
