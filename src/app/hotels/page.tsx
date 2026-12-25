"use client";

import React, { useEffect, useState } from "react";
import {
  BedDouble,
  CreditCard,
  ExternalLink,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { WishlistButton } from "@/frontend/components/common/WishlistButton";
import { RazorpayCheckoutModal } from "@/frontend/components/booking/RazorpayCheckoutModal";
import { formatInr, safeJsonParse } from "@/frontend/utils/format";
import { ALL_INDIA_STATE_OPTIONS } from "@/frontend/utils/india-states-list";

interface HotelRoom {
  id: string;
  roomType: string;
  maxGuests: number;
  bedConfig: string;
  indicativeRateInr: number | null;
  taxesAndFeesNote: string;
}

interface HotelItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  starRating: number | null;
  address: string;
  description: string;
  imageUrl: string;
  imageAttribution: string;
  facilities: string;
  distanceToAttraction: string | null;
  indicativePriceMinInr: number | null;
  indicativePriceMaxInr: number | null;
  priceDisclaimer: string;
  taxesNote: string;
  availabilityNote: string;
  officialWebsite: string;
  bookingUrl: string;
  sourceName: string;
  state: { slug: string; name: string };
  city: { slug: string; name: string } | null;
  rooms: HotelRoom[];
}

export default function HotelsPage() {
  const [hotels, setHotels] = useState<HotelItem[]>([]);
  const [amadeusConfigured, setAmadeusConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [stateFilter, setStateFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [starFilter, setStarFilter] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [facilityFilter, setFacilityFilter] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [query, setQuery] = useState("");
  const [bookingHotel, setBookingHotel] = useState<HotelItem | null>(null);

  // Live Amadeus hotel search state
  const [liveCity, setLiveCity] = useState("DEL");
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveOffers, setLiveOffers] = useState<
    {
      hotelId: string;
      name: string;
      iataCode: string;
      priceTotal: string;
      currency: string;
      roomDescription: string;
      source: string;
    }[]
  >([]);
  const [liveNote, setLiveNote] = useState("");

  const searchLiveAmadeusHotels = async () => {
    setLiveLoading(true);
    setLiveNote("");
    try {
      const params = new URLSearchParams({
        city: liveCity,
        adults: String(guests),
      });
      if (checkIn) params.set("checkIn", checkIn);
      if (checkOut) params.set("checkOut", checkOut);
      const res = await fetch(`/api/hotels/live?${params.toString()}`);
      const data = await res.json();
      setLiveOffers(data.offers || []);
      if (!data.configured) {
        setLiveNote(
          "Amadeus Live Hotel API keys (AMADEUS_CLIENT_ID / AMADEUS_CLIENT_SECRET) are not configured in .env yet."
        );
      } else if (data.error) {
        setLiveNote(data.error);
      } else if ((data.offers || []).length === 0) {
        setLiveNote("No live Amadeus offers returned for these dates/city.");
      }
    } finally {
      setLiveLoading(false);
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
      setLoading(true);
      const params = new URLSearchParams();
      if (stateFilter !== "ALL") params.set("state", stateFilter);
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
      if (starFilter) params.set("star", starFilter);
      if (maxBudget) params.set("maxBudget", maxBudget);
      if (facilityFilter) params.set("facility", facilityFilter);
      if (query.trim()) params.set("q", query.trim());

      try {
        const res = await fetch(`/api/hotels?${params.toString()}`);
        const data = await res.json();
        if (active) {
          setHotels(data.hotels || []);
          setAmadeusConfigured(Boolean(data.amadeusConfigured));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [stateFilter, categoryFilter, starFilter, maxBudget, facilityFilter, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600 dark:text-gold-300">
          <BedDouble className="h-3.5 w-3.5" /> Verified Accommodation Discovery
        </span>
        <h1 className="font-serif text-4xl font-bold mt-1">
          Verified Hotels, Heritage Palaces & State Tourism Stays
        </h1>
        <div className="mt-3 rounded-2xl p-4 bg-sand-100 dark:bg-forest-900/70 border border-forest-900/10 dark:border-gold-300/20 flex items-start gap-2.5 text-xs text-forest-800 dark:text-cream-200">
          <Info className="h-4 w-4 text-gold-600 shrink-0 mt-0.5" />
          <div>
            <strong>Pricing & Live Inventory Notice:</strong>{" "}
            {amadeusConfigured
              ? "Amadeus Live Hotel API is active for live offers."
              : "Live OTA API credentials (Amadeus) are not configured in .env, so this module displays verified State Tourism (BSTDC, MPSTDC, UPSTDC, HPTDC, KTDC) and iconic heritage properties with indicative published tariff ranges. Click through to each property's official portal for live dates, room availability, and GST-inclusive rates."}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 p-5 shadow-card mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-forest-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hotel, palace, city..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
            />
          </div>

          <select
            aria-label="State filter"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
          >
            <option value="ALL">All 36 States & UTs</option>
            {ALL_INDIA_STATE_OPTIONS.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Category filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
          >
            <option value="ALL">All Categories</option>
            <option value="State Tourism">State Tourism (Govt)</option>
            <option value="Heritage">Heritage</option>
            <option value="Luxury">Luxury</option>
            <option value="Eco-Resort">Eco-Resort</option>
          </select>

          <select
            aria-label="Minimum star rating"
            value={starFilter}
            onChange={(e) => setStarFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
          >
            <option value="">Any Star Rating</option>
            <option value="3">3+ Stars</option>
            <option value="4">4+ Stars</option>
            <option value="5">5 Stars</option>
          </select>

          <select
            aria-label="Maximum indicative budget"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            className="px-3 py-2 rounded-xl border text-sm bg-cream-50 dark:bg-forest-950"
          >
            <option value="">Any Budget</option>
            <option value="4000">Up to ₹4,000 / night</option>
            <option value="7500">Up to ₹7,500 / night</option>
            <option value="15000">Up to ₹15,000 / night</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-forest-900/10 text-xs">
          <div>
            <label className="block font-semibold mb-1">Check-in (for Official Link)</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Check-out</label>
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Guests</label>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            >
              {[1, 2, 3, 4, 6].map((g) => (
                <option key={g} value={g}>
                  {g} {g === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Facility Filter</label>
            <select
              value={facilityFilter}
              onChange={(e) => setFacilityFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border bg-cream-50 dark:bg-forest-950"
            >
              <option value="">Any Facility</option>
              <option value="Wi-Fi">Wi-Fi</option>
              <option value="Pool">Swimming Pool</option>
              <option value="Ayurveda">Ayurveda / Spa</option>
              <option value="Restaurant">Restaurant</option>
              <option value="Parking">Parking</option>
            </select>
          </div>
        </div>

        {/* Live Amadeus Hotel Offers Bar */}
        <div className="pt-3 border-t border-forest-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-bold text-gold-600 dark:text-gold-300">
              <Sparkles className="h-3.5 w-3.5" /> Live Hotel API (Amadeus):
            </span>
            <select
              aria-label="Live Amadeus city"
              value={liveCity}
              onChange={(e) => setLiveCity(e.target.value)}
              className="px-3 py-1.5 rounded-xl border bg-cream-50 dark:bg-forest-950"
            >
              <option value="DEL">Delhi (DEL)</option>
              <option value="BOM">Mumbai (BOM)</option>
              <option value="JAI">Jaipur (JAI)</option>
              <option value="BLR">Bengaluru (BLR)</option>
              <option value="COK">Kochi (COK)</option>
              <option value="GOI">Goa (GOI)</option>
              <option value="AGR">Agra (AGR)</option>
              <option value="VNS">Varanasi (VNS)</option>
            </select>
            <button
              type="button"
              onClick={searchLiveAmadeusHotels}
              disabled={liveLoading}
              className="px-3.5 py-1.5 rounded-xl bg-gold-500 text-forest-950 font-bold"
            >
              {liveLoading ? "Fetching Live Rates..." : "Fetch Live Amadeus Offers"}
            </button>
          </div>
          {liveNote && <span className="text-amber-700 dark:text-amber-300">{liveNote}</span>}
        </div>

        {liveOffers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {liveOffers.map((o) => (
              <div
                key={o.hotelId}
                className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold">{o.name}</p>
                  <p className="opacity-75">
                    {o.roomDescription} • {o.source}
                  </p>
                </div>
                <span className="font-bold text-sm text-emerald-800 dark:text-emerald-300">
                  {o.currency} {o.priceTotal}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hotel Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-sand-200/70 animate-pulse" />
          ))}
        </div>
      ) : hotels.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-white dark:bg-forest-900 border">
          <p className="font-serif text-2xl font-bold">No properties match your filters</p>
          <p className="text-sm opacity-75 mt-1">
            Try raising your indicative budget or selecting &quot;All Categories&quot;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {hotels.map((hotel) => {
            const facilities = safeJsonParse<string[]>(hotel.facilities, []);
            return (
              <article
                key={hotel.id}
                className="rounded-3xl overflow-hidden bg-white dark:bg-forest-900 border border-forest-900/10 dark:border-gold-300/15 shadow-card flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-56">
                    <img
                      src={hotel.imageUrl}
                      alt={hotel.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3 flex gap-2">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-forest-950/80 text-gold-300">
                        {hotel.category}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-700/90 text-white">
                        <ShieldCheck className="h-3 w-3" /> Verified Property
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <WishlistButton itemType="HOTEL" targetId={hotel.id} />
                    </div>
                  </div>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-gold-600 dark:text-gold-300">
                        {hotel.state.name} {hotel.city ? `• ${hotel.city.name}` : ""}
                      </span>
                      {hotel.starRating && (
                        <span className="inline-flex items-center gap-0.5">
                          {Array.from({ length: hotel.starRating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                          ))}
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif text-xl font-bold">{hotel.name}</h2>
                    <p className="text-xs text-forest-600 dark:text-cream-300 flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gold-600" />
                      {hotel.address}
                    </p>
                    {hotel.distanceToAttraction && (
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        {hotel.distanceToAttraction}
                      </p>
                    )}
                    <p className="text-sm text-forest-700 dark:text-cream-200">
                      {hotel.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {facilities.map((f) => (
                        <span
                          key={f}
                          className="px-2.5 py-0.5 rounded-full text-[11px] bg-sand-100 dark:bg-forest-800"
                        >
                          {f}
                        </span>
                      ))}
                    </div>

                    {hotel.rooms.length > 0 && (
                      <div className="pt-2 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-forest-600 dark:text-gold-300">
                          Room Categories (Indicative)
                        </p>
                        {hotel.rooms
                          .filter((r) => r.maxGuests >= Math.min(guests, 2))
                          .map((r) => (
                            <div
                              key={r.id}
                              className="p-2.5 rounded-xl bg-sand-100/70 dark:bg-forest-800/70 flex items-center justify-between text-xs"
                            >
                              <div>
                                <p className="font-semibold">{r.roomType}</p>
                                <p className="opacity-75">
                                  {r.bedConfig} • Up to {r.maxGuests} guests
                                </p>
                              </div>
                              <span className="font-bold">
                                {r.indicativeRateInr
                                  ? `${formatInr(r.indicativeRateInr)}*`
                                  : "Verify"}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-forest-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider opacity-75">
                      Indicative Published Range (Not Live Quote)
                    </span>
                    <span className="font-bold text-base text-forest-900 dark:text-gold-300">
                      {hotel.indicativePriceMinInr
                        ? `${formatInr(hotel.indicativePriceMinInr)} – ${formatInr(
                            hotel.indicativePriceMaxInr ?? hotel.indicativePriceMinInr
                          )} / night`
                        : "Check Official Tariff"}
                    </span>
                    <span className="block text-[10px] opacity-75">{hotel.taxesNote}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setBookingHotel(hotel)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 text-xs font-bold"
                    >
                      <CreditCard className="h-3.5 w-3.5" /> Book (Razorpay)
                    </button>
                    <a
                      href={hotel.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-600 text-white text-xs font-semibold"
                    >
                      Official Site <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {bookingHotel && (
        <RazorpayCheckoutModal
          open={Boolean(bookingHotel)}
          onClose={() => setBookingHotel(null)}
          bookingType="HOTEL"
          itemTitle={bookingHotel.name}
          hotelId={bookingHotel.id}
          amountInr={bookingHotel.indicativePriceMinInr || 3500}
          officialUrl={bookingHotel.bookingUrl}
          defaultCheckIn={checkIn}
          defaultCheckOut={checkOut}
          defaultGuests={guests}
        />
      )}
    </div>
  );
}
