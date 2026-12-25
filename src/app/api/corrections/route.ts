import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

const CorrectionSchema = z.object({
  entityType: z.enum(["ATTRACTION", "HOTEL", "STATE", "TRANSPORT"]),
  entityId: z.string().min(1),
  entityName: z.string().min(1),
  fieldName: z.string().min(1).max(80),
  suggestedValue: z.string().min(2).max(500),
  evidenceUrl: z.string().url().optional().or(z.literal("")),
  reason: z.string().min(5).max(500),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const parsed = CorrectionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide valid correction details and a clear reason." },
      { status: 400 }
    );
  }

  const correction = await prisma.dataCorrection.create({
    data: {
      userId: user?.id ?? null,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId,
      entityName: parsed.data.entityName,
      fieldName: parsed.data.fieldName,
      suggestedValue: parsed.data.suggestedValue,
      evidenceUrl: parsed.data.evidenceUrl || null,
      reason: parsed.data.reason,
      status: "PENDING",
    },
  });

  return NextResponse.json({ correction }, { status: 201 });
}
