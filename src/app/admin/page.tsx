"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Database,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { useApp } from "@/frontend/components/providers/AppProviders";
import { formatDateShort } from "@/frontend/utils/format";

interface AdminOverview {
  counts: {
    users: number;
    attractions: number;
    hotels: number;
    itineraries: number;
    subscribers: number;
  };
  states: {
    id: string;
    name: string;
    slug: string;
    bestTimeToVisit: string;
    isFeatured: boolean;
    lastUpdatedAt: string;
    updatedBy?: { name: string } | null;
  }[];
  attractions: {
    id: string;
    name: string;
    category: string;
    openingHours: string;
    entryFeeIndian: string;
    entryFeeForeign: string;
    isFeatured: boolean;
    lastUpdatedAt: string;
    state: { name: string };
    updatedBy?: { name: string } | null;
  }[];
  hotels: {
    id: string;
    name: string;
    category: string;
    indicativePriceMinInr: number | null;
    isFeatured: boolean;
    state: { name: string };
  }[];
  dataSources: {
    id: string;
    code: string;
    name: string;
    category: string;
    status: string;
    lastSyncedAt: string | null;
  }[];
  syncLogs: {
    id: string;
    status: string;
    recordsProcessed: number;
    message: string;
    startedAt: string;
    dataSource: { name: string };
  }[];
  corrections: {
    id: string;
    entityType: string;
    entityName: string;
    fieldName: string;
    suggestedValue: string;
    reason: string;
    status: string;
    createdAt: string;
  }[];
  providerStatus: { code: string; name: string; configured: boolean }[];
}

export default function AdminDashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<"attractions" | "hotels" | "sources" | "corrections">("attractions");
  const [msg, setMsg] = useState("");
  const [syncingId, setSyncingId] = useState<string | null>(null);

  // New Attraction form
  const [newName, setNewName] = useState("");
  const [newStateId, setNewStateId] = useState("");
  const [newCategory, setNewCategory] = useState("Heritage");
  const [newLocation, setNewLocation] = useState("");
  const [newLat, setNewLat] = useState("25.6");
  const [newLng, setNewLng] = useState("85.1");
  const [newHours, setNewHours] = useState("9:00 AM – 5:00 PM");
  const [newFeeIn, setNewFeeIn] = useState("INR 25");
  const [newFeeFor, setNewFeeFor] = useState("INR 300");
  const [newUrl, setNewUrl] = useState("https://asi.nic.in/");

  const load = async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setData(json);
      if (json.states?.[0]?.id && !newStateId) setNewStateId(json.states[0].id);
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN") load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const toggleFeatured = async (
    entityType: "ATTRACTION" | "HOTEL",
    id: string,
    current: boolean
  ) => {
    const res = await fetch("/api/admin/entities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, id, updates: { isFeatured: !current } }),
    });
    if (res.ok) {
      setMsg("Featured flag updated with audit timestamp.");
      load();
    }
  };

  const updateAttractionFee = async (id: string, currentFee: string, currentHours: string) => {
    const nextFee = window.prompt("Update Indian Entry Fee:", currentFee);
    if (nextFee === null) return;
    const nextHours = window.prompt("Update Opening Hours:", currentHours);
    if (nextHours === null) return;

    const res = await fetch("/api/admin/entities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: "ATTRACTION",
        id,
        updates: { entryFeeIndian: nextFee, openingHours: nextHours },
      }),
    });
    if (res.ok) {
      setMsg("Attraction fee & hours updated.");
      load();
    }
  };

  const handleCreateAttraction = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/entities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stateId: newStateId,
        name: newName,
        category: newCategory,
        summary: `${newName} located in ${newLocation}. Added via Curator Admin Panel.`,
        fullLocation: newLocation,
        latitude: Number(newLat),
        longitude: Number(newLng),
        openingHours: newHours,
        entryFeeIndian: newFeeIn,
        entryFeeForeign: newFeeFor,
        officialInfoUrl: newUrl,
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewLocation("");
      setMsg("New verified attraction added.");
      load();
    }
  };

  const reviewCorrection = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/admin/corrections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setMsg(`Correction marked ${status}.`);
      load();
    }
  };

  const triggerSync = async (dataSourceId: string) => {
    setSyncingId(dataSourceId);
    try {
      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataSourceId }),
      });
      if (res.ok) {
        setMsg("Synchronization check logged.");
        load();
      }
    } finally {
      setSyncingId(null);
    }
  };

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="h-10 w-10 text-gold-600 mx-auto" />
        <h1 className="font-serif text-3xl font-bold">Admin Curator Access Required</h1>
        <p className="text-sm opacity-80">
          This area is protected by role-based access control. Sign in with an ADMIN account to
          manage tourism records, data sources, and correction queues.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
            <ShieldCheck className="h-4 w-4" /> Role-Based Admin Console
          </span>
          <h1 className="font-serif text-4xl font-bold mt-1">Platform Curation & Sync</h1>
        </div>
        {msg && (
          <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-semibold">
            {msg}
          </span>
        )}
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {[
              { label: "Attractions", val: data.counts.attractions },
              { label: "Hotels", val: data.counts.hotels },
              { label: "Users", val: data.counts.users },
              { label: "Itineraries", val: data.counts.itineraries },
              { label: "Subscribers", val: data.counts.subscribers },
            ].map((k) => (
              <div
                key={k.label}
                className="p-4 rounded-2xl bg-white dark:bg-forest-900 border text-center"
              >
                <p className="font-serif text-2xl font-bold text-forest-800 dark:text-gold-300">
                  {k.val}
                </p>
                <p className="text-xs opacity-75">{k.label}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 border-b pb-3">
            {[
              { id: "attractions", label: `Attractions (${data.attractions.length})` },
              { id: "hotels", label: `Hotels (${data.hotels.length})` },
              { id: "corrections", label: `Corrections (${data.corrections.length})` },
              { id: "sources", label: `Data Sources & Sync (${data.dataSources.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                  tab === t.id
                    ? "bg-forest-700 text-white"
                    : "bg-sand-100 dark:bg-forest-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "attractions" && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateAttraction}
                className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-3 text-xs"
              >
                <h2 className="font-serif text-lg font-bold flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-gold-600" /> Add Verified Attraction
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <select
                    value={newStateId}
                    onChange={(e) => setNewStateId(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  >
                    {data.states.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Attraction Name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Category (Heritage, Spiritual...)"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Full Location"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    type="url"
                    placeholder="Official URL"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Latitude"
                    value={newLat}
                    onChange={(e) => setNewLat(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Longitude"
                    value={newLng}
                    onChange={(e) => setNewLng(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Opening Hours"
                    value={newHours}
                    onChange={(e) => setNewHours(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    required
                    placeholder="Indian Entry Fee"
                    value={newFeeIn}
                    onChange={(e) => setNewFeeIn(e.target.value)}
                    className="px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-forest-700 text-white font-bold"
                  >
                    Create Record
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-forest-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                    <tr>
                      <th className="p-3">Attraction</th>
                      <th className="p-3">State</th>
                      <th className="p-3">Entry Fee (IN)</th>
                      <th className="p-3">Hours</th>
                      <th className="p-3">Audit</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.attractions.map((a) => (
                      <tr key={a.id}>
                        <td className="p-3 font-semibold">{a.name}</td>
                        <td className="p-3">{a.state.name}</td>
                        <td className="p-3">{a.entryFeeIndian}</td>
                        <td className="p-3 max-w-[180px] truncate">{a.openingHours}</td>
                        <td className="p-3 opacity-75">
                          {formatDateShort(a.lastUpdatedAt)}
                          {a.updatedBy ? ` (${a.updatedBy.name})` : ""}
                        </td>
                        <td className="p-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => updateAttractionFee(a.id, a.entryFeeIndian, a.openingHours)}
                            className="px-2.5 py-1 rounded bg-sand-200 dark:bg-forest-800 font-semibold"
                          >
                            Edit Fee/Hours
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFeatured("ATTRACTION", a.id, a.isFeatured)}
                            className={`px-2.5 py-1 rounded font-semibold ${
                              a.isFeatured ? "bg-gold-500 text-forest-950" : "border"
                            }`}
                          >
                            {a.isFeatured ? "Featured" : "Feature"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "hotels" && (
            <div className="overflow-x-auto rounded-2xl border bg-white dark:bg-forest-900">
              <table className="w-full text-left text-xs">
                <thead className="bg-sand-100 dark:bg-forest-800 font-bold">
                  <tr>
                    <th className="p-3">Property</th>
                    <th className="p-3">State</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Min Tariff</th>
                    <th className="p-3">Featured</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.hotels.map((h) => (
                    <tr key={h.id}>
                      <td className="p-3 font-semibold">{h.name}</td>
                      <td className="p-3">{h.state.name}</td>
                      <td className="p-3">{h.category}</td>
                      <td className="p-3">₹{h.indicativePriceMinInr ?? "N/A"}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => toggleFeatured("HOTEL", h.id, h.isFeatured)}
                          className={`px-2.5 py-1 rounded font-semibold ${
                            h.isFeatured ? "bg-gold-500 text-forest-950" : "border"
                          }`}
                        >
                          {h.isFeatured ? "Featured" : "Set Featured"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "corrections" && (
            <div className="space-y-3">
              {data.corrections.length === 0 ? (
                <p className="text-sm opacity-75">No user-submitted data corrections in queue.</p>
              ) : (
                data.corrections.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-white dark:bg-forest-900 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-gold-600">{c.status}</span> •{" "}
                      <strong>{c.entityName}</strong> ({c.fieldName})
                      <p className="mt-1">Suggested: {c.suggestedValue}</p>
                      <p className="opacity-75">Reason: {c.reason}</p>
                    </div>
                    {c.status === "PENDING" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => reviewCorrection(c.id, "APPROVED")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewCorrection(c.id, "REJECTED")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "sources" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.dataSources.map((ds) => (
                  <div
                    key={ds.id}
                    className="p-4 rounded-2xl bg-white dark:bg-forest-900 border flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold flex items-center gap-1.5">
                        <Database className="h-3.5 w-3.5 text-gold-600" /> {ds.name}
                      </p>
                      <p className="opacity-75 mt-1">
                        Status: <strong>{ds.status}</strong> • Last Synced:{" "}
                        {ds.lastSyncedAt ? formatDateShort(ds.lastSyncedAt) : "Not synced yet"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={syncingId === ds.id}
                      onClick={() => triggerSync(ds.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-forest-700 text-white font-semibold shrink-0"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${syncingId === ds.id ? "animate-spin" : ""}`}
                      />
                      Verify / Sync
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border space-y-2 text-xs">
                <h3 className="font-serif text-lg font-bold">Recent Synchronization Logs</h3>
                {data.syncLogs.map((l) => (
                  <div key={l.id} className="py-2 border-b last:border-0 flex justify-between gap-3">
                    <div>
                      <strong>{l.dataSource.name}</strong> — {l.message}
                    </div>
                    <span className="font-bold shrink-0">{l.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
