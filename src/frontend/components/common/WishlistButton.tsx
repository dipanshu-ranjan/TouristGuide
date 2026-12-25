"use client";

import React, { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useApp } from "@/frontend/components/providers/AppProviders";

interface WishlistButtonProps {
  itemType: "ATTRACTION" | "HOTEL" | "EXPERIENCE" | "STATE";
  targetId: string;
  initialSaved?: boolean;
  className?: string;
}

export function WishlistButton({
  itemType,
  targetId,
  initialSaved = false,
  className = "",
}: WishlistButtonProps) {
  const { user, refreshWishlistCount } = useApp();
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      router.push("/login");
      return;
    }

    setBusy(true);
    try {
      if (saved) {
        const res = await fetch(`/api/wishlist?targetId=${encodeURIComponent(targetId)}`, {
          method: "DELETE",
        });
        if (res.ok) setSaved(false);
      } else {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemType, targetId }),
        });
        if (res.ok) setSaved(true);
      }
      await refreshWishlistCount();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
      className={`inline-flex items-center justify-center rounded-full p-2 backdrop-blur-md transition-all ${
        saved
          ? "bg-rose-600 text-white shadow-md"
          : "bg-white/85 dark:bg-forest-900/85 text-forest-900 dark:text-cream-100 hover:bg-white"
      } ${className}`}
    >
      <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
    </button>
  );
}
