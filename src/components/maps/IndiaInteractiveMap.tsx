"use client";

import React, { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export interface MapMarker {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  latitude: number;
  longitude: number;
  href?: string;
  kind?: "STATE" | "ATTRACTION" | "HOTEL" | "AIRPORT" | "RAILWAY";
}

interface IndiaInteractiveMapProps {
  markers?: MapMarker[];
  selectedStateName?: string | null;
  onSelectStateName?: (stateName: string) => void;
  routeCoordinates?: [number, number][];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  showGeoJson?: boolean;
}

const FLAGSHIP_STATE_NAMES = new Set([
  "Bihar",
  "Madhya Pradesh",
  "Delhi",
  "Uttar Pradesh",
  "Himachal Pradesh",
  "Kerala",
]);

const GEOJSON_TO_STATE_NAME: Record<string, string> = {
  Orissa: "Odisha",
  Uttaranchal: "Uttarakhand",
  "Andaman and Nicobar": "Andaman and Nicobar Islands",
  "Jammu and Kashmir": "Jammu & Kashmir",
  "Dadra and Nagar Haveli": "Dadra & Nagar Haveli and Daman & Diu",
  "Daman and Diu": "Dadra & Nagar Haveli and Daman & Diu",
};

function normalizeGeoName(raw?: string): string {
  if (!raw) return "";
  return GEOJSON_TO_STATE_NAME[raw] ?? raw;
}

export function IndiaInteractiveMap({
  markers = [],
  selectedStateName = null,
  onSelectStateName,
  routeCoordinates,
  center = [22.5, 79.0],
  zoom = 5,
  heightClass = "h-[480px]",
  showGeoJson = true,
}: IndiaInteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);
  const geoJsonLayerRef = useRef<import("leaflet").GeoJSON | null>(null);
  const [geoLoaded, setGeoLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center,
        zoom,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      if (showGeoJson) {
        try {
          const res = await fetch("/data/india-states.geojson");
          if (res.ok && !cancelled) {
            const geojson = await res.json();
            const gj = L.geoJSON(geojson, {
              style: (feature) => {
                const name = normalizeGeoName(feature?.properties?.NAME_1 as string | undefined);
                const isFlagship = FLAGSHIP_STATE_NAMES.has(name);
                const isSelected = Boolean(name && selectedStateName === name);
                if (isSelected) {
                  return {
                    color: "#C89B3C",
                    weight: 2.8,
                    fillColor: "#C89B3C",
                    fillOpacity: 0.34,
                  };
                }
                if (isFlagship) {
                  return {
                    color: "#153D2C",
                    weight: 1.8,
                    fillColor: "#2C6B50",
                    fillOpacity: 0.24,
                  };
                }
                return {
                  color: "#2C6B50",
                  weight: 1.1,
                  fillColor: "#7CB097",
                  fillOpacity: 0.14,
                };
              },
              onEachFeature: (feature, layer) => {
                const name = normalizeGeoName(feature?.properties?.NAME_1 as string | undefined);
                if (!name) return;
                const isFlagship = FLAGSHIP_STATE_NAMES.has(name);
                layer.bindTooltip(
                  isFlagship ? `${name} (Flagship Deep Guide)` : `${name} (Click to Explore)`,
                  { sticky: true }
                );
                layer.on("click", () => {
                  if (onSelectStateName) {
                    onSelectStateName(name);
                  }
                });
              },
            }).addTo(map);
            geoJsonLayerRef.current = gj;
            setGeoLoaded(true);
          }
        } catch {
          // GeoJSON optional fallback
        }
      }
    }

    initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
        geoJsonLayerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const gj = geoJsonLayerRef.current;
    if (!gj) return;
    gj.setStyle((feature) => {
      const name = normalizeGeoName(feature?.properties?.NAME_1 as string | undefined);
      const isFlagship = FLAGSHIP_STATE_NAMES.has(name);
      const isSelected = Boolean(name && selectedStateName === name);
      if (isSelected) {
        return {
          color: "#C89B3C",
          weight: 2.8,
          fillColor: "#C89B3C",
          fillOpacity: 0.36,
        };
      }
      if (isFlagship) {
        return {
          color: "#153D2C",
          weight: 1.8,
          fillColor: "#2C6B50",
          fillOpacity: 0.24,
        };
      }
      return {
        color: "#2C6B50",
        weight: 1.1,
        fillColor: "#7CB097",
        fillOpacity: 0.14,
      };
    });
  }, [selectedStateName, geoLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  }, [center, zoom]);

  useEffect(() => {
    let active = true;
    async function renderOverlays() {
      const map = mapRef.current;
      const group = layerGroupRef.current;
      if (!map || !group) return;
      const L = (await import("leaflet")).default;
      if (!active) return;

      group.clearLayers();

      const colorByKind: Record<string, string> = {
        STATE: "#C89B3C",
        ATTRACTION: "#153D2C",
        HOTEL: "#7C3AED",
        AIRPORT: "#0284C7",
        RAILWAY: "#DC2626",
      };

      markers.forEach((m) => {
        const bg = colorByKind[m.kind || "ATTRACTION"] || "#153D2C";
        const icon = L.divIcon({
          className: "tgi-custom-pin",
          html: `<div style="width:16px;height:16px;border-radius:9999px;background:${bg};border:2.5px solid #FAF7F0;box-shadow:0 3px 8px rgba(0,0,0,0.35);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        const marker = L.marker([m.latitude, m.longitude], { icon });
        const linkHtml = m.href
          ? `<a href="${m.href}" style="display:inline-block;margin-top:6px;color:#153D2C;font-weight:700;text-decoration:underline;font-size:12px;">View Details →</a>`
          : "";
        marker.bindPopup(
          `<div style="min-width:170px;font-family:sans-serif;">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#A67C23;font-weight:700;">${m.category || m.kind || "Destination"}</div>
            <div style="font-weight:700;font-size:13px;margin-top:2px;">${m.title}</div>
            ${m.subtitle ? `<div style="font-size:11px;opacity:0.8;margin-top:2px;">${m.subtitle}</div>` : ""}
            ${linkHtml}
          </div>`
        );
        marker.addTo(group);
      });

      if (routeCoordinates && routeCoordinates.length >= 2) {
        const line = L.polyline(routeCoordinates, {
          color: "#C89B3C",
          weight: 4,
          opacity: 0.9,
          dashArray: "8, 6",
        }).addTo(group);
        map.fitBounds(line.getBounds(), { padding: [36, 36] });
      }
    }

    renderOverlays();
    return () => {
      active = false;
    };
  }, [markers, routeCoordinates]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-forest-900/15 dark:border-gold-300/20 shadow-card bg-sand-100 dark:bg-forest-900">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <div className="bg-white/95 dark:bg-forest-950/95 px-4 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/10 dark:border-gold-300/15">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-forest-700 inline-block" /> Attractions
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-gold-500 inline-block" /> States & UTs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-600 inline-block" /> Hotels
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-600 inline-block" /> Airports
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600 inline-block" /> Rail Hubs
          </span>
        </div>
        <span className="opacity-75">Map Data © OpenStreetMap contributors</span>
      </div>
    </div>
  );
}
