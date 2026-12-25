import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAdmin, verifyPassword } from "@/authentication/auth";
import { maskEmailForAudit, recordAdminSecurityAudit } from "@/authentication/security";
import { prisma } from "@/database/prisma";
import { sendEmailOtp } from "@/integrations/notifications";

const RequestPasswordOtpSchema = z
  .object({
    currentPassword: z.string().min(1),
  })
  .strict();

export async function POST(req: NextRequest) {
  const { user, error } = await requireAdmin(req, {
    requireFreshMinutes: 15,
    rateLimitKey: "admin-password-otp",
    maxRequests: 6,
  });
  if (error || !user) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = RequestPasswordOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Current password is required." }, { status: 400 });
  }

  const adminRecord = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!adminRecord || !(await verifyPassword(parsed.data.currentPassword, adminRecord.passwordHash))) {
    await recordAdminSecurityAudit({
      adminUserId: user.id,
      action: "PASSWORD_CHANGE_FAILED",
      status: "FAILED",
      detail: "Current password verification failed while requesting password change OTP.",
      req,
    });
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  if (!adminRecord.email) {
    return NextResponse.json(
      { error: "Admin account must have a registered email to receive OTP." },
      { status: 400 }
    );
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const codeHash = await hashPassword(otp);

  const otpRow = await prisma.otpVerification.create({
    data: {
      target: adminRecord.email.toLowerCase(),
      channel: "EMAIL",
      purpose: "ADMIN_PASSWORD_CHANGE",
      codeHash,
      expiresAt: new Date(Date.now() + 10 * 60_000),
    },
  });

  const delivery = await sendEmailOtp(
    adminRecord.email,
    otp,
    "ADMIN_PASSWORD_CHANGE"
  );
  if (!delivery.sent) {
    await prisma.otpVerification.delete({ where: { id: otpRow.id } }).catch(() => {});
    return NextResponse.json(
      {
        error:
          delivery.error ||
          "Unable to send verification OTP to admin email. Check SMTP settings in .env.",
      },
      { status: delivery.missingConfig ? 503 : 502 }
    );
  }

  await recordAdminSecurityAudit({
    adminUserId: user.id,
    action: "PASSWORD_CHANGE_OTP_REQUEST",
    status: "SUCCESS",
    detail: `Password-change OTP sent to ${maskEmailForAudit(adminRecord.email)}.`,
    req,
  });

  return NextResponse.json({
    otpSent: true,
    target: maskEmailForAudit(adminRecord.email),
    message: `6-digit verification OTP sent to ${adminRecord.email}.`,
  });
}
