import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { biharSeed } from "./seed-data/bihar";
import { madhyaPradeshSeed } from "./seed-data/madhya-pradesh";
import { delhiSeed } from "./seed-data/delhi";
import { uttarPradeshSeed } from "./seed-data/uttar-pradesh";
import { himachalPradeshSeed } from "./seed-data/himachal-pradesh";
import { keralaSeed } from "./seed-data/kerala";
import { ALL_ADDITIONAL_STATES_AND_UTS } from "./seed-data/all-states-ut";
import {
  DATA_SOURCES_SEED,
  TOURISM_STATISTICS_SEED,
  TRAVEL_CIRCUITS_SEED,
} from "./seed-data/national-meta";
import { StateSeedInput } from "./seed-data/types";

const prisma = new PrismaClient();

interface VerifiedImageEntry {
  url: string;
  originalUrl: string;
  title: string;
  attribution: string;
}

function loadVerifiedImages(): Record<string, VerifiedImageEntry> {
  const imgPath = path.join(process.cwd(), "database", "data", "verified-images.json");
  if (!fs.existsSync(imgPath)) {
    throw new Error(`Missing verified-images.json at ${imgPath}`);
  }
  return JSON.parse(fs.readFileSync(imgPath, "utf8"));
}

function resolveImage(
  images: Record<string, VerifiedImageEntry>,
  key: string,
  fallbackKey: string
): { url: string; attribution: string } {
  const hit = images[key] ?? images[fallbackKey] ?? Object.values(images)[0];
  return {
    url: hit.url,
    attribution: hit.attribution,
  };
}

async function main() {
  console.log("Seeding Tourist Guide India database...");
  const images = loadVerifiedImages();

  // Clear existing relational data in safe dependency order
  await prisma.wishlist.deleteMany();
  await prisma.review.deleteMany();
  await prisma.itineraryItem.deleteMany();
  await prisma.itineraryDay.deleteMany();
  await prisma.travelItinerary.deleteMany();
  await prisma.dataCorrection.deleteMany();
  await prisma.bookingExternalLink.deleteMany();
  await prisma.synchronizationLog.deleteMany();
  await prisma.dataSource.deleteMany();
  await prisma.tourismStatistic.deleteMany();
  await prisma.travelCircuit.deleteMany();
  await prisma.hotelRoom.deleteMany();
  await prisma.hotel.deleteMany();
  await prisma.transportRoute.deleteMany();
  await prisma.transportProvider.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.railwayStation.deleteMany();
  await prisma.busStation.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.experience.deleteMany();
  await prisma.attraction.deleteMany();
  await prisma.destination.deleteMany();
  await prisma.city.deleteMany();
  await prisma.state.deleteMany();
  await prisma.user.deleteMany();

  // 1. Seed Users (Admin credentials sourced safely from environment variables — never hardcoded)
  const rawAdminEmail =
    process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || "admin@touristguideindia.in";
  const rawAdminPass = process.env.SEED_ADMIN_PASSWORD?.trim();
  const isProd = process.env.NODE_ENV === "production";

  if (isProd && !rawAdminPass) {
    throw new Error(
      "Refusing to seed default admin in production without SEED_ADMIN_PASSWORD in environment."
    );
  }

  const effectiveAdminPass =
    rawAdminPass || crypto.randomBytes(12).toString("base64url");
  const adminPassword = await bcrypt.hash(effectiveAdminPass, 12);
  const demoTravelerPass =
    process.env.SEED_DEMO_TRAVELER_PASSWORD?.trim() || "Traveler@India2026";
  const userPassword = await bcrypt.hash(demoTravelerPass, 12);

  if (!rawAdminPass) {
    console.log(
      `[seed] Generated random one-time local admin password for ${rawAdminEmail}: ${effectiveAdminPass}`
    );
  }

  const adminUser = await prisma.user.create({
    data: {
      name: "Tourism Platform Curator",
      email: rawAdminEmail,
      passwordHash: adminPassword,
      role: "ADMIN",
      emailVerified: true,
      preferredLanguage: "en",
      homeCity: "New Delhi",
    },
  });

  const travelerOne = await prisma.user.create({
    data: {
      name: "Ananya Sharma",
      email: "ananya.traveler@touristguideindia.in",
      passwordHash: userPassword,
      role: "USER",
      emailVerified: true,
      preferredLanguage: "en",
      homeCity: "Bengaluru",
      travelPreferences: JSON.stringify(["Heritage", "Spiritual", "Backwaters"]),
    },
  });

  const travelerTwo = await prisma.user.create({
    data: {
      name: "Rohan Verma",
      email: "rohan.explorer@touristguideindia.in",
      passwordHash: userPassword,
      role: "USER",
      emailVerified: true,
      preferredLanguage: "hi",
      homeCity: "Lucknow",
      travelPreferences: JSON.stringify(["Wildlife", "Adventure", "Hill Station"]),
    },
  });

  // 2. Seed Data Sources
  const createdSources: Record<string, string> = {};
  for (const ds of DATA_SOURCES_SEED) {
    const created = await prisma.dataSource.create({
      data: {
        ...ds,
        lastSyncedAt: ds.status === "ACTIVE" ? new Date() : null,
      },
    });
    createdSources[ds.code] = created.id;
  }

  await prisma.synchronizationLog.create({
    data: {
      dataSourceId: createdSources["STATE_TOURISM_BOARDS"],
      status: "SUCCESS",
      recordsProcessed: 6,
      recordsUpdated: 6,
      message: "Initial verified seed loaded for Bihar, Madhya Pradesh, Delhi, Uttar Pradesh, Himachal Pradesh, and Kerala.",
      completedAt: new Date(),
    },
  });

  // 3. Seed All 28 States & 8 Union Territories (36 total)
  const stateSeeds: StateSeedInput[] = [
    biharSeed,
    madhyaPradeshSeed,
    delhiSeed,
    uttarPradeshSeed,
    himachalPradeshSeed,
    keralaSeed,
    ...ALL_ADDITIONAL_STATES_AND_UTS,
  ];

  const stateIdBySlug: Record<string, string> = {};
  const attractionIdBySlug: Record<string, string> = {};
  const hotelIdBySlug: Record<string, string> = {};
  const seenIataCodes = new Set<string>();
  const seenStationCodes = new Set<string>();

  for (const s of stateSeeds) {
    const stateImg = resolveImage(images, s.imageKey, "state-delhi");

    const state = await prisma.state.create({
      data: {
        slug: s.slug,
        name: s.name,
        code: s.code,
        type: s.type,
        region: s.region,
        capital: s.capital,
        tagline: s.tagline,
        heroImage: stateImg.url,
        heroAttribution: stateImg.attribution,
        introduction: s.introduction,
        geography: s.geography,
        history: s.history,
        culture: s.culture,
        languages: JSON.stringify(s.languages),
        traditionalFood: JSON.stringify(s.traditionalFood),
        festivals: JSON.stringify(s.festivals),
        religiousHighlights: JSON.stringify(s.religiousHighlights),
        wildlifeHighlights: JSON.stringify(s.wildlifeHighlights),
        adventureHighlights: JSON.stringify(s.adventureHighlights),
        localMarkets: JSON.stringify(s.localMarkets),
        shopping: JSON.stringify(s.shopping),
        travelSafety: s.travelSafety,
        bestTimeToVisit: s.bestTimeToVisit,
        weatherOverview: s.weatherOverview,
        suggestedItineraries: JSON.stringify(s.suggestedItineraries),
        officialWebsite: s.officialWebsite,
        officialBookingUrl: s.officialBookingUrl ?? s.officialWebsite,
        latitude: s.latitude,
        longitude: s.longitude,
        zoomLevel: s.zoomLevel,
        isFeatured: true,
        displayOrder: s.displayOrder,
        sourceName: s.sourceName,
        sourceUrl: s.sourceUrl,
        attribution: s.attribution,
        updatedById: adminUser.id,
      },
    });
    stateIdBySlug[s.slug] = state.id;

    // Cities & Destinations
    const cityIdBySlug: Record<string, string> = {};
    for (const c of s.cities) {
      const cityImg = resolveImage(images, c.imageKey, s.imageKey);
      const city = await prisma.city.create({
        data: {
          stateId: state.id,
          slug: c.slug,
          name: c.name,
          description: c.description,
          latitude: c.latitude,
          longitude: c.longitude,
          populationInfo: c.populationInfo,
          bestSeason: c.bestSeason,
          nearestAirport: c.nearestAirport,
          nearestRailway: c.nearestRailway,
          imageUrl: cityImg.url,
          isPopular: Boolean(c.isPopular),
          sourceName: s.sourceName,
          sourceUrl: s.sourceUrl,
          attribution: cityImg.attribution,
        },
      });
      cityIdBySlug[c.slug] = city.id;

      await prisma.destination.create({
        data: {
          stateId: state.id,
          cityId: city.id,
          slug: `dest-${c.slug}`,
          name: c.name,
          category: s.region,
          summary: c.description,
          latitude: c.latitude,
          longitude: c.longitude,
          imageUrl: cityImg.url,
          bestSeason: c.bestSeason,
          recommendedDays: 2,
          isPopular: Boolean(c.isPopular),
          sourceName: s.sourceName,
          sourceUrl: s.sourceUrl,
        },
      });
    }

    // Attractions
    for (const a of s.attractions) {
      const attrImg = resolveImage(images, a.imageKey, s.imageKey);
      const attraction = await prisma.attraction.create({
        data: {
          stateId: state.id,
          cityId: cityIdBySlug[a.citySlug] ?? null,
          slug: a.slug,
          name: a.name,
          category: a.category,
          subCategory: a.subCategory ?? null,
          isUnesco: Boolean(a.isUnesco),
          unescoYear: a.unescoYear ?? null,
          summary: a.summary,
          historicalBackground: a.historicalBackground,
          culturalImportance: a.culturalImportance,
          fullLocation: a.fullLocation,
          latitude: a.latitude,
          longitude: a.longitude,
          openingHours: a.openingHours,
          closedOn: a.closedOn ?? null,
          entryFeeIndian: a.entryFeeIndian,
          entryFeeForeign: a.entryFeeForeign,
          cameraFee: a.cameraFee ?? null,
          photographyRules: a.photographyRules,
          nearestRailwayStation: a.nearestRailwayStation,
          nearestRailwayDistKm: a.nearestRailwayDistKm ?? null,
          nearestAirport: a.nearestAirport,
          nearestAirportDistKm: a.nearestAirportDistKm ?? null,
          busConnectivity: a.busConnectivity,
          metroConnectivity: a.metroConnectivity ?? null,
          recommendedDuration: a.recommendedDuration,
          bestSeason: a.bestSeason,
          seasonalAdvisory: a.seasonalAdvisory ?? null,
          officialInfoUrl: a.officialInfoUrl,
          officialBookingUrl: a.officialBookingUrl ?? a.officialInfoUrl,
          imageUrl: attrImg.url,
          gallery: JSON.stringify([
            {
              url: attrImg.url,
              caption: a.name,
              attribution: attrImg.attribution,
            },
          ]),
          imageAttribution: attrImg.attribution,
          nearbyAttractions: JSON.stringify(a.nearbyAttractions),
          isFeatured: Boolean(a.isFeatured),
          sourceName: a.sourceName,
          sourceUrl: a.sourceUrl,
          attribution: a.sourceName,
          updatedById: adminUser.id,
        },
      });
      attractionIdBySlug[a.slug] = attraction.id;
    }

    // Hotels + Rooms + External Links
    for (const h of s.hotels) {
      const hotelImg = resolveImage(images, h.imageKey, s.imageKey);
      const hotel = await prisma.hotel.create({
        data: {
          stateId: state.id,
          cityId: cityIdBySlug[h.citySlug] ?? null,
          slug: h.slug,
          name: h.name,
          category: h.category,
          starRating: h.starRating ?? null,
          address: h.address,
          latitude: h.latitude,
          longitude: h.longitude,
          description: h.description,
          imageUrl: hotelImg.url,
          imageAttribution: hotelImg.attribution,
          facilities: JSON.stringify(h.facilities),
          distanceToAttraction: h.distanceToAttraction,
          indicativePriceMinInr: h.indicativePriceMinInr ?? null,
          indicativePriceMaxInr: h.indicativePriceMaxInr ?? null,
          providerRating: h.providerRating ?? null,
          providerReviewCount: h.providerReviewCount ?? null,
          officialWebsite: h.officialWebsite,
          bookingUrl: h.bookingUrl,
          isVerifiedProperty: true,
          isFeatured: Boolean(h.isFeatured),
          sourceName: h.sourceName,
          sourceUrl: h.sourceUrl,
          attribution: h.sourceName,
          updatedById: adminUser.id,
        },
      });
      hotelIdBySlug[h.slug] = hotel.id;

      for (const r of h.rooms) {
        await prisma.hotelRoom.create({
          data: {
            hotelId: hotel.id,
            roomType: r.roomType,
            maxGuests: r.maxGuests,
            bedConfig: r.bedConfig,
            indicativeRateInr: r.indicativeRateInr ?? null,
            taxesAndFeesNote: r.taxesAndFeesNote,
            amenities: JSON.stringify(r.amenities),
            bookingUrl: h.bookingUrl,
          },
        });
      }

      await prisma.bookingExternalLink.create({
        data: {
          entityType: "HOTEL",
          entityId: hotel.id,
          providerName: h.sourceName,
          url: h.bookingUrl,
          linkType: h.category === "State Tourism" ? "GOVERNMENT_BOOKING" : "OFFICIAL_PORTAL",
          disclaimer: "External official property portal; verify live availability and GST-inclusive tariffs directly.",
        },
      });
    }

    // Airports (skip duplicate regional hubs like IXC/GHY already linked to primary state)
    for (const ap of s.airports) {
      if (seenIataCodes.has(ap.iataCode)) continue;
      seenIataCodes.add(ap.iataCode);
      await prisma.airport.create({
        data: {
          stateId: state.id,
          cityId: ap.citySlug ? cityIdBySlug[ap.citySlug] ?? null : null,
          iataCode: ap.iataCode,
          name: ap.name,
          airportType: ap.airportType,
          latitude: ap.latitude,
          longitude: ap.longitude,
          officialUrl: ap.officialUrl,
          transportConnections: ap.transportConnections,
          sourceName: "Airports Authority of India (AAI)",
          sourceUrl: ap.officialUrl,
        },
      });
    }

    // Railway Stations
    for (const rs of s.railwayStations) {
      if (seenStationCodes.has(rs.stationCode)) continue;
      seenStationCodes.add(rs.stationCode);
      await prisma.railwayStation.create({
        data: {
          stateId: state.id,
          cityId: rs.citySlug ? cityIdBySlug[rs.citySlug] ?? null : null,
          stationCode: rs.stationCode,
          name: rs.name,
          zone: rs.zone,
          latitude: rs.latitude,
          longitude: rs.longitude,
          majorConnections: rs.majorConnections,
          officialUrl: rs.officialUrl,
          sourceName: "Indian Railways",
          sourceUrl: rs.officialUrl,
        },
      });
    }

    // Bus Stations
    for (const bs of s.busStations) {
      await prisma.busStation.create({
        data: {
          stateId: state.id,
          cityId: bs.citySlug ? cityIdBySlug[bs.citySlug] ?? null : null,
          name: bs.name,
          operator: bs.operator,
          latitude: bs.latitude,
          longitude: bs.longitude,
          majorRoutes: bs.majorRoutes,
          officialUrl: bs.officialUrl,
          sourceName: bs.operator,
          sourceUrl: bs.officialUrl,
        },
      });
    }

    // Transport Providers & Routes
    const providerIds: Record<string, string> = {};
    for (const tp of s.transportProviders) {
      const createdTp = await prisma.transportProvider.create({
        data: {
          stateId: state.id,
          name: tp.name,
          mode: tp.mode,
          operatorType: tp.operatorType,
          description: tp.description,
          coverageArea: tp.coverageArea,
          officialWebsite: tp.officialWebsite,
          bookingUrl: tp.bookingUrl,
          contactNote: tp.contactNote ?? null,
          sourceName: tp.name,
          sourceUrl: tp.officialWebsite,
        },
      });
      providerIds[tp.mode] = createdTp.id;
    }

    for (const tr of s.transportRoutes) {
      await prisma.transportRoute.create({
        data: {
          stateId: state.id,
          providerId: providerIds[tr.mode] ?? null,
          originName: tr.originName,
          destinationName: tr.destinationName,
          mode: tr.mode,
          routeSummary: tr.routeSummary,
          distanceKm: tr.distanceKm ?? null,
          typicalDurationNote: tr.typicalDurationNote,
          frequencyNote: tr.frequencyNote,
          officialScheduleUrl: tr.officialScheduleUrl,
          bookingUrl: tr.bookingUrl,
          seasonalAdvisory: tr.seasonalAdvisory ?? null,
          sourceName: s.sourceName,
          sourceUrl: tr.officialScheduleUrl,
        },
      });
    }

    // Restaurants
    for (const rest of s.restaurants) {
      await prisma.restaurant.create({
        data: {
          stateId: state.id,
          cityId: rest.citySlug ? cityIdBySlug[rest.citySlug] ?? null : null,
          name: rest.name,
          cuisineType: rest.cuisineType,
          specialtyDishes: JSON.stringify(rest.specialtyDishes),
          priceRange: rest.priceRange,
          address: rest.address,
          latitude: rest.latitude,
          longitude: rest.longitude,
          heritageNote: rest.heritageNote ?? null,
          officialUrl: rest.officialUrl ?? null,
          sourceName: s.sourceName,
          sourceUrl: s.sourceUrl,
        },
      });
    }

    // Experiences
    for (const exp of s.experiences) {
      const expImg = resolveImage(images, exp.imageKey, s.imageKey);
      await prisma.experience.create({
        data: {
          stateId: state.id,
          cityId: exp.citySlug ? cityIdBySlug[exp.citySlug] ?? null : null,
          slug: exp.slug,
          title: exp.title,
          category: exp.category,
          duration: exp.duration,
          bestSeason: exp.bestSeason,
          indicativeCostInr: exp.indicativeCostInr ?? null,
          safetyAdvisory: exp.safetyAdvisory ?? null,
          description: exp.description,
          imageUrl: expImg.url,
          imageAttribution: expImg.attribution,
          officialBookingUrl: exp.officialBookingUrl,
          isFeatured: Boolean(exp.isFeatured),
          sourceName: s.sourceName,
          sourceUrl: exp.officialBookingUrl,
        },
      });
    }
  }

  // 4. Seed Tourism Statistics (Ministry of Tourism)
  for (const stat of TOURISM_STATISTICS_SEED) {
    const stateId = stateIdBySlug[stat.stateSlug];
    if (!stateId) continue;
    await prisma.tourismStatistic.create({
      data: {
        stateId,
        year: stat.year,
        domesticVisits: stat.domesticVisits,
        foreignVisits: stat.foreignVisits,
        totalVisits: stat.domesticVisits + stat.foreignVisits,
        growthPercent: stat.growthPercent,
        categoryBreakdownJson: JSON.stringify(stat.categoryBreakdown),
        sourceName: "Ministry of Tourism, Government of India (India Tourism Statistics / data.gov.in)",
        sourceUrl: "https://tourism.gov.in/market-research-and-statistics",
        lastUpdatedAt: new Date("2025-01-15T00:00:00Z"),
      },
    });
  }

  // 5. Seed Travel Circuits
  for (const circuit of TRAVEL_CIRCUITS_SEED) {
    const img = resolveImage(images, circuit.imageKey, "state-delhi");
    await prisma.travelCircuit.create({
      data: {
        slug: circuit.slug,
        title: circuit.title,
        subtitle: circuit.subtitle,
        durationDays: circuit.durationDays,
        statesJson: circuit.statesJson,
        highlightsJson: circuit.highlightsJson,
        description: circuit.description,
        imageUrl: img.url,
        imageAttribution: img.attribution,
        bestSeason: circuit.bestSeason,
        officialReferenceUrl: circuit.officialReferenceUrl,
      },
    });
  }

  // 6. Seed Verified Traveler Reviews (explicitly tied to user accounts & visit verification rules)
  await prisma.review.createMany({
    data: [
      {
        userId: travelerOne.id,
        attractionId: attractionIdBySlug["mahabodhi-temple-bodh-gaya"],
        stateId: stateIdBySlug["bihar"],
        rating: 5,
        title: "Deeply peaceful dawn meditation at Mahabodhi Temple",
        comment:
          "Visited Bodh Gaya in November. Deposited phone at the free BTMC cloakroom before entering the sanctum—early morning chanting under the Bodhi Tree is unforgettable.",
        visitDate: "2025-11-18",
        isVerifiedVisit: true,
        verificationMethod: "TICKET_REF_PROVIDED",
        status: "APPROVED",
      },
      {
        userId: travelerTwo.id,
        attractionId: attractionIdBySlug["taj-mahal-agra"],
        stateId: stateIdBySlug["uttar-pradesh"],
        rating: 5,
        title: "Booked official ASI e-ticket for Taj Mahal sunrise entry",
        comment:
          "Entering via East Gate at 6:00 AM with the ASI online QR ticket saved us 45 minutes in queue. Remember that the Taj Mahal stays closed on Fridays.",
        visitDate: "2026-01-22",
        isVerifiedVisit: true,
        verificationMethod: "TICKET_REF_PROVIDED",
        status: "APPROVED",
      },
      {
        userId: travelerOne.id,
        attractionId: attractionIdBySlug["alleppey-alappuzha-backwaters"],
        stateId: stateIdBySlug["kerala"],
        rating: 5,
        title: "Green Palm certified houseboat cruise in Kuttanad",
        comment:
          "We verified our kettuvallam through Kerala Tourism's classified houseboat list. Clean solar-assisted amenities and fresh Karimeen Pollichathu on board.",
        visitDate: "2026-02-05",
        isVerifiedVisit: true,
        verificationMethod: "USER_DECLARATION_CHECKED",
        status: "APPROVED",
      },
      {
        userId: travelerTwo.id,
        attractionId: attractionIdBySlug["kanha-national-park"],
        stateId: stateIdBySlug["madhya-pradesh"],
        rating: 5,
        title: "Mukki & Khatia zone safaris booked on MP Forest Online",
        comment:
          "Saw Barasingha herds in the misty Kanha meadows at sunrise. Booking 60 days ahead on forest.mponline.gov.in ensured we got our preferred Gypsy slot.",
        visitDate: "2025-12-12",
        isVerifiedVisit: true,
        verificationMethod: "TICKET_REF_PROVIDED",
        status: "APPROVED",
      },
    ],
  });

  // 7. Seed Wishlist & Sample Saved Itinerary for Demo Traveler
  await prisma.wishlist.createMany({
    data: [
      {
        userId: travelerOne.id,
        itemType: "ATTRACTION",
        attractionId: attractionIdBySlug["humayuns-tomb"],
        notes: "Include Sunder Nursery morning walk",
      },
      {
        userId: travelerOne.id,
        itemType: "HOTEL",
        hotelId: hotelIdBySlug["ktdc-waterscapes-kumarakom"],
        notes: "Check off-season backwater package",
      },
    ],
  });

  console.log("Database seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
