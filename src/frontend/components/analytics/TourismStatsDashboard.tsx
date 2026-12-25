"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Info } from "lucide-react";

export interface StatItem {
  stateName: string;
  stateSlug: string;
  year: number;
  domesticVisits: number;
  foreignVisits: number;
  totalVisits: number;
  growthPercent: number | null;
  categoryBreakdownJson: string | null;
  sourceName: string;
  sourceUrl: string;
  lastUpdatedAt: string;
}

const PIE_COLORS = ["#153D2C", "#C89B3C", "#2C6B50", "#7CB097", "#B28E56"];

export function TourismStatsDashboard({ stats }: { stats: StatItem[] }) {
  const years = useMemo(
    () => Array.from(new Set(stats.map((s) => s.year))).sort((a, b) => b - a),
    [stats]
  );
  const [selectedYear, setSelectedYear] = useState<number>(years[0] ?? 2023);

  const filtered = useMemo(
    () =>
      stats
        .filter((s) => s.year === selectedYear)
        .map((s) => ({
          state: s.stateName === "Himachal Pradesh" ? "Himachal" : s.stateName === "Madhya Pradesh" ? "MP" : s.stateName === "Uttar Pradesh" ? "UP" : s.stateName,
          fullName: s.stateName,
          domesticCrores: Number((s.domesticVisits / 10_000_000).toFixed(2)),
          foreignLakhs: Number((s.foreignVisits / 100_000).toFixed(2)),
          growthPercent: s.growthPercent ?? 0,
        })),
    [stats, selectedYear]
  );

  const categoryMix = useMemo(() => {
    const totals: Record<string, number> = {};
    const yearStats = stats.filter((s) => s.year === selectedYear);
    yearStats.forEach((s) => {
      if (!s.categoryBreakdownJson) return;
      try {
        const parsed = JSON.parse(s.categoryBreakdownJson) as Record<string, number>;
        Object.entries(parsed).forEach(([k, v]) => {
          totals[k] = (totals[k] ?? 0) + v;
        });
      } catch {
        // ignore invalid json
      }
    });
    const sum = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(totals).map(([name, val]) => ({
      name,
      value: Math.round((val / sum) * 100),
    }));
  }, [stats, selectedYear]);

  const sample = stats.find((s) => s.year === selectedYear) ?? stats[0];

  return (
    <div className="rounded-3xl border border-forest-900/10 dark:border-gold-300/15 bg-white dark:bg-forest-900/70 p-6 sm:p-8 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="inline-block text-xs font-semibold uppercase tracking-widest text-gold-600 dark:text-gold-300 mb-1">
            Official Annual Tourism Data
          </span>
          <h3 className="font-serif text-2xl font-bold text-forest-900 dark:text-cream-100">
            State-wise Domestic & Foreign Tourist Visits ({selectedYear})
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setSelectedYear(y)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                selectedYear === y
                  ? "bg-forest-700 text-cream-50"
                  : "bg-sand-100 dark:bg-forest-800 text-forest-800 dark:text-cream-200 hover:bg-sand-200"
              }`}
            >
              {y} Report
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80">
          <p className="text-xs font-medium text-forest-600 dark:text-cream-300 mb-2">
            Domestic Visits (in Crores) vs. Foreign Visits (in Lakhs)
          </p>
          <ResponsiveContainer width="100%" height="92%">
            <BarChart data={filtered} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="state" tick={{ fontSize: 12 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid rgba(200,155,60,0.3)",
                }}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="domesticCrores"
                name="Domestic (Crores)"
                fill="#153D2C"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                yAxisId="right"
                dataKey="foreignLakhs"
                name="Foreign (Lakhs)"
                fill="#C89B3C"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="h-80 flex flex-col">
          <p className="text-xs font-medium text-forest-600 dark:text-cream-300 mb-2">
            Destination Interest Distribution (% Share)
          </p>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryMix}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {categoryMix.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => `${val}%`} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {sample && (
        <div className="mt-6 pt-4 border-t border-forest-900/10 dark:border-gold-300/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-forest-700 dark:text-cream-300">
          <div className="flex items-start sm:items-center gap-2">
            <Info className="h-4 w-4 text-gold-600 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Source:</strong> {sample.sourceName} • <strong>Report Year:</strong>{" "}
              {sample.year} (Historical annual statistics, distinct from live metrics)
            </span>
          </div>
          <a
            href={sample.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-forest-800 dark:text-gold-300 underline font-medium shrink-0"
          >
            Verify on tourism.gov.in
          </a>
        </div>
      )}
    </div>
  );
}
