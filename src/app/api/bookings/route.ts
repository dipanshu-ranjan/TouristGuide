import { NextResponse } from "next/server";
import { getCurrentUser } from "@/authentication/auth";
import { prisma } from "@/database/prisma";
import { getNotificationConfigStatus } from "@/integrations/notifications";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    bookings,
    config: getNotificationConfigStatus(),
  });
}
