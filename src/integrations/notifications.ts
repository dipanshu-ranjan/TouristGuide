import nodemailer from "nodemailer";

export interface NotificationDeliveryResult {
  sent: boolean;
  provider: string;
  missingConfig?: boolean;
  error?: string;
}

export function getNotificationConfigStatus() {
  return {
    emailConfigured: Boolean(
      process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
    ),
    smsConfigured: Boolean(
      (process.env.TWILIO_ACCOUNT_SID?.trim() &&
        process.env.TWILIO_AUTH_TOKEN?.trim() &&
        process.env.TWILIO_FROM_NUMBER?.trim()) ||
        (process.env.MSG91_AUTH_KEY?.trim() && process.env.MSG91_TEMPLATE_ID?.trim())
    ),
    razorpayConfigured: Boolean(
      process.env.RAZORPAY_KEY_ID?.trim() &&
        process.env.RAZORPAY_KEY_SECRET?.trim() &&
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim()
    ),
  };
}

function getSmtpTransporter() {
  const user = process.env.SMTP_USER?.trim();
  const rawPass = process.env.SMTP_PASS?.trim();
  if (!user || !rawPass) return null;

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const pass = host.includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendEmailOtp(
  toEmail: string,
  otpCode: string,
  purpose: string
): Promise<NotificationDeliveryResult> {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return {
      sent: false,
      provider: "SMTP_NOT_CONFIGURED",
      missingConfig: true,
      error:
        "Email SMTP is not configured yet. Add SMTP_USER (e.g. Gmail) and SMTP_PASS (16-char Gmail App Password) in .env to deliver real OTP emails.",
    };
  }

  try {
    const from =
      process.env.SMTP_FROM?.trim() ||
      `Tourist Guide India <${process.env.SMTP_USER}>`;
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: `Your Tourist Guide India Verification Code: ${otpCode}`,
      text: `Your Tourist Guide India verification OTP (${purpose}) is ${otpCode}. It expires in 10 minutes. Do not share this code with anyone.`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;background:#faf7f0;color:#0a2017;">
          <h2 style="margin:0 0 8px;color:#153d2c;">Tourist Guide India</h2>
          <p style="font-size:14px;">Use the verification code below to verify your email (${purpose}):</p>
          <div style="font-size:30px;font-weight:800;letter-spacing:6px;padding:16px 20px;background:#153d2c;color:#e7ca7d;border-radius:12px;text-align:center;margin:16px 0;">
            ${otpCode}
          </div>
          <p style="font-size:12px;color:#365245;">This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
        </div>
      `,
    });
    return { sent: true, provider: "SMTP" };
  } catch (err) {
    return {
      sent: false,
      provider: "SMTP",
      error: err instanceof Error ? err.message : "SMTP delivery failed",
    };
  }
}

export async function sendBookingConfirmationEmail(params: {
  toEmail: string;
  guestName: string;
  bookingReference: string;
  itemTitle: string;
  amountInr: number;
  paymentId: string;
  providerMode: string;
}): Promise<NotificationDeliveryResult> {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return { sent: false, provider: "SMTP_NOT_CONFIGURED", missingConfig: true };
  }

  try {
    const from =
      process.env.SMTP_FROM?.trim() ||
      `Tourist Guide India <${process.env.SMTP_USER}>`;
    await transporter.sendMail({
      from,
      to: params.toEmail,
      subject: `Booking Receipt ${params.bookingReference} — ${params.itemTitle}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #d1d5db;border-radius:16px;background:#faf7f0;color:#0a2017;">
          <h2 style="color:#153d2c;margin-top:0;">Tourist Guide India — Booking Receipt</h2>
          <p>Namaste <strong>${params.guestName}</strong>,</p>
          <p>Your reservation payment has been verified (${params.providerMode} mode).</p>
          <table style="width:100%;font-size:13px;border-collapse:collapse;margin:14px 0;">
            <tr><td style="padding:6px 0;"><strong>Reference:</strong></td><td>${params.bookingReference}</td></tr>
            <tr><td style="padding:6px 0;"><strong>Item:</strong></td><td>${params.itemTitle}</td></tr>
            <tr><td style="padding:6px 0;"><strong>Amount Paid:</strong></td><td>INR ${params.amountInr.toLocaleString("en-IN")}</td></tr>
            <tr><td style="padding:6px 0;"><strong>Payment ID:</strong></td><td>${params.paymentId}</td></tr>
          </table>
          <p style="font-size:12px;color:#365245;">Manage your bookings anytime in your Tourist Guide India account.</p>
        </div>
      `,
    });
    return { sent: true, provider: "SMTP" };
  } catch (err) {
    return {
      sent: false,
      provider: "SMTP",
      error: err instanceof Error ? err.message : "Email failed",
    };
  }
}

export async function sendAdminSecurityAlertEmail(params: {
  toEmail: string;
  subject: string;
  headline: string;
  message: string;
}): Promise<NotificationDeliveryResult> {
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return { sent: false, provider: "SMTP_NOT_CONFIGURED", missingConfig: true };
  }

  try {
    const from =
      process.env.SMTP_FROM?.trim() ||
      `Tourist Guide India <${process.env.SMTP_USER}>`;
    await transporter.sendMail({
      from,
      to: params.toEmail,
      subject: params.subject,
      text: `${params.headline}\n\n${params.message}\n\nTimestamp: ${new Date().toISOString()}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #d1d5db;border-radius:16px;background:#faf7f0;color:#0a2017;">
          <h2 style="color:#153d2c;margin-top:0;">${params.headline}</h2>
          <p style="font-size:14px;line-height:1.6;">${params.message}</p>
          <p style="font-size:12px;color:#365245;">Time (UTC): ${new Date().toISOString()}</p>
          <p style="font-size:12px;color:#991b1b;">If you did not perform this change, rotate your credentials and check Admin Security logs immediately.</p>
        </div>
      `,
    });
    return { sent: true, provider: "SMTP" };
  } catch (err) {
    return {
      sent: false,
      provider: "SMTP",
      error: err instanceof Error ? err.message : "Security alert email failed",
    };
  }
}

export async function sendSmsOtp(
  toPhone: string,
  otpCode: string
): Promise<NotificationDeliveryResult> {
  // 1. Twilio SMS
  const twSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const twToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const twFrom = process.env.TWILIO_FROM_NUMBER?.trim();

  if (twSid && twToken && twFrom) {
    try {
      const body = new URLSearchParams({
        To: toPhone,
        From: twFrom,
        Body: `Your Tourist Guide India OTP is ${otpCode}. Valid for 10 minutes.`,
      });
      const auth = Buffer.from(`${twSid}:${twToken}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twSid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        }
      );
      if (!res.ok) {
        const errText = await res.text();
        return { sent: false, provider: "TWILIO", error: errText.slice(0, 200) };
      }
      return { sent: true, provider: "TWILIO" };
    } catch (err) {
      return {
        sent: false,
        provider: "TWILIO",
        error: err instanceof Error ? err.message : "Twilio SMS failed",
      };
    }
  }

  // 2. MSG91 India DLT OTP API
  const msgKey = process.env.MSG91_AUTH_KEY?.trim();
  const msgTpl = process.env.MSG91_TEMPLATE_ID?.trim();
  if (msgKey && msgTpl) {
    try {
      const cleanPhone = toPhone.replace(/^\+/, "");
      const res = await fetch(
        `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(
          msgTpl
        )}&mobile=${encodeURIComponent(cleanPhone)}&otp=${encodeURIComponent(otpCode)}`,
        {
          method: "POST",
          headers: { authkey: msgKey, "Content-Type": "application/json" },
        }
      );
      if (!res.ok) {
        return { sent: false, provider: "MSG91", error: `MSG91 HTTP ${res.status}` };
      }
      return { sent: true, provider: "MSG91" };
    } catch (err) {
      return {
        sent: false,
        provider: "MSG91",
        error: err instanceof Error ? err.message : "MSG91 SMS failed",
      };
    }
  }

  return {
    sent: false,
    provider: "SMS_NOT_CONFIGURED",
    missingConfig: true,
    error:
      "SMS OTP provider is not configured yet. Add TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER or MSG91_AUTH_KEY/MSG91_TEMPLATE_ID in .env.",
  };
}
