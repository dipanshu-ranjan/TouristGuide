"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, Sparkles } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState("All India");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, preferredRegion: region }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Unable to subscribe right now.");
      } else {
        setStatus("success");
        setMessage(data.message || "Subscribed successfully.");
        setEmail("");
      }
    } catch {
      setStatus("error");
      setMessage("Network error while subscribing.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Mail className="h-4 w-4 text-forest-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email for seasonal travel advisories"
            aria-label="Email address"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-forest-900 placeholder:text-forest-500/70 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
        <select
          aria-label="Preferred Region"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="px-3 py-3 rounded-xl bg-forest-800 text-cream-100 border border-gold-300/25 text-sm focus:outline-none"
        >
          <option value="All India">All 6 Regions</option>
          <option value="Bihar">Bihar</option>
          <option value="Madhya Pradesh">Madhya Pradesh</option>
          <option value="Delhi">Delhi</option>
          <option value="Uttar Pradesh">Uttar Pradesh</option>
          <option value="Himachal Pradesh">Himachal Pradesh</option>
          <option value="Kerala">Kerala</option>
        </select>
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-semibold text-sm transition-colors disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {status === "loading" ? "Subscribing..." : "Subscribe"}
        </button>
      </div>

      {message && (
        <div
          className={`flex items-center justify-center gap-2 text-xs font-medium ${
            status === "success" ? "text-emerald-300" : "text-rose-300"
          }`}
        >
          {status === "success" && <CheckCircle2 className="h-4 w-4" />}
          <span>{message}</span>
        </div>
      )}
    </form>
  );
}
