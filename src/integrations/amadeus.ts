import { fetchWithRetry, getCached, setCached } from "./cache-rate-limit";

function getAmadeusBaseUrl() {
  return process.env.AMADEUS_ENV === "production"
    ? "https://api.amadeus.com"
    : "https://test.api.amadeus.com";
}

export function isAmadeusConfigured() {
  return Boolean(
    process.env.AMADEUS_CLIENT_ID?.trim() &&
      process.env.AMADEUS_CLIENT_SECRET?.trim()
  );
}

async function getAmadeusAccessToken(): Promise<string> {
  const cached = getCached<string>("amadeus:token");
  if (cached) return cached;

  const clientId = process.env.AMADEUS_CLIENT_ID?.trim();
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("AMADEUS_NOT_CONFIGURED");
  }

  const res = await fetchWithRetry(
    `${getAmadeusBaseUrl()}/v1/security/oauth2/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
    },
    1,
    8000
  );

  if (!res.ok) {
    throw new Error(`Amadeus OAuth failed (${res.status})`);
  }
  const data = (await res.json()) as { access_token: string; expires_in?: number };
  setCached("amadeus:token", data.access_token, Math.max(60, (data.expires_in || 1200) - 60));
  return data.access_token;
}

export const CITY_TO_IATA: Record<string, string> = {
  delhi: "DEL",
  "new-delhi": "DEL",
  mumbai: "BOM",
  agra: "AGR",
  varanasi: "VNS",
  lucknow: "LKO",
  jaipur: "JAI",
  bhopal: "BHO",
  indore: "IDR",
  jabalpur: "JLR",
  patna: "PAT",
  "bodh-gaya": "GAY",
  kochi: "COK",
  thiruvananthapuram: "TRV",
  kozhikode: "CCJ",
  shimla: "SLV",
  dharamshala: "DHM",
  bengaluru: "BLR",
  chennai: "MAA",
  hyderabad: "HYD",
  kolkata: "CCU",
  goa: "GOI",
  srinagar: "SXR",
  leh: "IXL",
};

export interface LiveHotelOffer {
  hotelId: string;
  name: string;
  iataCode: string;
  checkInDate: string;
  checkOutDate: string;
  priceTotal: string;
  currency: string;
  roomDescription: string;
  source: string;
}

export async function searchAmadeusHotels(params: {
  cityCode: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
}): Promise<{ configured: boolean; offers: LiveHotelOffer[]; error?: string }> {
  if (!isAmadeusConfigured()) {
    return { configured: false, offers: [] };
  }

  try {
    const token = await getAmadeusAccessToken();
    const base = getAmadeusBaseUrl();

    const listRes = await fetchWithRetry(
      `${base}/v1/reference-data/locations/hotels/by-city?cityCode=${encodeURIComponent(
        params.cityCode
      )}&radius=20&radiusUnit=KM&hotelSource=ALL`,
      { headers: { Authorization: `Bearer ${token}` } },
      1,
      8000
    );
    if (!listRes.ok) {
      return { configured: true, offers: [], error: `Hotel lookup HTTP ${listRes.status}` };
    }

    const listJson = (await listRes.json()) as {
      data?: { hotelId: string; name: string }[];
    };
    const hotelIds = (listJson.data || []).slice(0, 10).map((h) => h.hotelId);
    if (hotelIds.length === 0) {
      return { configured: true, offers: [] };
    }

    const offersRes = await fetchWithRetry(
      `${base}/v3/shopping/hotel-offers?hotelIds=${encodeURIComponent(
        hotelIds.join(",")
      )}&adults=${params.adults}&checkInDate=${params.checkInDate}&checkOutDate=${
        params.checkOutDate
      }&currency=INR`,
      { headers: { Authorization: `Bearer ${token}` } },
      1,
      9000
    );
    if (!offersRes.ok) {
      return { configured: true, offers: [], error: `Hotel offers HTTP ${offersRes.status}` };
    }

    const offersJson = (await offersRes.json()) as {
      data?: {
        hotel: { hotelId: string; name: string; cityCode: string };
        offers?: {
          checkInDate: string;
          checkOutDate: string;
          price: { total: string; currency: string };
          room?: { description?: { text?: string } };
        }[];
      }[];
    };

    const offers: LiveHotelOffer[] = (offersJson.data || [])
      .filter((item) => item.offers && item.offers.length > 0)
      .map((item) => {
        const best = item.offers![0];
        return {
          hotelId: item.hotel.hotelId,
          name: item.hotel.name,
          iataCode: item.hotel.cityCode || params.cityCode,
          checkInDate: best.checkInDate,
          checkOutDate: best.checkOutDate,
          priceTotal: best.price.total,
          currency: best.price.currency,
          roomDescription: best.room?.description?.text || "Standard Room",
          source: `Amadeus (${process.env.AMADEUS_ENV === "production" ? "Live" : "Test Sandbox"})`,
        };
      });

    return { configured: true, offers };
  } catch (err) {
    return {
      configured: true,
      offers: [],
      error: err instanceof Error ? err.message : "Amadeus request failed",
    };
  }
}

export interface LiveFlightOffer {
  id: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  carrierCode: string;
  stops: number;
  priceTotal: string;
  currency: string;
  source: string;
}

export async function searchAmadeusFlights(params: {
  originLocationCode: string;
  destinationLocationCode: string;
  departureDate: string;
  adults: number;
}): Promise<{ configured: boolean; flights: LiveFlightOffer[]; error?: string }> {
  if (!isAmadeusConfigured()) {
    return { configured: false, flights: [] };
  }

  try {
    const token = await getAmadeusAccessToken();
    const base = getAmadeusBaseUrl();
    const url = `${base}/v2/shopping/flight-offers?originLocationCode=${encodeURIComponent(
      params.originLocationCode
    )}&destinationLocationCode=${encodeURIComponent(
      params.destinationLocationCode
    )}&departureDate=${encodeURIComponent(params.departureDate)}&adults=${
      params.adults
    }&currencyCode=INR&max=8`;

    const res = await fetchWithRetry(
      url,
      { headers: { Authorization: `Bearer ${token}` } },
      1,
      9000
    );
    if (!res.ok) {
      return { configured: true, flights: [], error: `Flight search HTTP ${res.status}` };
    }

    const json = (await res.json()) as {
      data?: {
        id: string;
        price: { total: string; currency: string };
        itineraries: {
          duration: string;
          segments: {
            departure: { iataCode: string; at: string };
            arrival: { iataCode: string; at: string };
            carrierCode: string;
          }[];
        }[];
      }[];
    };

    const flights: LiveFlightOffer[] = (json.data || []).map((f) => {
      const it = f.itineraries[0];
      const firstSeg = it.segments[0];
      const lastSeg = it.segments[it.segments.length - 1];
      return {
        id: f.id,
        origin: firstSeg.departure.iataCode,
        destination: lastSeg.arrival.iataCode,
        departureTime: firstSeg.departure.at,
        arrivalTime: lastSeg.arrival.at,
        duration: it.duration.replace("PT", ""),
        carrierCode: firstSeg.carrierCode,
        stops: Math.max(0, it.segments.length - 1),
        priceTotal: f.price.total,
        currency: f.price.currency,
        source: `Amadeus (${process.env.AMADEUS_ENV === "production" ? "Live" : "Test Sandbox"})`,
      };
    });

    return { configured: true, flights };
  } catch (err) {
    return {
      configured: true,
      flights: [],
      error: err instanceof Error ? err.message : "Flight lookup failed",
    };
  }
}
