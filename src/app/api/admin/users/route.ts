import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

const UserQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["ALL", "ACTIVE", "SUSPENDED", "VERIFIED", "UNVERIFIED"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(req: NextRequest) {
  const { user: admin, error } = await requireAdmin(req);
  if (error || !admin) return error;

  const { searchParams } = new URL(req.url);
  const parsed = UserQuerySchema.safeParse({
    q: searchParams.get("q") || undefined,
    status: searchParams.get("status") || "ALL",
    page: searchParams.get("page") || "1",
    limit: searchParams.get("limit") || "10",
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const { q, status, page, limit } = parsed.data;
  const where: Prisma.UserWhereInput = {};

  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
    ];
  }

  if (status === "ACTIVE") {
    where.accountStatus = "ACTIVE";
  } else if (status === "SUSPENDED") {
    where.accountStatus = "SUSPENDED";
  } else if (status === "VERIFIED") {
    where.emailVerified = true;
  } else if (status === "UNVERIFIED") {
    where.emailVerified = false;
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalRegisteredUsers,
    activeUsersCount,
    verifiedUsersCount,
    suspendedUsersCount,
    todaysRegistrationsCount,
    filteredCount,
    users,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { accountStatus: "ACTIVE" } }),
    prisma.user.count({ where: { emailVerified: true } }),
    prisma.user.count({ where: { accountStatus: "SUSPENDED" } }),
    prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        emailVerified: true,
        accountStatus: true,
        homeCity: true,
        loginCount: true,
        lastLoginAt: true,
        createdAt: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCount / limit));

  return NextResponse.json({
    summary: {
      totalRegisteredUsers,
      activeUsersCount,
      verifiedUsersCount,
      suspendedUsersCount,
      todaysRegistrationsCount,
    },
    pagination: {
      page,
      limit,
      filteredCount,
      totalPages,
    },
    users,
  });
}

const UserStatusPatchSchema = z
  .object({
    userId: z.string().min(1),
    accountStatus: z.enum(["ACTIVE", "SUSPENDED"]),
  })
  .strict();

export async function PATCH(req: NextRequest) {
  const { user: admin, error } = await requireAdmin(req);
  if (error || !admin) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = UserStatusPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Only valid accountStatus updates (ACTIVE or SUSPENDED) are permitted." },
      { status: 400 }
    );
  }

  if (parsed.data.userId === admin.id) {
    return NextResponse.json(
      { error: "Administrators cannot suspend their own account." },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, role: true },
  });

  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { accountStatus: parsed.data.accountStatus },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      emailVerified: true,
      accountStatus: true,
      loginCount: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user: updated });
}
