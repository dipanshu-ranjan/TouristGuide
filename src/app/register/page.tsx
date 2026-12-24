"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, KeyRound, Mail, Smartphone } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Step 2: OTP Verification after registration
  const [registered, setRegistered] = useState(false);
  const [otpNote, setOtpNote] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpChannel, setOtpChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [verifyMsg, setVerifyMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, homeCity }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
      } else {
        await refreshUser();
        setRegistered(true);
        setOtpNote(data.emailVerificationNote || "");
      }
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (channel: "EMAIL" | "SMS") => {
    setOtpChannel(channel);
    setVerifyMsg("");
    const target = channel === "EMAIL" ? email : phone;
    if (!target.trim()) {
      setVerifyMsg(`Please enter a ${channel === "EMAIL" ? "valid email" : "mobile number"} first.`);
      return;
    }
    const res = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, target, purpose: "VERIFY" }),
    });
    const data = await res.json();
    setVerifyMsg(data.message || data.error || "OTP request completed.");
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyMsg("");
    const target = otpChannel === "EMAIL" ? email : phone;
    const res = await fetch("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: otpChannel, target, otp: otpCode, mode: "VERIFY_ONLY" }),
    });
    const data = await res.json();
    if (res.ok && data.verified) {
      await refreshUser();
      router.push("/account");
    } else {
      setVerifyMsg(data.error || "Verification failed.");
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-3xl bg-white dark:bg-forest-900 border border-forest-900/10 p-8 shadow-luxury space-y-6">
        {!registered ? (
          <>
            <div className="text-center">
              <h1 className="font-serif text-3xl font-bold">Create Traveler Account</h1>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
                Register with email & optional mobile number for OTP verification and real
                bookings.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Mobile Number (for SMS OTP, e.g., +919876543210)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91..."
                  className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Home City (Optional)</label>
                <input
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  placeholder="e.g., Bengaluru, Mumbai, Patna"
                  className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>

              {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            <p className="text-center text-xs text-forest-700 dark:text-cream-300">
              Already registered?{" "}
              <Link
                href="/login"
                className="font-bold underline text-forest-800 dark:text-gold-300"
              >
                Sign in
              </Link>
            </p>
          </>
        ) : (
          <div className="space-y-4">
            <div className="text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto mb-2" />
              <h1 className="font-serif text-2xl font-bold">Verify Your Contact</h1>
              <p className="text-xs opacity-80 mt-1">
                Account created for <strong>{email}</strong>
              </p>
            </div>

            {otpNote && (
              <div className="p-3 rounded-xl bg-sand-100 dark:bg-forest-800 text-xs flex items-start gap-2">
                <Info className="h-4 w-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{otpNote}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => sendOtp("EMAIL")}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-forest-700 text-white font-semibold"
              >
                <Mail className="h-3.5 w-3.5" /> Send Email OTP
              </button>
              <button
                type="button"
                onClick={() => sendOtp("SMS")}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-sand-200 dark:bg-forest-800 font-semibold"
              >
                <Smartphone className="h-3.5 w-3.5" /> Send Mobile OTP
              </button>
            </div>

            <form onSubmit={verifyOtp} className="space-y-3 text-xs">
              <div className="relative">
                <KeyRound className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 tracking-widest font-bold"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gold-500 text-forest-950 font-bold"
              >
                Verify {otpChannel === "EMAIL" ? "Email" : "Mobile"} OTP
              </button>
            </form>

            {verifyMsg && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{verifyMsg}</p>
            )}

            <button
              type="button"
              onClick={() => router.push("/account")}
              className="w-full py-2 text-xs font-semibold underline opacity-80"
            >
              Skip for now & go to My Account →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
