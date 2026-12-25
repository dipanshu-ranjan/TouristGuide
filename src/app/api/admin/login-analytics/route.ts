import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

const AnalyticsQuerySchema = z.object({
  status: z.enum(["ALL", "SUCCESS", "FAILED"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

function formatDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(req: NextRequest) {
  const { user: admin, error } = await requireAdmin(req);
  if (error || !admin) return error;

  const { searchParams } = new URL(req.url);
  const parsed = AnalyticsQuerySchema.safeParse({
    status: searchParams.get("status") || "ALL",
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "15",
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const { status, page, limit } = parsed.data;

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOf28Days = new Date(startOfToday);
  startOf28Days.setDate(startOf28Days.getDate() - 27);

  const eventWhere = status === "ALL" ? {} : { status };

  const [
    totalSuccessfulLogins,
    todaysSuccessfulLogins,
    failedLoginAttempts,
    todaysFailedLogins,
    uniqueUsersGroups,
    recentWindowEvents,
    filteredEventsCount,
    events,
  ] = await Promise.all([
    prisma.loginHistory.count({ where: { status: "SUCCESS" } }),
    prisma.loginHistory.count({
      where: { status: "SUCCESS", createdAt: { gte: startOfToday } },
    }),
    prisma.loginHistory.count({ where: { status: "FAILED" } }),
    prisma.loginHistory.count({
      where: { status: "FAILED", createdAt: { gte: startOfToday } },
    }),
    prisma.loginHistory.findMany({
      where: { status: "SUCCESS", userId: { not: null } },
      distinct: ["userId"],
      select: { userId: true },
    }),
    prisma.loginHistory.findMany({
      where: { createdAt: { gte: startOf28Days } },
      select: {
        userId: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.loginHistory.count({ where: eventWhere }),
    prisma.loginHistory.findMany({
      where: eventWhere,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        userId: true,
        attemptedEmail: true,
        method: true,
        status: true,
        failureReason: true,
        ipAddress: true,
        createdAt: true,
        user: {
          select: {
            name: true,
            email: true,
            role: true,
          },
        },
      },
    }),
  ]);

  // Build daily stats (last 7 days)
  const dailyMap = new Map<
    string,
    { date: string; label: string; successCount: number; failedCount: number; uniqueIds: Set<string> }
  >();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - i);
    const key = formatDayKey(d);
    dailyMap.set(key, {
      date: key,
      label: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
      successCount: 0,
      failedCount: 0,
      uniqueIds: new Set<string>(),
    });
  }

  for (const ev of recentWindowEvents) {
    const key = formatDayKey(ev.createdAt);
    const bucket = dailyMap.get(key);
    if (!bucket) continue;
    if (ev.status === "SUCCESS") {
      bucket.successCount += 1;
      if (ev.userId) bucket.uniqueIds.add(ev.userId);
    } else {
      bucket.failedCount += 1;
    }
  }

  const dailyStats = Array.from(dailyMap.values()).map((d) => ({
    date: d.date,
    label: d.label,
    successCount: d.successCount,
    failedCount: d.failedCount,
    uniqueUsers: d.uniqueIds.size,
  }));

  // Build weekly stats (last 4 weeks, 7-day rolling windows)
  const weeklyStats = [];
  for (let w = 3; w >= 0; w--) {
    const end = new Date(startOfToday);
    end.setDate(end.getDate() - w * 7);
    const endLimit = new Date(end);
    endLimit.setHours(23, 59, 59, 999);

    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);

    let successCount = 0;
    let failedCount = 0;
    const uniqueIds = new Set<string>();

    for (const ev of recentWindowEvents) {
      if (ev.createdAt >= start && ev.createdAt <= endLimit) {
        if (ev.status === "SUCCESS") {
          successCount += 1;
          if (ev.userId) uniqueIds.add(ev.userId);
        } else {
          failedCount += 1;
        }
      }
    }

    weeklyStats.push({
      weekLabel:
        w === 0
          ? "This Week"
          : `${start.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${end.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
      startDate: formatDayKey(start),
      endDate: formatDayKey(end),
      successCount,
      failedCount,
      uniqueUsers: uniqueIds.size,
    });
  }

  return NextResponse.json({
    summary: {
      totalSuccessfulLogins,
      uniqueUsersLoggedIn: uniqueUsersGroups.length,
      todaysSuccessfulLogins,
      failedLoginAttempts,
      todaysFailedLogins,
    },
    dailyStats,
    weeklyStats,
    pagination: {
      page,
      limit,
      totalEvents: filteredEventsCount,
      totalPages: Math.max(1, Math.ceil(filteredEventsCount / limit)),
    },
    recentEvents: events,
  });
}
