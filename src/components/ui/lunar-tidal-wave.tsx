"use client";

import { motion, useReducedMotion } from "framer-motion";

interface LunarTidalWaveProps {
  /** 0 (Neap Tide — calm low swell) to 1 (Spring Tide — surging high wave) */
  strength: number;
  className?: string;
}

/**
 * Generates a periodic filled ocean wave path spanning 0..1440 (2 full cycles of 720px)
 * so translating horizontally by -720px creates a seamless full-bleed 60fps ocean swell.
 */
function buildFilledWave(
  amplitude: number,
  baseY: number,
  bottomY: number,
  phaseOffsetRad = 0
): string {
  const totalWidth = 1440;
  const period = 360; // 4 full smooth ocean waves across 1440px (2 visible in 720px viewBox)
  const step = 18;
  const pts: string[] = [];

  for (let x = 0; x <= totalWidth; x += step) {
    const y = baseY + Math.sin((x / period) * Math.PI * 2 + phaseOffsetRad) * amplitude;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(2)}`);
  }
  return `${pts.join(" ")} L ${totalWidth} ${bottomY} L 0 ${bottomY} Z`;
}

function buildCrestLine(amplitude: number, baseY: number, phaseOffsetRad = 0): string {
  const totalWidth = 1440;
  const period = 360;
  const step = 18;
  const pts: string[] = [];

  for (let x = 0; x <= totalWidth; x += step) {
    const y = baseY + Math.sin((x / period) * Math.PI * 2 + phaseOffsetRad) * amplitude;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

/**
 * Full-bleed multi-layer Ocean Tidal Wave (pure SVG + GPU horizontal transform).
 * Wave height and surge speed respond smoothly to the Moon's gravitational phase (Spring vs Neap Tide).
 */
export function LunarTidalWave({
  strength,
  className = "w-full h-24 sm:h-28",
}: LunarTidalWaveProps) {
  const prefersReducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, strength));

  // Calm low waves at Neap Tide (0), tall surging ocean swell at Spring Tide (1)
  const backAmp = 4 + clamped * 11;
  const midAmp = 5 + clamped * 13;
  const frontAmp = 4 + clamped * 10;

  const backBaseY = 46 - clamped * 8;
  const midBaseY = 58 - clamped * 9;
  const frontBaseY = 70 - clamped * 7;

  const backFill = buildFilledWave(backAmp, backBaseY, 100, 0.5);
  const midFill = buildFilledWave(midAmp, midBaseY, 100, 2.1);
  const frontFill = buildFilledWave(frontAmp, frontBaseY, 100, 4.0);

  const midCrest = buildCrestLine(midAmp, midBaseY, 2.1);
  const frontCrest = buildCrestLine(frontAmp, frontBaseY, 4.0);

  return (
    <div className={`relative w-full overflow-hidden pointer-events-none select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 720 100"
        preserveAspectRatio="none"
        className="w-full h-full block"
        fill="none"
      >
        <defs>
          <linearGradient id="ocean-back-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.07 + clamped * 0.06} />
            <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ocean-mid-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.11 + clamped * 0.08} />
            <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="ocean-front-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E5B85C" stopOpacity={0.09 + clamped * 0.09} />
            <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* Layer 1: Deep ocean swell */}
        <motion.g
          animate={prefersReducedMotion ? undefined : { x: [0, -360] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 15 - clamped * 4, repeat: Infinity, ease: "linear" }
          }
        >
          <path d={backFill} fill="url(#ocean-back-grad)" style={{ transition: "d 500ms ease" }} />
        </motion.g>

        {/* Layer 2: Mid-ocean moonlight swell */}
        <motion.g
          animate={prefersReducedMotion ? undefined : { x: [-360, 0] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 11.5 - clamped * 3, repeat: Infinity, ease: "linear" }
          }
        >
          <path d={midFill} fill="url(#ocean-mid-grad)" style={{ transition: "d 500ms ease" }} />
          <path
            d={midCrest}
            stroke="rgba(125, 211, 252, 0.28)"
            strokeWidth="1"
            style={{ transition: "d 500ms ease" }}
          />
        </motion.g>

        {/* Layer 3: Foreground moonlight-gilded crest */}
        <motion.g
          animate={prefersReducedMotion ? undefined : { x: [0, -360] }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 8.5 - clamped * 2.4, repeat: Infinity, ease: "linear" }
          }
        >
          <path d={frontFill} fill="url(#ocean-front-grad)" style={{ transition: "d 500ms ease" }} />
          <path
            d={frontCrest}
            stroke={clamped >= 0.72 ? "rgba(229, 184, 92, 0.72)" : "rgba(229, 184, 92, 0.44)"}
            strokeWidth={clamped >= 0.72 ? "1.4" : "1.1"}
            style={{ transition: "d 500ms ease, stroke 300ms ease" }}
          />
        </motion.g>
      </svg>
    </div>
  );
}
