"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Clock, CreditCard, ExternalLink, Sparkles } from "lucide-react";
import { WishlistButton } from "@/frontend/components/common/WishlistButton";
import { RazorpayCheckoutModal } from "@/frontend/components/booking/RazorpayCheckoutModal";
import { formatInr } from "@/frontend/utils/format";
import { ALL_INDIA_STATE_OPTIONS } from "@/frontend/utils/india-states-list";

interface ExperienceItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  duration: string;
  bestSeason: string;
  indicativeCostInr: number | null;
  safetyAdvisory: string | null;
  description: string;
  imageUrl: string;
  imageAttribution: string;
  officialBookingUrl: string;
  state: { slug: string; name: string };
}

export default function ExperiencesPage() {
  const [items, setItems] = useState<ExperienceItem[]>([]);
  const [stateFilter, setStateFilter] = useState("ALL");
  const [catFilter, setCatFilter] = useState("ALL");
  const [bookingExp, setBookingExp] = useState<ExperienceItem | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("state");
    if (s) setStateFilter(s);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      const params = new URLSearchParams();
      if (stateFilter !== "ALL") params.set("state", stateFilter);
      if (catFilter !== "ALL") params.set("category", catFilter);
      const res = await fetch(`/api/experiences?${params.toString()}`);
      const json = await res.json();
      if (active) setItems(json.experiences || []);
    }
    load();
    return () => {
      active = false;
    };
  }, [stateFilter, catFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <Sparkles className="h-3.5 w-3.5" /> Curated Regional Immersion
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">
          Adventure, Spiritual, Wildlife & Cultural Experiences
        </h1>
        <p className="text-sm text-forest-700 dark:text-cream-300 mt-2 max-w-2xl">
          Authentic regional experiences grounded in state-accredited operators—from MP Tiger
          Reserve drives and Bir Billing paragliding to Kerala Green Palm houseboats and Varanasi
          Ganga Aarti.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-8">
        <select
          aria-label="Filter by state"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border text-sm bg-white dark:bg-forest-900"
        >
          <option value="ALL">All 36 States & UTs</option>
          {ALL_INDIA_STATE_OPTIONS.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>

        {["ALL", "ADVENTURE", "CULTURAL", "SPIRITUAL", "WILDLIFE", "WELLNESS", "HERITAGE_WALK"].map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                catFilter === cat
                  ? "bg-forest-700 text-white"
                  : "bg-sand-100 dark:bg-forest-900"
              }`}
            >
              {cat.replace("_", " ")}
            </button>
          )
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((exp) => (
          <article
            key={exp.id}
            className="rounded-3xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 shadow-card flex flex-col justify-between"
          >
            <div>
              <div className="relative h-52">
                <img src={exp.imageUrl} alt={exp.title} className="h-full w-full object-cover" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-forest-950/80 text-gold-300">
                  {exp.category.replace("_", " ")}
                </span>
                <div className="absolute top-3 right-3">
                  <WishlistButton itemType="EXPERIENCE" targetId={exp.id} />
                </div>
              </div>
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-gold-600 dark:text-gold-300">
                  <span>{exp.state.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {exp.duration}
                  </span>
                </div>
                <h2 className="font-serif text-xl font-bold">{exp.title}</h2>
                <p className="text-sm text-forest-700 dark:text-cream-300">{exp.description}</p>
                <p className="text-xs opacity-80">Best Season: {exp.bestSeason}</p>
                {exp.safetyAdvisory && (
                  <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-xl flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {exp.safetyAdvisory}
                  </p>
                )}
              </div>
            </div>
            <div className="px-5 pb-5 pt-3 border-t border-forest-900/10 flex items-center justify-between text-xs">
              <span className="font-bold">
                {exp.indicativeCostInr
                  ? `Indicative: ${formatInr(exp.indicativeCostInr)}`
                  : "Free / Open Access"}
              </span>
              <div className="flex gap-2">
                {exp.indicativeCostInr && exp.indicativeCostInr > 0 && (
                  <button
                    type="button"
                    onClick={() => setBookingExp(exp)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold-500 text-forest-950 font-bold"
                  >
                    <CreditCard className="h-3 w-3" /> Book
                  </button>
                )}
                <a
                  href={exp.officialBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-forest-700 text-white font-semibold"
                >
                  Official Portal <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>

      {bookingExp && (
        <RazorpayCheckoutModal
          open={Boolean(bookingExp)}
          onClose={() => setBookingExp(null)}
          bookingType="EXPERIENCE"
          itemTitle={bookingExp.title}
          experienceId={bookingExp.id}
          amountInr={bookingExp.indicativeCostInr || 1000}
          officialUrl={bookingExp.officialBookingUrl}
        />
      )}
    </div>
  );
}
