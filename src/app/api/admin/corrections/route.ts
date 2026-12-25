import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

const CorrectionReviewSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().max(300).optional(),
});

export async function PATCH(req: NextRequest) {
  const { user, error } = await requireAdmin(req);
  if (error || !user) return error;

  const parsed = CorrectionReviewSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }

  const updated = await prisma.dataCorrection.update({
    where: { id: parsed.data.id },
    data: {
      status: parsed.data.status,
      reviewedById: user.id,
      reviewNote: parsed.data.reviewNote ?? null,
    },
  });

  return NextResponse.json({ correction: updated });
}
