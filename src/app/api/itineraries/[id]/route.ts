import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.travelItinerary.findUnique({ where: { id } });
  if (!existing || (existing.userId !== user.id && user.role !== "ADMIN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.travelItinerary.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
