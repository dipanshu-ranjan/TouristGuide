"use client";

import React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <h1 className="font-serif text-3xl font-bold text-forest-900 dark:text-cream-100">
        Something went wrong
      </h1>
      <p className="text-sm text-forest-700 dark:text-cream-300">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="px-5 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-600"
      >
        Try Again
      </button>
    </div>
  );
}
