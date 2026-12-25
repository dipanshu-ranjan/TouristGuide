import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAdmin, verifyPassword } from "@/authentication/auth";
import { maskEmailForAudit, recordAdminSecurityAudit } from "@/authentication/security";
import { prisma } from "@/database/prisma";
import { sendEmailOtp } from "@/integrations/notifications";

const RequestEmailOtpSchema = z
  .object({
    currentPassword: z.string().min(1),
    newEmail: z.string().trim().email().toLowerCase().max(120),
  })
  .strict();

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin(req, {
    requireFreshMinutes: 15,
    rateLimitKey: "admin-email-otp",
    maxRequests: 6,
  });
  if (error || !user) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = RequestEmailOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Current password and a valid new email address are required." },
      { status: 400 }
    );
  }

  const { currentPassword, newEmail } = parsed.data;

  const adminRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!adminRecord || !(await verifyPassword(currentPassword, adminRecord.passwordHash))) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "EMAIL_CHANGE_FAILED",
      status: "FAILED",
      detail: "Current password verification failed while requesting email change OTP.",
      req,
    });
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  if (adminRecord.email?.toLowerCase() === newEmail) {
    return NextResponse.json(
      { error: "New email must be different from your current admin email." },
      { status: 400 }
    );
  }

  const duplicate = await prisma.user.findFirst({
    where: { email: newEmail },
    select: { id: true },
  });
  if (duplicate) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "EMAIL_CHANGE_FAILED",
      status: "FAILED",
      detail: `Rejected duplicate email attempt (${maskEmailForAudit(newEmail)}).`,
      req,
    });
    return NextResponse.json(
      { error: "That email address is already registered to another account." },
      { status: 409 }
    );
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const codeHash = await hashPassword(otp);

  const otpRow = await prisma.otpVerification.create({
    data: {
      target: newEmail,
      channel: "EMAIL",
      purpose: "ADMIN_EMAIL_CHANGE",
      codeHash,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    },
  });

  const delivery = await sendEmailOtp(newEmail, otp, "ADMIN_EMAIL_CHANGE");
  if (!delivery.sent) {
    await prisma.otpVerification.delete({ where: { id: otpRow.id } }).catch(() => {});
    return NextResponse.json(
      {
        error:
          delivery.error ||
          "Unable to deliver verification OTP to new email. Check SMTP settings in .env.",
      },
      { status: delivery.missingConfig ? 503 : 502 }
    );
  }

  await recordAdminSecurityAudit({
    adminUserId: user.id,
    action: "EMAIL_CHANGE_OTP_REQUEST",
    status: "SUCCESS",
    detail: `Verification OTP sent to new email (${maskEmailForAudit(newEmail)}).`,
    req,
  });

  return NextResponse.json({
    otpSent: true,
    target: newEmail,
    message: `6-digit verification OTP sent to ${newEmail}.`,
  });
}
