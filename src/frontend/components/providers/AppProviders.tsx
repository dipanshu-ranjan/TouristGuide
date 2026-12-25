"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { SupportedLocale, UI_TRANSLATIONS } from "@/frontend/utils/i18n";

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  phone?: string | null;
  role: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  preferredLanguage: string;
  homeCity?: string | null;
}

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  t: (typeof UI_TRANSLATIONS)["en"];
  user: AuthUser | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  wishlistCount: number;
  refreshWishlistCount: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [locale, setLocaleState] = useState<SupportedLocale>("en");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const savedTheme = localStorage.getItem("tgi_theme") as "light" | "dark" | null;
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
      document.documentElement.classList.toggle("dark", savedTheme === "dark");
    }
    const savedLocale = localStorage.getItem("tgi_locale") as SupportedLocale | null;
    if (savedLocale === "en" || savedLocale === "hi") {
      setLocaleState(savedLocale);
    }
  }, []);

  const refreshWishlistCount = async () => {
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setWishlistCount(Array.isArray(data.items) ? data.items.length : 0);
      } else {
        setWishlistCount(0);
      }
    } catch {
      setWishlistCount(0);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        if (data.user) {
          await refreshWishlistCount();
        } else {
          setWishlistCount(0);
        }
      } else {
        setUser(null);
        setWishlistCount(0);
      }
    } catch {
      setUser(null);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("tgi_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  };

  const setLocale = (next: SupportedLocale) => {
    setLocaleState(next);
    localStorage.setItem("tgi_locale", next);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWishlistCount(0);
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        locale,
        setLocale,
        t: UI_TRANSLATIONS[locale],
        user,
        refreshUser,
        logout,
        wishlistCount,
        refreshWishlistCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}
