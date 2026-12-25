"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Bus,
  Camera,
  Clock,
  ExternalLink,
  Flag,
  MapPin,
  Navigation,
  Plane,
  ShieldCheck,
  Star,
  Ticket,
  Train,
} from "lucide-react";
import { IndiaInteractiveMap } from "@/frontend/components/maps/IndiaInteractiveMap";
import { WishlistButton } from "@/frontend/components/common/WishlistButton";
import { buildGoogleMapsDirectionsUrl } from "@/backend/services/geo";
import { formatDateShort, safeJsonParse } from "@/frontend/utils/format";
import { useApp } from "@/frontend/components/providers/AppProviders";

interface PlaceReview {
  id: string;
  rating: number;
  title: string;
  comment: string;
  visitDate: string;
  isVerifiedVisit: boolean;
  user: { name: string };
}

interface PlaceDetailProps {
  attraction: {
    id: string;
    slug: string;
    name: string;
    category: string;
    subCategory: string | null;
    isUnesco: boolean;
    unescoYear: number | null;
    summary: string;
    historicalBackground: string;
    culturalImportance: string;
    fullLocation: string;
    latitude: number;
    longitude: number;
    openingHours: string;
    closedOn: string | null;
    entryFeeIndian: string;
    entryFeeForeign: string;
    cameraFee: string | null;
    photographyRules: string;
    nearestRailwayStation: string;
    nearestRailwayDistKm: number | null;
    nearestAirport: string;
    nearestAirportDistKm: number | null;
    busConnectivity: string;
    metroConnectivity: string | null;
    recommendedDuration: string;
    bestSeason: string;
    seasonalAdvisory: string | null;
    officialInfoUrl: string;
    officialBookingUrl: string | null;
    imageUrl: string;
    imageAttribution: string;
    nearbyAttractions: string;
    sourceName: string;
    sourceUrl: string;
    verificationStatus: string;
    lastVerifiedAt: string;
    lastUpdatedAt?: string;
    createdAt?: string;
    confidenceLevel: string;
    state: { id: string; slug: string; name: string };
    city: { name: string } | null;
    reviews: PlaceReview[];
  };
}

export function PlaceDetailClient({ attraction }: PlaceDetailProps) {
  const { user } = useApp();
  const nearby = safeJsonParse<string[]>(attraction.nearbyAttractions, []);
  const [reviews, setReviews] = useState<PlaceReview[]>(attraction.reviews);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [confirmedRealVisit, setConfirmedRealVisit] = useState(false);
  const [ticketRefProvided, setTicketRefProvided] = useState(false);
  const [reviewMsg, setReviewMsg] = useState("");

  // Correction modal state
  const [showCorrection, setShowCorrection] = useState(false);
  const [fieldName, setFieldName] = useState("Entry Fee / Opening Hours");
  const [suggestedValue, setSuggestedValue] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [reason, setReason] = useState("");
  const [correctionMsg, setCorrectionMsg] = useState("");

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewMsg("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attractionId: attraction.id,
        stateId: attraction.state.id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
        visitDate,
        confirmedRealVisit,
        ticketRefProvided,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setReviewMsg(data.error || "Unable to submit review.");
      return;
    }
    setReviews([data.review, ...reviews]);
    setReviewTitle("");
    setReviewComment("");
    setVisitDate("");
    setConfirmedRealVisit(false);
    setReviewMsg("Thank you! Your verified review has been published.");
  };

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setCorrectionMsg("");
    const res = await fetch("/api/corrections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: "ATTRACTION",
        entityId: attraction.id,
        entityName: attraction.name,
        fieldName,
        suggestedValue,
        evidenceUrl,
        reason,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCorrectionMsg(data.error || "Unable to submit correction.");
      return;
    }
    setSuggestedValue("");
    setEvidenceUrl("");
    setReason("");
    setCorrectionMsg("Submitted to the Admin Verification Queue.");
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative min-h-[50vh] flex items-end bg-forest-950 overflow-hidden">
        <img
          src={attraction.imageUrl}
          alt={attraction.name}
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/55 to-forest-950/25" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gold-300 font-semibold mb-3">
            <Link href={`/states/${attraction.state.slug}`} className="hover:underline">
              {attraction.state.name}
            </Link>
            <span>/</span>
            <span>{attraction.category}</span>
            {attraction.isUnesco && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gold-500 text-forest-950">
                <Award className="h-3 w-3" /> UNESCO World Heritage{" "}
                {attraction.unescoYear ? `(${attraction.unescoYear})` : ""}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold text-white">
                {attraction.name}
              </h1>
              <p className="mt-2 text-sm text-cream-200 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-gold-300" />
                {attraction.fullLocation}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <WishlistButton itemType="ATTRACTION" targetId={attraction.id} className="p-3" />
              {attraction.officialBookingUrl && (
                <a
                  href={attraction.officialBookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 text-xs font-bold"
                >
                  Official Info / Tickets <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          <p className="mt-3 text-[11px] text-cream-300/80">
            Image Attribution: {attraction.imageAttribution}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {attraction.seasonalAdvisory && (
            <div className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-950/35 border border-amber-500/40 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-amber-900 dark:text-amber-300">
                  Important Seasonal & Access Advisory
                </p>
                <p className="text-xs text-amber-900 dark:text-amber-100 mt-1">
                  {attraction.seasonalAdvisory}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-bold">Overview & Historical Background</h2>
            <p className="text-forest-800 dark:text-cream-200 leading-relaxed">
              {attraction.summary}
            </p>
            <p className="text-sm text-forest-700 dark:text-cream-300 leading-relaxed">
              {attraction.historicalBackground}
            </p>
          </div>

          <div className="rounded-2xl p-6 bg-sand-100 dark:bg-forest-900/70 border border-forest-900/10 dark:border-gold-300/15">
            <h3 className="font-serif text-xl font-bold mb-2">Cultural Importance</h3>
            <p className="text-sm text-forest-800 dark:text-cream-200 leading-relaxed">
              {attraction.culturalImportance}
            </p>
          </div>

          {/* Visitor Rules & Timings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-2.5 text-sm">
              <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                <Clock className="h-4 w-4 text-gold-600" /> Opening Hours & Season
              </h3>
              <p>
                <strong>Hours:</strong> {attraction.openingHours}
              </p>
              {attraction.closedOn && (
                <p>
                  <strong>Closed:</strong> {attraction.closedOn}
                </p>
              )}
              <p>
                <strong>Recommended Duration:</strong> {attraction.recommendedDuration}
              </p>
              <p>
                <strong>Best Season:</strong> {attraction.bestSeason}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-2.5 text-sm">
              <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                <Ticket className="h-4 w-4 text-gold-600" /> Entry Fees & Photography
              </h3>
              <p>
                <strong>Indian Visitors:</strong> {attraction.entryFeeIndian}
              </p>
              <p>
                <strong>Foreign Visitors:</strong> {attraction.entryFeeForeign}
              </p>
              {attraction.cameraFee && (
                <p>
                  <strong>Camera Fee:</strong> {attraction.cameraFee}
                </p>
              )}
              <p className="flex items-start gap-1.5 text-xs pt-1 text-forest-600 dark:text-cream-300">
                <Camera className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                {attraction.photographyRules}
              </p>
            </div>
          </div>

          {/* Connectivity */}
          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-3 text-sm">
            <h3 className="font-serif text-xl font-bold">How to Reach</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <p className="flex items-start gap-2">
                <Train className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Nearest Railway:</strong> {attraction.nearestRailwayStation}
                  {attraction.nearestRailwayDistKm
                    ? ` (~${attraction.nearestRailwayDistKm} km)`
                    : ""}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Plane className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Nearest Airport:</strong> {attraction.nearestAirport}
                  {attraction.nearestAirportDistKm
                    ? ` (~${attraction.nearestAirportDistKm} km)`
                    : ""}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Bus className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Bus & Road:</strong> {attraction.busConnectivity}
                </span>
              </p>
              {attraction.metroConnectivity && (
                <p className="flex items-start gap-2">
                  <Navigation className="h-4 w-4 text-gold-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Metro / Water Transit:</strong> {attraction.metroConnectivity}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Map */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold">Verified Location Map</h3>
              <a
                href={buildGoogleMapsDirectionsUrl(
                  attraction.latitude,
                  attraction.longitude,
                  attraction.name
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 dark:text-gold-300 underline"
              >
                Open Directions <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <IndiaInteractiveMap
              markers={[
                {
                  id: attraction.id,
                  title: attraction.name,
                  subtitle: attraction.fullLocation,
                  category: attraction.category,
                  latitude: attraction.latitude,
                  longitude: attraction.longitude,
                  kind: "ATTRACTION",
                },
              ]}
              center={[attraction.latitude, attraction.longitude]}
              zoom={13}
              heightClass="h-[340px]"
              showGeoJson={false}
            />
          </div>

          {/* Verified Reviews */}
          <div className="space-y-5 pt-4 border-t border-forest-900/10">
            <h3 className="font-serif text-2xl font-bold">Verified Traveler Reviews</h3>

            {user ? (
              <form
                onSubmit={submitReview}
                className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 space-y-3"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-gold-600">
                  Share Your Verified Visit Experience
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    aria-label="Rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    aria-label="Date of visit"
                    className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
                  />
                  <input
                    type="text"
                    required
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Headline (e.g., Sunrise visit)"
                    className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share factual observations (queue times, accessibility, weather, rules)..."
                  className="w-full px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={confirmedRealVisit}
                        onChange={(e) => setConfirmedRealVisit(e.target.checked)}
                      />
                      <span>I confirm I personally visited this destination on the date above.</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ticketRefProvided}
                        onChange={(e) => setTicketRefProvided(e.target.checked)}
                      />
                      <span>Booked via official ticket/permit portal.</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-forest-700 text-white font-semibold hover:bg-forest-600"
                  >
                    Publish Verified Review
                  </button>
                </div>
                {reviewMsg && <p className="text-xs font-semibold text-emerald-700">{reviewMsg}</p>}
              </form>
            ) : (
              <p className="text-sm text-forest-700 dark:text-cream-300">
                <Link href="/login" className="underline font-semibold">
                  Sign in
                </Link>{" "}
                to submit a verified visit review.
              </p>
            )}

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-forest-600 dark:text-cream-300">
                  No verified traveler reviews recorded yet for this site.
                </p>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10"
                  >
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="inline-flex items-center gap-1">
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                        ))}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                        Verified Visit • {r.visitDate}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm">{r.title}</h4>
                    <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">{r.comment}</p>
                    <p className="text-xs opacity-75 mt-2">— {r.user.name}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6">
          <div className="rounded-2xl p-6 bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300 text-sm">
              <ShieldCheck className="h-4 w-4" /> Data Verification
            </div>
            <p>
              <strong>Coordinates:</strong> {attraction.latitude.toFixed(4)}° N,{" "}
              {attraction.longitude.toFixed(4)}° E
            </p>
            <p>
              <strong>Source:</strong> {attraction.sourceName}
            </p>
            <p>
              <strong>Last Verified:</strong> {formatDateShort(attraction.lastVerifiedAt)}
            </p>
            <p>
              <strong>Confidence:</strong> {attraction.confidenceLevel}
            </p>
            <a
              href={attraction.officialInfoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-forest-700 dark:text-gold-300 underline font-semibold pt-1"
            >
              Official Source Page <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {nearby.length > 0 && (
            <div className="rounded-2xl p-6 bg-sand-100 dark:bg-forest-900/70 border border-forest-900/10 space-y-3">
              <h3 className="font-serif text-lg font-bold">Nearby Attractions</h3>
              <ul className="space-y-2 text-sm list-disc pl-4">
                {nearby.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Report / Suggest Correction */}
          <div className="rounded-2xl p-5 bg-white dark:bg-forest-900 border border-forest-900/10 space-y-3">
            <button
              type="button"
              onClick={() => setShowCorrection((v) => !v)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-forest-900/20 dark:border-gold-300/25 text-xs font-semibold hover:bg-sand-100 dark:hover:bg-forest-800"
            >
              <Flag className="h-3.5 w-3.5 text-gold-600" /> Suggest Entry Fee / Timing Update
            </button>

            {showCorrection && (
              <form onSubmit={submitCorrection} className="space-y-2.5 pt-2 text-xs">
                <input
                  type="text"
                  required
                  value={fieldName}
                  onChange={(e) => setFieldName(e.target.value)}
                  placeholder="Field (e.g., Entry Fee)"
                  className="w-full px-3 py-2 rounded-lg border bg-cream-50 dark:bg-forest-950"
                />
                <input
                  type="text"
                  required
                  value={suggestedValue}
                  onChange={(e) => setSuggestedValue(e.target.value)}
                  placeholder="Updated official value"
                  className="w-full px-3 py-2 rounded-lg border bg-cream-50 dark:bg-forest-950"
                />
                <input
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="Official reference URL (optional)"
                  className="w-full px-3 py-2 rounded-lg border bg-cream-50 dark:bg-forest-950"
                />
                <textarea
                  required
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason / context"
                  className="w-full px-3 py-2 rounded-lg border bg-cream-50 dark:bg-forest-950"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-forest-700 text-white font-semibold"
                >
                  Submit to Admin Review
                </button>
                {correctionMsg && <p className="text-emerald-700 font-semibold">{correctionMsg}</p>}
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
