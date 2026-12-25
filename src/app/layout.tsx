import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/frontend/components/providers/AppProviders";
import { Navbar } from "@/frontend/components/layout/Navbar";
import { Footer } from "@/frontend/components/layout/Footer";

export const metadata: Metadata = {
  title: {
    default: "Tourist Guide India | Verified Travel Discovery & Trip Planner",
    template: "%s | Tourist Guide India",
  },
  description:
    "Discover Incredible India across Bihar, Madhya Pradesh, Delhi, Uttar Pradesh, Himachal Pradesh, and Kerala with verified heritage data, interactive maps, transport guides, stays, and smart itinerary planning.",
  openGraph: {
    title: "Tourist Guide India — Discover the Incredible India",
    description:
      "Data-driven India tourism discovery platform featuring interactive maps, official monument advisories, verified stays, and smart trip planning.",
    type: "website",
    locale: "en_IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans antialiased bg-cream-100 text-forest-900 dark:bg-forest-950 dark:text-cream-100">
        <AppProviders>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
