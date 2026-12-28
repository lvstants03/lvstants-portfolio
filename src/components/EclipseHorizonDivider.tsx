"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

interface EclipseHorizonDividerProps {
  /** Destination section index label, e.g. "01" */
  nextIndex: string;
  /** Astronomical transit angle label, e.g. "052°" */
  angleLabel: string;
}

/**
 * Curved Lunar Limb Horizon divider between homepage sections.
 * Sweeps a subtle Champagne Gold eclipse corona horizontally via GPU-composited scroll parallax.
 */
export default function EclipseHorizonDivider({
  nextIndex,
  angleLabel,
}: EclipseHorizonDividerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // Smooth horizontal corona transit across the lunar limb as user scrolls past
  const coronaX = useTransform(scrollYProgress, [0, 1], ["-32%", "32%"]);
  const coronaOpacity = useTransform(scrollYProgress, [0, 0.5, 1], [0.22, 0.85, 0.22]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative w-full h-20 sm:h-24 overflow-hidden select-none pointer-events-none flex items-center justify-center"
    >
      {/* Sweeping Eclipse Corona Glow (GPU-composited transform + opacity) */}
      <motion.div
        style={
          prefersReducedMotion
            ? { opacity: 0.45 }
            : { x: coronaX, opacity: coronaOpacity }
        }
        className="absolute top-1/2 -translate-y-1/2 w-[420px] sm:w-[560px] h-16 rounded-full"
      >
        <div
          className="w-full h-full"
          style={{
            background:
              "radial-gradient(ellipse at 50% 50%, rgba(229,184,92,0.22) 0%, rgba(229,184,92,0.06) 45%, transparent 72%)",
          }}
        />
      </motion.div>

      {/* Curved Lunar Limb Arc SVG */}
      <svg
        viewBox="0 0 1200 84"
        preserveAspectRatio="none"
        className="w-full max-w-6xl h-full px-6 lg:px-8"
        fill="none"
      >
        <defs>
          <linearGradient id={`limb-grad-${nextIndex}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,255,255,0)" />
            <stop offset="22%" stopColor="rgba(255,255,255,0.09)" />
            <stop offset="50%" stopColor="rgba(229,184,92,0.42)" />
            <stop offset="78%" stopColor="rgba(255,255,255,0.09)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <path
          d="M 0 68 Q 600 8 1200 68"
          stroke={`url(#limb-grad-${nextIndex})`}
          strokeWidth="1.2"
        />
        <path
          d="M 120 74 Q 600 22 1080 74"
          stroke="rgba(255,255,255,0.045)"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
      </svg>

      {/* Center Transit Node Marker */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-canvas border border-white/[0.08] text-[9px] font-mono text-ink-muted tabular">
        <span className="w-1.5 h-1.5 rounded-full bg-accent/85" />
        <span className="text-accent">{nextIndex}</span>
        <span className="text-white/20">·</span>
        <span>{angleLabel}</span>
      </div>
    </div>
  );
}
