import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/authentication/auth";
import { prisma } from "@/database/prisma";
import { getProviderConfigurationStatus } from "@/integrations/providers";

export async function GET(req: NextRequest) {
  const { user, error } = await requireAdmin(req);
  if (error || !user) return error;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    states,
    attractions,
    hotels,
    transportProviders,
    dataSources,
    syncLogs,
    corrections,
    counts,
    todaysRegistrations,
    activeUsers,
    totalSuccessfulLogins,
    todaysSuccessfulLogins,
    failedLoginAttempts,
    uniqueUsersGroups,
  ] = await Promise.all([
    prisma.state.findMany({
      orderBy: { displayOrder: "asc" },
      include: { updatedBy: { select: { name: true, email: true } } },
    }),
    prisma.attraction.findMany({
      orderBy: { lastUpdatedAt: "desc" },
      include: {
        state: { select: { name: true, slug: true } },
        updatedBy: { select: { name: true, email: true } },
      },
      take: 60,
    }),
    prisma.hotel.findMany({
      orderBy: { lastUpdatedAt: "desc" },
      include: {
        state: { select: { name: true, slug: true } },
        updatedBy: { select: { name: true, email: true } },
      },
    }),
    prisma.transportProvider.findMany({
      include: { state: { select: { name: true } } },
    }),
    prisma.dataSource.findMany({ orderBy: { name: "asc" } }),
    prisma.synchronizationLog.findMany({
      orderBy: { startedAt: "desc" },
      include: { dataSource: { select: { name: true, code: true } } },
      take: 20,
    }),
    prisma.dataCorrection.findMany({
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, email: true } } },
      take: 30,
    }),
    Promise.all([
      prisma.user.count(),
      prisma.attraction.count(),
      prisma.hotel.count(),
      prisma.travelItinerary.count(),
      prisma.newsletterSubscriber.count(),
    ]),
    prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.user.count({ where: { accountStatus: "ACTIVE", emailVerified: true } }),
    prisma.loginHistory.count({ where: { status: "SUCCESS" } }),
    prisma.loginHistory.count({
      where: { status: "SUCCESS", createdAt: { gte: startOfToday } },
    }),
    prisma.loginHistory.count({ where: { status: "FAILED" } }),
    prisma.loginHistory.findMany({
      where: { status: "SUCCESS", userId: { not: null } },
      distinct: ["userId"],
      select: { userId: true },
    }),
  ]);

  return NextResponse.json({
    counts: {
      users: counts[0],
      attractions: counts[1],
      hotels: counts[2],
      itineraries: counts[3],
      subscribers: counts[4],
      todaysRegistrations,
      activeUsers,
      totalSuccessfulLogins,
      todaysSuccessfulLogins,
      failedLoginAttempts,
      uniqueUsersLoggedIn: uniqueUsersGroups.length,
    },
    states,
    attractions,
    hotels,
    transportProviders,
    dataSources,
    syncLogs,
    corrections,
    providerStatus: getProviderConfigurationStatus(),
  });
}
