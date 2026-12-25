"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, MapPin, Search, ShieldCheck, Sparkles } from "lucide-react";
import { Tilt3DCard } from "@/frontend/components/ui/Tilt3DCard";
import { India3DSpatialStage } from "@/frontend/components/visuals/India3DSpatialStage";

const FLAGSHIP_SLUGS = new Set([
  "bihar",
  "madhya-pradesh",
  "delhi",
  "uttar-pradesh",
  "himachal-pradesh",
  "kerala",
]);

export interface DirectoryStateItem {
  id: string;
  slug: string;
  name: string;
  code: string;
  type: string;
  region: string;
  capital: string;
  tagline: string;
  introduction: string;
  heroImage: string;
  latitude: number;
  longitude: number;
  verificationStatus: string;
  _count: {
    attractions: number;
    cities: number;
    hotels: number;
  };
}

export function StatesDirectoryClient({ states }: { states: DirectoryStateItem[] }) {
  const [filterMode, setFilterMode] = useState<"ALL" | "STATE" | "UNION_TERRITORY" | "FLAGSHIP">(
    "ALL"
  );
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return states.filter((s) => {
      if (filterMode === "STATE" && s.type !== "STATE") return false;
      if (filterMode === "UNION_TERRITORY" && s.type !== "UNION_TERRITORY") return false;
      if (filterMode === "FLAGSHIP" && !FLAGSHIP_SLUGS.has(s.slug)) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.capital.toLowerCase().includes(q) &&
        !s.region.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [states, filterMode, query]);

  const totalStates = states.filter((s) => s.type === "STATE").length;
  const totalUTs = states.filter((s) => s.type === "UNION_TERRITORY").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <Compass className="h-3.5 w-3.5" /> Complete India Coverage
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold mt-2">
          All {totalStates} Indian States & {totalUTs} Union Territories
        </h1>
        <p className="mt-3 text-base text-forest-700 dark:text-cream-300 leading-relaxed">
          Explore every Indian State and Union Territory in interactive 3D and touch-responsive
          cards—featuring 6 flagship deep-dive destinations alongside complete regional guides,
          verified capitals, official tourism portals, and landmark highlights.
        </p>
      </div>

      {/* Interactive 3D Spatial India Visualization */}
      <India3DSpatialStage
        states={states.map((s) => ({
          ...s,
          isFlagship: FLAGSHIP_SLUGS.has(s.slug),
        }))}
      />

      {/* Filter Tabs & Search */}
      <div className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-card">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "ALL", label: `All ${states.length} Regions` },
            { id: "STATE", label: `${totalStates} States` },
            { id: "UNION_TERRITORY", label: `${totalUTs} Union Territories` },
            { id: "FLAGSHIP", label: "6 Flagship Deep Guides" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filterMode === tab.id
                  ? "bg-forest-700 text-white"
                  : "bg-sand-100 dark:bg-forest-800 hover:bg-sand-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search state, UT, capital..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs bg-cream-50 dark:bg-forest-950"
          />
        </div>
      </div>

      {/* 3D Touch-Interactive Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((state) => {
          const isFlagship = FLAGSHIP_SLUGS.has(state.slug);
          return (
            <Tilt3DCard key={state.id} className="rounded-3xl" maxTiltDeg={10}>
              <Link
                href={`/states/${state.slug}`}
                className="group rounded-3xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card hover:shadow-luxury transition-all flex flex-col h-full"
              >
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={state.heroImage}
                    alt={state.name}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 via-forest-950/20 to-transparent" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-forest-950/80 text-gold-300">
                      {state.type === "UNION_TERRITORY" ? "Union Territory" : "State"} •{" "}
                      {state.code}
                    </span>
                    {isFlagship && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-gold-500 text-forest-950">
                        <Sparkles className="h-3 w-3" /> Deep Guide
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <h2 className="font-serif text-2xl font-bold">{state.name}</h2>
                    <p className="text-xs text-cream-200 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 text-gold-300" /> Capital: {state.capital} •{" "}
                      {state.region}
                    </p>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-sm font-medium text-forest-800 dark:text-cream-100">
                      {state.tagline}
                    </p>
                    <p className="text-xs text-forest-600 dark:text-cream-300 mt-2 line-clamp-3">
                      {state.introduction}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-forest-900/10 dark:border-gold-300/10 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-forest-700 dark:text-cream-200">
                      <span>{state._count.attractions} Attractions</span>
                      <span>{state._count.cities} Hubs</span>
                      <span>{state._count.hotels} Stays</span>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" /> {state.verificationStatus}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-forest-800 dark:text-gold-300">
                        Open Guide <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </Tilt3DCard>
          );
        })}
      </div>
    </div>
  );
}
