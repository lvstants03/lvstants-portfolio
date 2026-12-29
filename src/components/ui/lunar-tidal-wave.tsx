"use client";

import { motion, useReducedMotion } from "framer-motion";

interface LunarTidalWaveProps {
  /** 0 (Neap Tide — flat calm) to 1 (Spring Tide — peak amplitude) */
  strength: number;
  className?: string;
}

/**
 * Generates a smooth periodic SVG sine wave spanning 0..480 (two full periods of 240px)
 * so translating horizontally by -240px creates a seamless infinite 60fps tidal motion.
 */
function buildTidalPath(amplitude: number, midY: number, phaseOffsetRad = 0): string {
  const points: string[] = [];
  const totalWidth = 480;
  const step = 12;
  const period = 120; // 4 full cycles across 480px (2 cycles visible in 240px viewBox)

  for (let x = 0; x <= totalWidth; x += step) {
    const y = midY + Math.sin((x / period) * Math.PI * 2 + phaseOffsetRad) * amplitude;
    points.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(2)}`);
  }
  return points.join(" ");
}

/**
 * GPU-friendly pure-SVG tidal wave strip whose vertical amplitude smoothly scales
 * with the Moon's gravitational pull (Spring Tide vs Neap Tide).
 */
export function LunarTidalWave({ strength, className = "w-full h-7" }: LunarTidalWaveProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, strength));

  // Amplitude rises dramatically on Spring Tide (0°/180°) and calms flat on Neap Tide (90°/270°)
  const primaryAmp = 2.4 + clamped * 7.6; // 2.4px (Neap) -> 10.0px (Spring)
  const secondaryAmp = 1.4 + clamped * 4.8;
  const midY = 14;

  const primaryPath = buildTidalPath(primaryAmp, midY, 0);
  const secondaryPath = buildTidalPath(secondaryAmp, midY + 1.2, 1.35);

  return (
    <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 240 28" preserveAspectRatio="none" className="w-full h-full" fill="none">
        {/* Baseline mean sea level */}
        <line
          x1="0"
          y1={midY}
          x2="240"
          y2={midY}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="0.8"
          strokeDasharray="2 4"
        />

        {/* Secondary harmonic ocean swell */}
        <motion.g
          animate={prefersReducedMotion ? undefined : { x: [0, -120] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 6.5 - clamped * 1.8, repeat: Infinity, ease: "linear" }
          }
        >
          <path
            d={secondaryPath}
            stroke="rgba(125, 211, 252, 0.28)"
            strokeWidth="1"
            style={{ transition: "d 450ms ease" }}
          />
        </motion.g>

        {/* Primary Champagne Gold lunar gravitational tide */}
        <motion.g
          animate={prefersReducedMotion ? undefined : { x: [0, -120] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 4.8 - clamped * 1.4, repeat: Infinity, ease: "linear" }
          }
        >
          <path
            d={primaryPath}
            stroke={clamped >= 0.72 ? "#E5B85C" : "rgba(229, 184, 92, 0.72)"}
            strokeWidth={clamped >= 0.72 ? "1.6" : "1.25"}
            style={{ transition: "d 450ms ease, stroke 300ms ease" }}
          />
        </motion.g>
      </svg>
    </div>
  );
}
