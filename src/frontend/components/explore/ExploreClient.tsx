"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Compass,
  List,
  Map as MapIcon,
  MapPin,
  Plane,
  Search,
  Train,
} from "lucide-react";
import { IndiaInteractiveMap, MapMarker } from "@/frontend/components/maps/IndiaInteractiveMap";
import { Tilt3DCard } from "@/frontend/components/ui/Tilt3DCard";
import { formatInr } from "@/frontend/utils/format";

const FLAGSHIP_SLUGS = new Set([
  "bihar",
  "madhya-pradesh",
  "delhi",
  "uttar-pradesh",
  "himachal-pradesh",
  "kerala",
]);

interface ExploreStateData {
  id: string;
  slug: string;
  name: string;
  code: string;
  type: string;
  region: string;
  capital: string;
  tagline: string;
  heroImage: string;
  latitude: number;
  longitude: number;
  zoomLevel: number;
  cities: { id: string; slug: string; name: string; bestSeason: string }[];
  attractions: {
    id: string;
    slug: string;
    name: string;
    category: string;
    isUnesco: boolean;
    latitude: number;
    longitude: number;
    imageUrl: string;
  }[];
  hotels: {
    id: string;
    name: string;
    category: string;
    indicativePriceMinInr: number | null;
    bookingUrl: string;
    latitude: number;
    longitude: number;
  }[];
  airports: { id: string; iataCode: string; name: string; latitude: number; longitude: number }[];
  railwayStations: { id: string; stationCode: string; name: string; latitude: number; longitude: number }[];
}

export function ExploreClient({ states }: { states: ExploreStateData[] }) {
  const [selectedSlug, setSelectedSlug] = useState<string>(states[0]?.slug || "bihar");
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [searchQuery, setSearchQuery] = useState("");
  const [showHotels, setShowHotels] = useState(true);
  const [showTransport, setShowTransport] = useState(true);

  const selectedState = useMemo(
    () => states.find((s) => s.slug === selectedSlug) || states[0],
    [states, selectedSlug]
  );

  const filteredAttractions = useMemo(() => {
    if (!selectedState) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return selectedState.attractions;
    return selectedState.attractions.filter(
      (a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)
    );
  }, [selectedState, searchQuery]);

  const mapMarkers: MapMarker[] = useMemo(() => {
    if (!selectedState) return [];
    const list: MapMarker[] = filteredAttractions.map((a) => ({
      id: a.id,
      title: a.name,
      subtitle: a.category,
      category: a.isUnesco ? "UNESCO Site" : a.category,
      latitude: a.latitude,
      longitude: a.longitude,
      href: `/places/${a.slug}`,
      kind: "ATTRACTION",
    }));

    if (showHotels) {
      selectedState.hotels.forEach((h) => {
        list.push({
          id: h.id,
          title: h.name,
          subtitle: h.indicativePriceMinInr
            ? `From ${formatInr(h.indicativePriceMinInr)} (Indicative)`
            : h.category,
          category: "Verified Stay",
          latitude: h.latitude,
          longitude: h.longitude,
          href: `/hotels?state=${selectedState.slug}`,
          kind: "HOTEL",
        });
      });
    }

    if (showTransport) {
      selectedState.airports.forEach((ap) => {
        list.push({
          id: ap.id,
          title: `${ap.name} (${ap.iataCode})`,
          category: "Airport",
          latitude: ap.latitude,
          longitude: ap.longitude,
          href: `/transport?state=${selectedState.slug}`,
          kind: "AIRPORT",
        });
      });
      selectedState.railwayStations.forEach((rs) => {
        list.push({
          id: rs.id,
          title: `${rs.name} (${rs.stationCode})`,
          category: "Railway Station",
          latitude: rs.latitude,
          longitude: rs.longitude,
          href: `/transport?state=${selectedState.slug}`,
          kind: "RAILWAY",
        });
      });
    }

    return list;
  }, [selectedState, filteredAttractions, showHotels, showTransport]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
            <Compass className="h-3.5 w-3.5" /> Interactive India State Explorer
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
            Explore India on the Map
          </h1>
          <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
            Click any highlighted state boundary on the map or select a state below to inspect
            verified attractions, cities, stays, and transit hubs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
              viewMode === "map"
                ? "bg-forest-700 text-white"
                : "bg-sand-100 dark:bg-forest-900"
            }`}
          >
            <MapIcon className="h-4 w-4" /> Map View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
              viewMode === "list"
                ? "bg-forest-700 text-white"
                : "bg-sand-100 dark:bg-forest-900"
            }`}
          >
            <List className="h-4 w-4" /> List View
          </button>
        </div>
      </div>

      {/* State Selector Strip + Search */}
      <div className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 p-4 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select any of 28 States or 8 UTs"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="px-3.5 py-2 rounded-xl border text-xs font-bold bg-cream-50 dark:bg-forest-950"
          >
            {states.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.type === "UNION_TERRITORY" ? "UT" : "State"})
              </option>
            ))}
          </select>

          {states
            .filter((s) => FLAGSHIP_SLUGS.has(s.slug))
            .map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setSelectedSlug(s.slug)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  selectedSlug === s.slug
                    ? "bg-forest-700 text-white shadow-sm"
                    : "bg-sand-100 dark:bg-forest-800 hover:bg-sand-200"
                }`}
              >
                {s.name}
              </button>
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter places in state..."
              className="pl-8 pr-3 py-1.5 rounded-xl border text-xs bg-cream-50 dark:bg-forest-950"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={showHotels}
              onChange={(e) => setShowHotels(e.target.checked)}
            />
            Hotels
          </label>
          <label className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={showTransport}
              onChange={(e) => setShowTransport(e.target.checked)}
            />
            Air/Rail
          </label>
        </div>
      </div>

      {viewMode === "map" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <IndiaInteractiveMap
              markers={mapMarkers}
              selectedStateName={selectedState?.name}
              onSelectStateName={(name) => {
                const match = states.find((s) => s.name === name);
                if (match) setSelectedSlug(match.slug);
              }}
              center={[selectedState.latitude, selectedState.longitude]}
              zoom={selectedState.zoomLevel}
              heightClass="h-[580px]"
            />
          </div>

          <div className="lg:col-span-5 space-y-4 max-h-[620px] overflow-y-auto pr-1">
            <Tilt3DCard className="rounded-2xl" maxTiltDeg={8}>
              <div className="rounded-2xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card">
              <div className="relative h-40">
                <img
                  src={selectedState.heroImage}
                  alt={selectedState.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <p className="text-[11px] uppercase tracking-wider text-gold-300 font-bold">
                    {selectedState.region} • Capital: {selectedState.capital}
                  </p>
                  <h2 className="font-serif text-2xl font-bold">{selectedState.name}</h2>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between gap-2 text-xs">
                <span>{selectedState.tagline}</span>
                <Link
                  href={`/states/${selectedState.slug}`}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-forest-700 text-white font-semibold"
                >
                  Full Guide <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              </div>
            </Tilt3DCard>

            <div className="rounded-2xl p-4 bg-white dark:bg-forest-900 border border-forest-900/10 space-y-2">
              <h3 className="font-serif text-base font-bold">
                Attractions ({filteredAttractions.length})
              </h3>
              <div className="space-y-2">
                {filteredAttractions.map((a) => (
                  <Link
                    key={a.id}
                    href={`/places/${a.slug}`}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-sand-100 dark:hover:bg-forest-800 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={a.imageUrl}
                        alt={a.name}
                        className="h-10 w-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{a.name}</p>
                        <p className="text-[11px] opacity-75">{a.category}</p>
                      </div>
                    </div>
                    <MapPin className="h-3.5 w-3.5 text-gold-600 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl p-4 bg-white dark:bg-forest-900 border border-forest-900/10 space-y-2 text-xs">
              <h3 className="font-serif text-base font-bold flex items-center gap-1.5">
                <BedDouble className="h-4 w-4 text-gold-600" /> Hotels & Transit
              </h3>
              <p>
                <strong>Cities:</strong> {selectedState.cities.map((c) => c.name).join(", ")}
              </p>
              <p className="flex items-center gap-1.5">
                <Plane className="h-3.5 w-3.5 text-sky-600" />
                {selectedState.airports.map((a) => `${a.name} (${a.iataCode})`).join(" • ")}
              </p>
              <p className="flex items-center gap-1.5">
                <Train className="h-3.5 w-3.5 text-red-600" />
                {selectedState.railwayStations.map((r) => `${r.name} (${r.stationCode})`).join(" • ")}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAttractions.map((a) => (
            <Link
              key={a.id}
              href={`/places/${a.slug}`}
              className="rounded-2xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 shadow-card hover:shadow-luxury transition-all"
            >
              <img src={a.imageUrl} alt={a.name} className="h-44 w-full object-cover" />
              <div className="p-4">
                <span className="text-[11px] font-bold uppercase text-gold-600">
                  {a.category} • {selectedState.name}
                </span>
                <h3 className="font-serif text-lg font-bold mt-1">{a.name}</h3>
                <p className="text-xs opacity-75 mt-1">
                  {a.latitude.toFixed(4)}° N, {a.longitude.toFixed(4)}° E
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
