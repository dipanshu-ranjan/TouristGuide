"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  BedDouble,
  Bus,
  Calendar,
  CloudSun,
  Compass,
  ExternalLink,
  Languages,
  MapPin,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Train,
  Utensils,
} from "lucide-react";
import { AttractionCard, AttractionCardData } from "@/frontend/components/common/AttractionCard";
import { IndiaInteractiveMap } from "@/frontend/components/maps/IndiaInteractiveMap";
import { WishlistButton } from "@/frontend/components/common/WishlistButton";
import { formatDateShort, formatInr, safeJsonParse } from "@/frontend/utils/format";
import { WeatherResult } from "@/integrations/providers";

interface StateDetailProps {
  state: {
    id: string;
    slug: string;
    name: string;
    code: string;
    type: string;
    region: string;
    capital: string;
    tagline: string;
    heroImage: string;
    heroAttribution: string;
    introduction: string;
    geography: string;
    history: string;
    culture: string;
    languages: string;
    traditionalFood: string;
    festivals: string;
    religiousHighlights: string;
    wildlifeHighlights: string;
    adventureHighlights: string;
    localMarkets: string;
    shopping: string;
    travelSafety: string;
    bestTimeToVisit: string;
    weatherOverview: string;
    suggestedItineraries: string;
    officialWebsite: string;
    officialBookingUrl: string | null;
    latitude: number;
    longitude: number;
    zoomLevel: number;
    sourceName: string;
    sourceUrl: string;
    verificationStatus: string;
    lastVerifiedAt: string;
    confidenceLevel: string;
    cities: {
      id: string;
      slug: string;
      name: string;
      description: string;
      bestSeason: string;
      nearestAirport: string | null;
      nearestRailway: string | null;
      imageUrl: string;
    }[];
    attractions: AttractionCardData[];
    hotels: {
      id: string;
      slug: string;
      name: string;
      category: string;
      starRating: number | null;
      address: string;
      imageUrl: string;
      indicativePriceMinInr: number | null;
      indicativePriceMaxInr: number | null;
      bookingUrl: string;
      distanceToAttraction: string | null;
    }[];
    airports: { id: string; iataCode: string; name: string; airportType: string; officialUrl: string; transportConnections: string }[];
    railwayStations: { id: string; stationCode: string; name: string; zone: string; majorConnections: string; officialUrl: string }[];
    busStations: { id: string; name: string; operator: string; majorRoutes: string; officialUrl: string }[];
    transportProviders: { id: string; name: string; mode: string; operatorType: string; description: string; bookingUrl: string }[];
    restaurants: { id: string; name: string; cuisineType: string; specialtyDishes: string; priceRange: string; address: string }[];
    experiences: { id: string; slug: string; title: string; category: string; duration: string; indicativeCostInr: number | null; imageUrl: string; officialBookingUrl: string }[];
  };
  weather: WeatherResult;
}

export function StateDetailClient({ state, weather }: StateDetailProps) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [unescoOnly, setUnescoOnly] = useState(false);

  const languages = safeJsonParse<string[]>(state.languages, []);
  const foods = safeJsonParse<{ name: string; description: string; type: string }[]>(
    state.traditionalFood,
    []
  );
  const festivals = safeJsonParse<{ name: string; month: string; description: string }[]>(
    state.festivals,
    []
  );
  const religious = safeJsonParse<string[]>(state.religiousHighlights, []);
  const wildlife = safeJsonParse<string[]>(state.wildlifeHighlights, []);
  const adventure = safeJsonParse<string[]>(state.adventureHighlights, []);
  const markets = safeJsonParse<{ name: string; city: string; specialty: string }[]>(
    state.localMarkets,
    []
  );
  const shopping = safeJsonParse<string[]>(state.shopping, []);
  const itineraries = safeJsonParse<
    { title: string; days: number; summary: string; stops: string[] }[]
  >(state.suggestedItineraries, []);

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(state.attractions.map((a) => a.category)))],
    [state.attractions]
  );

  const filteredAttractions = useMemo(
    () =>
      state.attractions.filter((a) => {
        if (selectedCategory !== "ALL" && a.category !== selectedCategory) return false;
        if (unescoOnly && !a.isUnesco) return false;
        return true;
      }),
    [state.attractions, selectedCategory, unescoOnly]
  );

  const mapMarkers = useMemo(
    () =>
      state.attractions.map((a: AttractionCardData & { latitude?: number; longitude?: number }) => ({
        id: a.id,
        title: a.name,
        subtitle: a.category,
        category: a.isUnesco ? "UNESCO World Heritage" : a.category,
        latitude: Number((a as unknown as { latitude: number }).latitude),
        longitude: Number((a as unknown as { longitude: number }).longitude),
        href: `/places/${a.slug}`,
        kind: "ATTRACTION" as const,
      })),
    [state.attractions]
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative min-h-[58vh] flex items-end bg-forest-950 overflow-hidden">
        <img
          src={state.heroImage}
          alt={state.name}
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/55 to-forest-950/30" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gold-500 text-forest-950">
                  {state.type === "UNION_TERRITORY" ? "Union Territory" : "State"} • {state.region}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/15 text-cream-100 backdrop-blur-md">
                  Capital: {state.capital}
                </span>
              </div>
              <h1 className="font-serif text-4xl sm:text-6xl font-bold text-white">
                {state.name}
              </h1>
              <p className="mt-2 text-lg text-cream-200 max-w-3xl">{state.tagline}</p>
            </div>

            <div className="flex items-center gap-3">
              <WishlistButton itemType="STATE" targetId={state.id} className="p-3" />
              <a
                href={state.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 text-xs font-bold shadow-md"
              >
                Official Tourism Portal <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-cream-300/80">
            Photo Attribution: {state.heroAttribution}
          </p>
        </div>
      </section>

      {/* Quick Anchor Bar */}
      <nav className="sticky top-16 z-30 bg-cream-50/95 dark:bg-forest-950/95 backdrop-blur-md border-b border-forest-900/10 dark:border-gold-300/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-4 overflow-x-auto py-3 text-xs font-semibold">
          {[
            { href: "#overview", label: "Overview & Culture" },
            { href: "#attractions", label: `Attractions (${state.attractions.length})` },
            { href: "#cities", label: `Cities (${state.cities.length})` },
            { href: "#pillars", label: "Spiritual, Wildlife & Adventure" },
            { href: "#food-festivals", label: "Cuisine, Festivals & Markets" },
            { href: "#transport", label: "Transport" },
            { href: "#stays", label: `Hotels (${state.hotels.length})` },
            { href: "#itineraries", label: "Itineraries & Safety" },
          ].map((tab) => (
            <a
              key={tab.href}
              href={tab.href}
              className="whitespace-nowrap px-3 py-1.5 rounded-full bg-sand-100 dark:bg-forest-900 hover:bg-forest-700 hover:text-white transition-colors"
            >
              {tab.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* 1. OVERVIEW, GEOGRAPHY, HISTORY, CULTURE & WEATHER */}
        <section id="overview" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="font-serif text-3xl font-bold mb-3">Introduction</h2>
              <p className="text-forest-800 dark:text-cream-200 leading-relaxed">
                {state.introduction}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
                <h3 className="font-serif text-lg font-bold mb-2">Geography</h3>
                <p className="text-sm text-forest-700 dark:text-cream-300 leading-relaxed">
                  {state.geography}
                </p>
              </div>
              <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
                <h3 className="font-serif text-lg font-bold mb-2">History</h3>
                <p className="text-sm text-forest-700 dark:text-cream-300 leading-relaxed">
                  {state.history}
                </p>
              </div>
            </div>

            <div className="rounded-2xl p-6 bg-sand-100 dark:bg-forest-900/70 border border-forest-900/10 dark:border-gold-300/15">
              <h3 className="font-serif text-xl font-bold mb-2">Culture & Heritage</h3>
              <p className="text-sm text-forest-800 dark:text-cream-200 leading-relaxed">
                {state.culture}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 dark:text-gold-300 mr-1">
                  <Languages className="h-3.5 w-3.5" /> Spoken Languages:
                </span>
                {languages.map((lang) => (
                  <span
                    key={lang}
                    className="px-2.5 py-0.5 rounded-full text-xs bg-white dark:bg-forest-800 border border-forest-900/10"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Weather, Best Time, Source Registry */}
          <aside className="space-y-5">
            <div className="rounded-2xl p-6 bg-forest-900 text-cream-100 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">
                  <CloudSun className="h-4 w-4" /> Weather & Season
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10">
                  {weather.mode === "LIVE_API" ? "LIVE API" : "Seasonal Reference"}
                </span>
              </div>

              {weather.mode === "LIVE_API" && weather.temperatureC !== undefined && (
                <div className="mb-4 pb-3 border-b border-white/15 flex items-baseline justify-between">
                  <div>
                    <p className="text-3xl font-bold text-gold-300">{weather.temperatureC}°C</p>
                    <p className="text-xs capitalize text-cream-200">
                      {weather.city} • {weather.condition}
                    </p>
                  </div>
                  <div className="text-right text-xs text-cream-300">
                    <p>Humidity: {weather.humidity}%</p>
                    <p>Wind: {weather.windKmh} km/h</p>
                  </div>
                </div>
              )}

              <p className="text-xs font-semibold text-gold-300 mb-1">Best Time to Visit</p>
              <p className="text-sm leading-relaxed mb-3">{state.bestTimeToVisit}</p>
              <p className="text-xs text-cream-200/85 leading-relaxed">{state.weatherOverview}</p>
              <p className="mt-3 text-[10px] text-cream-300/70">
                Weather source: {weather.sourceName}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Verified Source Metadata
              </div>
              <p>
                <strong>Source:</strong> {state.sourceName}
              </p>
              <p>
                <strong>Last Verified:</strong> {formatDateShort(state.lastVerifiedAt)} •{" "}
                <strong>Confidence:</strong> {state.confidenceLevel}
              </p>
              <a
                href={state.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-forest-700 dark:text-gold-300 underline font-semibold pt-1"
              >
                Visit Official State Portal <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </aside>
        </section>

        {/* 2. FAMOUS ATTRACTIONS & INTERACTIVE MAP */}
        <section id="attractions" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl font-bold">
                Famous Tourist Attractions in {state.name}
              </h2>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
                Verified coordinates, timings, ASI/state fees, and transport connectivity.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    selectedCategory === cat
                      ? "bg-forest-700 text-white"
                      : "bg-sand-100 dark:bg-forest-800 hover:bg-sand-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUnescoOnly((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  unescoOnly
                    ? "bg-gold-500 text-forest-950 border-gold-500"
                    : "border-gold-500/40 text-forest-800 dark:text-gold-300"
                }`}
              >
                <Award className="h-3.5 w-3.5" /> UNESCO Only
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAttractions.map((attr) => (
              <AttractionCard key={attr.id} item={attr} />
            ))}
          </div>

          <div className="pt-4">
            <h3 className="font-serif text-xl font-bold mb-3">
              {state.name} Interactive Map
            </h3>
            <IndiaInteractiveMap
              markers={mapMarkers}
              selectedStateName={state.name}
              center={[state.latitude, state.longitude]}
              zoom={state.zoomLevel}
              heightClass="h-[400px]"
            />
          </div>
        </section>

        {/* 3. CITIES & HUBS */}
        <section id="cities" className="space-y-6">
          <h2 className="font-serif text-3xl font-bold">Major Cities & Travel Hubs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {state.cities.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl overflow-hidden border border-forest-900/10 dark:border-gold-300/15 bg-white dark:bg-forest-900 shadow-card"
              >
                <img src={c.imageUrl} alt={c.name} className="h-40 w-full object-cover" />
                <div className="p-5 space-y-2">
                  <h3 className="font-serif text-xl font-bold">{c.name}</h3>
                  <p className="text-sm text-forest-700 dark:text-cream-300">{c.description}</p>
                  <div className="pt-2 text-xs space-y-1 text-forest-600 dark:text-cream-300">
                    {c.nearestAirport && <p>✈ {c.nearestAirport}</p>}
                    {c.nearestRailway && <p>🚆 {c.nearestRailway}</p>}
                    <p>🗓 Best: {c.bestSeason}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. SPIRITUAL, WILDLIFE & ADVENTURE PILLARS */}
        <section id="pillars" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
            <Sparkles className="h-6 w-6 text-gold-600 mb-3" />
            <h3 className="font-serif text-xl font-bold mb-3">Religious & Spiritual Sites</h3>
            <ul className="space-y-2 text-sm text-forest-700 dark:text-cream-300 list-disc pl-4">
              {religious.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
            <Compass className="h-6 w-6 text-emerald-700 dark:text-emerald-400 mb-3" />
            <h3 className="font-serif text-xl font-bold mb-3">Wildlife & National Parks</h3>
            <ul className="space-y-2 text-sm text-forest-700 dark:text-cream-300 list-disc pl-4">
              {wildlife.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
            <MapPin className="h-6 w-6 text-gold-600 mb-3" />
            <h3 className="font-serif text-xl font-bold mb-3">Adventure Tourism</h3>
            <ul className="space-y-2 text-sm text-forest-700 dark:text-cream-300 list-disc pl-4">
              {adventure.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5. TRADITIONAL CUISINE, FESTIVALS, MARKETS & SHOPPING */}
        <section id="food-festivals" className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
              <h3 className="font-serif text-2xl font-bold flex items-center gap-2 mb-4">
                <Utensils className="h-5 w-5 text-gold-600" /> Traditional Cuisine
              </h3>
              <div className="space-y-4">
                {foods.map((f) => (
                  <div key={f.name} className="pb-3 border-b border-forest-900/10 last:border-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm">{f.name}</h4>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-sand-100 dark:bg-forest-800">
                        {f.type}
                      </span>
                    </div>
                    <p className="text-xs text-forest-700 dark:text-cream-300 mt-1">
                      {f.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15">
              <h3 className="font-serif text-2xl font-bold flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-gold-600" /> Major Festivals
              </h3>
              <div className="space-y-4">
                {festivals.map((fest) => (
                  <div key={fest.name} className="pb-3 border-b border-forest-900/10 last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold text-sm">{fest.name}</h4>
                      <span className="text-[11px] font-semibold text-gold-600 dark:text-gold-300 shrink-0">
                        {fest.month}
                      </span>
                    </div>
                    <p className="text-xs text-forest-700 dark:text-cream-300 mt-1">
                      {fest.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-6 bg-sand-100 dark:bg-forest-900/70 border border-forest-900/10 dark:border-gold-300/15 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-serif text-xl font-bold flex items-center gap-2 mb-3">
                <ShoppingBag className="h-5 w-5 text-gold-600" /> Local Markets
              </h3>
              <ul className="space-y-2.5 text-sm">
                {markets.map((m) => (
                  <li key={m.name}>
                    <strong>{m.name}</strong> ({m.city}) — {m.specialty}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold mb-3">Signature Crafts & Shopping</h3>
              <ul className="space-y-2 text-sm list-disc pl-4">
                {shopping.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 6. TRANSPORTATION CONNECTIVITY */}
        <section id="transport" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-serif text-3xl font-bold">Transportation & Connectivity</h2>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
                Verified airports, railway junctions, bus terminals, and official transit links.
              </p>
            </div>
            <Link
              href={`/transport?state=${state.slug}`}
              className="text-sm font-semibold text-forest-700 dark:text-gold-300 underline"
            >
              Open Full Route Calculator →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-3">
              <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                <Plane className="h-4 w-4 text-sky-600" /> Airports
              </h3>
              {state.airports.map((ap) => (
                <div key={ap.id} className="text-xs space-y-1 pb-2 border-b last:border-0">
                  <p className="font-bold">
                    {ap.name} ({ap.iataCode})
                  </p>
                  <p className="opacity-85">{ap.transportConnections}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-3">
              <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                <Train className="h-4 w-4 text-red-600" /> Major Railway Stations
              </h3>
              {state.railwayStations.map((rs) => (
                <div key={rs.id} className="text-xs space-y-1 pb-2 border-b last:border-0">
                  <p className="font-bold">
                    {rs.name} ({rs.stationCode})
                  </p>
                  <p className="opacity-85">{rs.majorConnections}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-3">
              <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                <Bus className="h-4 w-4 text-emerald-700" /> Public Transit & Bus Hubs
              </h3>
              {state.transportProviders.map((tp) => (
                <div key={tp.id} className="text-xs space-y-1 pb-2 border-b last:border-0">
                  <p className="font-bold">
                    {tp.name} ({tp.mode})
                  </p>
                  <p className="opacity-85">{tp.description}</p>
                  <a
                    href={tp.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-forest-700 dark:text-gold-300 underline font-semibold"
                  >
                    Official Portal <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. VERIFIED ACCOMMODATIONS */}
        <section id="stays" className="space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-serif text-3xl font-bold flex items-center gap-2">
                <BedDouble className="h-6 w-6 text-gold-600" /> Verified Hotels & State Stays
              </h2>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
                Indicative published ranges; confirm live tariffs on each property&apos;s official website.
              </p>
            </div>
            <Link
              href={`/hotels?state=${state.slug}`}
              className="text-sm font-semibold text-forest-700 dark:text-gold-300 underline"
            >
              Filter Hotels →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {state.hotels.map((h) => (
              <div
                key={h.id}
                className="rounded-2xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card flex flex-col justify-between"
              >
                <div>
                  <img src={h.imageUrl} alt={h.name} className="h-44 w-full object-cover" />
                  <div className="p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600 dark:text-gold-300">
                      {h.category}
                    </span>
                    <h3 className="font-serif text-lg font-bold mt-1">{h.name}</h3>
                    <p className="text-xs text-forest-600 dark:text-cream-300 mt-1">{h.address}</p>
                    {h.distanceToAttraction && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-2 font-medium">
                        {h.distanceToAttraction}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-5 pb-5 pt-3 border-t border-forest-900/10 flex items-center justify-between">
                  <span className="text-xs font-bold">
                    {h.indicativePriceMinInr
                      ? `From ${formatInr(h.indicativePriceMinInr)} (Indicative)`
                      : "Official Tariff"}
                  </span>
                  <a
                    href={h.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-forest-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    Book / Info <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8. SUGGESTED ITINERARIES & TRAVEL SAFETY */}
        <section id="itineraries" className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-4">
            <h2 className="font-serif text-2xl font-bold">Suggested Travel Itineraries</h2>
            {itineraries.map((it) => (
              <div
                key={it.title}
                className="p-4 rounded-xl bg-sand-100 dark:bg-forest-800/70 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base">{it.title}</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-forest-700 text-white">
                    {it.days} Days
                  </span>
                </div>
                <p className="text-xs text-forest-700 dark:text-cream-300">{it.summary}</p>
                <p className="text-xs font-medium text-forest-900 dark:text-gold-300">
                  Route: {it.stops.join(" → ")}
                </p>
              </div>
            ))}
            <Link
              href={`/planner?state=${state.slug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-700 text-white text-xs font-semibold hover:bg-forest-600"
            >
              Customize in Smart Trip Planner →
            </Link>
          </div>

          <div className="rounded-2xl p-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 space-y-3">
            <h2 className="font-serif text-2xl font-bold flex items-center gap-2 text-amber-900 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5" /> Travel Safety & Seasonal Advisories
            </h2>
            <p className="text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
              {state.travelSafety}
            </p>
            {state.officialBookingUrl && (
              <a
                href={state.officialBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300 underline pt-2"
              >
                Check Official {state.name} Booking & Advisory Portal{" "}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
