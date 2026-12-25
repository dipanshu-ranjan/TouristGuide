"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2 } from "lucide-react";
import { useApp } from "@/frontend/components/providers/AppProviders";

interface WishlistRow {
  id: string;
  itemType: string;
  notes: string | null;
  attraction?: { slug: string; name: string; imageUrl: string; state: { name: string } } | null;
  hotel?: { name: string; category: string; imageUrl: string; bookingUrl: string; state: { slug: string; name: string } } | null;
  experience?: { title: string; duration: string; imageUrl: string; state: { slug: string; name: string } } | null;
  state?: { slug: string; name: string; heroImage: string; tagline: string } | null;
}

export default function WishlistPage() {
  const { user, refreshWishlistCount } = useApp();
  const [items, setItems] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user]);

  const removeRow = async (id: string) => {
    await fetch(`/api/wishlist?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setItems((prev) => prev.filter((x) => x.id !== id));
    await refreshWishlistCount();
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Heart className="h-10 w-10 text-rose-600 mx-auto" />
        <h1 className="font-serif text-3xl font-bold">Your Saved Wishlist</h1>
        <p className="text-sm opacity-80">
          Sign in to save states, UNESCO monuments, verified hotels, and experiences across
          devices.
        </p>
        <Link
          href="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold">Saved Wishlist ({items.length})</h1>
        <p className="text-sm text-forest-700 dark:text-cream-300 mt-1">
          Destinations, accommodations, and regional experiences saved to your profile.
        </p>
      </div>

      {loading ? (
        <div className="h-48 rounded-2xl bg-sand-200/70 animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl p-12 bg-white dark:bg-forest-900 border text-center space-y-3">
          <p className="font-serif text-xl font-bold">Your wishlist is empty</p>
          <Link
            href="/places"
            className="inline-block px-5 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold"
          >
            Browse Tourist Places
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((row) => {
            const title =
              row.attraction?.name ||
              row.hotel?.name ||
              row.experience?.title ||
              row.state?.name ||
              "Saved Item";
            const img =
              row.attraction?.imageUrl ||
              row.hotel?.imageUrl ||
              row.experience?.imageUrl ||
              row.state?.heroImage;
            const href = row.attraction
              ? `/places/${row.attraction.slug}`
              : row.state
              ? `/states/${row.state.slug}`
              : row.hotel
              ? `/hotels?state=${row.hotel.state.slug}`
              : `/experiences?state=${row.experience?.state.slug || "kerala"}`;

            return (
              <div
                key={row.id}
                className="rounded-2xl overflow-hidden bg-white dark:bg-forest-900 border shadow-card flex flex-col justify-between"
              >
                <div>
                  {img && <img src={img} alt={title} className="h-44 w-full object-cover" />}
                  <div className="p-5">
                    <span className="text-[11px] font-bold uppercase text-gold-600">
                      {row.itemType}
                    </span>
                    <h2 className="font-serif text-lg font-bold mt-1">
                      <Link href={href} className="hover:underline">
                        {title}
                      </Link>
                    </h2>
                    {row.notes && <p className="text-xs opacity-75 mt-1">{row.notes}</p>}
                  </div>
                </div>
                <div className="px-5 pb-4 flex items-center justify-between text-xs">
                  <Link href={href} className="font-semibold text-forest-700 dark:text-gold-300">
                    View →
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="inline-flex items-center gap-1 text-rose-600 font-semibold"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
