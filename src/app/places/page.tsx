"use client";

import React, { useEffect, useState } from "react";
import { Award, Filter, Search } from "lucide-react";
import { AttractionCard, AttractionCardData } from "@/frontend/components/common/AttractionCard";
import { ALL_INDIA_STATE_OPTIONS } from "@/frontend/utils/india-states-list";

const STATES = [
  { slug: "", label: "All 36 States & UTs" },
  ...ALL_INDIA_STATE_OPTIONS.map((s) => ({ slug: s.slug, label: s.name })),
];

const CATEGORIES = [
  "ALL",
  "Heritage",
  "Spiritual",
  "Wildlife",
  "Hill Station",
  "Beach",
  "Adventure",
  "Museum",
  "Market",
  "Architecture",
];

export default function TouristPlacesPage() {
  const [attractions, setAttractions] = useState<AttractionCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [unescoOnly, setUnescoOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const params = new URLSearchParams();
      if (stateFilter) params.set("state", stateFilter);
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
      if (unescoOnly) params.set("unesco", "true");
      if (query.trim()) params.set("q", query.trim());
      params.set("sort", sort);

      try {
        const res = await fetch(`/api/attractions?${params.toString()}`);
        const data = await res.json();
        if (active) setAttractions(data.attractions || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [stateFilter, categoryFilter, unescoOnly, query, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          Verified Monument & Destination Registry
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">Tourist Places Across India</h1>
        <p className="text-sm text-forest-700 dark:text-cream-300 mt-2 max-w-2xl">
          Filter 80+ curated landmarks, UNESCO World Heritage sites, temples, national parks,
          beaches, and mountain passes with verified coordinates and official entry rules.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 p-4 sm:p-5 shadow-card mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-forest-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search place, city, monument..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-forest-900/15 dark:border-gold-300/20 bg-cream-50 dark:bg-forest-950 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-forest-900/15 dark:border-gold-300/20 bg-cream-50 dark:bg-forest-950 text-sm"
            >
              {STATES.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort attractions"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-forest-900/15 dark:border-gold-300/20 bg-cream-50 dark:bg-forest-950 text-sm"
            >
              <option value="featured">Featured First</option>
              <option value="unesco">UNESCO First</option>
              <option value="name">Alphabetical (A–Z)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setUnescoOnly((v) => !v)}
              className={`w-full h-full px-3 py-2.5 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                unescoOnly
                  ? "bg-gold-500 text-forest-950 border-gold-500"
                  : "border-forest-900/15 dark:border-gold-300/20"
              }`}
            >
              <Award className="h-4 w-4" /> UNESCO Only
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="h-3.5 w-3.5 text-gold-600 shrink-0" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? "bg-forest-700 text-white"
                  : "bg-sand-100 dark:bg-forest-800 hover:bg-sand-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-96 rounded-2xl bg-sand-200/70 dark:bg-forest-900/60 animate-pulse"
            />
          ))}
        </div>
      ) : attractions.length === 0 ? (
        <div className="text-center py-16 rounded-3xl bg-white dark:bg-forest-900 border border-forest-900/10">
          <p className="font-serif text-2xl font-bold">No matching tourist places found</p>
          <p className="text-sm text-forest-600 dark:text-cream-300 mt-2">
            Try clearing one of your active filters or searching a different state.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStateFilter("");
              setCategoryFilter("ALL");
              setUnescoOnly(false);
            }}
            className="mt-4 px-5 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {attractions.map((item) => (
            <AttractionCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
