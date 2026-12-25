"use client";

import React, { useRef, useState } from "react";

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
  glareOpacity?: number;
}

export function Tilt3DCard({
  children,
  className = "",
  maxTiltDeg = 11,
  glareOpacity = 0.22,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState(
    "perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)"
  );
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, active: false });
  const [pressed, setPressed] = useState(false);

  const updateTiltFromClient = (clientX: number, clientY: number, isPressed = false) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));

    const rotateY = (px - 0.5) * 2 * maxTiltDeg;
    const rotateX = (0.5 - py) * 2 * maxTiltDeg;
    const scale = isPressed ? 0.975 : 1.025;
    const tz = isPressed ? -6 : 12;

    setTransform(
      `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(
        2
      )}deg) translateZ(${tz}px) scale3d(${scale}, ${scale}, ${scale})`
    );
    setGlarePos({ x: px * 100, y: py * 100, active: true });
  };

  const resetTilt = () => {
    setPressed(false);
    setTransform("perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1,1,1)");
    setGlarePos((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onPointerEnter={(e) => updateTiltFromClient(e.clientX, e.clientY, false)}
      onPointerMove={(e) => updateTiltFromClient(e.clientX, e.clientY, pressed)}
      onPointerDown={(e) => {
        setPressed(true);
        updateTiltFromClient(e.clientX, e.clientY, true);
      }}
      onPointerUp={(e) => {
        setPressed(false);
        updateTiltFromClient(e.clientX, e.clientY, false);
      }}
      onPointerLeave={resetTilt}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        if (touch) {
          setPressed(true);
          updateTiltFromClient(touch.clientX, touch.clientY, true);
        }
      }}
      onTouchMove={(e) => {
        const touch = e.touches[0];
        if (touch) {
          updateTiltFromClient(touch.clientX, touch.clientY, true);
        }
      }}
      onTouchEnd={resetTilt}
      style={{
        transform,
        transformStyle: "preserve-3d",
        transition: glarePos.active
          ? "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}

      {/* Dynamic Specular 3D Touch/Cursor Glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: glarePos.active ? glareOpacity : 0,
          background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(231, 202, 125, 0.85), transparent 62%)`,
          mixBlendMode: "overlay",
        }}
      />
    </div>
  );
}
