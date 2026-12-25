import { z } from "zod";
import { fetchWithRetry, getCached, setCached } from "./cache-rate-limit";
import { haversineDistanceKm } from "@/backend/services/geo";

const OpenWeatherSchema = z.object({
  main: z.object({
    temp: z.number(),
    feels_like: z.number(),
    humidity: z.number(),
  }),
  weather: z.array(
    z.object({
      main: z.string(),
      description: z.string(),
    })
  ),
  wind: z.object({
    speed: z.number(),
  }),
  name: z.string(),
});

export interface WeatherResult {
  mode: "LIVE_API" | "CLIMATE_REFERENCE";
  city: string;
  temperatureC?: number;
  feelsLikeC?: number;
  humidity?: number;
  windKmh?: number;
  condition?: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
}

export async function getDestinationWeather(
  lat: number,
  lng: number,
  cityName: string,
  staticWeatherOverview: string
): Promise<WeatherResult> {
  const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
  const cacheKey = `weather:${lat.toFixed(2)}:${lng.toFixed(2)}`;
  const cached = getCached<WeatherResult>(cacheKey);
  if (cached) return cached;

  if (!apiKey) {
    return {
      mode: "CLIMATE_REFERENCE",
      city: cityName,
      summary: staticWeatherOverview,
      sourceName: "State Tourism Seasonal Climate Reference",
      sourceUrl: "https://mausam.imd.gov.in/",
      fetchedAt: new Date().toISOString(),
    };
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${encodeURIComponent(apiKey)}`;
    const res = await fetchWithRetry(url, {}, 1, 6000);
    if (!res.ok) throw new Error(`OpenWeather status ${res.status}`);
    const json = await res.json();
    const parsed = OpenWeatherSchema.parse(json);

    const result: WeatherResult = {
      mode: "LIVE_API",
      city: parsed.name || cityName,
      temperatureC: Math.round(parsed.main.temp * 10) / 10,
      feelsLikeC: Math.round(parsed.main.feels_like * 10) / 10,
      humidity: parsed.main.humidity,
      windKmh: Math.round(parsed.wind.speed * 3.6),
      condition: parsed.weather[0]?.description ?? parsed.weather[0]?.main ?? "Clear",
      summary: staticWeatherOverview,
      sourceName: "OpenWeatherMap Current Weather API",
      sourceUrl: "https://openweathermap.org/",
      fetchedAt: new Date().toISOString(),
    };

    setCached(cacheKey, result, 900);
    return result;
  } catch {
    return {
      mode: "CLIMATE_REFERENCE",
      city: cityName,
      summary: staticWeatherOverview,
      sourceName: "State Tourism Seasonal Climate Reference (Live API unavailable)",
      sourceUrl: "https://mausam.imd.gov.in/",
      fetchedAt: new Date().toISOString(),
    };
  }
}

export interface RouteCalculationResult {
  mode: "OSRM_LIVE" | "GEODESIC_ESTIMATE";
  distanceKm: number;
  estimatedDriveMinutes?: number;
  geometryCoordinates?: [number, number][];
  sourceName: string;
  sourceUrl: string;
  note: string;
}

const OsrmResponseSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        distance: z.number(),
        duration: z.number(),
        geometry: z
          .object({
            coordinates: z.array(z.tuple([z.number(), z.number()])),
          })
          .optional(),
      })
    )
    .optional(),
});

export async function calculateOsmRoute(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): Promise<RouteCalculationResult> {
  const cacheKey = `osrm:${fromLat.toFixed(3)},${fromLng.toFixed(3)}->${toLat.toFixed(3)},${toLng.toFixed(3)}`;
  const cached = getCached<RouteCalculationResult>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const res = await fetchWithRetry(url, { headers: { "User-Agent": "TouristGuideIndia/1.0" } }, 1, 6000);
    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
    const parsed = OsrmResponseSchema.parse(await res.json());
    const route = parsed.routes?.[0];
    if (!route) throw new Error("No OSRM route returned");

    const coords = route.geometry?.coordinates.map(
      ([lng, lat]) => [lat, lng] as [number, number]
    );

    const result: RouteCalculationResult = {
      mode: "OSRM_LIVE",
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      estimatedDriveMinutes: Math.round(route.duration / 60),
      geometryCoordinates: coords,
      sourceName: "OpenStreetMap / OSRM Public Routing",
      sourceUrl: "https://project-osrm.org/",
      note: "Road distance via OpenStreetMap OSRM. Mountain and urban traffic conditions may alter travel time.",
    };
    setCached(cacheKey, result, 3600);
    return result;
  } catch {
    const km = haversineDistanceKm(fromLat, fromLng, toLat, toLng);
    return {
      mode: "GEODESIC_ESTIMATE",
      distanceKm: km,
      geometryCoordinates: [
        [fromLat, fromLng],
        [toLat, toLng],
      ],
      sourceName: "Verified Coordinate Geodesic Distance (Haversine)",
      sourceUrl: "https://www.openstreetmap.org/",
      note: "Straight-line geodesic distance between verified coordinates; actual road/rail distance will be higher.",
    };
  }
}

export function getProviderConfigurationStatus() {
  return [
    {
      code: "OPENWEATHER",
      name: "OpenWeatherMap Live Weather",
      configured: Boolean(process.env.OPENWEATHER_API_KEY?.trim()),
      envVars: ["OPENWEATHER_API_KEY"],
      fallbackBehavior: "Displays IMD / State Tourism seasonal climate overview with explicit static label.",
    },
    {
      code: "DATA_GOV_IN",
      name: "Open Government Data Platform India (data.gov.in)",
      configured: Boolean(process.env.DATA_GOV_IN_API_KEY?.trim()),
      envVars: ["DATA_GOV_IN_API_KEY"],
      fallbackBehavior: "Uses verified Ministry of Tourism India Tourism Statistics dataset stored in PostgreSQL/SQLite.",
    },
    {
      code: "GEMINI_AI",
      name: "Google Gemini Trip Planner Assistant",
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      envVars: ["GEMINI_API_KEY"],
      fallbackBehavior: "Uses deterministic database-grounded itinerary optimization algorithm.",
    },
    {
      code: "AMADEUS_HOTELS",
      name: "Amadeus Hotel Search & Offers",
      configured: Boolean(
        process.env.AMADEUS_CLIENT_ID?.trim() &&
          process.env.AMADEUS_CLIENT_SECRET?.trim()
      ),
      envVars: ["AMADEUS_CLIENT_ID", "AMADEUS_CLIENT_SECRET"],
      fallbackBehavior: "Displays verified official/heritage hotel directory with indicative published tariff ranges and official booking links.",
    },
    {
      code: "OSM_OSRM",
      name: "OpenStreetMap & OSRM Routing",
      configured: true,
      envVars: [],
      fallbackBehavior: "Falls back to verified Haversine coordinate distance if public OSRM endpoint is unreachable.",
    },
  ];
}
