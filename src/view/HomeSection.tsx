"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import avatarImg from "../../public/avatar.jpg";
import { Button } from "@/components/ui/button";
import {
  Github,
  Linkedin,
  Mail,
  Facebook,
  Download,
  ArrowUpRight,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation, Trans } from "react-i18next";
import homeData from "@/data/home.json";
import { getTechnologyIcon, getTechnologyColor } from "../utils/technology";
import { BrandMark } from "@/components/BrandMark";
import {
  HERO_LUNAR_PHASES,
  HeroLunarPhaseId,
  RealTimeLunarInfo,
  getLunarTideFromAngle,
  getRealTimeLunarPhase,
} from "@/utils/lunar-phase";
import { LunarTidalWave } from "@/components/ui/lunar-tidal-wave";

const HeroLunarScene = dynamic(() => import("@/components/HeroLunarScene"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-28 h-28 opacity-80 animate-pulse">
        <BrandMark />
      </div>
    </div>
  ),
});

const handleSmoothScroll = (elementId: string) => {
  const element = document.getElementById(elementId);
  if (element) {
    const offset = 84;
    const bodyRect = document.body.getBoundingClientRect().top;
    const elementRect = element.getBoundingClientRect().top;
    const offsetPosition = elementRect - bodyRect - offset;

    window.scrollTo({
      top: Math.max(0, offsetPosition),
      behavior: "smooth",
    });
  }
};

const frontendStack = ["Next.js 15", "React 19", "TypeScript", "Tailwind CSS"];
const backendStack = [
  "Node.js",
  "Express.js",
  "NestJS",
  "Python (FastAPI)",
  "PostgreSQL",
  "MSSQL",
  "Redis",
  "Docker",
];

/**
 * Pure-SVG miniature astronomical phase icon accurately depicting the lit & eclipsed portions.
 */
function PhaseGlyph({
  phase,
  active,
}: {
  phase: Exclude<HeroLunarPhaseId, "today">;
  active: boolean;
}) {
  const lit = active ? "#E5B85C" : "rgba(229,184,92,0.72)";
  const ring = active ? "#E5B85C" : "rgba(255,255,255,0.28)";

  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#0A0A0B" stroke={ring} strokeWidth="1.2" />
      {phase === "new" && (
        <circle
          cx="12"
          cy="12"
          r="9.8"
          stroke={lit}
          strokeWidth="0.9"
          strokeDasharray="2 2.5"
          opacity={active ? 0.95 : 0.45}
        />
      )}
      {phase === "crescent" && (
        <path
          d="M12 3.5A8.5 8.5 0 0 1 12 20.5A5.4 8.5 0 0 0 12 3.5Z"
          fill={lit}
        />
      )}
      {phase === "quarter" && (
        <path d="M12 3.5A8.5 8.5 0 0 1 12 20.5V3.5Z" fill={lit} />
      )}
      {phase === "gibbous" && (
        <path
          d="M12 3.5A8.5 8.5 0 0 1 12 20.5A4.8 8.5 0 0 1 12 3.5Z"
          fill={lit}
        />
      )}
      {phase === "full" && <circle cx="12" cy="12" r="8.1" fill={lit} />}
    </svg>
  );
}

export default function HomeView() {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const isVi = i18n.language === "vi";

  // Default to Waxing Crescent (02) to echo the LVSTANTS Orbital Crescent brand mark
  const [activePhase, setActivePhase] = useState<HeroLunarPhaseId>("crescent");
  const [todayLunar, setTodayLunar] = useState<RealTimeLunarInfo | null>(null);

  // Calculate real-time Vietnam sky lunar phase on client mount (zero SSR hydration drift)
  useEffect(() => {
    setTodayLunar(getRealTimeLunarPhase(new Date()));
  }, []);

  const currentPreset =
    activePhase === "today"
      ? HERO_LUNAR_PHASES.find((p) => p.id === (todayLunar?.nearestPresetId ?? "crescent"))!
      : HERO_LUNAR_PHASES.find((p) => p.id === activePhase) ?? HERO_LUNAR_PHASES[1];

  const activeAngleDeg =
    activePhase === "today" && todayLunar ? todayLunar.angleDeg : currentPreset.angleDeg;
  const activeTide =
    activePhase === "today" && todayLunar
      ? todayLunar.tide
      : getLunarTideFromAngle(activeAngleDeg);
  const activeIlluminationPct =
    activePhase === "today" && todayLunar
      ? todayLunar.illuminationPct
      : currentPreset.illuminationPct;
  const activeShadowPct = 100 - activeIlluminationPct;

  const activePhaseLabel =
    activePhase === "today" && todayLunar
      ? isVi
        ? todayLunar.name.vi
        : todayLunar.name.en
      : isVi
        ? currentPreset.name.vi
        : currentPreset.name.en;

  const stepPhase = useCallback(
    (dir: -1 | 1) => {
      const idx =
        activePhase === "today"
          ? HERO_LUNAR_PHASES.findIndex((p) => p.id === (todayLunar?.nearestPresetId ?? "crescent"))
          : HERO_LUNAR_PHASES.findIndex((p) => p.id === activePhase);
      const nextIdx = (idx + dir + HERO_LUNAR_PHASES.length) % HERO_LUNAR_PHASES.length;
      setActivePhase(HERO_LUNAR_PHASES[nextIdx].id);
    },
    [activePhase, todayLunar]
  );

  const metrics = [
    {
      value: "1+",
      label: t("home.stats_exp", { defaultValue: isVi ? "Năm KN Production" : "Year Production" }),
    },
    {
      value: "2",
      label: t("home.stats_projects", {
        defaultValue: isVi ? "Hệ thống Production" : "Live Production Systems",
      }),
    },
    {
      value: "5",
      label: isVi ? "Chứng chỉ Quốc tế" : "Global Credentials",
    },
  ];

  // Radial arc horizontal offsets for desktop left orbital rail
  const arcOffsets = [
    "lg:translate-x-5",
    "lg:translate-x-1",
    "lg:translate-x-0",
    "lg:translate-x-1",
    "lg:translate-x-5",
  ];

  return (
    <div className="min-h-[96vh] bg-transparent flex flex-col justify-center pt-24 sm:pt-28 pb-14 lg:pb-16 relative overflow-hidden">
      {/* Subtle Centered Lunar Horizon Glow */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[820px] h-[620px]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 48%, rgba(229, 184, 92, 0.085) 0%, rgba(229, 184, 92, 0.02) 44%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-6xl w-full px-6 lg:px-8 relative z-10 space-y-6 lg:space-y-8">
        {/* Top Observatory Eyebrow + Live "Today's Moon" Control */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <MapPin className="w-3.5 h-3.5 text-accent" />
              <span>{t("home.location", { defaultValue: "Ho Chi Minh City, Vietnam" })}</span>
            </span>
            <span className="text-white/20" aria-hidden="true">/</span>
            <span className="text-ink-primary font-medium">{homeData.name}</span>
            <span className="hidden md:inline text-white/20" aria-hidden="true">/</span>
            <span className="hidden md:inline font-medium uppercase tracking-[0.1em]">
              {t("home.status", { defaultValue: "Full-Stack Software Engineer" })}
            </span>
          </div>

          {/* Live Astronomical Today's Moon Toggle */}
          <button
            type="button"
            onClick={() =>
              setActivePhase((prev) => (prev === "today" ? "crescent" : "today"))
            }
            aria-pressed={activePhase === "today"}
            className={`self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer ${
              activePhase === "today"
                ? "bg-accent text-canvas border-accent font-semibold shadow-[0_0_24px_rgba(229,184,92,0.35)]"
                : "bg-surface-1/90 border-white/[0.1] text-ink-secondary hover:border-accent/50 hover:text-ink-primary"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{isVi ? "Pha Trăng Hôm Nay" : "Today's Moon"}</span>
            {todayLunar && (
              <span
                className={`font-mono tabular ${
                  activePhase === "today" ? "text-canvas/85" : "text-accent"
                }`}
              >
                · {todayLunar.illuminationPct}%
              </span>
            )}
          </button>
        </div>

        {/* KIỂU B: MOON-FIRST RADIAL HUD STAGE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-4 items-center">
          {/* LEFT ORBITAL ARC (Desktop): 5 Astronomical Phase Nodes */}
          <div className="hidden lg:flex lg:col-span-3 flex-col justify-center relative py-2">
            {/* Subtle Curved Orbital Arc SVG behind the 5 phase buttons */}
            <svg
              aria-hidden="true"
              viewBox="0 0 120 380"
              className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 w-24 h-[350px]"
              fill="none"
            >
              <path
                d="M110 14 C 34 90, 34 290, 110 366"
                stroke="rgba(229,184,92,0.22)"
                strokeWidth="1"
                strokeDasharray="3 6"
              />
            </svg>

            <div className="space-y-2.5 relative z-10">
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted pl-5 mb-3">
                {isVi ? "Chu kỳ Mặt Trăng" : "Lunar Cycle"}
              </div>
              {HERO_LUNAR_PHASES.map((phase, idx) => {
                const isSelected = activePhase === phase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => setActivePhase(phase.id)}
                    aria-pressed={isSelected}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer ${arcOffsets[idx]} ${
                      isSelected
                        ? "bg-surface-1/95 border-accent/55 text-ink-primary shadow-[0_0_24px_-10px_rgba(229,184,92,0.45)]"
                        : "bg-canvas/55 border-white/[0.07] text-ink-muted hover:text-ink-primary hover:border-white/[0.18]"
                    }`}
                  >
                    <PhaseGlyph phase={phase.id} active={isSelected} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular">
                        <span className={isSelected ? "text-accent" : "text-ink-muted"}>
                          {phase.index}
                        </span>
                        <span className={isSelected ? "text-accent" : "text-ink-muted/75"}>
                          {phase.illuminationPct}%
                        </span>
                      </div>
                      <div className="text-xs font-medium truncate mt-0.5">
                        {isVi ? phase.shortName.vi : phase.shortName.en}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CENTERPIECE: 3D WEBGL MOON WITH REAL-TIME SUN ORBIT & RETICLE */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
            <div className="relative w-full max-w-[300px] sm:max-w-[380px] lg:max-w-[430px] aspect-square">
              {/* Precision Astronomical Azimuth Reticle */}
              <div
                className="pointer-events-none absolute inset-4 rounded-full border border-white/[0.06]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-10 rounded-full border border-dashed border-accent/[0.16]"
                aria-hidden="true"
              />

              {/* Top Floating Phase Illumination Telemetry */}
              <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-canvas/90 border border-white/[0.09] text-[11px] font-medium whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span className="text-ink-primary">{activePhaseLabel}</span>
                <span className="text-white/25">·</span>
                <span className="font-mono text-accent tabular">{activeIlluminationPct}%</span>
              </div>

              {/* 3D Sculpted Moon Canvas */}
              <HeroLunarScene phaseAngleDeg={activeAngleDeg} />

              {/* Bottom Floating Shadow / Eclipse Readout + Prev/Next */}
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-canvas/92 border border-white/[0.09] text-[11px] text-ink-muted whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => stepPhase(-1)}
                  aria-label={isVi ? "Pha trăng trước" : "Previous lunar phase"}
                  className="p-1 text-ink-secondary hover:text-accent transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span>
                  {isVi ? "Che khuất" : "Shadow"}{" "}
                  <strong className="font-mono text-ink-primary font-medium tabular">
                    {activeShadowPct}%
                  </strong>
                </span>
                <span className="text-white/20">·</span>
                <span className="font-mono tabular text-accent">
                  {String(activeAngleDeg).padStart(3, "0")}°
                </span>
                <button
                  type="button"
                  onClick={() => stepPhase(1)}
                  aria-label={isVi ? "Pha trăng tiếp theo" : "Next lunar phase"}
                  className="p-1 text-ink-secondary hover:text-accent transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Mobile/Tablet Compact 5-Phase Pill Selector */}
            <div className="flex lg:hidden flex-wrap items-center justify-center gap-1.5 mt-6">
              {HERO_LUNAR_PHASES.map((phase) => {
                const isSelected = activePhase === phase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => setActivePhase(phase.id)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono transition-all cursor-pointer ${
                      isSelected
                        ? "bg-accent/[0.14] border-accent/55 text-ink-primary"
                        : "bg-surface-1/85 border-white/[0.08] text-ink-muted"
                    }`}
                  >
                    <PhaseGlyph phase={phase.id} active={isSelected} />
                    <span>{isVi ? phase.shortName.vi : phase.shortName.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT ATTACHED OBSERVATORY HUD PANEL (Synced to Active Moon Phase) */}
          <div className="lg:col-span-4 relative">
            {/* Hairline Telemetry Beam connecting the Moon to the HUD Card on Desktop */}
            <div
              aria-hidden="true"
              className="hidden lg:flex items-center pointer-events-none absolute top-1/2 -left-6 -translate-y-1/2 w-6"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.9)]" />
              <span className="h-px flex-1 bg-gradient-to-r from-accent/70 to-accent/20" />
            </div>

            <div className="relative surface-panel bg-surface-1/94 rounded-2xl p-6 sm:p-7 min-h-[340px] flex flex-col justify-between">
              {/* Architectural Corner Brackets */}
              <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

              {/* HUD Telemetry Header */}
              <div className="flex items-center justify-between gap-2 pb-3.5 mb-4 border-b border-white/[0.07] text-[10px] font-mono uppercase tracking-[0.16em]">
                <span className="inline-flex items-center gap-1.5 text-accent">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  <span>
                    {activePhase === "today"
                      ? isVi
                        ? "TRỰC TIẾP · BẦU TRỜI HÔM NAY"
                        : "LIVE · TONIGHT'S SKY"
                      : `PHASE ${currentPreset.index} · ${currentPreset.astroCode}`}
                  </span>
                </span>
                <span className="text-ink-muted tabular">{activeIlluminationPct}% LIT</span>
              </div>

              {/* Dynamic Phase Content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhase}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="flex-1 flex flex-col justify-center"
                >
                  {/* PHASE 01: NEW MOON (0% — ECLIPSE ORIGIN & IDENTITY) */}
                  {activePhase === "new" && (
                    <div className="space-y-5">
                      <div className="flex items-center gap-4">
                        <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-accent/35 shrink-0 bg-canvas">
                          <Image
                            src={avatarImg}
                            alt={homeData.name}
                            fill
                            priority
                            unoptimized
                            loading="eager"
                            placeholder="blur"
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <h1 className="text-xl font-bold text-ink-primary tracking-tight truncate">
                            {homeData.name}
                          </h1>
                          <div className="text-xs font-mono text-accent mt-0.5">
                            LVSTANTS · Full-Stack Engineer
                          </div>
                        </div>
                      </div>

                      <dl className="divide-y divide-white/[0.07] text-xs font-sans">
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Tọa độ" : "Coordinates"}</dt>
                          <dd className="text-ink-primary font-mono tabular">10.82°N · 106.63°E</dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Đào tạo" : "Education"}</dt>
                          <dd className="text-ink-primary font-medium">
                            {t("home.university", { defaultValue: "FPT University" })}
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Niên khóa" : "Academic Orbit"}</dt>
                          <dd className="text-accent font-mono tabular">11/2021 – 05/2026</dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Trọng tâm" : "Specialty"}</dt>
                          <dd className="text-ink-primary font-medium">ERP/Operations · Enterprise Web</dd>
                        </div>
                      </dl>
                    </div>
                  )}

                  {/* PHASE 02: WAXING CRESCENT (20% — DEFAULT MANIFESTO) */}
                  {activePhase === "crescent" && (
                    <div className="space-y-4">
                      <h1 className="text-2xl sm:text-[1.7rem] font-semibold text-ink-primary tracking-[-0.03em] leading-[1.2]">
                        {isVi ? (
                          <>
                            Kỹ sư Phần mềm kiến tạo hệ thống{" "}
                            <span className="text-accent">bền vững &amp; quy mô.</span>
                          </>
                        ) : (
                          <>
                            Software Engineer crafting{" "}
                            <span className="text-accent">resilient enterprise systems.</span>
                          </>
                        )}
                      </h1>
                      <p className="text-sm text-ink-secondary leading-[1.72]">
                        <Trans
                          i18nKey="home.description"
                          values={{
                            name: homeData.name,
                            bio: t("home.bio_desc", {
                              defaultValue:
                                "Kỹ sư Phần mềm Full-Stack với hơn 1 năm kinh nghiệm thực chiến xây dựng hệ thống quản trị doanh nghiệp (ERP/Operations), ứng dụng web thời gian thực và tích hợp thanh toán/IoT.",
                            }),
                          }}
                        >
                          Tôi là <span className="text-ink-primary font-semibold">{homeData.name}</span> —{" "}
                          {t("home.bio_desc")}
                        </Trans>
                      </p>
                    </div>
                  )}

                  {/* PHASE 03: FIRST QUARTER (50% — TWO HEMISPHERES CORE STACK) */}
                  {activePhase === "quarter" && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-sans font-medium uppercase tracking-[0.1em]">
                          <span className="text-accent">
                            {isVi ? "Bán cầu Sáng · Frontend" : "Lit Hemisphere · Frontend"}
                          </span>
                          <span className="text-ink-muted font-mono tabular">04</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {frontendStack.map((tech) => {
                            const Icon = getTechnologyIcon(tech);
                            return (
                              <span
                                key={tech}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-canvas/80 border border-accent/25 text-[11px] font-mono text-ink-primary"
                              >
                                <Icon className={`w-3.5 h-3.5 ${getTechnologyColor(tech)}`} />
                                <span>{tech}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/[0.07] space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-sans font-medium uppercase tracking-[0.1em]">
                          <span className="text-ink-secondary">
                            {isVi ? "Bán cầu Tối · Backend & Data" : "Shadow Hemisphere · Backend"}
                          </span>
                          <span className="text-ink-muted font-mono tabular">08</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {backendStack.map((tech) => {
                            const Icon = getTechnologyIcon(tech);
                            return (
                              <span
                                key={tech}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-canvas/60 border border-white/[0.08] text-[11px] font-mono text-ink-secondary"
                              >
                                <Icon className={`w-3.5 h-3.5 ${getTechnologyColor(tech)}`} />
                                <span>{tech}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PHASE 04: WAXING GIBBOUS (83% — PRODUCTION METRICS) */}
                  {activePhase === "gibbous" && (
                    <div className="space-y-5">
                      <h2 className="text-lg font-semibold text-ink-primary tracking-tight">
                        {isVi
                          ? "Dấu ấn Thực chiến Production"
                          : "Verified Production Impact"}
                      </h2>
                      <div className="grid grid-cols-1 gap-3">
                        {metrics.map((metric) => (
                          <div
                            key={metric.label}
                            className="flex items-baseline justify-between gap-4 px-4 py-3 rounded-xl bg-canvas/70 border border-white/[0.07]"
                          >
                            <span className="text-xs font-sans font-medium text-ink-secondary">
                              {metric.label}
                            </span>
                            <span className="text-2xl font-bold font-mono text-accent tabular">
                              {metric.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* PHASE 05: FULL MOON (100% — FULL ORBIT & CONNECT) */}
                  {activePhase === "full" && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="text-xl font-bold text-ink-primary tracking-tight">
                          {isVi ? "Kết nối & Hợp tác Trực tiếp" : "Full Orbit · Direct Connect"}
                        </h2>
                        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed mt-1.5">
                          {isVi
                            ? "Sẵn sàng trao đổi về kiến trúc hệ thống doanh nghiệp, ứng dụng Next.js/Node.js hiệu năng cao và tích hợp phần cứng thực tế."
                            : "Open to discussing enterprise system architecture, high-performance Next.js/Node.js apps, and real-time hardware integrations."}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { href: homeData.github, label: "GitHub", icon: Github },
                          { href: homeData.linkedin, label: "LinkedIn", icon: Linkedin },
                          { href: homeData.facebook, label: "Facebook", icon: Facebook },
                          { href: `mailto:${homeData.email}`, label: "Email", icon: Mail },
                        ].map(({ href, label, icon: Icon }) => (
                          <a
                            key={label}
                            href={href}
                            target={href.startsWith("mailto:") ? undefined : "_blank"}
                            rel={href.startsWith("mailto:") ? undefined : "noreferrer"}
                            className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-canvas/75 border border-white/[0.09] hover:border-accent/55 text-xs font-sans font-medium text-ink-secondary hover:text-ink-primary transition-colors"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Icon className="w-3.5 h-3.5 text-accent" />
                              <span>{label}</span>
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* LIVE MODE: TODAY'S REAL ASTRONOMICAL MOON PHASE */}
                  {activePhase === "today" && todayLunar && (
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs font-sans text-ink-muted">
                          <span>{isVi ? "Bầu trời Việt Nam · " : "Vietnam Sky · "}</span>
                          <span className="font-mono tabular">
                            {isVi ? todayLunar.dateLabelVi : todayLunar.dateLabelEn}
                          </span>
                        </div>
                        <h2 className="text-xl font-bold text-ink-primary tracking-tight mt-1">
                          {isVi ? todayLunar.name.vi : todayLunar.name.en}
                        </h2>
                      </div>

                      {/* Real-time Illumination Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-sans">
                          <span className="text-accent font-medium">
                            {isVi ? "Độ sáng" : "Illuminated"}{" "}
                            <span className="font-mono tabular">{todayLunar.illuminationPct}%</span>
                          </span>
                          <span className="text-ink-muted">
                            {isVi ? "Che khuất" : "Shadow"}{" "}
                            <span className="font-mono tabular">{todayLunar.shadowPct}%</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-accent/60 to-accent transition-all duration-500"
                            style={{ width: `${todayLunar.illuminationPct}%` }}
                          />
                        </div>
                      </div>

                      <dl className="divide-y divide-white/[0.07] text-xs font-sans">
                        <div className="py-2 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Tuổi trăng" : "Lunar Age"}</dt>
                          <dd className="text-ink-primary">
                            <span className="font-mono tabular">{todayLunar.ageDays} / 29.5</span>{" "}
                            {isVi ? "ngày" : "days"}
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Xu hướng" : "Trend"}</dt>
                          <dd className="text-accent font-medium">
                            {todayLunar.isWaxing
                              ? isVi
                                ? "Đang tròn dần (Waxing)"
                                : "Waxing (Growing)"
                              : isVi
                                ? "Đang khuyết dần (Waning)"
                                : "Waning (Shrinking)"}
                          </dd>
                        </div>
                        <div className="py-2 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">{isVi ? "Góc pha" : "Phase Angle"}</dt>
                          <dd className="text-ink-primary font-mono tabular">{todayLunar.angleDeg}°</dd>
                        </div>
                        <div className="py-2 flex justify-between gap-3">
                          <dt className="text-ink-muted font-medium">
                            {isVi ? "Thủy triều biển" : "Ocean Tide"}
                          </dt>
                          <dd className="text-accent font-medium">
                            {isVi ? todayLunar.tide.label.vi : todayLunar.tide.label.en}{" "}
                            <span className="font-mono tabular">
                              (+{todayLunar.tide.rangeMeters.toFixed(1)}m)
                            </span>
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* HUD Footer Phase Indicator */}
              <div className="pt-4 mt-4 border-t border-white/[0.07] flex items-center justify-between text-[11px] font-sans text-ink-muted">
                <span>
                  {isVi
                    ? "Bấm từng pha trăng để xoay ánh sáng 3D"
                    : "Select any phase to orbit 3D sunlight"}
                </span>
                <span className="text-accent font-mono tabular">
                  {activePhase === "today" ? "LIVE" : `${currentPreset.index}/05`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Always-Visible Primary Actions Bar (Recruiter Fast-Path) */}
        <div className="pt-6 pb-16 sm:pb-20 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="default">
              <a
                href={homeData.cvLink}
                download="Ly_Van_My_CV.pdf"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="w-4 h-4" />
                <span>{t("home.btn_cv", { defaultValue: "Download Official CV" })}</span>
              </a>
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => handleSmoothScroll("projects")}
            >
              <span>{t("home.btn_projects", { defaultValue: "Explore Projects" })}</span>
              <ArrowUpRight className="w-4 h-4 text-ink-secondary" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Borderless Ocean Tide Indicator synced with active Moon phase */}
            <div className="inline-flex items-center gap-2 text-xs text-ink-secondary">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeTide.type === "spring"
                    ? "bg-accent shadow-[0_0_8px_rgba(229,184,92,0.9)]"
                    : activeTide.type === "neap"
                      ? "bg-sky-400/80"
                      : "bg-live"
                }`}
              />
              <span className="font-medium text-ink-primary">
                {isVi ? activeTide.label.vi : activeTide.label.en}
              </span>
              <span className="font-mono text-accent tabular">
                +{activeTide.rangeMeters.toFixed(1)}m
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { href: homeData.github, label: "GitHub", icon: Github },
                { href: homeData.linkedin, label: "LinkedIn", icon: Linkedin },
                { href: homeData.facebook, label: "Facebook", icon: Facebook },
                { href: `mailto:${homeData.email}`, label: "Email", icon: Mail },
              ].map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel={href.startsWith("mailto:") ? undefined : "noreferrer"}
                  aria-label={label}
                  className="w-10 h-10 rounded-xl border border-white/[0.08] bg-surface-1/90 hover:bg-white/[0.06] hover:border-accent/45 flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Full-Bleed Ocean Tidal Waves across entire bottom edge of Hero */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 z-0 w-full">
        <LunarTidalWave strength={activeTide.strength} className="w-full h-24 sm:h-28" />
      </div>
    </div>
  );
}