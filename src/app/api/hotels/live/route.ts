import { NextRequest, NextResponse } from "next/server";
import { CITY_TO_IATA, searchAmadeusHotels } from "@/lib/integrations/amadeus";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = (searchParams.get("city") || "delhi").toLowerCase();
  const cityCode = CITY_TO_IATA[city] || city.toUpperCase().slice(0, 3);
  const checkInDate =
    searchParams.get("checkIn") ||
    new Date(Date.now() + 7 * 86_400_000).toISOString().split("T")[0];
  const checkOutDate =
    searchParams.get("checkOut") ||
    new Date(Date.now() + 9 * 86_400_000).toISOString().split("T")[0];
  const adults = Math.max(1, Math.min(6, Number(searchParams.get("adults") || "2")));

  const result = await searchAmadeusHotels({
    cityCode,
    checkInDate,
    checkOutDate,
    adults,
  });

  return NextResponse.json(result);
}
