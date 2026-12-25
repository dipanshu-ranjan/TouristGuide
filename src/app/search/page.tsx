"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Search, Sparkles, X } from "lucide-react";
import { ALL_INDIA_STATE_OPTIONS } from "@/frontend/utils/india-states-list";

interface SearchResultsPayload {
  query: string;
  results: {
    states: { id: string; slug: string; name: string; tagline: string; heroImage: string }[];
    cities: { id: string; name: string; description: string; state: { slug: string; name: string } }[];
    attractions: {
      id: string;
      slug: string;
      name: string;
      category: string;
      summary: string;
      imageUrl: string;
      state: { slug: string; name: string };
    }[];
    hotels: {
      id: string;
      name: string;
      category: string;
      address: string;
      state: { slug: string; name: string };
    }[];
    experiences: {
      id: string;
      title: string;
      category: string;
      description: string;
      state: { slug: string; name: string };
    }[];
    restaurants: {
      id: string;
      name: string;
      cuisineType: string;
      address: string;
      state: { slug: string; name: string };
    }[];
    transport: {
      id: string;
      name: string;
      transportKind: string;
      state: { slug: string; name: string };
    }[];
  };
  suggestions: { label: string; type: string; href: string }[];
}

export default function GlobalSearchPage() {
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [category, setCategory] = useState("ALL");
  const [sort, setSort] = useState("relevance");
  const [data, setData] = useState<SearchResultsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q") || "";
    setQuery(initialQ);
    const saved = localStorage.getItem("tgi_search_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (stateFilter) params.set("state", stateFilter);
        params.set("category", category);
        params.set("sort", sort);

        const res = await fetch(`/api/search?${params.toString()}`);
        const json = await res.json();
        setData(json);

        if (query.trim().length >= 3) {
          setHistory((prev) => {
            const next = [query.trim(), ...prev.filter((x) => x !== query.trim())].slice(0, 6);
            localStorage.setItem("tgi_search_history", JSON.stringify(next));
            return next;
          });
        }
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, stateFilter, category, sort]);

  const totalHits = data
    ? data.results.states.length +
      data.results.cities.length +
      data.results.attractions.length +
      data.results.hotels.length +
      data.results.experiences.length +
      data.results.restaurants.length +
      data.results.transport.length
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <Sparkles className="h-3.5 w-3.5" /> Database-Powered Global Search
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">Search Incredible India</h1>
        <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
          Search across States, Cities, UNESCO Monuments, Temples, Beaches, National Parks,
          Hotels, Restaurants, Experiences, Airports, and Railway Stations.
        </p>
      </div>

      {/* Search Box + Filters */}
      <div className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 p-5 shadow-card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 text-forest-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type Taj Mahal, Bodh Gaya, Munnar, Metro, KTDC, Tiger..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 text-sm"
            />
          </div>
          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 text-sm"
          >
            <option value="">All 36 States & UTs</option>
            {ALL_INDIA_STATE_OPTIONS.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 text-sm"
          >
            <option value="ALL">All Categories</option>
            <option value="STATES">States</option>
            <option value="ATTRACTIONS">Attractions</option>
            <option value="HERITAGE">Heritage</option>
            <option value="SPIRITUAL">Spiritual</option>
            <option value="WILDLIFE">Wildlife</option>
            <option value="HILL_STATION">Hill Stations</option>
            <option value="BEACH">Beaches</option>
            <option value="HOTELS">Hotels</option>
            <option value="EXPERIENCES">Experiences</option>
            <option value="RESTAURANTS">Restaurants</option>
            <option value="TRANSPORT">Transport Hubs</option>
          </select>
          <select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="md:col-span-2 px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950 text-sm"
          >
            <option value="relevance">Relevance</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>

        {/* Autocomplete suggestions + Search History */}
        {data?.suggestions && data.suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold opacity-75">Suggestions:</span>
            {data.suggestions.slice(0, 6).map((s) => (
              <Link
                key={s.label}
                href={s.href}
                className="px-2.5 py-1 rounded-full bg-sand-100 dark:bg-forest-800 hover:bg-forest-700 hover:text-white transition-colors"
              >
                {s.label}
              </Link>
            ))}
          </div>
        )}

        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs pt-2 border-t border-forest-900/10">
            <span className="inline-flex items-center gap-1 opacity-75">
              <Clock className="h-3 w-3" /> Recent:
            </span>
            {history.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setQuery(h)}
                className="px-2.5 py-0.5 rounded-full border text-xs hover:bg-sand-100 dark:hover:bg-forest-800"
              >
                {h}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("tgi_search_history");
                setHistory([]);
              }}
              className="inline-flex items-center gap-1 text-rose-600 ml-auto"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-sand-200/70 animate-pulse" />
          ))}
        </div>
      ) : totalHits === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-white dark:bg-forest-900 border">
          <p className="font-serif text-2xl font-bold">No matching records found</p>
          <p className="text-sm opacity-75 mt-1">
            Try searching another monument, state, or hotel category.
          </p>
        </div>
      ) : (
        data && (
          <div className="space-y-8">
            {data.results.states.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-serif text-2xl font-bold">States & Union Territories</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {data.results.states.map((s) => (
                    <Link
                      key={s.id}
                      href={`/states/${s.slug}`}
                      className="p-4 rounded-2xl bg-white dark:bg-forest-900 border hover:shadow-card"
                    >
                      <h3 className="font-serif text-lg font-bold">{s.name}</h3>
                      <p className="text-xs opacity-80 mt-1">{s.tagline}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.results.attractions.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-serif text-2xl font-bold">
                  Tourist Attractions ({data.results.attractions.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {data.results.attractions.map((a) => (
                    <Link
                      key={a.id}
                      href={`/places/${a.slug}`}
                      className="rounded-2xl overflow-hidden bg-white dark:bg-forest-900 border hover:shadow-card"
                    >
                      <img src={a.imageUrl} alt={a.name} className="h-40 w-full object-cover" />
                      <div className="p-4">
                        <span className="text-[11px] font-bold text-gold-600">
                          {a.state.name} • {a.category}
                        </span>
                        <h3 className="font-serif text-base font-bold mt-1">{a.name}</h3>
                        <p className="text-xs opacity-80 mt-1 line-clamp-2">{a.summary}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.results.hotels.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-serif text-2xl font-bold">
                  Verified Hotels ({data.results.hotels.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {data.results.hotels.map((h) => (
                    <Link
                      key={h.id}
                      href={`/hotels?state=${h.state.slug}`}
                      className="p-4 rounded-2xl bg-white dark:bg-forest-900 border hover:shadow-card"
                    >
                      <span className="text-[11px] font-bold text-gold-600">
                        {h.state.name} • {h.category}
                      </span>
                      <h3 className="font-bold text-base mt-1">{h.name}</h3>
                      <p className="text-xs opacity-75 mt-1">{h.address}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {(data.results.transport.length > 0 ||
              data.results.restaurants.length > 0 ||
              data.results.experiences.length > 0) && (
              <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {data.results.experiences.length > 0 && (
                  <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border space-y-2">
                    <h3 className="font-serif text-lg font-bold">Experiences</h3>
                    {data.results.experiences.map((e) => (
                      <Link
                        key={e.id}
                        href={`/experiences?state=${e.state.slug}`}
                        className="block text-xs py-1.5 border-b last:border-0 hover:underline"
                      >
                        <strong>{e.title}</strong> ({e.state.name})
                      </Link>
                    ))}
                  </div>
                )}
                {data.results.restaurants.length > 0 && (
                  <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border space-y-2">
                    <h3 className="font-serif text-lg font-bold">Culinary Landmarks</h3>
                    {data.results.restaurants.map((r) => (
                      <div key={r.id} className="text-xs py-1.5 border-b last:border-0">
                        <strong>{r.name}</strong> ({r.state.name}) — {r.cuisineType}
                      </div>
                    ))}
                  </div>
                )}
                {data.results.transport.length > 0 && (
                  <div className="p-5 rounded-2xl bg-white dark:bg-forest-900 border space-y-2">
                    <h3 className="font-serif text-lg font-bold">Transport Hubs</h3>
                    {data.results.transport.map((t) => (
                      <Link
                        key={t.id}
                        href={`/transport?state=${t.state.slug}`}
                        className="block text-xs py-1.5 border-b last:border-0 hover:underline"
                      >
                        <strong>{t.name}</strong> ({t.transportKind}, {t.state.name})
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )
      )}
    </div>
  );
}
