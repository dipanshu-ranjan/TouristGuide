"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CreditCard, ExternalLink, X } from "lucide-react";
import { useApp } from "@/frontend/components/providers/AppProviders";
import { formatInr } from "@/frontend/utils/format";

interface RazorpayCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  bookingType: "HOTEL" | "EXPERIENCE";
  itemTitle: string;
  hotelId?: string;
  experienceId?: string;
  amountInr: number;
  officialUrl: string;
  defaultCheckIn?: string;
  defaultCheckOut?: string;
  defaultGuests?: number;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RazorpayCheckoutModal({
  open,
  onClose,
  bookingType,
  itemTitle,
  hotelId,
  experienceId,
  amountInr,
  officialUrl,
  defaultCheckIn = "",
  defaultCheckOut = "",
  defaultGuests = 2,
}: RazorpayCheckoutModalProps) {
  const { user } = useApp();
  const [guestName, setGuestName] = useState(user?.name || "");
  const [guestEmail, setGuestEmail] = useState(user?.email || "");
  const [guestPhone, setGuestPhone] = useState(user?.phone || "");
  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [guests, setGuests] = useState(defaultGuests);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmedRef, setConfirmedRef] = useState<{
    ref: string;
    paymentId: string;
    mode: string;
  } | null>(null);

  if (!open) return null;

  const startPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const res = await fetch("/api/bookings/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingType,
          itemTitle,
          hotelId,
          experienceId,
          checkInDate: checkIn || undefined,
          checkOutDate: checkOut || undefined,
          guestsCount: guests,
          amountInr,
          guestName,
          guestEmail,
          guestPhone,
        }),
      });
      const orderData = await res.json();

      if (!res.ok) {
        setError(orderData.error || "Unable to create payment order.");
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError("Unable to load Razorpay Checkout script. Check internet connection.");
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.razorpayKeyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: "Tourist Guide India",
        description: `${itemTitle} (${orderData.booking.bookingReference})`,
        order_id: orderData.orderId,
        prefill: {
          name: guestName,
          email: guestEmail,
          contact: guestPhone,
        },
        theme: { color: "#153D2C" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/bookings/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId: orderData.booking.id,
              ...response,
            }),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok && verifyData.verified) {
            setConfirmedRef({
              ref: verifyData.booking.bookingReference,
              paymentId: response.razorpay_payment_id,
              mode: verifyData.booking.providerMode,
            });
          } else {
            setError(verifyData.error || "Payment signature verification failed.");
          }
        },
      });
      rzp.open();
    } catch {
      setError("Network error initiating payment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-forest-900 border border-forest-900/15 p-6 shadow-luxury space-y-4 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-sand-100 dark:hover:bg-forest-800"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600">
            Razorpay INR Checkout
          </span>
          <h2 className="font-serif text-xl font-bold mt-0.5">{itemTitle}</h2>
          <p className="text-xs opacity-75 mt-1">
            Indicative Amount: <strong>{formatInr(amountInr)}</strong>
          </p>
        </div>

        {!user ? (
          <div className="p-4 rounded-2xl bg-sand-100 dark:bg-forest-800 text-xs space-y-3">
            <p>Please sign in to create a verified booking and save your receipt.</p>
            <Link
              href="/login"
              className="inline-block px-4 py-2 rounded-xl bg-forest-700 text-white font-bold"
            >
              Sign In to Book
            </Link>
          </div>
        ) : confirmedRef ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 space-y-2 text-xs">
            <p className="font-bold text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Booking Confirmed ({confirmedRef.mode})
            </p>
            <p>
              <strong>Reference:</strong> {confirmedRef.ref}
            </p>
            <p>
              <strong>Payment ID:</strong> {confirmedRef.paymentId}
            </p>
            <Link
              href="/account"
              className="inline-block mt-2 px-4 py-2 rounded-xl bg-forest-700 text-white font-semibold"
            >
              View in My Bookings →
            </Link>
          </div>
        ) : (
          <form onSubmit={startPayment} className="space-y-3 text-xs">
            <input
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Guest Full Name"
              className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="Email"
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
              <input
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="Mobile (+91...)"
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                aria-label="Check-in"
                className="px-2 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
              <input
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                aria-label="Check-out"
                className="px-2 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                aria-label="Guests"
                className="px-2 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-500/30 text-amber-900 dark:text-amber-200 space-y-2">
                <p className="flex items-start gap-1.5 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </p>
                <a
                  href={officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline font-bold"
                >
                  Book directly on Official Portal <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold flex items-center justify-center gap-1.5"
            >
              <CreditCard className="h-4 w-4" />
              {busy ? "Opening Razorpay..." : `Pay ${formatInr(amountInr)} via Razorpay`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
