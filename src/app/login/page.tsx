"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, Mail, Smartphone } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useApp();
  const [authMode, setAuthMode] = useState<"PASSWORD" | "OTP">("PASSWORD");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // OTP Login state
  const [otpChannel, setOtpChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [otpTarget, setOtpTarget] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSentMsg, setOtpSentMsg] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const getNextUrl = (role?: string) => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next && next.startsWith("/")) return next;
    return role === "ADMIN" ? "/admin" : "/";
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
      } else {
        await refreshUser();
        router.push(getNextUrl(data.user.role));
        router.refresh();
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const requestLoginOtp = async () => {
    setError("");
    setOtpSentMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: otpChannel, target: otpTarget, purpose: "LOGIN" }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Unable to send OTP.");
      else setOtpSentMsg(data.message || "OTP sent!");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: otpChannel,
          target: otpTarget,
          otp: otpCode,
          mode: "SIGN_IN",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP verification failed.");
      } else {
        await refreshUser();
        router.push(getNextUrl(data.user?.role));
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-3xl bg-white dark:bg-forest-900 border border-forest-900/10 p-8 shadow-luxury space-y-6">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold">Welcome Back</h1>
          <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
            Sign in with your password or Email/Mobile OTP.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-sand-100 dark:bg-forest-950 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setAuthMode("PASSWORD");
              setError("");
            }}
            className={`py-2 rounded-lg transition-colors ${
              authMode === "PASSWORD" ? "bg-forest-700 text-white" : ""
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("OTP");
              setError("");
            }}
            className={`py-2 rounded-lg transition-colors ${
              authMode === "OTP" ? "bg-forest-700 text-white" : ""
            }`}
          >
            Email / SMS OTP
          </button>
        </div>

        {authMode === "PASSWORD" ? (
          <form onSubmit={handlePasswordLogin} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Email or Mobile Number
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com or +919876543210"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpLogin} className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setOtpChannel("EMAIL")}
                className={`py-2 rounded-xl border font-semibold inline-flex items-center justify-center gap-1 ${
                  otpChannel === "EMAIL" ? "bg-gold-500 text-forest-950 border-gold-500" : ""
                }`}
              >
                <Mail className="h-3.5 w-3.5" /> Email OTP
              </button>
              <button
                type="button"
                onClick={() => setOtpChannel("SMS")}
                className={`py-2 rounded-xl border font-semibold inline-flex items-center justify-center gap-1 ${
                  otpChannel === "SMS" ? "bg-gold-500 text-forest-950 border-gold-500" : ""
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Mobile OTP
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type={otpChannel === "EMAIL" ? "email" : "tel"}
                required
                value={otpTarget}
                onChange={(e) => setOtpTarget(e.target.value)}
                placeholder={
                  otpChannel === "EMAIL" ? "you@example.com" : "+919876543210"
                }
                className="flex-1 px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 text-xs"
              />
              <button
                type="button"
                onClick={requestLoginOtp}
                disabled={loading || !otpTarget.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-forest-700 text-white text-xs font-bold shrink-0"
              >
                Send OTP
              </button>
            </div>

            {otpSentMsg && <p className="text-xs text-emerald-700 font-semibold">{otpSentMsg}</p>}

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

            {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold"
            >
              {loading ? "Verifying..." : "Verify OTP & Sign In"}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-forest-700 dark:text-cream-300">
          New to Tourist Guide India?{" "}
          <Link href="/register" className="font-bold underline text-forest-800 dark:text-gold-300">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
