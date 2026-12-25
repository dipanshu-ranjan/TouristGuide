import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { verifySameOrigin } from "@/authentication/security";
import { prisma } from "@/database/prisma";
import { checkRateLimit } from "@/integrations/cache-rate-limit";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

const ProfilePatchSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    homeCity: z.string().trim().max(80).optional(),
    preferredLanguage: z.enum(["en", "hi"]).optional(),
    travelPreferences: z.array(z.string()).optional(),
  })
  .strict();

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`profile-patch:${user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many profile updates." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = ProfilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid profile data" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.homeCity !== undefined ? { homeCity: parsed.data.homeCity } : {}),
        ...(parsed.data.preferredLanguage
          ? { preferredLanguage: parsed.data.preferredLanguage }
          : {}),
        ...(parsed.data.travelPreferences
          ? { travelPreferences: JSON.stringify(parsed.data.travelPreferences) }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        preferredLanguage: true,
        homeCity: true,
        travelPreferences: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
