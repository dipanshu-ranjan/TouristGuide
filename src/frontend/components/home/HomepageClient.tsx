"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Calendar,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  Plane,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Train,
  Users,
} from "lucide-react";
import { useApp } from "@/frontend/components/providers/AppProviders";
import { AttractionCard, AttractionCardData } from "@/frontend/components/common/AttractionCard";
import { AnimatedCounter } from "@/frontend/components/common/AnimatedCounter";
import {
  TourismStatsDashboard,
  StatItem,
} from "@/frontend/components/analytics/TourismStatsDashboard";
import { NewsletterForm } from "@/frontend/components/common/NewsletterForm";
import { IndiaInteractiveMap } from "@/frontend/components/maps/IndiaInteractiveMap";
import { WishlistButton } from "@/frontend/components/common/WishlistButton";
import { Tilt3DCard } from "@/frontend/components/ui/Tilt3DCard";
import { India3DSpatialStage } from "@/frontend/components/visuals/India3DSpatialStage";
import { formatInr, safeJsonParse } from "@/frontend/utils/format";

const FLAGSHIP_SLUGS = new Set([
  "bihar",
  "madhya-pradesh",
  "delhi",
  "uttar-pradesh",
  "himachal-pradesh",
  "kerala",
]);

interface HomeStateItem {
  id: string;
  slug: string;
  name: string;
  code: string;
  type: string;
  region: string;
  capital: string;
  tagline: string;
  heroImage: string;
  bestTimeToVisit: string;
  latitude: number;
  longitude: number;
  _count: {
    attractions: number;
    cities: number;
    hotels: number;
  };
}

interface HomeHotelItem {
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
  sourceName: string;
  state: { slug: string; name: string };
}

interface HomeExperienceItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  duration: string;
  bestSeason: string;
  indicativeCostInr: number | null;
  description: string;
  imageUrl: string;
  officialBookingUrl: string;
  state: { slug: string; name: string };
}

interface HomeCircuitItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  durationDays: number;
  statesJson: string;
  highlightsJson: string;
  description: string;
  imageUrl: string;
  bestSeason: string;
}

interface HomeReviewItem {
  id: string;
  rating: number;
  title: string;
  comment: string;
  visitDate: string;
  isVerifiedVisit: boolean;
  verificationMethod: string | null;
  user: { name: string; homeCity: string | null };
  attraction: { name: string; slug: string } | null;
  state: { name: string; slug: string } | null;
}

interface HomepageClientProps {
  states: HomeStateItem[];
  popularCities: {
    id: string;
    slug: string;
    name: string;
    imageUrl: string;
    bestSeason: string;
    state: { slug: string; name: string };
  }[];
  featuredAttractions: AttractionCardData[];
  hotels: HomeHotelItem[];
  experiences: HomeExperienceItem[];
  circuits: HomeCircuitItem[];
  stats: StatItem[];
  reviews: HomeReviewItem[];
  mapMarkers: {
    id: string;
    title: string;
    subtitle: string;
    category: string;
    latitude: number;
    longitude: number;
    href: string;
    kind: "STATE" | "ATTRACTION";
  }[];
  totals: {
    attractions: number;
    unescoSites: number;
    hotels: number;
    airports: number;
  };
}

export function HomepageClient({
  states,
  popularCities,
  featuredAttractions,
  hotels,
  experiences,
  circuits,
  stats,
  reviews,
  mapMarkers,
  totals,
}: HomepageClientProps) {
  const { t } = useApp();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [travelers, setTravelers] = useState(2);
  const [stateFilter, setStateFilter] = useState<"FLAGSHIP" | "STATE" | "UNION_TERRITORY" | "ALL">("FLAGSHIP");

  // Inline Transport & Route Estimator state
  const ROUTE_HUBS = [
    { label: "New Delhi (NDLS)", lat: 28.6429, lng: 77.2191 },
    { label: "Agra (Taj Mahal)", lat: 27.1751, lng: 78.0421 },
    { label: "Jaipur (Rajasthan)", lat: 26.9197, lng: 75.7878 },
    { label: "Varanasi (UP)", lat: 25.3267, lng: 82.9866 },
    { label: "Bodh Gaya (Bihar)", lat: 24.6961, lng: 84.9914 },
    { label: "Bhopal (MP)", lat: 23.2683, lng: 77.4135 },
    { label: "Shimla (Himachal)", lat: 31.1048, lng: 77.1734 },
    { label: "Kochi (Kerala)", lat: 9.9693, lng: 76.2913 },
  ];
  const [routeFrom, setRouteFrom] = useState(0);
  const [routeTo, setRouteTo] = useState(1);
  const [routeOutput, setRouteOutput] = useState<{
    distanceKm: number;
    estimatedDriveMinutes?: number;
    sourceName: string;
  } | null>(null);
  const [routeBusy, setRouteBusy] = useState(false);

  // Inline Quick Trip Planner state
  const [quickPlanState, setQuickPlanState] = useState("kerala");
  const [quickPlanDays, setQuickPlanDays] = useState(3);
  const [quickPlanResult, setQuickPlanResult] = useState<{
    title: string;
    estimatedTotalInr: number;
    days: { dayNumber: number; title: string; items: { title: string; startTime: string }[] }[];
  } | null>(null);
  const [quickPlanBusy, setQuickPlanBusy] = useState(false);

  const calcInlineRoute = async () => {
    setRouteBusy(true);
    try {
      const a = ROUTE_HUBS[routeFrom];
      const b = ROUTE_HUBS[routeTo];
      const res = await fetch("/api/transport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromLat: a.lat, fromLng: a.lng, toLat: b.lat, toLng: b.lng }),
      });
      const json = await res.json();
      setRouteOutput(json.route ?? null);
    } finally {
      setRouteBusy(false);
    }
  };

  const runInlinePlanner = async () => {
    setQuickPlanBusy(true);
    try {
      const start = new Date();
      const end = new Date(Date.now() + (quickPlanDays - 1) * 86_400_000);
      const res = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startingCity: "New Delhi",
          destinationStates: [quickPlanState],
          startDate: start.toISOString().split("T")[0],
          endDate: end.toISOString().split("T")[0],
          travelersCount: travelers,
          totalBudgetInr: 45000,
          interests: ["Heritage", "Spiritual", "Hill Station", "Beach"],
          preferredTransport: "TRAIN",
          hotelCategory: "State Tourism",
        }),
      });
      const json = await res.json();
      setQuickPlanResult(json.itinerary ?? null);
    } finally {
      setQuickPlanBusy(false);
    }
  };

  const heroImage =
    featuredAttractions[0]?.imageUrl || states[3]?.heroImage || states[0]?.heroImage;

  const visibleStates = states.filter((s) => {
    if (stateFilter === "FLAGSHIP") return FLAGSHIP_SLUGS.has(s.slug);
    if (stateFilter === "STATE") return s.type === "STATE";
    if (stateFilter === "UNION_TERRITORY") return s.type === "UNION_TERRITORY";
    return true;
  });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (travelDate) params.set("date", travelDate);
    params.set("travelers", String(travelers));
    router.push(searchQuery.trim() ? `/search?${params.toString()}` : `/explore?${params.toString()}`);
  };

  return (
    <div className="overflow-x-hidden">
      {/* FULL-SCREEN HERO SECTION */}
      <section className="relative min-h-[86vh] flex items-center justify-center overflow-hidden bg-forest-950">
        {heroImage && (
          <img
            src={heroImage}
            alt="Incredible India Heritage Landscape"
            className="absolute inset-0 h-full w-full object-cover opacity-55 scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-forest-950/80 via-forest-950/55 to-forest-950/90" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-dark text-gold-300 text-xs font-semibold tracking-widest uppercase mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              {t.hero.badge}
            </span>
            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-[1.08]">
              {t.hero.title}
            </h1>
            <p className="mt-5 max-w-2xl mx-auto text-base sm:text-xl text-cream-200/95 leading-relaxed">
              {t.hero.subtitle}
            </p>
          </motion.div>

          {/* Hero Search Bar */}
          <motion.form
            onSubmit={handleHeroSearch}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="mt-10 glass-panel rounded-2xl p-3 sm:p-4 shadow-luxury max-w-4xl mx-auto"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-left">
              <div className="md:col-span-5 relative">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-forest-700 dark:text-gold-300 mb-1 px-1">
                  Destination or Interest
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 text-forest-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/20 text-sm text-forest-900 dark:text-cream-100 focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-forest-700 dark:text-gold-300 mb-1 px-1">
                  {t.hero.dateLabel}
                </label>
                <div className="relative">
                  <Calendar className="h-4 w-4 text-forest-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/20 text-sm text-forest-900 dark:text-cream-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-forest-700 dark:text-gold-300 mb-1 px-1">
                  {t.hero.travelersLabel}
                </label>
                <div className="relative">
                  <Users className="h-4 w-4 text-forest-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    aria-label="Number of travelers"
                    value={travelers}
                    onChange={(e) => setTravelers(Number(e.target.value))}
                    className="w-full pl-9 pr-2 py-2.5 rounded-xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/20 text-sm text-forest-900 dark:text-cream-100 focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "Traveler" : "Travelers"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-2 pt-4 md:pt-5">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-forest-700 hover:bg-forest-600 text-cream-50 font-semibold text-sm flex items-center justify-center gap-1.5 shadow-md transition-colors"
                >
                  {t.hero.exploreBtn}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.form>

          {/* Quick State Pills */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {states
              .filter((s) => FLAGSHIP_SLUGS.has(s.slug))
              .map((s) => (
                <Link
                  key={s.slug}
                  href={`/states/${s.slug}`}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/15 hover:bg-gold-500 hover:text-forest-950 text-cream-100 border border-white/20 backdrop-blur-md transition-all"
                >
                  {s.name}
                </Link>
              ))}
            <Link
              href="/states"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-gold-500/90 hover:bg-gold-400 text-forest-950 transition-all"
            >
              + All 28 States & 8 UTs →
            </Link>
          </div>
        </div>
      </section>

      {/* TRUST STRIP & ANIMATED PLATFORM STATS */}
      <section className="bg-forest-900 text-cream-100 py-8 border-y border-gold-400/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <p className="font-serif text-3xl font-bold text-gold-300">
              <AnimatedCounter target={states.length} />
            </p>
            <p className="text-xs uppercase tracking-wider text-cream-300 mt-1">
              All 28 States & 8 UTs Covered
            </p>
          </div>
          <div>
            <p className="font-serif text-3xl font-bold text-gold-300">
              <AnimatedCounter target={totals.attractions} suffix="+" />
            </p>
            <p className="text-xs uppercase tracking-wider text-cream-300 mt-1">
              Verified Attractions
            </p>
          </div>
          <div>
            <p className="font-serif text-3xl font-bold text-gold-300">
              <AnimatedCounter target={totals.unescoSites} />
            </p>
            <p className="text-xs uppercase tracking-wider text-cream-300 mt-1">
              UNESCO Heritage Landmarks
            </p>
          </div>
          <div>
            <p className="font-serif text-3xl font-bold text-gold-300">
              <AnimatedCounter target={totals.airports} />
            </p>
            <p className="text-xs uppercase tracking-wider text-cream-300 mt-1">
              Connected AAI Airports
            </p>
          </div>
        </div>
      </section>

      {/* A. POPULAR DESTINATIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
              Curated Cities & Valleys
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              {t.sections.popularDestinations}
            </h2>
          </div>
          <Link
            href="/places"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 dark:text-gold-300 hover:underline"
          >
            Browse all destinations <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {popularCities.slice(0, 8).map((city) => (
            <Link
              key={city.id}
              href={`/states/${city.state.slug}#cities`}
              className="group relative h-64 rounded-2xl overflow-hidden shadow-card hover:shadow-luxury transition-all"
            >
              <img
                src={city.imageUrl}
                alt={city.name}
                loading="lazy"
                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-950/25 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <span className="text-[11px] uppercase tracking-wider text-gold-300 font-semibold">
                  {city.state.name}
                </span>
                <h3 className="font-serif text-xl font-bold mt-0.5">{city.name}</h3>
                <p className="text-xs text-cream-200/90 mt-1">Best: {city.bestSeason}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* B. EXPLORE INDIA BY STATE & UT (3D TOUCH CARDS) */}
      <section className="bg-sand-100 dark:bg-forest-900/40 py-16 border-y border-forest-900/10 dark:border-gold-300/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
                28 States & 8 Union Territories • 3D Touch Cards
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
                {t.sections.exploreByState}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "FLAGSHIP", label: "6 Flagship Guides" },
                { id: "STATE", label: "All 28 States" },
                { id: "UNION_TERRITORY", label: "8 Union Territories" },
                { id: "ALL", label: `All ${states.length} Regions` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStateFilter(tab.id as typeof stateFilter)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    stateFilter === tab.id
                      ? "bg-forest-700 text-white"
                      : "bg-white dark:bg-forest-900 hover:bg-sand-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <Link
                href="/states"
                className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 dark:text-gold-300 hover:underline ml-2"
              >
                Full Directory <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {visibleStates.map((s) => (
              <Tilt3DCard key={s.id} className="rounded-3xl" maxTiltDeg={10}>
                <Link
                  href={`/states/${s.slug}`}
                  className="group rounded-3xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card hover:shadow-luxury transition-all flex flex-col h-full"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={s.heroImage}
                      alt={s.name}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 via-transparent to-transparent" />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-forest-950/75 text-gold-300 backdrop-blur-md">
                        {s.type === "UNION_TERRITORY" ? "Union Territory" : s.region}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <h3 className="font-serif text-2xl font-bold">{s.name}</h3>
                      <p className="text-xs text-cream-200">Capital: {s.capital}</p>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <p className="text-sm text-forest-700 dark:text-cream-300 line-clamp-2">
                      {s.tagline}
                    </p>
                    <div className="mt-4 pt-3 border-t border-forest-900/10 dark:border-gold-300/10 flex items-center justify-between text-xs font-medium text-forest-800 dark:text-cream-200">
                      <span>{s._count.attractions} Attractions • {s._count.cities} Hubs</span>
                      <span className="text-forest-700 dark:text-gold-300 font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                        State Guide <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </Tilt3DCard>
            ))}
          </div>
        </div>
      </section>

      {/* C. FEATURED TOURIST ATTRACTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
              UNESCO & Iconic Landmarks
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              {t.sections.featuredAttractions}
            </h2>
          </div>
          <Link
            href="/places"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 dark:text-gold-300 hover:underline"
          >
            View all {totals.attractions} places <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredAttractions.slice(0, 6).map((item) => (
            <AttractionCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* D. RECOMMENDED VERIFIED HOTELS */}
      <section className="bg-sand-100 dark:bg-forest-900/40 py-16 border-y border-forest-900/10 dark:border-gold-300/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
                Official State & Heritage Stays
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
                {t.sections.recommendedHotels}
              </h2>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
                Indicative published tariffs shown below; click through to official property portals for live availability.
              </p>
            </div>
            <Link
              href="/hotels"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 dark:text-gold-300 hover:underline"
            >
              Explore all stays <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {hotels.slice(0, 3).map((hotel) => (
              <div
                key={hotel.id}
                className="rounded-2xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={hotel.imageUrl}
                      alt={hotel.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-forest-950/80 text-gold-300">
                      {hotel.category}
                    </div>
                    <div className="absolute top-3 right-3">
                      <WishlistButton itemType="HOTEL" targetId={hotel.id} />
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-forest-600 dark:text-gold-300 font-semibold">
                      <span>{hotel.state.name}</span>
                      {hotel.starRating && (
                        <span className="inline-flex items-center gap-0.5">
                          {Array.from({ length: hotel.starRating }).map((_, idx) => (
                            <Star key={idx} className="h-3 w-3 fill-gold-500 text-gold-500" />
                          ))}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-lg font-bold mt-1">{hotel.name}</h3>
                    <p className="text-xs text-forest-600 dark:text-cream-300 mt-1 flex items-start gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gold-600" />
                      {hotel.address}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-forest-900/10 dark:border-gold-300/10 flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-forest-600 dark:text-cream-300">
                      Indicative Range / Night
                    </span>
                    <span className="font-bold text-sm text-forest-900 dark:text-gold-300">
                      {hotel.indicativePriceMinInr
                        ? `${formatInr(hotel.indicativePriceMinInr)} – ${formatInr(
                            hotel.indicativePriceMaxInr ?? hotel.indicativePriceMinInr
                          )}`
                        : "Check Official Tariff"}
                    </span>
                  </div>
                  <a
                    href={hotel.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-forest-700 hover:bg-forest-600 text-cream-50 text-xs font-semibold"
                  >
                    Official Site <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* E. ADVENTURE & CULTURAL EXPERIENCES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
              Immersive Journeys
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              {t.sections.experiences}
            </h2>
          </div>
          <Link
            href="/experiences"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 dark:text-gold-300 hover:underline"
          >
            All experiences <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {experiences.slice(0, 3).map((exp) => (
            <div
              key={exp.id}
              className="rounded-2xl overflow-hidden border border-forest-900/10 dark:border-gold-300/15 bg-white dark:bg-forest-900 shadow-card flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48">
                  <img
                    src={exp.imageUrl}
                    alt={exp.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-forest-950/80 text-gold-300">
                    {exp.category}
                  </span>
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-gold-600 dark:text-gold-300">
                    {exp.state.name} • {exp.duration}
                  </p>
                  <h3 className="font-serif text-lg font-bold mt-1">{exp.title}</h3>
                  <p className="text-sm text-forest-700 dark:text-cream-300 mt-2 line-clamp-3">
                    {exp.description}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5 flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {exp.indicativeCostInr ? `Indicative: ${formatInr(exp.indicativeCostInr)}` : "Free / Public"}
                </span>
                <Link
                  href={`/experiences?state=${exp.state.slug}`}
                  className="font-semibold text-forest-700 dark:text-gold-300 hover:underline"
                >
                  Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* F. 3D SPATIAL VISUALIZATION & INTERACTIVE INDIA MAP */}
      <section className="bg-sand-100 dark:bg-forest-900/40 py-16 border-y border-forest-900/10 dark:border-gold-300/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <India3DSpatialStage
            states={states.map((s) => ({
              ...s,
              isFlagship: FLAGSHIP_SLUGS.has(s.slug),
            }))}
          />

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
                OpenStreetMap + GeoJSON Boundaries
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
                {t.sections.interactiveMap}
              </h2>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
                Click any state boundary or marker to explore verified attractions, airports, and
                guides across all 28 States & 8 Union Territories.
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-cream-50 text-sm font-semibold"
            >
              <Compass className="h-4 w-4" /> Open Full Explorer
            </Link>
          </div>

          <IndiaInteractiveMap
            markers={mapMarkers}
            heightClass="h-[440px]"
            onSelectStateName={(name) => {
              const hit = states.find((s) => s.name === name);
              if (hit) router.push(`/states/${hit.slug}`);
            }}
          />
        </div>
      </section>

      {/* G & H. TRAVEL INSPIRATION + POPULAR TRAVEL CIRCUITS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
              Multi-State Routes & Cultural Inspiration
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              {t.sections.circuits}
            </h2>
          </div>
          <Link
            href="/planner"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 dark:text-gold-300 hover:underline"
          >
            Customize in Smart Trip Planner <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {circuits.map((c) => {
            const highlights = safeJsonParse<string[]>(c.highlightsJson, []);
            return (
              <div
                key={c.id}
                className="rounded-3xl overflow-hidden border border-forest-900/10 dark:border-gold-300/15 bg-white dark:bg-forest-900 shadow-card grid grid-cols-1 sm:grid-cols-5"
              >
                <div className="sm:col-span-2 relative min-h-[200px]">
                  <img
                    src={c.imageUrl}
                    alt={c.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-gold-500 text-forest-950">
                    {c.durationDays} Days
                  </span>
                </div>
                <div className="sm:col-span-3 p-6 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gold-600 dark:text-gold-300">
                      {c.subtitle}
                    </p>
                    <h3 className="font-serif text-xl font-bold mt-1">{c.title}</h3>
                    <p className="text-sm text-forest-700 dark:text-cream-300 mt-2">
                      {c.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {highlights.slice(0, 3).map((h) => (
                        <span
                          key={h}
                          className="px-2 py-0.5 rounded-md bg-sand-100 dark:bg-forest-800 text-[11px] font-medium"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-forest-900/10 dark:border-gold-300/10 flex items-center justify-between text-xs">
                    <span>Best: {c.bestSeason}</span>
                    <Link
                      href="/planner"
                      className="font-semibold text-forest-700 dark:text-gold-300 hover:underline"
                    >
                      Plan This Circuit →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* I. TRANSPORT ROUTE HUB & QUICK TRIP PLANNER (ALL-IN-ONE ON HOMEPAGE) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Tilt3DCard className="rounded-3xl" maxTiltDeg={6}>
            <div className="rounded-3xl p-6 sm:p-7 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card space-y-4 h-full">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
                    Air, Rail, Metro & Road
                  </span>
                  <h2 className="font-serif text-2xl font-bold mt-0.5 flex items-center gap-2">
                    <Route className="h-5 w-5 text-gold-600" /> Transport & Distance Hub
                  </h2>
                </div>
                <Link href="/transport" className="text-xs font-bold underline">
                  Full Hub →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <select
                  aria-label="Origin Hub"
                  value={routeFrom}
                  onChange={(e) => setRouteFrom(Number(e.target.value))}
                  className="px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                >
                  {ROUTE_HUBS.map((h, i) => (
                    <option key={h.label} value={i}>
                      From: {h.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Destination Hub"
                  value={routeTo}
                  onChange={(e) => setRouteTo(Number(e.target.value))}
                  className="px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                >
                  {ROUTE_HUBS.map((h, i) => (
                    <option key={h.label} value={i}>
                      To: {h.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={calcInlineRoute}
                disabled={routeBusy}
                className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white text-xs font-bold"
              >
                {routeBusy ? "Calculating..." : "Estimate Road Distance (OpenStreetMap)"}
              </button>

              {routeOutput && (
                <div className="p-3.5 rounded-xl bg-sand-100 dark:bg-forest-800 text-xs">
                  <p className="font-bold text-sm">
                    {routeOutput.distanceKm} km
                    {routeOutput.estimatedDriveMinutes
                      ? ` • ~${Math.floor(routeOutput.estimatedDriveMinutes / 60)}h ${
                          routeOutput.estimatedDriveMinutes % 60
                        }m est.`
                      : ""}
                  </p>
                  <p className="opacity-75 mt-0.5">{routeOutput.sourceName}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                <a
                  href="https://www.irctc.co.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sand-100 dark:bg-forest-800 font-semibold"
                >
                  <Train className="h-3 w-3 text-red-600" /> IRCTC Rail
                </a>
                <a
                  href="https://delhimetrorail.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sand-100 dark:bg-forest-800 font-semibold"
                >
                  <Navigation className="h-3 w-3 text-gold-600" /> Delhi Metro
                </a>
                <a
                  href="https://www.aai.aero/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sand-100 dark:bg-forest-800 font-semibold"
                >
                  <Plane className="h-3 w-3 text-sky-600" /> AAI Airports
                </a>
              </div>
            </div>
          </Tilt3DCard>

          <Tilt3DCard className="rounded-3xl" maxTiltDeg={6}>
            <div className="rounded-3xl p-6 sm:p-7 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card space-y-4 h-full">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
                    Instant Itinerary Generator
                  </span>
                  <h2 className="font-serif text-2xl font-bold mt-0.5 flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-gold-600" /> Quick Smart Trip Planner
                  </h2>
                </div>
                <Link href="/planner" className="text-xs font-bold underline">
                  Full Editor & PDF →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <select
                  aria-label="Destination State"
                  value={quickPlanState}
                  onChange={(e) => setQuickPlanState(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                >
                  {states.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Trip Days"
                  value={quickPlanDays}
                  onChange={(e) => setQuickPlanDays(Number(e.target.value))}
                  className="px-3 py-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
                >
                  {[2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>
                      {d} Days Journey
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={runInlinePlanner}
                disabled={quickPlanBusy}
                className="w-full py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 text-xs font-bold"
              >
                {quickPlanBusy ? "Generating..." : "Generate Instant Itinerary"}
              </button>

              {quickPlanResult && (
                <div className="p-3.5 rounded-xl bg-sand-100 dark:bg-forest-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-bold">
                    <span>{quickPlanResult.title}</span>
                    <span>Est. {formatInr(quickPlanResult.estimatedTotalInr)}</span>
                  </div>
                  {quickPlanResult.days.slice(0, 2).map((d) => (
                    <p key={d.dayNumber} className="truncate opacity-85">
                      <strong>Day {d.dayNumber}:</strong>{" "}
                      {d.items.map((i) => i.title).join(" • ") || "Local exploration"}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </Tilt3DCard>
        </div>
      </section>

      {/* J. TRAVEL STATISTICS DASHBOARD */}
      <section className="bg-sand-100 dark:bg-forest-900/40 py-16 border-y border-forest-900/10 dark:border-gold-300/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <TourismStatsDashboard stats={stats} />
        </div>
      </section>

      {/* J. VERIFIED TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
              Verified-Visit Policy
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              {t.sections.testimonials}
            </h2>
            <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
              Reviews require authenticated sign-in, explicit visit date, and verified-visit declaration or ticket reference.
            </p>
          </div>
          <Link
            href="/places"
            className="text-sm font-semibold text-forest-700 dark:text-gold-300 hover:underline"
          >
            Read & submit reviews on attraction pages →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-forest-900/10 dark:border-gold-300/15 bg-white dark:bg-forest-900 p-6 shadow-card"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-gold-500 text-gold-500" />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Verified Visit ({r.visitDate})
                </span>
              </div>
              <h3 className="font-serif text-lg font-bold">{r.title}</h3>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-2 leading-relaxed">
                “{r.comment}”
              </p>
              <div className="mt-4 pt-3 border-t border-forest-900/10 dark:border-gold-300/10 flex items-center justify-between text-xs text-forest-600 dark:text-cream-300">
                <span>
                  <strong>{r.user.name}</strong>
                  {r.user.homeCity ? ` • ${r.user.homeCity}` : ""}
                </span>
                {r.attraction && (
                  <Link
                    href={`/places/${r.attraction.slug}`}
                    className="font-semibold text-forest-800 dark:text-gold-300 hover:underline"
                  >
                    {r.attraction.name}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* K. NEWSLETTER SUBSCRIPTION */}
      <section className="luxury-gradient text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Award className="h-8 w-8 text-gold-300 mx-auto mb-3" />
          <h2 className="font-serif text-3xl sm:text-4xl font-bold">
            {t.sections.newsletter}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-cream-200 max-w-2xl mx-auto mb-8">
            Get seasonal Himalayan pass advisories, ASI heritage updates, wildlife safari window
            alerts, and Kerala backwater festival schedules.
          </p>
          <NewsletterForm />
        </div>
      </section>
    </div>
  );
}
