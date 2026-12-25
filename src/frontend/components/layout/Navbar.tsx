"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Heart,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
  Globe,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { useApp } from "@/frontend/components/providers/AppProviders";
import { LOCALE_LABELS, SupportedLocale } from "@/frontend/utils/i18n";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, locale, setLocale, t, user, logout, wishlistCount } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const isUnlocked = Boolean(user && (user.emailVerified || user.phoneVerified));

  const navLinks = isUnlocked
    ? [
        { href: "/", label: t.nav.home },
        { href: "/explore", label: t.nav.explore },
        { href: "/states", label: t.nav.states },
        { href: "/places", label: t.nav.places },
        { href: "/hotels", label: t.nav.hotels },
        { href: "/transport", label: t.nav.transport },
        { href: "/experiences", label: t.nav.experiences },
        { href: "/planner", label: t.nav.planner },
        { href: "/about", label: t.nav.about },
      ]
    : [
        { href: "/", label: t.nav.home },
        { href: "/about", label: t.nav.about },
      ];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-forest-900/10 dark:border-gold-400/15 bg-cream-100/90 dark:bg-forest-950/90 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-700 text-gold-300 shadow-sm group-hover:bg-forest-600 transition-colors">
              <Compass className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block font-serif text-lg font-bold tracking-tight text-forest-900 dark:text-cream-100">
                Tourist Guide India
              </span>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-gold-600 dark:text-gold-300 font-semibold">
                Incredible India
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary Navigation" className="hidden xl:flex items-center gap-1">
            {navLinks.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-forest-700 text-cream-50 dark:bg-gold-500/20 dark:text-gold-300"
                      : "text-forest-800 hover:bg-sand-200/70 dark:text-cream-200 dark:hover:bg-forest-800"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search toggle */}
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Open global search"
              className="p-2 rounded-lg text-forest-800 dark:text-cream-100 hover:bg-sand-200/80 dark:hover:bg-forest-800 transition-colors"
            >
              <Search className="h-4.5 w-4.5" />
            </button>

            {/* Language Selector */}
            <div className="hidden sm:flex items-center rounded-lg border border-forest-900/15 dark:border-gold-300/20 px-2 py-1 bg-white/70 dark:bg-forest-900/70">
              <Globe className="h-3.5 w-3.5 text-forest-700 dark:text-gold-300 mr-1" />
              <select
                aria-label="Select Language"
                value={locale}
                onChange={(e) => setLocale(e.target.value as SupportedLocale)}
                className="bg-transparent text-xs font-medium text-forest-900 dark:text-cream-100 focus:outline-none cursor-pointer"
              >
                {(Object.keys(LOCALE_LABELS) as SupportedLocale[]).map((code) => (
                  <option key={code} value={code} className="text-forest-900 bg-white">
                    {LOCALE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="p-2 rounded-lg text-forest-800 dark:text-gold-300 hover:bg-sand-200/80 dark:hover:bg-forest-800 transition-colors"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 rounded-lg text-forest-800 dark:text-cream-100 hover:bg-sand-200/80 dark:hover:bg-forest-800 transition-colors"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-gold-500 text-forest-950 text-[10px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Admin quick button if ADMIN */}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gold-500/20 text-forest-900 dark:text-gold-300 border border-gold-500/40 text-xs font-semibold hover:bg-gold-500/30 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.nav.admin}
              </Link>
            )}

            {/* User Account */}
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  href="/account"
                  title={user.email || user.name}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-700 text-cream-50 text-xs font-semibold hover:bg-forest-600 transition-colors"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[90px] truncate">{user.name.split(" ")[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    router.push("/login");
                    router.refresh();
                  }}
                  title="Switch account / sign in with different email"
                  className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-forest-900/15 dark:border-gold-300/20 text-xs font-semibold text-forest-800 dark:text-cream-100 hover:bg-sand-200/80 dark:hover:bg-forest-800 transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Switch
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    router.push("/");
                    router.refresh();
                  }}
                  aria-label="Logout"
                  title="Logout"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800/50 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-700 text-cream-50 text-xs font-semibold hover:bg-forest-600 transition-colors"
              >
                <User className="h-3.5 w-3.5" />
                Sign In
              </Link>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="xl:hidden p-2 rounded-lg text-forest-900 dark:text-cream-100 hover:bg-sand-200/80 dark:hover:bg-forest-800"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Quick Search Bar */}
        {searchOpen && (
          <form onSubmit={handleQuickSearch} className="pb-3 pt-1 flex gap-2">
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search states, UNESCO monuments, temples, hotels, airports..."
              autoFocus
              className="flex-1 rounded-xl border border-forest-900/15 dark:border-gold-300/25 bg-white dark:bg-forest-900 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-forest-700 text-cream-50 text-sm font-semibold hover:bg-forest-600 transition-colors"
            >
              {t.nav.search}
            </button>
          </form>
        )}
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-forest-900/10 dark:border-gold-300/15 bg-cream-50 dark:bg-forest-950 px-4 py-4 space-y-3 shadow-xl">
          <form onSubmit={handleQuickSearch} className="flex gap-2">
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search destinations, hotels, transport..."
              className="flex-1 rounded-xl border border-forest-900/15 dark:border-gold-300/20 bg-white dark:bg-forest-900 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-forest-700 text-cream-50 text-xs font-semibold"
            >
              Go
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-xl text-sm font-medium ${
                    active
                      ? "bg-forest-700 text-cream-50"
                      : "bg-sand-100 dark:bg-forest-900 text-forest-900 dark:text-cream-100"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-forest-900/10 dark:border-gold-300/15">
            <select
              aria-label="Mobile Language Selector"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="rounded-lg border border-forest-900/15 dark:border-gold-300/20 bg-white dark:bg-forest-900 px-2.5 py-1.5 text-xs"
            >
              {(Object.keys(LOCALE_LABELS) as SupportedLocale[]).map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              {user?.role === "ADMIN" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-gold-500/20 text-xs font-semibold"
                >
                  Admin
                </Link>
              )}
              {user ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-forest-700 text-cream-50 text-xs font-semibold"
                  >
                    My Account
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileOpen(false);
                      await logout();
                      router.push("/login");
                      router.refresh();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-forest-900/20 text-xs font-semibold"
                  >
                    <RefreshCw className="h-3 w-3" /> Switch Email
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileOpen(false);
                      await logout();
                      router.push("/");
                      router.refresh();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                  >
                    <LogOut className="h-3 w-3" /> Logout
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-forest-700 text-cream-50 text-xs font-semibold"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
