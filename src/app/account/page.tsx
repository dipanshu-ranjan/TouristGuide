"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Mail,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { formatDateShort, formatInr } from "@/lib/format";

interface SavedItineraryRow {
  id: string;
  title: string;
  shareCode: string;
  startDate: string;
  endDate: string;
  travelersCount: number;
  estimatedTotalInr: number;
}

interface BookingRow {
  id: string;
  bookingReference: string;
  bookingType: string;
  itemTitle: string;
  amountInr: number;
  paymentStatus: string;
  bookingStatus: string;
  providerMode: string;
  razorpayPaymentId: string | null;
  createdAt: string;
}

export default function AccountPage() {
  const { user, refreshUser, setLocale } = useApp();
  const [name, setName] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [itineraries, setItineraries] = useState<SavedItineraryRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [msg, setMsg] = useState("");

  // Inline verification state
  const [phoneInput, setPhoneInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpChannel, setOtpChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [verifyMsg, setVerifyMsg] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name);
      setHomeCity(user.homeCity || "");
      setPhoneInput(user.phone || "");
      setLang((user.preferredLanguage as "en" | "hi") || "en");
      fetch("/api/itineraries")
        .then((r) => (r.ok ? r.json() : { itineraries: [] }))
        .then((d) => setItineraries(d.itineraries || []));
      fetch("/api/bookings")
        .then((r) => (r.ok ? r.json() : { bookings: [] }))
        .then((d) => setBookings(d.bookings || []));
    }
  }, [user]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, homeCity, preferredLanguage: lang }),
    });
    if (res.ok) {
      setLocale(lang);
      await refreshUser();
      setMsg("Profile preferences saved.");
    }
  };

  const sendVerificationOtp = async (channel: "EMAIL" | "SMS") => {
    if (!user) return;
    setOtpChannel(channel);
    setVerifyMsg("");
    const target = channel === "EMAIL" ? user.email || "" : phoneInput;
    if (!target.trim()) {
      setVerifyMsg(`Please provide a ${channel === "EMAIL" ? "email address" : "mobile number"}.`);
      return;
    }
    const res = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, target, purpose: "VERIFY" }),
    });
    const data = await res.json();
    setVerifyMsg(data.message || data.error || "Check response.");
  };

  const verifyOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const target = otpChannel === "EMAIL" ? user.email || "" : phoneInput;
    const res = await fetch("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: otpChannel, target, otp: otpInput, mode: "VERIFY_ONLY" }),
    });
    const data = await res.json();
    if (res.ok && data.verified) {
      setOtpInput("");
      setVerifyMsg(`${otpChannel} verified successfully!`);
      await refreshUser();
    } else {
      setVerifyMsg(data.error || "Invalid OTP");
    }
  };

  const deleteItinerary = async (id: string) => {
    const res = await fetch(`/api/itineraries/${id}`, { method: "DELETE" });
    if (res.ok) setItineraries((prev) => prev.filter((x) => x.id !== id));
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <User className="h-10 w-10 text-forest-700 mx-auto" />
        <h1 className="font-serif text-3xl font-bold">Traveler Account</h1>
        <p className="text-sm opacity-80">
          Sign in to view your saved itineraries, verified contact badges, and bookings.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-bold">Hello, {user.name}</h1>
          <div className="flex flex-wrap items-center gap-3 text-xs mt-1">
            {user.email && <span>{user.email}</span>}
            <span
              className={`px-2 py-0.5 rounded-full font-semibold inline-flex items-center gap-1 ${
                user.emailVerified
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {user.emailVerified ? "Email Verified" : "Email Unverified"}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold inline-flex items-center gap-1 ${
                user.phoneVerified
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-sand-200 text-forest-800"
              }`}
            >
              <Smartphone className="h-3 w-3" />
              {user.phoneVerified ? `Mobile Verified (${user.phone})` : "Mobile Unverified"}
            </span>
          </div>
        </div>
        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 text-forest-950 text-xs font-bold"
          >
            <ShieldCheck className="h-4 w-4" /> Open Admin Dashboard
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile + Contact Verification */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={saveProfile}
            className="rounded-2xl p-6 bg-white dark:bg-forest-900 border space-y-4 text-sm"
          >
            <h2 className="font-serif text-xl font-bold">Profile & Preferences</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Home City</label>
              <input
                type="text"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Language</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as "en" | "hi")}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-xs font-bold"
            >
              <Save className="h-3.5 w-3.5" /> Save Preferences
            </button>
            {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}
          </form>

          {/* Email & Mobile OTP Verification */}
          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border space-y-3 text-xs">
            <h2 className="font-serif text-lg font-bold">Verify Email & Mobile Number</h2>
            {user.email && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => sendVerificationOtp("EMAIL")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-forest-700 text-white font-semibold"
                >
                  <Mail className="h-3.5 w-3.5" /> Send Email OTP
                </button>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+919876543210"
                className="flex-1 px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
              <button
                type="button"
                onClick={() => sendVerificationOtp("SMS")}
                className="px-3 py-2 rounded-xl bg-sand-200 dark:bg-forest-800 font-semibold"
              >
                Send SMS OTP
              </button>
            </div>

            <form onSubmit={verifyOtpCode} className="flex gap-2 pt-1">
              <input
                type="text"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="6-digit OTP"
                className="flex-1 px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950 tracking-widest font-bold"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gold-500 text-forest-950 font-bold"
              >
                Verify
              </button>
            </form>
            {verifyMsg && (
              <p className="font-medium text-amber-800 dark:text-amber-300">{verifyMsg}</p>
            )}
          </div>
        </div>

        {/* Bookings & Itineraries */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-gold-600" /> Bookings & Receipts (
                {bookings.length})
              </h2>
              <Link href="/hotels" className="text-xs font-bold underline">
                Browse Stays →
              </Link>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm opacity-75">
                No completed reservations yet. Reserve stays or experiences from Hotels &
                Experiences using Razorpay.
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl bg-sand-100 dark:bg-forest-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm">
                        {b.itemTitle}{" "}
                        <span className="text-[11px] font-mono opacity-75">
                          ({b.bookingReference})
                        </span>
                      </p>
                      <p className="opacity-75 mt-0.5">
                        {formatDateShort(b.createdAt)} • {formatInr(b.amountInr)} •{" "}
                        {b.providerMode} Mode
                        {b.razorpayPaymentId ? ` • Payment: ${b.razorpayPaymentId}` : ""}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-bold shrink-0 ${
                        b.bookingStatus === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {b.bookingStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold flex items-center gap-2">
                <Calendar className="h-5 w-5 text-gold-600" /> Saved Itineraries (
                {itineraries.length})
              </h2>
              <Link href="/planner" className="text-xs font-bold underline">
                + Plan New Trip
              </Link>
            </div>

            {itineraries.length === 0 ? (
              <p className="text-sm opacity-75">
                No saved itineraries yet. Create one in the Smart Trip Planner!
              </p>
            ) : (
              <div className="space-y-3">
                {itineraries.map((it) => (
                  <div
                    key={it.id}
                    className="p-4 rounded-xl bg-sand-100 dark:bg-forest-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-sm">{it.title}</p>
                      <p className="opacity-75">
                        {it.startDate} to {it.endDate} • {it.travelersCount} Travelers • Est.{" "}
                        {formatInr(it.estimatedTotalInr)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/planner?share=${it.shareCode}`}
                        className="px-3 py-1.5 rounded-lg bg-forest-700 text-white font-semibold"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteItinerary(it.id)}
                        aria-label="Delete itinerary"
                        className="p-1.5 text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
