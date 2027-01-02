"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Orbit, LayoutGrid } from "lucide-react";
import { EnterpriseCaseStudy } from "@/data/case-studies";
import { TechChip } from "@/components/ui/chip";
import {
  getLunarTideFromAngle,
  getRealTimeLunarPhase,
  LunarTideInfo,
} from "@/utils/lunar-phase";

interface OrbitalProjectsDeckProps {
  studies: EnterpriseCaseStudy[];
  isVi: boolean;
  onInspectRepo?: (repoName: string) => void;
}

function buildBlueprintTideWave(yBase: number, strength: number, width = 420): string {
  const amp = 2 + strength * 4.5;
  const pts: string[] = [];
  for (let x = 0; x <= width; x += 14) {
    const y = yBase + Math.sin((x / 84) * Math.PI * 2) * amp;
    pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

/**
 * Bespoke lightweight SVG architectural blueprint for each flagship project.
 * Integrates live lunar ocean tide telemetry directly into GTOS Seaport blueprints.
 */
function MissionVisualPreview({
  id,
  isActive,
  tide,
}: {
  id: string;
  isActive: boolean;
  tide: LunarTideInfo;
}) {
  const strokeAccent = isActive ? "#E5B85C" : "rgba(229,184,92,0.55)";
  const strokeMuted = "rgba(255,255,255,0.12)";
  const strokeFaint = "rgba(255,255,255,0.06)";
  const tideTag = `${tide.type.toUpperCase()} +${tide.rangeMeters.toFixed(1)}m`;

  switch (id) {
    case "gtos-dungquat": {
      const wave1 = buildBlueprintTideWave(114, tide.strength);
      const wave2 = buildBlueprintTideWave(119, tide.strength * 0.65);
      return (
        <svg viewBox="0 0 420 170" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Subtle port blueprint grid */}
          <path d="M0 40H420 M0 85H420 M0 130H420 M70 0V170 M140 0V170 M210 0V170 M280 0V170 M350 0V170" stroke={strokeFaint} strokeWidth="1" />
          {/* Live Lunar Ocean Tidal Waterline */}
          <path d={wave2} stroke="rgba(125,211,252,0.22)" strokeWidth="1" />
          <path d={wave1} stroke="rgba(125,211,252,0.5)" strokeWidth="1.25" />
          {/* Berth quay line */}
          <line x1="20" y1="110" x2="400" y2="110" stroke={strokeAccent} strokeWidth="1.4" strokeDasharray="4 4" />
          {/* Vessel hull silhouette on 2D Berth Map */}
          <path d="M52 82 H210 L236 96 L210 106 H52 Q40 94 52 82 Z" fill="rgba(229,184,92,0.1)" stroke={strokeAccent} strokeWidth="1.4" />
          <rect x="74" y="87" width="28" height="12" rx="1.5" fill="rgba(229,184,92,0.28)" />
          <rect x="108" y="87" width="28" height="12" rx="1.5" fill="rgba(229,184,92,0.18)" />
          <rect x="142" y="87" width="28" height="12" rx="1.5" fill="rgba(229,184,92,0.28)" />
          <rect x="176" y="87" width="18" height="12" rx="1.5" stroke={strokeAccent} strokeWidth="0.9" />
          {/* VT-200 Weighbridge Telemetry Box */}
          <rect x="266" y="24" width="132" height="58" rx="6" fill="#0A0A0B" stroke={strokeAccent} strokeWidth="1.1" />
          <text x="278" y="41" fill="rgba(161,161,170,0.85)" fontSize="8.5" fontFamily="var(--font-mono)">WEB SERIAL · VT-200</text>
          <text x="278" y="64" fill="#E5B85C" fontSize="17" fontWeight="700" fontFamily="var(--font-mono)">42.85 T</text>
          <circle cx="382" cy="37" r="3" fill="#34D399" />
          {/* 3-Camera Live Nodes + Live Lunar Tide Readout */}
          {[0, 1, 2].map((cam) => {
            const cx = 56 + cam * 68;
            return (
              <g key={cam}>
                <rect x={cx - 26} y="130" width="52" height="22" rx="4" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1" />
                <circle cx={cx - 16} cy="141" r="2.2" fill="#34D399" />
                <text x={cx - 9} y="144" fill="#E4E4E7" fontSize="7.8" fontFamily="var(--font-mono)">CAM-0{cam + 1}</text>
              </g>
            );
          })}
          <rect x="262" y="130" width="136" height="22" rx="4" fill="#0A0A0B" stroke="rgba(125,211,252,0.35)" strokeWidth="1" />
          <circle cx="274" cy="141" r="2.3" fill="#7DD3FC" />
          <text x="283" y="144" fill="#E5B85C" fontSize="8" fontFamily="var(--font-mono)">TIDE · {tideTag}</text>
          {/* Signal connector */}
          <path d="M236 94 C254 94 254 54 266 54" stroke={strokeAccent} strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="24" y="34" fill="rgba(161,161,170,0.7)" fontSize="8.5" fontFamily="var(--font-mono)">BERTH 01 · LUNAR TIDE SYNC</text>
        </svg>
      );
    }

    case "gtos-mtip": {
      const mtipWave = buildBlueprintTideWave(122, tide.strength);
      return (
        <svg viewBox="0 0 420 170" className="w-full h-full" fill="none" aria-hidden="true">
          <path d="M0 36H420 M0 72H420 M0 108H420 M0 144H420 M60 0V170 M140 0V170 M220 0V170 M300 0V170 M380 0V170" stroke={strokeFaint} strokeWidth="1" />
          {/* Live Lunar Ocean Tidal Curve beneath BA Map */}
          <path d={mtipWave} stroke="rgba(125,211,252,0.42)" strokeWidth="1.2" />
          {/* Spatial-Temporal Axis */}
          <line x1="28" y1="24" x2="394" y2="24" stroke={strokeMuted} strokeWidth="1" />
          {["000m", "150m", "300m", "450m"].map((m, idx) => (
            <text key={m} x={32 + idx * 112} y="18" fill="rgba(161,161,170,0.75)" fontSize="8" fontFamily="var(--font-mono)">{m}</text>
          ))}
          {/* Vessel Allocation Time-Space Blocks */}
          <rect x="44" y="40" width="136" height="42" rx="5" fill="rgba(229,184,92,0.14)" stroke={strokeAccent} strokeWidth="1.3" />
          <text x="54" y="57" fill="#E5B85C" fontSize="9" fontWeight="600" fontFamily="var(--font-mono)">MV PACIFIC STAR</text>
          <text x="54" y="71" fill="rgba(228,228,231,0.75)" fontSize="8" fontFamily="var(--font-mono)">042.5m — 198.0m · QC-01/02</text>

          <rect x="212" y="72" width="164" height="42" rx="5" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.1" />
          <text x="222" y="89" fill="#F4F4F5" fontSize="9" fontWeight="600" fontFamily="var(--font-mono)">MV MTIP BULKER</text>
          <text x="222" y="103" fill="rgba(161,161,170,0.85)" fontSize="8" fontFamily="var(--font-mono)">220.0m — 395.5m · OPS→PTC</text>

          {/* Collision-free + Live Tide Window + BKAV badge */}
          <rect x="28" y="134" width="124" height="22" rx="4" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1" />
          <circle cx="40" cy="145" r="2.3" fill="#34D399" />
          <text x="48" y="148" fill="#E4E4E7" fontSize="7.8" fontFamily="var(--font-mono)">0 COLLISIONS</text>

          <rect x="160" y="134" width="120" height="22" rx="4" fill="#0A0A0B" stroke="rgba(125,211,252,0.35)" strokeWidth="1" />
          <circle cx="171" cy="145" r="2.3" fill="#7DD3FC" />
          <text x="179" y="148" fill="#E5B85C" fontSize="7.8" fontFamily="var(--font-mono)">{tideTag}</text>

          <rect x="288" y="134" width="106" height="22" rx="4" fill="#0A0A0B" stroke={strokeAccent} strokeWidth="1" />
          <text x="298" y="148" fill="#E5B85C" fontSize="7.8" fontFamily="var(--font-mono)">BKAV 303 · QR</text>
        </svg>
      );
    }

    case "smartgate-bidv":
      return (
        <svg viewBox="0 0 420 170" className="w-full h-full" fill="none" aria-hidden="true">
          <path d="M0 42H420 M0 85H420 M0 128H420" stroke={strokeFaint} strokeWidth="1" />
          {/* Left: OCR Gate Scanner Frame */}
          <rect x="24" y="28" width="162" height="114" rx="8" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1.1" />
          {/* OCR Corner Reticles */}
          <path d="M40 56V46H52 M158 46H170V56 M40 100V110H52 M158 110H170V100" stroke={strokeAccent} strokeWidth="1.6" />
          <line x1="44" y1="78" x2="166" y2="78" stroke="#34D399" strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="105" y="72" textAnchor="middle" fill="#E5B85C" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">15C-884.21</text>
          <text x="105" y="96" textAnchor="middle" fill="rgba(161,161,170,0.85)" fontSize="8" fontFamily="var(--font-mono)">MSCU 492018 · OCR 99.2%</text>
          <text x="36" y="131" fill="rgba(161,161,170,0.7)" fontSize="7.5" fontFamily="var(--font-mono)">HAI PHONG SMARTGATE</text>

          {/* Optical Bridge */}
          <path d="M186 85 H234" stroke={strokeAccent} strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="210" cy="85" r="5" fill="#0A0A0B" stroke={strokeAccent} strokeWidth="1.4" />
          <circle cx="210" cy="85" r="2" fill="#E5B85C" />

          {/* Right: BIDV WCAG Banking Interface */}
          <rect x="234" y="28" width="162" height="114" rx="8" fill="#0A0A0B" stroke={strokeAccent} strokeWidth="1.1" />
          <text x="248" y="48" fill="#E5B85C" fontSize="9" fontWeight="600" fontFamily="var(--font-mono)">BIDV · BANKING UI</text>
          <rect x="248" y="58" width="134" height="14" rx="3" fill="rgba(255,255,255,0.06)" />
          <rect x="248" y="78" width="92" height="10" rx="2.5" fill="rgba(229,184,92,0.22)" />
          <rect x="248" y="94" width="118" height="10" rx="2.5" fill="rgba(255,255,255,0.05)" />
          <circle cx="254" cy="126" r="2.5" fill="#34D399" />
          <text x="263" y="129" fill="#E4E4E7" fontSize="8" fontFamily="var(--font-mono)">WCAG AA VERIFIED</text>
        </svg>
      );

    case "domious-investor":
      return (
        <svg viewBox="0 0 420 170" className="w-full h-full" fill="none" aria-hidden="true">
          <path d="M0 38H420 M0 78H420 M0 118H420 M84 0V170 M168 0V170 M252 0V170 M336 0V170" stroke={strokeFaint} strokeWidth="1" />
          {/* Area gradient fill */}
          <defs>
            <linearGradient id="bsaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#E5B85C" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M24 128 L76 112 L124 120 L176 82 L226 92 L284 48 L338 58 L392 30 L392 148 L24 148 Z" fill="url(#bsaFill)" />
          <path d="M24 128 L76 112 L124 120 L176 82 L226 92 L284 48 L338 58 L392 30" stroke={strokeAccent} strokeWidth="2" />
          {/* BSA Block-Trade Detection Pulses */}
          <circle cx="176" cy="82" r="8" fill="rgba(229,184,92,0.16)" stroke={strokeAccent} strokeWidth="1" />
          <circle cx="176" cy="82" r="3" fill="#E5B85C" />
          <circle cx="284" cy="48" r="9" fill="rgba(52,211,153,0.16)" stroke="#34D399" strokeWidth="1" />
          <circle cx="284" cy="48" r="3.2" fill="#34D399" />
          <circle cx="392" cy="30" r="3.5" fill="#E5B85C" />
          {/* HUD Labels */}
          <rect x="24" y="18" width="154" height="24" rx="4" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1" />
          <text x="34" y="33" fill="#E5B85C" fontSize="8.5" fontFamily="var(--font-mono)">BSA SIGNAL · TCBS API</text>
          <rect x="266" y="128" width="130" height="24" rx="4" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1" />
          <circle cx="278" cy="140" r="2.5" fill="#34D399" />
          <text x="287" y="143" fill="#E4E4E7" fontSize="8" fontFamily="var(--font-mono)">MARGIN RATIO SAFE</text>
        </svg>
      );

    case "global-osint-core":
    default:
      return (
        <svg viewBox="0 0 420 170" className="w-full h-full" fill="none" aria-hidden="true">
          {/* Concentric OSINT Polar Radar */}
          <circle cx="210" cy="85" r="72" stroke={strokeFaint} strokeWidth="1" />
          <circle cx="210" cy="85" r="50" stroke={strokeMuted} strokeWidth="1" strokeDasharray="3 5" />
          <circle cx="210" cy="85" r="28" stroke={strokeAccent} strokeWidth="1" opacity="0.55" />
          <line x1="126" y1="85" x2="294" y2="85" stroke={strokeFaint} strokeWidth="1" />
          <line x1="210" y1="10" x2="210" y2="160" stroke={strokeFaint} strokeWidth="1" />
          {/* Radar Sweep Wedge */}
          <path d="M210 85 L210 13 A72 72 0 0 1 268 42 Z" fill="rgba(229,184,92,0.14)" />
          <line x1="210" y1="85" x2="268" y2="42" stroke={strokeAccent} strokeWidth="1.4" />
          {/* Signal Nodes */}
          <circle cx="242" cy="56" r="3.5" fill="#34D399" />
          <circle cx="174" cy="64" r="3" fill="#E5B85C" />
          <circle cx="252" cy="108" r="2.8" fill="#E5B85C" />
          <circle cx="182" cy="116" r="2.5" fill="rgba(255,255,255,0.65)" />
          <circle cx="210" cy="85" r="4" fill="#E5B85C" />
          {/* Telemetry Callouts */}
          <rect x="20" y="22" width="114" height="24" rx="4" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1" />
          <text x="30" y="37" fill="#E5B85C" fontSize="8" fontFamily="var(--font-mono)">RSS CRAWL · 60S</text>
          <rect x="286" y="124" width="114" height="24" rx="4" fill="#0A0A0B" stroke={strokeMuted} strokeWidth="1" />
          <circle cx="298" cy="136" r="2.5" fill="#34D399" />
          <text x="307" y="139" fill="#E4E4E7" fontSize="8" fontFamily="var(--font-mono)">REDIS PUB/SUB</text>
        </svg>
      );
  }
}

export default function OrbitalProjectsDeck({
  studies,
  isVi,
  onInspectRepo,
}: OrbitalProjectsDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [deckMode, setDeckMode] = useState<"orbit" | "grid">("orbit");
  const [todayTide, setTodayTide] = useState<LunarTideInfo>(() => getLunarTideFromAngle(52));
  const dragStartX = useRef<number | null>(null);
  const total = studies.length;

  useEffect(() => {
    setTodayTide(getRealTimeLunarPhase(new Date()).tide);
  }, []);

  useEffect(() => {
    const handleFocusStudy = (e: Event) => {
      const ce = e as CustomEvent<{ studyId?: string }>;
      const targetId = ce.detail?.studyId;
      if (!targetId) return;
      const idx = studies.findIndex((s) => s.id === targetId);
      if (idx >= 0) {
        setDeckMode("orbit");
        setActiveIndex(idx);
      }
    };
    window.addEventListener("portfolio:focus-case-study", handleFocusStudy);
    return () => window.removeEventListener("portfolio:focus-case-study", handleFocusStudy);
  }, [studies]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (delta <= -45) goNext();
    else if (delta >= 45) goPrev();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    }
  };

  const activeStudy = studies[activeIndex];

  return (
    <div className="mb-20">
      {/* Top Control Header: Sector Telemetry + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 text-xs font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.85)]" />
          <span>
            {isVi
              ? "Vòng Quỹ Đạo Dự Án Tiêu Biểu"
              : "Flagship Missions · 3D Orbital Deck"}
          </span>
          <span className="hidden sm:inline text-accent font-mono tabular">
            M-0{activeIndex + 1} / M-0{total}
          </span>
        </div>

        {/* Toggle between 3D Orbital Deck & Full Grid Scan */}
        <div
          role="group"
          aria-label={isVi ? "Chế độ hiển thị dự án tiêu biểu" : "Flagship projects view mode"}
          className="inline-flex items-center p-1 rounded-full bg-surface-1/92 border border-white/[0.08]"
        >
          <button
            type="button"
            onClick={() => setDeckMode("orbit")}
            aria-pressed={deckMode === "orbit"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-colors cursor-pointer ${
              deckMode === "orbit"
                ? "bg-accent text-canvas font-semibold"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            <Orbit className="w-3.5 h-3.5" />
            <span>{isVi ? "Quỹ đạo 3D" : "3D Orbit"}</span>
          </button>
          <button
            type="button"
            onClick={() => setDeckMode("grid")}
            aria-pressed={deckMode === "grid"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-colors cursor-pointer ${
              deckMode === "grid"
                ? "bg-accent text-canvas font-semibold"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{isVi ? "Tất cả 5 dự án" : "All 5 Grid"}</span>
          </button>
        </div>
      </div>

      {deckMode === "orbit" ? (
        <div className="space-y-6">
          {/* 3D Elliptical Orbital Stage */}
          <div
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            aria-label={
              isVi
                ? "Vòng xoay quỹ đạo 3D 5 dự án tiêu biểu — kéo ngang hoặc dùng phím mũi tên để xoay"
                : "3D Orbital Carousel of 5 flagship projects — drag or use arrow keys to rotate"
            }
            className="relative w-full h-[610px] sm:h-[630px] pt-11 pb-6 overflow-hidden rounded-2xl border border-white/[0.08] bg-canvas/75 select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 cursor-grab active:cursor-grabbing"
            style={{ perspective: "1300px" }}
          >
            {/* Corner Observatory Brackets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-40 w-3 h-3 border-t border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-40 w-3 h-3 border-t border-r border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-40 w-3 h-3 border-b border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-40 w-3 h-3 border-b border-r border-accent/45" />

            {/* Subtle Orbital Ring Backdrop SVG */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1100 620"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 w-full h-full"
              fill="none"
            >
              <defs>
                <radialGradient id="orbitalStageGlow" cx="50%" cy="50%" r="48%">
                  <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.11" />
                  <stop offset="65%" stopColor="#E5B85C" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="1100" height="620" fill="url(#orbitalStageGlow)" />
              <ellipse cx="550" cy="330" rx="490" ry="118" stroke="rgba(229,184,92,0.22)" strokeWidth="1" strokeDasharray="4 7" />
              <ellipse cx="550" cy="330" rx="370" ry="86" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <line x1="60" y1="330" x2="1040" y2="330" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            </svg>

            {/* Top Stage Telemetry HUD */}
            <div className="pointer-events-none absolute top-4 inset-x-6 z-40 flex items-center justify-between text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
              <span>
                {activeStudy.scope === "personal"
                  ? isVi
                    ? "PHÂN KHU B · DỰ ÁN CÁ NHÂN"
                    : "SECTOR B · PERSONAL LAB"
                  : isVi
                    ? "PHÂN KHU A · HỆ THỐNG DOANH NGHIỆP"
                    : "SECTOR A · ENTERPRISE MISSION"}
              </span>
              <span className="hidden sm:inline normal-case tracking-normal text-ink-muted/85">
                {isVi ? "Kéo ngang hoặc bấm thẻ 2 bên để xoay" : "Drag or click flanking stations to orbit"}
              </span>
            </div>

            {/* 3D Positioned Orbital Cards */}
            <div
              className="relative w-full h-full flex items-center justify-center"
              style={{ transformStyle: "preserve-3d" }}
            >
              {studies.map((study, idx) => {
                // Shortest circular offset in [-2, -1, 0, +1, +2]
                let offset = (idx - activeIndex + total) % total;
                if (offset > Math.floor(total / 2)) offset -= total;

                const isCenter = offset === 0;
                const absOffset = Math.abs(offset);
                const sign = Math.sign(offset);

                // Tuned 3D elliptical orbital coordinates
                const translateX = absOffset === 0 ? 0 : absOffset === 1 ? sign * 335 : sign * 500;
                const translateY = absOffset === 0 ? 0 : absOffset === 1 ? 18 : 38;
                const translateZ = absOffset === 0 ? 0 : absOffset === 1 ? -170 : -320;
                const rotateY = absOffset === 0 ? 0 : absOffset === 1 ? -sign * 24 : -sign * 38;
                const scale = absOffset === 0 ? 1 : absOffset === 1 ? 0.82 : 0.66;
                const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.68 : 0.28;
                const zIndex = 30 - absOffset * 10;

                return (
                  <article
                    key={study.id}
                    onClick={() => {
                      if (!isCenter) setActiveIndex(idx);
                    }}
                    style={{
                      transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                      opacity,
                      zIndex,
                      transition:
                        "transform 540ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, border-color 300ms ease",
                      willChange: "transform, opacity",
                    }}
                    className={`absolute w-[calc(100%-28px)] sm:w-[500px] md:w-[540px] rounded-2xl border bg-surface-1/96 overflow-hidden ${
                      isCenter
                        ? "border-accent/55 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.9),0_0_40px_-14px_rgba(229,184,92,0.28)] cursor-default"
                        : "border-white/[0.1] hover:border-accent/35 cursor-pointer"
                    }`}
                  >
                    {/* Top Live Architectural Blueprint Viewport */}
                    <div className="relative h-40 sm:h-44 bg-[#070708] border-b border-white/[0.08] overflow-hidden">
                      <MissionVisualPreview id={study.id} isActive={isCenter} tide={todayTide} />

                      {/* Floating Mission Callsign + Metric Badge */}
                      <div className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-canvas/90 border border-accent/40 text-[11px] font-mono text-accent tabular">
                          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                          <span>M-{study.index}</span>
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-canvas/90 border border-white/[0.1] text-[11px] font-mono text-ink-primary tabular">
                          {study.metric.value}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Mission Briefing Content */}
                    <div className="p-5 sm:p-6 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                        <span className="text-accent font-medium uppercase tracking-[0.08em]">
                          {isVi ? study.domain.vi : study.domain.en}
                        </span>
                        {study.period ? (
                          <span className="text-ink-muted font-mono text-[11px] tabular">
                            {isVi ? study.period.vi : study.period.en}
                          </span>
                        ) : (
                          <span className="text-ink-muted">
                            {isVi ? study.metric.label.vi : study.metric.label.en}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold text-ink-primary tracking-[-0.02em] leading-snug">
                        {study.title}
                      </h3>

                      <p
                        className={`text-xs sm:text-sm text-ink-secondary leading-[1.68] ${
                          isCenter ? "" : "line-clamp-2"
                        }`}
                      >
                        {isVi ? study.summary.vi : study.summary.en}
                      </p>

                      {/* Tech Chips (compact top 6 on card) */}
                      <div className="flex flex-wrap gap-1.5">
                        {study.techStack.slice(0, 6).map((tech) => (
                          <TechChip key={tech} label={tech} />
                        ))}
                        {study.techStack.length > 6 && (
                          <span className="px-2 py-1 rounded-md border border-white/[0.08] text-[11px] font-mono text-ink-muted tabular">
                            +{study.techStack.length - 6}
                          </span>
                        )}
                      </div>

                      {/* Footer Action Bar */}
                      <div className="pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3">
                        <span className="text-xs font-sans text-ink-muted truncate">
                          {isVi ? study.metric.label.vi : study.metric.label.en}
                        </span>

                        {study.liveUrl ? (
                          <a
                            href={study.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={isCenter ? 0 : -1}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-accent/45 bg-accent/[0.12] hover:bg-accent text-accent hover:text-canvas text-xs font-sans font-semibold transition-all duration-200 shrink-0"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-live group-hover:bg-current" />
                            <span>{isVi ? "Đường dẫn sản phẩm" : "Product Link"}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ) : study.githubRepoName && onInspectRepo ? (
                          <button
                            type="button"
                            tabIndex={isCenter ? 0 : -1}
                            onClick={() => onInspectRepo(study.githubRepoName!)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-accent/40 bg-accent/[0.1] hover:bg-accent text-accent hover:text-canvas text-xs font-sans font-semibold transition-all duration-200 shrink-0 cursor-pointer"
                          >
                            <Orbit className="w-3.5 h-3.5" />
                            <span>{isVi ? "Xem mã nguồn 3D ↓" : "Inspect 3D Repo ↓"}</span>
                          </button>
                        ) : (
                          <span className="text-xs font-sans text-ink-muted px-2.5 py-1 rounded-md border border-white/[0.08] shrink-0">
                            {study.scope === "personal"
                              ? isVi
                                ? "Dự án Cá nhân"
                                : "Personal Lab"
                              : isVi
                                ? "Nội bộ Doanh nghiệp"
                                : "Enterprise Internal"}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Left / Right Orbital Navigation Controls */}
            <button
              type="button"
              onClick={goPrev}
              aria-label={isVi ? "Dự án trước" : "Previous mission"}
              className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-canvas/90 border border-white/[0.14] hover:border-accent text-ink-primary hover:text-accent items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isVi ? "Dự án tiếp theo" : "Next mission"}
              className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-canvas/90 border border-white/[0.14] hover:border-accent text-ink-primary hover:text-accent items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile-only Prev / Next Orbital Controls (zero overlap with card text) */}
          <div className="flex sm:hidden items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label={isVi ? "Dự án trước" : "Previous mission"}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-1/90 border border-white/[0.1] text-xs font-sans font-medium text-ink-primary active:border-accent"
            >
              <ChevronLeft className="w-4 h-4 text-accent" />
              <span>{isVi ? "Trước" : "Prev"}</span>
            </button>
            <span className="text-xs font-mono text-accent tabular">
              M-0{activeIndex + 1} / M-0{total}
            </span>
            <button
              type="button"
              onClick={goNext}
              aria-label={isVi ? "Dự án tiếp theo" : "Next mission"}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-1/90 border border-white/[0.1] text-xs font-sans font-medium text-ink-primary active:border-accent"
            >
              <span>{isVi ? "Tiếp" : "Next"}</span>
              <ChevronRight className="w-4 h-4 text-accent" />
            </button>
          </div>

          {/* Bottom Orbital Station Dock (Direct Jump to M-01..M-05) */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {studies.map((study, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={study.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isActive
                      ? "bg-accent/[0.12] border-accent/55 text-ink-primary"
                      : "bg-surface-1/85 border-white/[0.07] text-ink-muted hover:text-ink-primary hover:border-white/[0.18]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono tabular">
                    <span className={isActive ? "text-accent font-semibold" : "text-ink-muted"}>
                      M-{study.index}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive
                          ? "bg-accent shadow-[0_0_8px_rgba(229,184,92,0.9)]"
                          : study.scope === "enterprise"
                            ? "bg-white/30"
                            : "bg-white/15"
                      }`}
                    />
                  </div>
                  <div className="text-xs font-medium truncate mt-1">{study.title}</div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Fast Recruiter Scan Mode — All 5 Mission Cards with Visual Blueprints */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {studies.map((study) => (
            <article
              key={study.id}
              className="surface-panel bg-surface-1/92 rounded-2xl overflow-hidden flex flex-col justify-between group hover:border-accent/40 transition-colors"
            >
              <div>
                <div className="relative h-36 bg-[#070708] border-b border-white/[0.08] overflow-hidden">
                  <MissionVisualPreview id={study.id} isActive={true} tide={todayTide} />
                  <div className="absolute top-3 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
                    <span className="px-2 py-0.5 rounded bg-canvas/90 border border-accent/40 text-[11px] font-mono text-accent tabular">
                      M-{study.index}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-canvas/90 border border-white/[0.1] text-[11px] font-mono text-ink-primary tabular">
                      {study.metric.value}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between text-xs font-sans">
                    <span className="text-accent font-medium uppercase tracking-[0.08em]">
                      {isVi ? study.domain.vi : study.domain.en}
                    </span>
                    {study.period && (
                      <span className="text-ink-muted font-mono text-[11px] tabular">
                        {isVi ? study.period.vi : study.period.en}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-ink-primary group-hover:text-accent transition-colors">
                    {study.title}
                  </h3>
                  <p className="text-sm text-ink-secondary leading-[1.68]">
                    {isVi ? study.summary.vi : study.summary.en}
                  </p>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 border-t border-white/[0.07] space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {study.techStack.map((tech) => (
                    <TechChip key={tech} label={tech} />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-sans text-ink-muted">
                    {isVi ? study.metric.label.vi : study.metric.label.en}
                  </span>
                  {study.liveUrl ? (
                    <a
                      href={study.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] hover:bg-accent hover:border-accent text-ink-primary hover:text-canvas text-xs font-sans font-medium transition-all"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-live" />
                      <span>{isVi ? "Đường dẫn sản phẩm" : "Product Link"}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : study.githubRepoName && onInspectRepo ? (
                    <button
                      type="button"
                      onClick={() => onInspectRepo(study.githubRepoName!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-accent/40 bg-accent/[0.08] hover:bg-accent text-accent hover:text-canvas text-xs font-sans font-medium transition-all cursor-pointer"
                    >
                      <Orbit className="w-3.5 h-3.5" />
                      <span>{isVi ? "Xem mã nguồn 3D ↓" : "Inspect 3D Repo ↓"}</span>
                    </button>
                  ) : (
                    <span className="text-xs font-sans text-ink-muted px-2.5 py-1 rounded border border-white/[0.08]">
                      {study.scope === "personal"
                        ? isVi
                          ? "Dự án Cá nhân"
                          : "Personal Lab"
                        : isVi
                          ? "Nội bộ Doanh nghiệp"
                          : "Enterprise Internal"}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
