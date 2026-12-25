"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Hand, Pause, Play, RotateCcw } from "lucide-react";

export interface SpatialStateNode {
  id: string;
  slug: string;
  name: string;
  code: string;
  type: string;
  region: string;
  capital: string;
  tagline: string;
  heroImage: string;
  latitude: number;
  longitude: number;
  isFlagship?: boolean;
}

interface India3DSpatialStageProps {
  states: SpatialStateNode[];
}

// Simplified outer boundary coordinates of India (lng, lat) to anchor the 3D relief silhouette
const INDIA_OUTLINE_COORDS: [number, number][] = [
  [74.0, 34.8],
  [77.5, 35.5],
  [79.2, 32.5],
  [81.0, 30.2],
  [84.5, 27.6],
  [88.2, 27.9],
  [91.5, 27.8],
  [96.0, 29.0],
  [97.1, 27.9],
  [95.2, 25.4],
  [93.5, 22.8],
  [92.3, 24.5],
  [89.8, 25.8],
  [88.8, 21.8],
  [86.5, 20.1],
  [83.3, 17.7],
  [80.3, 15.2],
  [80.2, 13.0],
  [79.8, 10.3],
  [77.5, 8.1],
  [76.2, 9.9],
  [74.8, 12.9],
  [73.7, 15.5],
  [72.8, 19.0],
  [72.6, 21.6],
  [69.0, 22.8],
  [68.4, 23.8],
  [71.0, 24.7],
  [70.3, 27.8],
  [73.8, 30.0],
  [74.6, 32.5],
  [74.0, 34.8],
];

export function India3DSpatialStage({ states }: India3DSpatialStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>(states[0]?.slug || "delhi");
  const [autoRotate, setAutoRotate] = useState(true);
  const [filterType, setFilterType] = useState<"ALL" | "STATE" | "UNION_TERRITORY">("ALL");

  // Mutable animation & pointer state
  const rotRef = useRef({ yaw: -0.25, pitch: 0.42, velYaw: 0.0025, velPitch: 0, zoom: 1 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });
  const projectedHitsRef = useRef<
    { slug: string; x: number; y: number; r: number; z: number }[]
  >([]);

  const filteredStates = useMemo(
    () =>
      states.filter((s) => (filterType === "ALL" ? true : s.type === filterType)),
    [states, filterType]
  );

  const selectedState = useMemo(
    () => states.find((s) => s.slug === selectedSlug) || states[0],
    [states, selectedSlug]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const centerLat = 22.2;
    const centerLng = 82.0;

    function toLocal3D(lat: number, lng: number, elev = 0): [number, number, number] {
      const x = (lng - centerLng) * 9.8;
      const z = (centerLat - lat) * 10.6;
      const y = -elev;
      return [x, y, z];
    }

    function projectPoint(
      px: number,
      py: number,
      pz: number,
      width: number,
      height: number
    ) {
      const { yaw, pitch, zoom } = rotRef.current;
      // Rotate around Y (yaw)
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const x1 = px * cosY - pz * sinY;
      const z1 = px * sinY + pz * cosY;

      // Rotate around X (pitch)
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const y2 = py * cosP - z1 * sinP;
      const z2 = py * sinP + z1 * cosP;

      const fov = 560 * zoom;
      const dist = 540;
      const scale = fov / Math.max(120, dist + z2);
      return {
        x: width / 2 + x1 * scale,
        y: height / 2 + y2 * scale,
        scale,
        depth: z2,
      };
    }

    const render = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Update rotation physics
      if (!dragRef.current.active) {
        if (autoRotate) {
          rotRef.current.yaw += 0.0028;
        }
        rotRef.current.yaw += rotRef.current.velYaw;
        rotRef.current.pitch = Math.max(
          -0.25,
          Math.min(1.05, rotRef.current.pitch + rotRef.current.velPitch)
        );
        rotRef.current.velYaw *= 0.94;
        rotRef.current.velPitch *= 0.92;
      }

      ctx.clearRect(0, 0, width, height);

      // Draw subtle 3D radial grid rings beneath India
      for (let r = 90; r <= 230; r += 70) {
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.2) {
          const p = projectPoint(Math.cos(a) * r, 22, Math.sin(a) * r, width, height);
          if (a === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "rgba(212, 175, 55, 0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw 3D extruded India base plate + top silhouette
      const basePts = INDIA_OUTLINE_COORDS.map(([lng, lat]) => {
        const [x, y, z] = toLocal3D(lat, lng, -10);
        return projectPoint(x, y, z, width, height);
      });
      const topPts = INDIA_OUTLINE_COORDS.map(([lng, lat]) => {
        const [x, y, z] = toLocal3D(lat, lng, 6);
        return projectPoint(x, y, z, width, height);
      });

      // Lower shadow plate
      ctx.beginPath();
      basePts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = "rgba(10, 32, 23, 0.65)";
      ctx.fill();
      ctx.strokeStyle = "rgba(78, 141, 112, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Extruded pillars around perimeter
      ctx.strokeStyle = "rgba(200, 155, 60, 0.2)";
      ctx.lineWidth = 1;
      for (let i = 0; i < topPts.length; i += 2) {
        ctx.beginPath();
        ctx.moveTo(basePts[i].x, basePts[i].y);
        ctx.lineTo(topPts[i].x, topPts[i].y);
        ctx.stroke();
      }

      // Top raised India silhouette
      ctx.beginPath();
      topPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "rgba(29, 81, 59, 0.85)");
      grad.addColorStop(1, "rgba(16, 46, 33, 0.92)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(231, 202, 125, 0.72)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Project all State / UT 3D beacons and sort back-to-front by depth
      const tNow = performance.now() * 0.003;
      const projectedNodes = filteredStates
        .map((st, idx) => {
          const isSelected = st.slug === selectedSlug;
          const elev = isSelected ? 34 : st.type === "UNION_TERRITORY" ? 22 : 16;
          const floatOffset = Math.sin(tNow + idx * 0.4) * 2.2;
          const [bx, by, bz] = toLocal3D(st.latitude, st.longitude, 6);
          const [tx, ty, tz] = toLocal3D(st.latitude, st.longitude, elev + floatOffset);
          const base = projectPoint(bx, by, bz, width, height);
          const tip = projectPoint(tx, ty, tz, width, height);
          return { st, base, tip, isSelected };
        })
        .sort((a, b) => b.tip.depth - a.tip.depth);

      const hitList: { slug: string; x: number; y: number; r: number; z: number }[] = [];

      projectedNodes.forEach(({ st, base, tip, isSelected }) => {
        // Stem line
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.strokeStyle = isSelected
          ? "#E7CA7D"
          : st.type === "UNION_TERRITORY"
          ? "rgba(56, 189, 248, 0.65)"
          : "rgba(200, 155, 60, 0.55)";
        ctx.lineWidth = isSelected ? 2.4 : 1.3;
        ctx.stroke();

        // Glow halo
        const radius = (isSelected ? 7.5 : st.isFlagship ? 5.5 : 4.2) * Math.max(0.75, tip.scale);
        if (isSelected) {
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, radius * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(231, 202, 125, 0.25)";
          ctx.fill();
        }

        // Pin head
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isSelected
          ? "#FBBF24"
          : st.type === "UNION_TERRITORY"
          ? "#38BDF8"
          : st.isFlagship
          ? "#E7CA7D"
          : "#FAF7F0";
        ctx.fill();
        ctx.strokeStyle = "#0A2017";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Label for selected or flagship states
        if (isSelected || st.isFlagship) {
          ctx.font = isSelected ? "bold 12px sans-serif" : "600 10px sans-serif";
          ctx.fillStyle = isSelected ? "#FDE68A" : "rgba(250, 247, 240, 0.88)";
          ctx.fillText(st.code, tip.x + radius + 4, tip.y + 3);
        }

        hitList.push({ slug: st.slug, x: tip.x, y: tip.y, r: Math.max(14, radius * 2.5), z: tip.depth });
      });

      projectedHitsRef.current = hitList;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [filteredStates, selectedSlug, autoRotate]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;

    rotRef.current.yaw += dx * 0.008;
    rotRef.current.pitch = Math.max(-0.25, Math.min(1.05, rotRef.current.pitch + dy * 0.007));
    rotRef.current.velYaw = dx * 0.003;
    rotRef.current.velPitch = dy * 0.002;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasTap = !dragRef.current.moved;
    dragRef.current.active = false;

    if (wasTap && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      let best: { slug: string; dist: number } | null = null;
      for (const h of projectedHitsRef.current) {
        const dist = Math.hypot(cx - h.x, cy - h.y);
        if (dist <= h.r && (!best || dist < best.dist)) {
          best = { slug: h.slug, dist };
        }
      }
      if (best) setSelectedSlug(best.slug);
    }
  };

  const resetView = () => {
    rotRef.current = { yaw: -0.25, pitch: 0.42, velYaw: 0, velPitch: 0, zoom: 1 };
  };

  return (
    <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-forest-950 via-forest-900 to-forest-950 border border-gold-400/25 shadow-luxury text-white">
      <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-300">
            <Compass className="h-3.5 w-3.5" /> Interactive 3D India Spatial Explorer
          </span>
          <h3 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
            Touch & Rotate All 28 States + 8 Union Territories in 3D
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(["ALL", "STATE", "UNION_TERRITORY"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-full font-semibold transition-colors ${
                filterType === t
                  ? "bg-gold-500 text-forest-950"
                  : "bg-white/10 hover:bg-white/20 text-cream-100"
              }`}
            >
              {t === "ALL" ? `All (${states.length})` : t === "STATE" ? "28 States" : "8 UTs"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20"
            aria-label={autoRotate ? "Pause 3D rotation" : "Play 3D rotation"}
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20"
            aria-label="Reset 3D camera"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* 3D Interactive Touch Canvas */}
        <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[440px]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: "none" }}
            className="w-full h-[380px] sm:h-[440px] cursor-grab active:cursor-grabbing block"
          />
          <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-cream-200/85">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-950/75 border border-white/15 backdrop-blur-md">
              <Hand className="h-3.5 w-3.5 text-gold-300" /> Drag / Touch to rotate 3D • Tap any
              glowing pin
            </span>
            <div className="flex items-center gap-3 px-3 py-1 rounded-full bg-forest-950/75 border border-white/15">
              <span>
                <span className="inline-block h-2 w-2 rounded-full bg-gold-300 mr-1" /> States
              </span>
              <span>
                <span className="inline-block h-2 w-2 rounded-full bg-sky-400 mr-1" /> Union
                Territories
              </span>
            </div>
          </div>
        </div>

        {/* Selected 3D State Preview Card + Scrollable State Switcher */}
        <div className="lg:col-span-5 p-5 sm:p-6 bg-forest-950/55 border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col justify-between gap-4">
          {selectedState && (
            <div className="rounded-2xl overflow-hidden bg-forest-900/90 border border-gold-400/25 shadow-card">
              <div className="relative h-40">
                <img
                  src={selectedState.heroImage}
                  alt={selectedState.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gold-500 text-forest-950">
                  {selectedState.type === "UNION_TERRITORY" ? "Union Territory" : "State"} •{" "}
                  {selectedState.code}
                </span>
                <div className="absolute bottom-3 left-4 right-4">
                  <h4 className="font-serif text-2xl font-bold">{selectedState.name}</h4>
                  <p className="text-xs text-cream-200">
                    Capital: {selectedState.capital} • {selectedState.region}
                  </p>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <p className="text-xs text-cream-200/90 line-clamp-2">{selectedState.tagline}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gold-300 font-mono">
                    {selectedState.latitude.toFixed(2)}°N, {selectedState.longitude.toFixed(2)}°E
                  </span>
                  <Link
                    href={`/states/${selectedState.slug}`}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold"
                  >
                    Explore Guide <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gold-300 mb-2">
              Quick Jump ({filteredStates.length} Regions)
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {filteredStates.map((st) => (
                <button
                  key={st.slug}
                  type="button"
                  onClick={() => setSelectedSlug(st.slug)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                    selectedSlug === st.slug
                      ? "bg-gold-500 text-forest-950 font-bold scale-105"
                      : "bg-white/10 hover:bg-white/20 text-cream-100"
                  }`}
                >
                  {st.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
