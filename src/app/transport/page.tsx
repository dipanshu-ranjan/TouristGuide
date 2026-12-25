"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bus,
  ExternalLink,
  Navigation,
  Plane,
  Route,
  Ship,
  Train,
  TrainFront,
} from "lucide-react";
import { IndiaInteractiveMap } from "@/frontend/components/maps/IndiaInteractiveMap";
import { ALL_INDIA_STATE_OPTIONS } from "@/frontend/utils/india-states-list";

interface TransportPayload {
  providers: {
    id: string;
    name: string;
    mode: string;
    operatorType: string;
    description: string;
    coverageArea: string;
    officialWebsite: string;
    bookingUrl: string;
    contactNote: string | null;
    state: { slug: string; name: string } | null;
  }[];
  routes: {
    id: string;
    originName: string;
    destinationName: string;
    mode: string;
    routeSummary: string;
    distanceKm: number | null;
    typicalDurationNote: string;
    frequencyNote: string;
    officialScheduleUrl: string;
    bookingUrl: string;
    seasonalAdvisory: string | null;
    state: { slug: string; name: string };
  }[];
  airports: {
    id: string;
    iataCode: string;
    name: string;
    airportType: string;
    latitude: number;
    longitude: number;
    officialUrl: string;
    transportConnections: string;
    state: { slug: string; name: string };
  }[];
  railwayStations: {
    id: string;
    stationCode: string;
    name: string;
    zone: string;
    latitude: number;
    longitude: number;
    majorConnections: string;
    officialUrl: string;
    state: { slug: string; name: string };
  }[];
  busStations: {
    id: string;
    name: string;
    operator: string;
    majorRoutes: string;
    officialUrl: string;
    state: { slug: string; name: string };
  }[];
}

const HUB_PRESETS = [
  { label: "New Delhi (NDLS)", lat: 28.6429, lng: 77.2191 },
  { label: "Agra (Taj Mahal)", lat: 27.1751, lng: 78.0421 },
  { label: "Varanasi Junction", lat: 25.3267, lng: 82.9866 },
  { label: "Bodh Gaya", lat: 24.6961, lng: 84.9914 },
  { label: "Patna Junction", lat: 25.6033, lng: 85.1376 },
  { label: "Bhopal Junction", lat: 23.2683, lng: 77.4135 },
  { label: "Khajuraho", lat: 24.8518, lng: 79.9219 },
  { label: "Shimla", lat: 31.1048, lng: 77.1734 },
  { label: "Manali", lat: 32.2432, lng: 77.1892 },
  { label: "Kochi (Ernakulam)", lat: 9.9693, lng: 76.2913 },
  { label: "Munnar", lat: 10.0889, lng: 77.0595 },
  { label: "Alleppey", lat: 9.5015, lng: 76.3452 },
];

export default function TransportPage() {
  const [data, setData] = useState<TransportPayload | null>(null);
  const [stateFilter, setStateFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");

  // Route calculator state
  const [fromIdx, setFromIdx] = useState(0);
  const [toIdx, setToIdx] = useState(1);
  const [calcLoading, setCalcLoading] = useState(false);
  const [routeResult, setRouteResult] = useState<{
    mode: string;
    distanceKm: number;
    estimatedDriveMinutes?: number;
    geometryCoordinates?: [number, number][];
    sourceName: string;
    note: string;
  } | null>(null);

  // Live Flight Search state (Amadeus)
  const [flightOrigin, setFlightOrigin] = useState("DEL");
  const [flightDest, setFlightDest] = useState("COK");
  const [flightDate, setFlightDate] = useState(
    new Date(Date.now() + 7 * 86_400_000).toISOString().split("T")[0]
  );
  const [flightBusy, setFlightBusy] = useState(false);
  const [liveFlights, setLiveFlights] = useState<
    {
      id: string;
      origin: string;
      destination: string;
      departureTime: string;
      arrivalTime: string;
      duration: string;
      carrierCode: string;
      stops: number;
      priceTotal: string;
      currency: string;
      source: string;
    }[]
  >([]);
  const [flightNote, setFlightNote] = useState("");

  const searchLiveFlights = async () => {
    setFlightBusy(true);
    setFlightNote("");
    try {
      const res = await fetch(
        `/api/flights/live?origin=${encodeURIComponent(flightOrigin)}&destination=${encodeURIComponent(
          flightDest
        )}&date=${encodeURIComponent(flightDate)}`
      );
      const json = await res.json();
      setLiveFlights(json.flights || []);
      if (!json.configured) {
        setFlightNote(
          "Amadeus API keys (AMADEUS_CLIENT_ID / AMADEUS_CLIENT_SECRET) are not configured in .env yet."
        );
      } else if (json.error) {
        setFlightNote(json.error);
      } else if ((json.flights || []).length === 0) {
        setFlightNote("No live flight offers found for this route/date.");
      }
    } finally {
      setFlightBusy(false);
    }
  };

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
      if (modeFilter !== "ALL") params.set("mode", modeFilter);
      const res = await fetch(`/api/transport?${params.toString()}`);
      const json = await res.json();
      if (active) setData(json);
    }
    load();
    return () => {
      active = false;
    };
  }, [stateFilter, modeFilter]);

  const calculateRoute = async () => {
    const from = HUB_PRESETS[fromIdx];
    const to = HUB_PRESETS[toIdx];
    if (!from || !to) return;
    setCalcLoading(true);
    try {
      const res = await fetch("/api/transport", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromLat: from.lat,
          fromLng: from.lng,
          toLat: to.lat,
          toLng: to.lng,
        }),
      });
      const json = await res.json();
      setRouteResult(json.route ?? null);
    } finally {
      setCalcLoading(false);
    }
  };

  const mapMarkers = [
    ...(data?.airports || []).map((a) => ({
      id: a.id,
      title: `${a.name} (${a.iataCode})`,
      subtitle: a.state.name,
      category: `${a.airportType} Airport`,
      latitude: a.latitude,
      longitude: a.longitude,
      kind: "AIRPORT" as const,
    })),
    ...(data?.railwayStations || []).map((r) => ({
      id: r.id,
      title: `${r.name} (${r.stationCode})`,
      subtitle: r.zone,
      category: "Railway Junction",
      latitude: r.latitude,
      longitude: r.longitude,
      kind: "RAILWAY" as const,
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <Navigation className="h-3.5 w-3.5" /> Multimodal Connectivity Hub
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">
          Transport Across India: Air, Rail, Metro, Bus & Waterways
        </h1>
        <p className="text-sm text-forest-700 dark:text-cream-300 mt-2 max-w-3xl">
          Verified airports, railway junctions, Delhi & Kochi Metro networks, state RTC buses, and
          Kerala Water Metro / houseboat gateways. We link directly to official portals (IRCTC,
          Indian Railways, DMRC, AAI) and never fabricate live train schedules or flight fares.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { label: "Indian Railways", url: "https://www.indianrail.gov.in/" },
            { label: "IRCTC Rail Booking", url: "https://www.irctc.co.in/" },
            { label: "Delhi Metro (DMRC)", url: "https://delhimetrorail.com/" },
            { label: "Airports Authority of India", url: "https://www.aai.aero/" },
            { label: "Kochi Water Metro", url: "https://watermetro.co.in/" },
          ].map((ext) => (
            <a
              key={ext.url}
              href={ext.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-forest-700 hover:bg-forest-600 text-white text-xs font-semibold"
            >
              {ext.label} <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 p-4 flex flex-wrap items-center gap-3 shadow-card">
        <select
          aria-label="Filter by state"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
        >
          <option value="ALL">All 36 States & UTs</option>
          {ALL_INDIA_STATE_OPTIONS.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>

        {["ALL", "TRAIN", "BUS", "METRO", "FERRY", "HOUSEBOAT", "TAXI"].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModeFilter(m)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
              modeFilter === m
                ? "bg-forest-700 text-white"
                : "bg-sand-100 dark:bg-forest-800 hover:bg-sand-200"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Route Distance Calculator & Map */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 shadow-card space-y-4">
          <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
            <Route className="h-5 w-5 text-gold-600" /> OpenStreetMap Route & Distance Estimator
          </h2>
          <p className="text-xs text-forest-700 dark:text-cream-300">
            Calculates driving route via OpenStreetMap OSRM (or geodesic Haversine distance if
            offline) between verified hub coordinates.
          </p>

          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Origin Hub</label>
              <select
                value={fromIdx}
                onChange={(e) => setFromIdx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              >
                {HUB_PRESETS.map((h, i) => (
                  <option key={h.label} value={i}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Destination Hub</label>
              <select
                value={toIdx}
                onChange={(e) => setToIdx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              >
                {HUB_PRESETS.map((h, i) => (
                  <option key={h.label} value={i}>
                    {h.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={calculateRoute}
              disabled={calcLoading}
              className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white text-xs font-bold"
            >
              {calcLoading ? "Calculating Route..." : "Calculate Road Distance"}
            </button>
          </div>

          {routeResult && (
            <div className="p-4 rounded-xl bg-sand-100 dark:bg-forest-800 space-y-1.5 text-xs">
              <p className="font-bold text-base text-forest-900 dark:text-gold-300">
                {routeResult.distanceKm} km
                {routeResult.estimatedDriveMinutes
                  ? ` • ~${Math.floor(routeResult.estimatedDriveMinutes / 60)}h ${
                      routeResult.estimatedDriveMinutes % 60
                    }m est. drive`
                  : ""}
              </p>
              <p>
                <strong>Method:</strong> {routeResult.sourceName}
              </p>
              <p className="opacity-80">{routeResult.note}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <IndiaInteractiveMap
            markers={mapMarkers}
            routeCoordinates={routeResult?.geometryCoordinates}
            heightClass="h-[420px]"
          />
        </div>
      </section>

      {/* Live Flight Offers Lookup (Amadeus) */}
      <section className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 shadow-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
              <Plane className="h-5 w-5 text-sky-600" /> Live Flight Search (Amadeus API)
            </h2>
            <p className="text-xs text-forest-700 dark:text-cream-300 mt-0.5">
              Fetches real flight schedules & fares when AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET
              are set in .env.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Origin airport"
              value={flightOrigin}
              onChange={(e) => setFlightOrigin(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            >
              <option value="DEL">DEL — New Delhi</option>
              <option value="BOM">BOM — Mumbai</option>
              <option value="BLR">BLR — Bengaluru</option>
              <option value="CCU">CCU — Kolkata</option>
              <option value="PAT">PAT — Patna</option>
              <option value="BHO">BHO — Bhopal</option>
            </select>
            <select
              aria-label="Destination airport"
              value={flightDest}
              onChange={(e) => setFlightDest(e.target.value)}
              className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            >
              <option value="COK">COK — Kochi</option>
              <option value="VNS">VNS — Varanasi</option>
              <option value="JAI">JAI — Jaipur</option>
              <option value="GOI">GOI — Goa</option>
              <option value="SXR">SXR — Srinagar</option>
              <option value="IXL">IXL — Leh</option>
              <option value="GAY">GAY — Bodh Gaya</option>
            </select>
            <input
              type="date"
              value={flightDate}
              onChange={(e) => setFlightDate(e.target.value)}
              aria-label="Flight date"
              className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            />
            <button
              type="button"
              onClick={searchLiveFlights}
              disabled={flightBusy}
              className="px-4 py-2 rounded-xl bg-forest-700 text-white font-bold"
            >
              {flightBusy ? "Searching..." : "Search Live Flights"}
            </button>
          </div>
        </div>

        {flightNote && (
          <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">{flightNote}</p>
        )}

        {liveFlights.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {liveFlights.map((f) => (
              <div
                key={f.id}
                className="p-3.5 rounded-xl bg-sand-100 dark:bg-forest-800 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold">
                    {f.carrierCode} • {f.origin} → {f.destination} ({f.stops === 0 ? "Non-stop" : `${f.stops} stop`})
                  </p>
                  <p className="opacity-75">
                    Duration: {f.duration} • {f.source}
                  </p>
                </div>
                <span className="font-bold text-sm">
                  {f.currency} {f.priceTotal}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Providers & Key Routes */}
      {data && (
        <>
          <section className="space-y-4">
            <h2 className="font-serif text-2xl font-bold">
              Official Transport Networks & Providers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.providers.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 shadow-card flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold text-gold-600 dark:text-gold-300 mb-1">
                      <span>{p.mode}</span>
                      <span>{p.state?.name || "Multi-State"}</span>
                    </div>
                    <h3 className="font-serif text-lg font-bold">{p.name}</h3>
                    <p className="text-xs text-forest-700 dark:text-cream-300 mt-2 leading-relaxed">
                      {p.description}
                    </p>
                    {p.contactNote && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-2 font-medium">
                        {p.contactNote}
                      </p>
                    )}
                  </div>
                  <a
                    href={p.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-forest-700 dark:text-gold-300 underline"
                  >
                    Official Website & Booking <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl font-bold">Verified Corridor Routes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.routes.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 space-y-2 text-sm"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="px-2.5 py-0.5 rounded-full bg-forest-700 text-white">
                      {r.mode}
                    </span>
                    <span className="text-gold-600 dark:text-gold-300">{r.state.name}</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold">
                    {r.originName} → {r.destinationName}
                  </h3>
                  <p className="text-xs opacity-85">{r.routeSummary}</p>
                  <p className="text-xs">
                    <strong>Distance:</strong> {r.distanceKm ? `~${r.distanceKm} km` : "Regional"} •{" "}
                    <strong>Duration Note:</strong> {r.typicalDurationNote}
                  </p>
                  <p className="text-xs opacity-80">
                    <strong>Frequency:</strong> {r.frequencyNote}
                  </p>
                  {r.seasonalAdvisory && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1 font-medium">
                      <AlertTriangle className="h-3.5 w-3.5" /> {r.seasonalAdvisory}
                    </p>
                  )}
                  <a
                    href={r.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-forest-700 dark:text-gold-300 underline pt-1"
                  >
                    Check Official Schedules <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </section>

          {/* Airports, Railway Stations, Bus Stations */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-3">
              <h3 className="font-serif text-xl font-bold flex items-center gap-2">
                <Plane className="h-5 w-5 text-sky-600" /> Airports ({data.airports.length})
              </h3>
              {data.airports.map((ap) => (
                <div key={ap.id} className="text-xs pb-3 border-b last:border-0 space-y-1">
                  <p className="font-bold">
                    {ap.name} ({ap.iataCode})
                  </p>
                  <p className="opacity-75">
                    {ap.state.name} • {ap.airportType}
                  </p>
                  <p>{ap.transportConnections}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-3">
              <h3 className="font-serif text-xl font-bold flex items-center gap-2">
                <Train className="h-5 w-5 text-red-600" /> Railway Junctions (
                {data.railwayStations.length})
              </h3>
              {data.railwayStations.map((rs) => (
                <div key={rs.id} className="text-xs pb-3 border-b last:border-0 space-y-1">
                  <p className="font-bold">
                    {rs.name} ({rs.stationCode})
                  </p>
                  <p className="opacity-75">
                    {rs.state.name} • {rs.zone}
                  </p>
                  <p>{rs.majorConnections}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-3">
              <h3 className="font-serif text-xl font-bold flex items-center gap-2">
                <Bus className="h-5 w-5 text-emerald-700" /> Bus Terminals & Metro
              </h3>
              {data.busStations.map((bs) => (
                <div key={bs.id} className="text-xs pb-3 border-b last:border-0 space-y-1">
                  <p className="font-bold">{bs.name}</p>
                  <p className="opacity-75">
                    {bs.state.name} • {bs.operator}
                  </p>
                  <p>{bs.majorRoutes}</p>
                </div>
              ))}
              <div className="text-xs pt-2 space-y-1 text-forest-700 dark:text-cream-300">
                <p className="font-bold flex items-center gap-1">
                  <TrainFront className="h-3.5 w-3.5" /> Metro & Water Transit
                </p>
                <p>
                  Delhi Metro (DMRC), Lucknow & Agra Metro (UPMRC), and Kochi Metro + Kochi Water
                  Metro electric ferries (<Ship className="inline h-3 w-3" />).
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
