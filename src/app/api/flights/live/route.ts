import { NextRequest, NextResponse } from "next/server";
import { searchAmadeusFlights } from "@/lib/integrations/amadeus";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const origin = (searchParams.get("origin") || "DEL").toUpperCase();
  const destination = (searchParams.get("destination") || "COK").toUpperCase();
  const date =
    searchParams.get("date") ||
    new Date(Date.now() + 7 * 86_400_000).toISOString().split("T")[0];
  const adults = Math.max(1, Math.min(6, Number(searchParams.get("adults") || "1")));

  const result = await searchAmadeusFlights({
    originLocationCode: origin,
    destinationLocationCode: destination,
    departureDate: date,
    adults,
  });

  return NextResponse.json(result);
}
