import { prisma } from "@/database/prisma";
import { getProviderConfigurationStatus } from "@/integrations/providers";
import { Database, ExternalLink, Globe, Layers, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About & Data Governance",
  description:
    "Architecture, centralized source registry, and verification standards powering Tourist Guide India.",
};

export default async function AboutPage() {
  const dataSources = await prisma.dataSource.findMany({ orderBy: { name: "asc" } });
  const providerStatus = getProviderConfigurationStatus();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <ShieldCheck className="h-3.5 w-3.5" /> Architecture & Verification Standards
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">
          Built on Traceable Indian Tourism Data
        </h1>
        <p className="text-base text-forest-700 dark:text-cream-300 mt-3 leading-relaxed">
          Tourist Guide India is engineered as an extensible full-stack discovery platform. Every
          state guide, monument record, coordinate, entry fee, and tourism statistic tracks its
          origin source, verification timestamp, and confidence level—never fabricating live
          schedules, hotel rates, or mountain road statuses.
        </p>
      </div>

      {/* Architecture Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10">
          <Database className="h-6 w-6 text-gold-600 mb-3" />
          <h2 className="font-serif text-xl font-bold mb-2">Scalable Normalized Schema</h2>
          <p className="text-sm text-forest-700 dark:text-cream-300">
            26 relational models in Prisma ORM (SQLite local dev + PostgreSQL production schema)
            allow adding any of India&apos;s remaining 22 states and 7 UTs without modifying
            frontend components or routing.
          </p>
        </div>

        <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10">
          <Layers className="h-6 w-6 text-emerald-700 mb-3" />
          <h2 className="font-serif text-xl font-bold mb-2">Strict Static vs. Live Separation</h2>
          <p className="text-sm text-forest-700 dark:text-cream-300">
            Historical statistics, indicative tariffs, and seasonal climate summaries are labeled
            explicitly and cleanly separated from live API feeds (OpenWeather, OSRM, Amadeus,
            data.gov.in).
          </p>
        </div>

        <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10">
          <Globe className="h-6 w-6 text-sky-600 mb-3" />
          <h2 className="font-serif text-xl font-bold mb-2">Open Mapping & Commons Media</h2>
          <p className="text-sm text-forest-700 dark:text-cream-300">
            Uses Leaflet + OpenStreetMap + GeoJSON state boundaries alongside verified Wikimedia
            Commons imagery with explicit photographer and license attribution.
          </p>
        </div>
      </div>

      {/* Live API Integration Status */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold">External API Integration Readiness</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providerStatus.map((p) => (
            <div
              key={p.code}
              className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">{p.name}</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    p.configured
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {p.configured ? "LIVE ACTIVE" : "FALLBACK MODE"}
                </span>
              </div>
              <p className="text-xs text-forest-700 dark:text-cream-300">{p.fallbackBehavior}</p>
              {p.envVars.length > 0 && (
                <p className="text-[11px] font-mono opacity-80">
                  Env: {p.envVars.join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Centralized Source Registry */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold">Centralized Source Registry</h2>
        <div className="overflow-x-auto rounded-2xl border border-forest-900/10 bg-white dark:bg-forest-900">
          <table className="w-full text-left text-xs">
            <thead className="bg-sand-100 dark:bg-forest-800 font-bold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Source</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Attribution & Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-forest-900/10">
              {dataSources.map((ds) => (
                <tr key={ds.id}>
                  <td className="p-3.5 font-semibold">{ds.name}</td>
                  <td className="p-3.5">{ds.category}</td>
                  <td className="p-3.5">{ds.syncMethod}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-sand-100 dark:bg-forest-800 font-semibold">
                      {ds.status}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <a
                      href={ds.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-forest-700 dark:text-gold-300 underline"
                    >
                      {ds.attributionText} <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
