"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Clock, Award, ArrowUpRight } from "lucide-react";
import { WishlistButton } from "./WishlistButton";
import { Tilt3DCard } from "@/frontend/components/ui/Tilt3DCard";

export interface AttractionCardData {
  id: string;
  slug: string;
  name: string;
  category: string;
  isUnesco: boolean;
  summary: string;
  imageUrl: string;
  recommendedDuration: string;
  bestSeason: string;
  state: {
    slug: string;
    name: string;
  };
}

export function AttractionCard({ item }: { item: AttractionCardData }) {
  return (
    <Tilt3DCard className="rounded-2xl h-full" maxTiltDeg={9}>
      <article className="group rounded-2xl overflow-hidden border border-forest-900/10 dark:border-gold-300/15 bg-white dark:bg-forest-900/80 shadow-card hover:shadow-luxury transition-all duration-300 flex flex-col h-full">
      <div className="relative h-52 overflow-hidden bg-sand-200">
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-forest-950/75 text-cream-50 backdrop-blur-md">
            {item.category}
          </span>
          {item.isUnesco && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gold-500 text-forest-950">
              <Award className="h-3 w-3" /> UNESCO
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <WishlistButton itemType="ATTRACTION" targetId={item.id} />
        </div>
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-cream-100">
          <span className="inline-flex items-center gap-1 font-medium">
            <MapPin className="h-3.5 w-3.5 text-gold-300" />
            {item.state.name}
          </span>
          <span className="inline-flex items-center gap-1 opacity-90">
            <Clock className="h-3.5 w-3.5 text-gold-300" />
            {item.recommendedDuration}
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-serif text-lg font-bold text-forest-900 dark:text-cream-100 group-hover:text-forest-600 dark:group-hover:text-gold-300 transition-colors line-clamp-2">
            <Link href={`/places/${item.slug}`}>{item.name}</Link>
          </h3>
          <p className="mt-2 text-sm text-forest-700 dark:text-cream-300/85 line-clamp-3 leading-relaxed">
            {item.summary}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-forest-900/10 dark:border-gold-300/10 flex items-center justify-between text-xs">
          <span className="text-forest-600 dark:text-cream-300 font-medium">
            Best: {item.bestSeason.split("(")[0].trim()}
          </span>
          <Link
            href={`/places/${item.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-forest-800 dark:text-gold-300 hover:underline"
          >
            Explore <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
      </article>
    </Tilt3DCard>
  );
}
