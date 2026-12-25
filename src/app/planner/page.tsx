"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Download,
  Info,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { IndiaInteractiveMap } from "@/frontend/components/maps/IndiaInteractiveMap";
import { formatInr } from "@/frontend/utils/format";
import { ALL_INDIA_STATE_OPTIONS } from "@/frontend/utils/india-states-list";

interface PlannedItem {
  sortOrder: number;
  attractionId?: string | null;
  title: string;
  category: string;
  startTime: string;
  durationMinutes: number;
  notes?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  estimatedCostInr: number;
}

interface PlannedDay {
  dayNumber: number;
  title: string;
  dateLabel: string;
  cityName: string;
  summary: string;
  items: PlannedItem[];
}

interface GeneratedItinerary {
  id?: string;
  shareCode?: string;
  title: string;
  startingCity: string;
  destinationStates: string[];
  startDate: string;
  endDate: string;
  travelersCount: number;
  totalBudgetInr: number;
  interests: string[];
  preferredTransport: string;
  hotelCategory: string;
  estimatedTransportInr: number;
  estimatedStayInr: number;
  estimatedFoodInr: number;
  estimatedEntryInr: number;
  estimatedTotalInr: number;
  withinBudget?: boolean;
  disclaimerNote: string;
  aiGroundedNote?: string;
  days: PlannedDay[];
}

const STATE_OPTIONS = ALL_INDIA_STATE_OPTIONS.map((s) => ({
  slug: s.slug,
  name: s.name,
}));

const INTEREST_OPTIONS = [
  "Heritage",
  "Spiritual",
  "Wildlife",
  "Hill Station",
  "Beach",
  "Adventure",
  "Backwaters",
  "Museum",
];

export default function TripPlannerPage() {
  const today = new Date().toISOString().split("T")[0];
  const fourDays = new Date(Date.now() + 3 * 86_400_000).toISOString().split("T")[0];

  const [startingCity, setStartingCity] = useState("New Delhi");
  const [selectedStates, setSelectedStates] = useState<string[]>(["uttar-pradesh"]);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(fourDays);
  const [travelersCount, setTravelersCount] = useState(2);
  const [totalBudgetInr, setTotalBudgetInr] = useState(45000);
  const [interests, setInterests] = useState<string[]>(["Heritage", "Spiritual"]);
  const [preferredTransport, setPreferredTransport] = useState<"TRAIN" | "FLIGHT" | "BUS" | "CAR">("TRAIN");
  const [hotelCategory, setHotelCategory] = useState<
    "State Tourism" | "Heritage" | "Luxury" | "Eco-Resort" | "Budget"
  >("State Tourism");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(null);
  const [saveMessage, setSaveMessage] = useState("");
  const [newStopTitle, setNewStopTitle] = useState("");
  const [newStopDay, setNewStopDay] = useState(1);

  // Load shared or pre-selected state from query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const share = params.get("share");
    const stateParam = params.get("state");
    if (stateParam && STATE_OPTIONS.some((s) => s.slug === stateParam)) {
      setSelectedStates([stateParam]);
    }
    if (share) {
      fetch(`/api/itineraries?share=${encodeURIComponent(share)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.itinerary) {
            setItinerary({
              ...d.itinerary,
              destinationStates: JSON.parse(d.itinerary.destinationStates || "[]"),
              interests: JSON.parse(d.itinerary.interests || "[]"),
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  const toggleState = (slug: string) => {
    setSelectedStates((prev) =>
      prev.includes(slug)
        ? prev.length > 1
          ? prev.filter((s) => s !== slug)
          : prev
        : prev.length < 4
        ? [...prev, slug]
        : prev
    );
  };

  const toggleInterest = (val: string) => {
    setInterests((prev) =>
      prev.includes(val)
        ? prev.length > 1
          ? prev.filter((x) => x !== val)
          : prev
        : [...prev, val]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSaveMessage("");
    try {
      const res = await fetch("/api/planner/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startingCity,
          destinationStates: selectedStates,
          startDate,
          endDate,
          travelersCount,
          totalBudgetInr,
          interests,
          preferredTransport,
          hotelCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to generate itinerary.");
      } else {
        setItinerary(data.itinerary);
      }
    } catch {
      setError("Network error while generating itinerary.");
    } finally {
      setLoading(false);
    }
  };

  const moveItem = (dayIdx: number, itemIdx: number, dir: -1 | 1) => {
    if (!itinerary) return;
    const nextDays = itinerary.days.map((d, idx) => {
      if (idx !== dayIdx) return d;
      const copy = [...d.items];
      const target = itemIdx + dir;
      if (target < 0 || target >= copy.length) return d;
      [copy[itemIdx], copy[target]] = [copy[target], copy[itemIdx]];
      return {
        ...d,
        items: copy.map((it, i) => ({ ...it, sortOrder: i + 1 })),
      };
    });
    setItinerary({ ...itinerary, days: nextDays });
  };

  const removeItem = (dayIdx: number, itemIdx: number) => {
    if (!itinerary) return;
    const nextDays = itinerary.days.map((d, idx) =>
      idx === dayIdx
        ? {
            ...d,
            items: d.items
              .filter((_, i) => i !== itemIdx)
              .map((it, i) => ({ ...it, sortOrder: i + 1 })),
          }
        : d
    );
    setItinerary({ ...itinerary, days: nextDays });
  };

  const addCustomStop = () => {
    if (!itinerary || !newStopTitle.trim()) return;
    const targetIdx = Math.max(0, Math.min(itinerary.days.length - 1, newStopDay - 1));
    const nextDays = itinerary.days.map((d, idx) =>
      idx === targetIdx
        ? {
            ...d,
            items: [
              ...d.items,
              {
                sortOrder: d.items.length + 1,
                title: newStopTitle.trim(),
                category: "Custom Stop",
                startTime: "06:00 PM",
                durationMinutes: 90,
                notes: "Added manually by traveler",
                estimatedCostInr: 0,
              },
            ],
          }
        : d
    );
    setItinerary({ ...itinerary, days: nextDays });
    setNewStopTitle("");
  };

  const saveItinerary = async () => {
    if (!itinerary) return;
    setSaveMessage("");
    const res = await fetch("/api/itineraries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(itinerary),
    });
    const data = await res.json();
    if (!res.ok) {
      setSaveMessage(data.error || "Could not save itinerary.");
      return;
    }
    setItinerary({
      ...itinerary,
      id: data.itinerary.id,
      shareCode: data.itinerary.shareCode,
    });
    const shareUrl = `${window.location.origin}/planner?share=${data.itinerary.shareCode}`;
    setSaveMessage(`Saved! Share link: ${shareUrl}`);
  };

  const copyShareLink = async () => {
    if (!itinerary?.shareCode) {
      await saveItinerary();
      return;
    }
    const shareUrl = `${window.location.origin}/planner?share=${itinerary.shareCode}`;
    await navigator.clipboard.writeText(shareUrl);
    setSaveMessage(`Share link copied: ${shareUrl}`);
  };

  const downloadPdf = () => {
    if (!itinerary) return;
    const doc = new jsPDF();
    let y = 18;
    doc.setFontSize(18);
    doc.text(itinerary.title, 14, y);
    y += 8;
    doc.setFontSize(10);
    doc.text(
      `From: ${itinerary.startingCity} | Dates: ${itinerary.startDate} to ${itinerary.endDate} | Travelers: ${itinerary.travelersCount}`,
      14,
      y
    );
    y += 7;
    doc.text(
      `Estimated Total: INR ${itinerary.estimatedTotalInr.toLocaleString("en-IN")} (Transport: ${itinerary.estimatedTransportInr}, Stay: ${itinerary.estimatedStayInr}, Food: ${itinerary.estimatedFoodInr}, Entry: ${itinerary.estimatedEntryInr})`,
      14,
      y
    );
    y += 10;

    itinerary.days.forEach((day) => {
      if (y > 265) {
        doc.addPage();
        y = 18;
      }
      doc.setFontSize(12);
      doc.text(`${day.title} (${day.dateLabel})`, 14, y);
      y += 6;
      doc.setFontSize(10);
      day.items.forEach((item) => {
        if (y > 275) {
          doc.addPage();
          y = 18;
        }
        doc.text(
          `  • ${item.startTime} — ${item.title} (${item.category}, ${item.durationMinutes} min)`,
          14,
          y
        );
        y += 5;
      });
      y += 4;
    });

    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFontSize(8);
    doc.text(itinerary.disclaimerNote.slice(0, 110), 14, y);
    doc.save(`${itinerary.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
  };

  const routeMarkersAndCoords = useMemo(() => {
    if (!itinerary) return { markers: [], coords: [] as [number, number][] };
    const markers: {
      id: string;
      title: string;
      subtitle: string;
      category: string;
      latitude: number;
      longitude: number;
      kind: "ATTRACTION";
    }[] = [];
    const coords: [number, number][] = [];

    itinerary.days.forEach((d) => {
      d.items.forEach((it) => {
        if (typeof it.latitude === "number" && typeof it.longitude === "number") {
          markers.push({
            id: `${d.dayNumber}-${it.sortOrder}-${it.title}`,
            title: `Day ${d.dayNumber}: ${it.title}`,
            subtitle: `${it.startTime} (${it.durationMinutes} min)`,
            category: it.category,
            latitude: it.latitude,
            longitude: it.longitude,
            kind: "ATTRACTION",
          });
          coords.push([it.latitude, it.longitude]);
        }
      });
    });

    return { markers, coords };
  }, [itinerary]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <Sparkles className="h-3.5 w-3.5" /> Database-Grounded Smart Planner
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">Smart India Trip Planner</h1>
        <p className="text-sm text-forest-700 dark:text-cream-300 mt-1 max-w-3xl">
          Build an editable, proximity-clustered, day-by-day itinerary using verified attractions,
          coordinates, opening hours, and indicative budget estimates—then save, share, or export to
          PDF.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 rounded-3xl bg-white dark:bg-forest-900 border border-forest-900/10 p-6 shadow-card space-y-4 text-sm"
        >
          <h2 className="font-serif text-xl font-bold">Configure Your Journey</h2>

          <div>
            <label className="block text-xs font-semibold mb-1">Starting City</label>
            <input
              type="text"
              required
              value={startingCity}
              onChange={(e) => setStartingCity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Destination State(s) / UT (up to 4 of 36)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2.5 rounded-xl border bg-cream-50 dark:bg-forest-950">
              {STATE_OPTIONS.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => toggleState(s.slug)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    selectedStates.includes(s.slug)
                      ? "bg-forest-700 text-white border-forest-700"
                      : "bg-sand-100 dark:bg-forest-800 border-transparent"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Travelers</label>
              <input
                type="number"
                min={1}
                max={20}
                value={travelersCount}
                onChange={(e) => setTravelersCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Budget (INR)</label>
              <input
                type="number"
                min={3000}
                step={1000}
                value={totalBudgetInr}
                onChange={(e) => setTotalBudgetInr(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Travel Interests</label>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => toggleInterest(val)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    interests.includes(val)
                      ? "bg-gold-500 text-forest-950"
                      : "bg-sand-100 dark:bg-forest-800"
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Transport</label>
              <select
                value={preferredTransport}
                onChange={(e) =>
                  setPreferredTransport(e.target.value as "TRAIN" | "FLIGHT" | "BUS" | "CAR")
                }
                className="w-full px-2.5 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950 text-xs"
              >
                <option value="TRAIN">Train (Railways)</option>
                <option value="FLIGHT">Flight (Air)</option>
                <option value="BUS">Bus (State RTC)</option>
                <option value="CAR">Car / Taxi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stay Category</label>
              <select
                value={hotelCategory}
                onChange={(e) =>
                  setHotelCategory(
                    e.target.value as
                      | "State Tourism"
                      | "Heritage"
                      | "Luxury"
                      | "Eco-Resort"
                      | "Budget"
                  )
                }
                className="w-full px-2.5 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950 text-xs"
              >
                <option value="State Tourism">State Tourism</option>
                <option value="Budget">Budget</option>
                <option value="Eco-Resort">Eco-Resort</option>
                <option value="Heritage">Heritage</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-600 text-white font-bold text-sm shadow-md transition-colors disabled:opacity-60"
          >
            {loading ? "Generating Grounded Itinerary..." : "Generate Day-Wise Itinerary"}
          </button>

          {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
        </form>

        {/* Results */}
        <div className="lg:col-span-8 space-y-6">
          {!itinerary ? (
            <div className="rounded-3xl border border-dashed border-forest-900/20 dark:border-gold-300/25 p-12 text-center bg-white/60 dark:bg-forest-900/40">
              <Calendar className="h-10 w-10 text-gold-600 mx-auto mb-3" />
              <h2 className="font-serif text-2xl font-bold">Ready to Design Your Trip</h2>
              <p className="text-sm text-forest-700 dark:text-cream-300 mt-2 max-w-md mx-auto">
                Select your states, travel dates, budget, and interests on the left to generate a
                database-grounded itinerary with route visualization and PDF export.
              </p>
            </div>
          ) : (
            <>
              {/* Header + Actions */}
              <div className="rounded-3xl bg-white dark:bg-forest-900 border border-forest-900/10 p-6 shadow-card space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold">{itinerary.title}</h2>
                    <p className="text-xs text-forest-600 dark:text-cream-300 mt-1">
                      From {itinerary.startingCity} • {itinerary.startDate} to {itinerary.endDate}{" "}
                      • {itinerary.travelersCount} Travelers • {itinerary.preferredTransport}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={saveItinerary}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold hover:bg-forest-600"
                    >
                      <Save className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={copyShareLink}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sand-200 dark:bg-forest-800 text-xs font-semibold"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Share
                    </button>
                    <button
                      type="button"
                      onClick={downloadPdf}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 text-forest-950 text-xs font-bold"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </button>
                  </div>
                </div>

                {saveMessage && (
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 break-all">
                    {saveMessage}
                  </p>
                )}

                {/* Estimated Budget Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-sand-100 dark:bg-forest-800">
                    <p className="text-[10px] uppercase opacity-75">Est. Transport</p>
                    <p className="font-bold text-sm">
                      {formatInr(itinerary.estimatedTransportInr)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-sand-100 dark:bg-forest-800">
                    <p className="text-[10px] uppercase opacity-75">Est. Stay</p>
                    <p className="font-bold text-sm">{formatInr(itinerary.estimatedStayInr)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-sand-100 dark:bg-forest-800">
                    <p className="text-[10px] uppercase opacity-75">Est. Food</p>
                    <p className="font-bold text-sm">{formatInr(itinerary.estimatedFoodInr)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-sand-100 dark:bg-forest-800">
                    <p className="text-[10px] uppercase opacity-75">Est. Entry Fees</p>
                    <p className="font-bold text-sm">{formatInr(itinerary.estimatedEntryInr)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-forest-900 text-gold-300">
                    <p className="text-[10px] uppercase opacity-80">Estimated Total</p>
                    <p className="font-bold text-sm">{formatInr(itinerary.estimatedTotalInr)}</p>
                  </div>
                </div>

                <p className="text-[11px] flex items-start gap-1.5 text-forest-600 dark:text-cream-300">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gold-600" />
                  {itinerary.disclaimerNote}
                </p>
              </div>

              {/* Route Visualization Map */}
              {routeMarkersAndCoords.markers.length > 0 && (
                <IndiaInteractiveMap
                  markers={routeMarkersAndCoords.markers}
                  routeCoordinates={routeMarkersAndCoords.coords}
                  heightClass="h-[340px]"
                  showGeoJson={false}
                />
              )}

              {/* Add Custom Stop */}
              <div className="rounded-2xl p-4 bg-white dark:bg-forest-900 border flex flex-col sm:flex-row gap-2.5 items-center text-xs">
                <input
                  type="text"
                  value={newStopTitle}
                  onChange={(e) => setNewStopTitle(e.target.value)}
                  placeholder="Add custom destination, cafe, or market stop..."
                  className="flex-1 w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                />
                <select
                  aria-label="Day number"
                  value={newStopDay}
                  onChange={(e) => setNewStopDay(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                >
                  {itinerary.days.map((d) => (
                    <option key={d.dayNumber} value={d.dayNumber}>
                      Day {d.dayNumber}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addCustomStop}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-forest-700 text-white font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Stop
                </button>
              </div>

              {/* Animated Day-Wise Timeline */}
              <div className="space-y-4">
                {itinerary.days.map((day, dIdx) => (
                  <div
                    key={day.dayNumber}
                    className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 p-5 shadow-card space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-forest-900/10 pb-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gold-600 dark:text-gold-300">
                          {day.dateLabel} • {day.cityName}
                        </span>
                        <h3 className="font-serif text-lg font-bold">{day.title}</h3>
                      </div>
                    </div>

                    <div className="space-y-2.5 pl-3 border-l-2 border-gold-500/60">
                      {day.items.length === 0 ? (
                        <p className="text-xs opacity-75">
                          Free leisure day — add stops using the control above.
                        </p>
                      ) : (
                        day.items.map((item, iIdx) => (
                          <div
                            key={`${item.title}-${iIdx}`}
                            className="p-3 rounded-xl bg-sand-100/75 dark:bg-forest-800/75 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-[11px] font-bold text-gold-600 dark:text-gold-300">
                                <span>{item.startTime}</span>
                                <span>•</span>
                                <span>{item.category}</span>
                                <span>•</span>
                                <span>{item.durationMinutes} min</span>
                              </div>
                              <p className="font-bold text-sm mt-0.5">{item.title}</p>
                              {item.notes && (
                                <p className="text-xs opacity-80 mt-0.5">{item.notes}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveItem(dIdx, iIdx, -1)}
                                aria-label="Move up"
                                className="p-1.5 rounded-lg hover:bg-white/80 dark:hover:bg-forest-700"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveItem(dIdx, iIdx, 1)}
                                aria-label="Move down"
                                className="p-1.5 rounded-lg hover:bg-white/80 dark:hover:bg-forest-700"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItem(dIdx, iIdx)}
                                aria-label="Remove stop"
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
