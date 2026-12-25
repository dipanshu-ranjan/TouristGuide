"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  CreditCard,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Tilt3DCard } from "@/components/ui/Tilt3DCard";
import { useApp } from "@/components/providers/AppProviders";

interface WelcomeGateUser {
  id: string;
  name: string;
  email: string | null;
  phone?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
}

interface WelcomeGateProps {
  user: WelcomeGateUser | null;
  heroImage: string;
  totalStates: number;
  totalAttractions: number;
}

export function WelcomeGate({
  user,
  heroImage,
  totalStates,
  totalAttractions,
}: WelcomeGateProps) {
  const router = useRouter();
  const { refreshUser, logout } = useApp();

  const [tab, setTab] = useState<"SIGNUP" | "SIGNIN">("SIGNUP");

  // Single-choice Sign Up method: Email OR Mobile Phone
  const [signupChannel, setSignupChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [password, setPassword] = useState("");

  // Returning Sign In fields
  const [loginMode, setLoginMode] = useState<"PASSWORD" | "OTP">("PASSWORD");
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // OTP state
  const [otpChannel, setOtpChannel] = useState<"EMAIL" | "SMS">(
    user?.phone && !user?.email ? "SMS" : "EMAIL"
  );
  const [otpTarget, setOtpTarget] = useState(user?.email || user?.phone || "");
  const [phoneForOtp, setPhoneForOtp] = useState(user?.phone || "");
  const [emailForOtp, setEmailForOtp] = useState(user?.email || "");
  const [otpCode, setOtpCode] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          verificationChannel: signupChannel,
          email: signupChannel === "EMAIL" ? email : "",
          phone: signupChannel === "SMS" ? phone : "",
          password,
          homeCity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign up failed.");
      } else {
        setOtpChannel(signupChannel);
        setOtpTarget(data.target || (signupChannel === "EMAIL" ? email : phone));
        setEmailForOtp(email);
        setPhoneForOtp(phone);
        if (data.otpSent) {
          setInfoMsg(data.verificationNote || "6-digit OTP sent! Enter it below.");
        } else {
          setError(data.verificationNote || "OTP provider is not configured in .env yet.");
        }
        await refreshUser();
        router.refresh();
      }
    } catch {
      setError("Network error during sign up.");
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
      } else {
        await refreshUser();
        router.refresh();
      }
    } catch {
      setError("Network error during sign in.");
    } finally {
      setBusy(false);
    }
  };

  const sendOtp = async (
    channel: "EMAIL" | "SMS",
    targetValue: string,
    purpose: "VERIFY" | "LOGIN"
  ) => {
    setError("");
    setInfoMsg("");
    setOtpChannel(channel);
    if (!targetValue.trim()) {
      setError(
        `Please enter your ${channel === "EMAIL" ? "email address" : "mobile number"} first.`
      );
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, target: targetValue.trim(), purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
      } else {
        setInfoMsg(data.message || "6-digit OTP sent!");
      }
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (
    e: React.FormEvent,
    targetValue: string,
    mode: "VERIFY_ONLY" | "SIGN_IN"
  ) => {
    e.preventDefault();
    setError("");
    setInfoMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: otpChannel,
          target: targetValue.trim(),
          otp: otpCode.trim(),
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setError(data.error || "Invalid or expired OTP.");
      } else {
        await refreshUser();
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const activeVerifyTarget = otpChannel === "EMAIL" ? emailForOtp || user?.email || "" : phoneForOtp || user?.phone || "";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-cream-100 dark:bg-forest-950">
      <section className="relative overflow-hidden bg-forest-950 text-white py-12 lg:py-16">
        {heroImage && (
          <img
            src={heroImage}
            alt="Incredible India"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-forest-950/95 via-forest-950/80 to-forest-900/90" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Brief Overview of What This Website Does */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full glass-dark text-gold-300 text-xs font-semibold uppercase tracking-widest">
              <Sparkles className="h-3.5 w-3.5" /> Welcome to Tourist Guide India
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-tight">
              Discover India&apos;s Heritage, Culture & Journeys in One Platform
            </h1>
            <p className="text-sm sm:text-base text-cream-200/90 max-w-2xl leading-relaxed">
              Tourist Guide India is a full-stack travel discovery & trip-planning platform covering
              all <strong>{totalStates} States & Union Territories</strong> and{" "}
              <strong>{totalAttractions}+ verified attractions</strong>. Sign up using{" "}
              <strong>either your Email or your Phone Number OTP</strong> to unlock the platform—and
              returning travelers can sign straight in anytime.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {[
                {
                  icon: Compass,
                  title: "3D India Explorer (28 States + 8 UTs)",
                  desc: "Touch-rotatable 3D spatial globe & GeoJSON Leaflet maps for every Indian State & UT.",
                },
                {
                  icon: MapPin,
                  title: "Verified Landmarks & Advisories",
                  desc: "Historical context, ASI/State entry fees, coordinates, timings, and safety rules.",
                },
                {
                  icon: CreditCard,
                  title: "Hotels, Transport & Bookings",
                  desc: "Verified State Tourism & Heritage stays, Amadeus live API, and Razorpay checkout.",
                },
                {
                  icon: ShieldCheck,
                  title: "Smart AI Trip Planner & PDF",
                  desc: "Generate day-wise routes, budget breakdowns, wishlists, and export PDF itineraries.",
                },
              ].map((item) => (
                <Tilt3DCard key={item.title} className="rounded-2xl" maxTiltDeg={7}>
                  <div className="p-4 rounded-2xl glass-dark h-full space-y-1.5">
                    <item.icon className="h-5 w-5 text-gold-300" />
                    <h2 className="font-serif text-base font-bold text-white">{item.title}</h2>
                    <p className="text-xs text-cream-200/80 leading-relaxed">{item.desc}</p>
                  </div>
                </Tilt3DCard>
              ))}
            </div>
          </div>

          {/* Right: Sign Up / Sign In / Single-Channel OTP Verification Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white dark:bg-forest-900 text-forest-900 dark:text-cream-100 p-6 sm:p-7 shadow-luxury border border-gold-400/25 space-y-5">
              {user && !user.emailVerified && !user.phoneVerified ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600 dark:text-gold-300">
                        Step 2 of 2 • OTP Verification
                      </span>
                      <h2 className="font-serif text-2xl font-bold mt-0.5">
                        Verify via {otpChannel === "EMAIL" ? "Email" : "Phone Number"}
                      </h2>
                      <p className="text-xs opacity-80 mt-1">
                        Account saved for <strong>{user.name}</strong>. Verify your{" "}
                        {otpChannel === "EMAIL" ? "email" : "mobile number"} to unlock the platform.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        router.refresh();
                      }}
                      title="Sign out"
                      className="p-2 rounded-lg hover:bg-sand-100 dark:hover:bg-forest-800 text-xs"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Single-choice switcher */}
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-sand-100 dark:bg-forest-950 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpChannel("EMAIL");
                        setError("");
                        setInfoMsg("");
                      }}
                      className={`py-2 rounded-lg inline-flex items-center justify-center gap-1.5 ${
                        otpChannel === "EMAIL" ? "bg-forest-700 text-white" : ""
                      }`}
                    >
                      <Mail className="h-3.5 w-3.5" /> Email OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpChannel("SMS");
                        setError("");
                        setInfoMsg("");
                      }}
                      className={`py-2 rounded-lg inline-flex items-center justify-center gap-1.5 ${
                        otpChannel === "SMS" ? "bg-forest-700 text-white" : ""
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" /> Phone OTP
                    </button>
                  </div>

                  <div className="flex gap-2 text-xs">
                    {otpChannel === "EMAIL" ? (
                      <input
                        type="email"
                        value={emailForOtp || user.email || ""}
                        onChange={(e) => setEmailForOtp(e.target.value)}
                        placeholder="you@example.com"
                        className="flex-1 px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                      />
                    ) : (
                      <input
                        type="tel"
                        value={phoneForOtp || user.phone || ""}
                        onChange={(e) => setPhoneForOtp(e.target.value)}
                        placeholder="+919876543210"
                        className="flex-1 px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                      />
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => sendOtp(otpChannel, activeVerifyTarget, "VERIFY")}
                      className="px-3.5 py-2 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold shrink-0"
                    >
                      Send OTP
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => verifyOtp(e, activeVerifyTarget, "VERIFY_ONLY")}
                    className="space-y-3 text-xs pt-1"
                  >
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="Enter 6-digit OTP"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 tracking-widest font-bold"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold"
                      >
                        Verify & Enter
                      </button>
                    </div>
                  </form>

                  {infoMsg && (
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-start gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{infoMsg}</span>
                    </p>
                  )}
                  {error && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                      <Info className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-sand-100 dark:bg-forest-950 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setTab("SIGNUP");
                        setError("");
                        setInfoMsg("");
                      }}
                      className={`py-2.5 rounded-lg transition-colors ${
                        tab === "SIGNUP" ? "bg-forest-700 text-white" : ""
                      }`}
                    >
                      New User • Sign Up
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTab("SIGNIN");
                        setError("");
                        setInfoMsg("");
                      }}
                      className={`py-2.5 rounded-lg transition-colors ${
                        tab === "SIGNIN" ? "bg-forest-700 text-white" : ""
                      }`}
                    >
                      Returning • Sign In
                    </button>
                  </div>

                  {tab === "SIGNUP" ? (
                    <form onSubmit={handleSignUp} className="space-y-3 text-xs">
                      <p className="opacity-80">
                        Choose <strong>Email</strong> or <strong>Phone Number</strong> to verify your
                        account with a 6-digit OTP:
                      </p>

                      {/* Clear single-choice option: Email OR Phone Number */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSignupChannel("EMAIL");
                            setError("");
                          }}
                          className={`py-2 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            signupChannel === "EMAIL"
                              ? "bg-gold-500 text-forest-950 border-gold-500"
                              : "bg-cream-50 dark:bg-forest-950"
                          }`}
                        >
                          <Mail className="h-3.5 w-3.5" /> With Email
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSignupChannel("SMS");
                            setError("");
                          }}
                          className={`py-2 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            signupChannel === "SMS"
                              ? "bg-gold-500 text-forest-950 border-gold-500"
                              : "bg-cream-50 dark:bg-forest-950"
                          }`}
                        >
                          <Smartphone className="h-3.5 w-3.5" /> With Phone
                        </button>
                      </div>

                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full Name *"
                        className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                      />

                      {signupChannel === "EMAIL" ? (
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email Address (OTP will be sent here) *"
                          className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                        />
                      ) : (
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Mobile Number e.g. +919876543210 (OTP via SMS) *"
                          className="w-full px-3.5 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                        />
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={homeCity}
                          onChange={(e) => setHomeCity(e.target.value)}
                          placeholder="Home City (Optional)"
                          className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Password (8+ chars) *"
                          className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                        />
                      </div>

                      {error && <p className="text-rose-600 font-semibold">{error}</p>}
                      {infoMsg && <p className="text-emerald-700 font-semibold">{infoMsg}</p>}

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5"
                      >
                        {busy
                          ? "Saving Account..."
                          : `Sign Up & Send ${signupChannel === "EMAIL" ? "Email" : "Phone"} OTP`}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-3 text-xs">
                      <p className="opacity-80">
                        Already signed up earlier? Sign in directly with your saved Email or Phone
                        Number to enter the website.
                      </p>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setLoginMode("PASSWORD");
                            setError("");
                          }}
                          className={`flex-1 py-1.5 rounded-lg border font-semibold ${
                            loginMode === "PASSWORD"
                              ? "bg-gold-500 text-forest-950 border-gold-500"
                              : ""
                          }`}
                        >
                          Password
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLoginMode("OTP");
                            setError("");
                          }}
                          className={`flex-1 py-1.5 rounded-lg border font-semibold ${
                            loginMode === "OTP"
                              ? "bg-gold-500 text-forest-950 border-gold-500"
                              : ""
                          }`}
                        >
                          Email / Phone OTP
                        </button>
                      </div>

                      {loginMode === "PASSWORD" ? (
                        <form onSubmit={handlePasswordSignIn} className="space-y-3">
                          <div className="relative">
                            <Mail className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={identifier}
                              onChange={(e) => setIdentifier(e.target.value)}
                              placeholder="Registered Email or Mobile (+91...)"
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                            />
                          </div>
                          <div className="relative">
                            <Lock className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="password"
                              required
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="Password"
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                            />
                          </div>
                          {error && <p className="text-rose-600 font-semibold">{error}</p>}
                          <button
                            type="submit"
                            disabled={busy}
                            className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold text-sm"
                          >
                            {busy ? "Signing In..." : "Sign In & Enter Website"}
                          </button>
                        </form>
                      ) : (
                        <form
                          onSubmit={(e) => verifyOtp(e, otpTarget, "SIGN_IN")}
                          className="space-y-3"
                        >
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setOtpChannel("EMAIL")}
                              className={`py-1.5 rounded-lg border font-semibold ${
                                otpChannel === "EMAIL" ? "bg-forest-700 text-white" : ""
                              }`}
                            >
                              Email OTP
                            </button>
                            <button
                              type="button"
                              onClick={() => setOtpChannel("SMS")}
                              className={`py-1.5 rounded-lg border font-semibold ${
                                otpChannel === "SMS" ? "bg-forest-700 text-white" : ""
                              }`}
                            >
                              Phone OTP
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
                              className="flex-1 px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => sendOtp(otpChannel, otpTarget, "LOGIN")}
                              className="px-3 py-2 rounded-xl bg-forest-700 text-white font-bold"
                            >
                              Send OTP
                            </button>
                          </div>
                          <input
                            type="text"
                            maxLength={6}
                            required
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="Enter 6-digit OTP"
                            className="w-full px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 tracking-widest font-bold"
                          />
                          {infoMsg && <p className="text-emerald-700 font-semibold">{infoMsg}</p>}
                          {error && <p className="text-rose-600 font-semibold">{error}</p>}
                          <button
                            type="submit"
                            disabled={busy}
                            className="w-full py-3 rounded-xl bg-gold-500 text-forest-950 font-bold text-sm"
                          >
                            Verify OTP & Enter Website
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  <div className="pt-2 border-t border-forest-900/10 text-[11px] flex items-center justify-between opacity-75">
                    <span>Protected platform access</span>
                    <Link href="/about" className="underline font-semibold">
                      About & Data Sources →
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
