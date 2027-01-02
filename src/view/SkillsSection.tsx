"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Radar, LayoutGrid } from "lucide-react";
import { getTechnologyIcon, getTechnologyColor } from "../utils/technology";
import { SectionHeader } from "@/components/ui/section-header";
import { TechChip } from "@/components/ui/chip";

interface SkillPillarConfig {
  id: "frontend" | "backend" | "database" | "architecture";
  shortCode: string;
  orbitRadius: number;
  primaryAngleDeg: number;
  secondaryAnglesDeg: number[];
  technologies: string[];
}

const skillPillars: SkillPillarConfig[] = [
  {
    id: "frontend",
    shortCode: "FE",
    orbitRadius: 56,
    primaryAngleDeg: -42,
    secondaryAnglesDeg: [72, 185],
    technologies: [
      "Next.js 15",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "TanStack Query",
      "Zustand",
      "Zod",
      "WCAG",
    ],
  },
  {
    id: "backend",
    shortCode: "BE",
    orbitRadius: 90,
    primaryAngleDeg: 28,
    secondaryAnglesDeg: [148, 252],
    technologies: [
      "Node.js",
      "Express.js",
      "NestJS",
      "Python (FastAPI)",
      "RESTful APIs",
      "Socket.IO",
      "WebSockets",
      "Redis Pub/Sub",
    ],
  },
  {
    id: "database",
    shortCode: "DB",
    orbitRadius: 124,
    primaryAngleDeg: 132,
    secondaryAnglesDeg: [18, 286],
    technologies: [
      "PostgreSQL",
      "MSSQL",
      "Knex.js",
      "MongoDB",
      "Redis",
      "Docker",
      "Docker Compose",
      "Nginx",
      "Git",
    ],
  },
  {
    id: "architecture",
    shortCode: "IO",
    orbitRadius: 158,
    primaryAngleDeg: -135,
    secondaryAnglesDeg: [-22, 82],
    technologies: [
      "Web Serial API",
      "VT-200 Scale",
      "3-Cam Live View",
      "OCR Gate",
      "BKAV e-Invoice",
      "TCBS API",
    ],
  },
];

const CENTER = 180;

function polarToCartesian(radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CENTER + radius * Math.cos(rad)).toFixed(2)),
    y: Number((CENTER + radius * Math.sin(rad)).toFixed(2)),
  };
}

export default function SkillsSection() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const prefersReducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"radar" | "matrix">("radar");

  const activePillar = skillPillars[activeIndex];
  const activeTitle = t(`skills.pillars.${activePillar.id}.title`);
  const activeDesc = t(`skills.pillars.${activePillar.id}.desc`);
  const activeExp = t(`skills.pillars.${activePillar.id}.exp`);
  const rawActiveCaps = t(`skills.pillars.${activePillar.id}.capabilities`, {
    returnObjects: true,
  });
  const activeCapabilities = Array.isArray(rawActiveCaps) ? (rawActiveCaps as string[]) : [];

  return (
    <div className="py-24 md:py-32 bg-transparent text-ink-primary relative">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="02"
          phase="quarter"
          badge={t("skills.badge", { defaultValue: "TECHNICAL EXPERTISE" })}
          title={t("skills.title", { defaultValue: "Skills &" })}
          accent={t("skills.subtitle", { defaultValue: "Tech Matrix" })}
          description={t("skills.description", {
            defaultValue:
              "Tập hợp các năng lực kỹ thuật cốt lõi, kiến trúc hệ thống phân tán và quy trình kỹ thuật chuẩn mực.",
          })}
          action={
            <div
              role="group"
              aria-label={isVi ? "Chế độ hiển thị kỹ năng" : "Skills view mode"}
              className="inline-flex items-center p-1 rounded-full bg-surface-1/92 border border-white/[0.08]"
            >
              <button
                type="button"
                onClick={() => setViewMode("radar")}
                aria-pressed={viewMode === "radar"}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  viewMode === "radar"
                    ? "bg-accent text-canvas font-semibold"
                    : "text-ink-muted hover:text-ink-primary"
                }`}
              >
                <Radar className="w-3.5 h-3.5" />
                <span>{isVi ? "Radar Quỹ đạo" : "Orbital Radar"}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                aria-pressed={viewMode === "matrix"}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  viewMode === "matrix"
                    ? "bg-accent text-canvas font-semibold"
                    : "text-ink-muted hover:text-ink-primary"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{isVi ? "Toàn bộ 4 tầng" : "All 4 Orbits"}</span>
              </button>
            </div>
          }
        />

        {viewMode === "radar" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left: Interactive 4-Ring Astronomical Skill Radar (Pure SVG) */}
            <div className="lg:col-span-5 relative surface-panel bg-surface-1/92 rounded-2xl p-6 flex flex-col justify-between">
              {/* Architectural Corner Brackets */}
              <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/40" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/40" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/40" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/40" />

              <div className="flex items-center justify-between text-[11px] font-sans font-medium text-ink-muted pb-3 border-b border-white/[0.07]">
                <span className="uppercase tracking-[0.12em]">
                  {isVi ? "Bản đồ Quỹ đạo Kỹ năng" : "Orbital Telemetry Radar"}
                </span>
                <span className="text-accent font-mono tabular">0{activeIndex + 1} / 04</span>
              </div>

              {/* Pure-SVG Interactive Concentric Radar */}
              <div className="relative my-4 flex items-center justify-center">
                <svg
                  viewBox="0 0 360 360"
                  className="w-full max-w-[320px] h-auto select-none"
                  role="img"
                  aria-label={isVi ? "Radar quỹ đạo 4 nhóm kỹ năng" : "4-Orbit technical skills radar"}
                >
                  {/* Precision Crosshairs */}
                  <line x1="180" y1="12" x2="180" y2="348" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  <line x1="12" y1="180" x2="348" y2="180" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  <line x1="62" y1="62" x2="298" y2="298" stroke="rgba(255,255,255,0.035)" strokeWidth="1" strokeDasharray="3 6" />
                  <line x1="298" y1="62" x2="62" y2="298" stroke="rgba(255,255,255,0.035)" strokeWidth="1" strokeDasharray="3 6" />

                  {/* Cardinal Coordinates */}
                  <text x="180" y="10" textAnchor="middle" fill="rgba(161,161,170,0.55)" fontSize="8.5" fontFamily="var(--font-mono)">
                    000°
                  </text>
                  <text x="354" y="183" textAnchor="end" fill="rgba(161,161,170,0.55)" fontSize="8.5" fontFamily="var(--font-mono)">
                    090°
                  </text>
                  <text x="180" y="357" textAnchor="middle" fill="rgba(161,161,170,0.55)" fontSize="8.5" fontFamily="var(--font-mono)">
                    180°
                  </text>
                  <text x="6" y="183" textAnchor="start" fill="rgba(161,161,170,0.55)" fontSize="8.5" fontFamily="var(--font-mono)">
                    270°
                  </text>

                  {/* 4 Interactive Concentric Orbits */}
                  {skillPillars.map((pillar, idx) => {
                    const isActive = idx === activeIndex;
                    const primaryPos = polarToCartesian(pillar.orbitRadius, pillar.primaryAngleDeg);

                    return (
                      <g
                        key={pillar.id}
                        onClick={() => setActiveIndex(idx)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        className="cursor-pointer"
                      >
                        {/* Invisible wide hit ring for effortless selection */}
                        <circle
                          cx={CENTER}
                          cy={CENTER}
                          r={pillar.orbitRadius}
                          fill="none"
                          stroke="transparent"
                          strokeWidth="18"
                        />

                        {/* Visible Orbit Track */}
                        <circle
                          cx={CENTER}
                          cy={CENTER}
                          r={pillar.orbitRadius}
                          fill="none"
                          stroke={isActive ? "#E5B85C" : "rgba(255,255,255,0.13)"}
                          strokeWidth={isActive ? "1.6" : "1"}
                          strokeDasharray={idx === 2 ? "4 5" : undefined}
                          className="transition-all duration-300"
                        />

                        {/* Secondary Satellite Dots */}
                        {pillar.secondaryAnglesDeg.map((deg, sIdx) => {
                          const pos = polarToCartesian(pillar.orbitRadius, deg);
                          return (
                            <circle
                              key={sIdx}
                              cx={pos.x}
                              cy={pos.y}
                              r={isActive ? 2.8 : 2}
                              fill={isActive ? "#E5B85C" : "rgba(255,255,255,0.32)"}
                              className="transition-all duration-300"
                            />
                          );
                        })}

                        {/* Primary Orbit Node with Halo */}
                        {isActive && (
                          <circle
                            cx={primaryPos.x}
                            cy={primaryPos.y}
                            r="14"
                            fill="rgba(229,184,92,0.16)"
                            stroke="rgba(229,184,92,0.55)"
                            strokeWidth="1"
                          />
                        )}
                        <circle
                          cx={primaryPos.x}
                          cy={primaryPos.y}
                          r={isActive ? "9.5" : "7.5"}
                          fill={isActive ? "#E5B85C" : "#17171A"}
                          stroke={isActive ? "#0A0A0B" : "rgba(255,255,255,0.35)"}
                          strokeWidth="1.25"
                          className="transition-all duration-300"
                        />
                        <text
                          x={primaryPos.x}
                          y={primaryPos.y + 2.8}
                          textAnchor="middle"
                          fill={isActive ? "#0A0A0B" : "#E4E4E7"}
                          fontSize="7.5"
                          fontWeight="700"
                          fontFamily="var(--font-mono)"
                        >
                          {pillar.shortCode}
                        </text>
                      </g>
                    );
                  })}

                  {/* Center Lunar Core */}
                  <circle
                    cx={CENTER}
                    cy={CENTER}
                    r="24"
                    fill="#0A0A0B"
                    stroke="rgba(229,184,92,0.45)"
                    strokeWidth="1.2"
                  />
                  <text
                    x={CENTER}
                    y={CENTER - 2}
                    textAnchor="middle"
                    fill="#E5B85C"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    0{activeIndex + 1}
                  </text>
                  <text
                    x={CENTER}
                    y={CENTER + 10}
                    textAnchor="middle"
                    fill="rgba(161,161,170,0.8)"
                    fontSize="6.5"
                    fontFamily="var(--font-mono)"
                    letterSpacing="1"
                  >
                    ORBIT
                  </text>
                </svg>
              </div>

              {/* Compact 4-Orbit Quick Selector Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 pt-3 border-t border-white/[0.07]">
                {skillPillars.map((pillar, idx) => {
                  const isActive = idx === activeIndex;
                  const shortTitle = t(`skills.pillars.${pillar.id}.title`);
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                        isActive
                          ? "bg-accent/[0.12] border-accent/50 text-ink-primary"
                          : "bg-canvas/50 border-white/[0.07] text-ink-muted hover:text-ink-primary hover:border-white/[0.16]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono tabular">
                        <span className={isActive ? "text-accent" : "text-ink-muted"}>
                          0{idx + 1} · {pillar.shortCode}
                        </span>
                        <span className="text-ink-muted">{pillar.technologies.length}</span>
                      </div>
                      <div className="text-xs font-medium truncate mt-0.5">{shortTitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Active Orbit Telemetry Detail Panel */}
            <div className="lg:col-span-7 relative surface-panel bg-surface-1/92 rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
              {/* Architectural Corner Brackets */}
              <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/40" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/40" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/40" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/40" />

              <AnimatePresence mode="wait">
                <motion.div
                  key={activePillar.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col justify-between h-full gap-7"
                >
                  <div className="space-y-5">
                    {/* Telemetry Status Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/[0.07] text-xs font-mono">
                      <span className="inline-flex items-center gap-2 text-accent tabular">
                        <span className="w-2 h-2 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.85)]" />
                        <span>ORBIT 0{activeIndex + 1} · {activePillar.shortCode}</span>
                      </span>
                      <span className="text-ink-muted uppercase tracking-[0.14em]">
                        {activeExp}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div className="space-y-2.5">
                      <h3 className="text-2xl font-semibold text-ink-primary tracking-[-0.025em]">
                        {activeTitle}
                      </h3>
                      <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.7]">
                        {activeDesc}
                      </p>
                    </div>

                    {/* Capabilities */}
                    <div className="space-y-2.5 pt-2">
                      <div className="text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                        {isVi ? "Năng lực triển khai" : "Core Capabilities"}
                      </div>
                      <ul className="space-y-2.5">
                        {activeCapabilities.map((cap, cIdx) => (
                          <li
                            key={cIdx}
                            className="flex items-start gap-3 text-sm text-ink-secondary leading-relaxed"
                          >
                            <span
                              className="w-3.5 h-px bg-accent/80 mt-[11px] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Active Orbit Technologies */}
                  <div className="pt-6 border-t border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                      <span>{isVi ? "Công nghệ trên quỹ đạo" : "Orbit Modules"}</span>
                      <span className="text-accent">
                        <span className="font-mono tabular">
                          {String(activePillar.technologies.length).padStart(2, "0")}
                        </span>{" "}
                        {isVi ? "CÔNG NGHỆ" : "MODULES"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activePillar.technologies.map((tech) => {
                        const TechIcon = getTechnologyIcon(tech);
                        return (
                          <TechChip
                            key={tech}
                            icon={
                              <TechIcon className={`w-3.5 h-3.5 ${getTechnologyColor(tech)}`} />
                            }
                            label={tech}
                          />
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        ) : (
          /* Full 4-Orbit Observatory Matrix (Fast Recruiter Scan Mode) */
          <div className="relative rounded-2xl border border-white/[0.08] bg-surface-1/92 overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-white/[0.08]">
            {/* Precision Center Reticle Crosshair (Desktop) */}
            <span
              aria-hidden="true"
              className="hidden md:flex pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-5 h-5 items-center justify-center rounded-full bg-canvas border border-accent/40"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            </span>

            {skillPillars.map((pillar, idx) => {
              const title = t(`skills.pillars.${pillar.id}.title`);
              const desc = t(`skills.pillars.${pillar.id}.desc`);
              const exp = t(`skills.pillars.${pillar.id}.exp`);
              const rawCaps = t(`skills.pillars.${pillar.id}.capabilities`, {
                returnObjects: true,
              });
              const capabilities = Array.isArray(rawCaps) ? (rawCaps as string[]) : [];

              const borderClasses = [
                idx >= 2 ? "md:border-t md:border-white/[0.08]" : "",
                idx % 2 === 1 ? "md:border-l md:border-white/[0.08]" : "",
              ].join(" ");

              return (
                <div
                  key={pillar.id}
                  className={`relative p-7 sm:p-9 flex flex-col justify-between gap-7 group hover:bg-white/[0.02] transition-colors duration-300 ${borderClasses}`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="inline-flex items-center gap-2 text-accent tabular">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent/80 group-hover:bg-accent transition-colors" />
                        <span>ORBIT 0{idx + 1} · {pillar.shortCode}</span>
                      </span>
                      <span className="text-ink-muted uppercase tracking-[0.14em]">{exp}</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xl font-semibold text-ink-primary tracking-[-0.02em] group-hover:text-accent transition-colors">
                        {title}
                      </h3>
                      <p className="text-sm text-ink-secondary leading-[1.65]">{desc}</p>
                    </div>

                    <ul className="space-y-2.5 pt-2">
                      {capabilities.map((cap, cIdx) => (
                        <li
                          key={cIdx}
                          className="flex items-start gap-3 text-sm text-ink-secondary leading-relaxed"
                        >
                          <span
                            className="w-3 h-px bg-accent/70 mt-[11px] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 border-t border-white/[0.07] flex flex-wrap gap-2">
                    {pillar.technologies.map((tech) => {
                      const TechIcon = getTechnologyIcon(tech);
                      return (
                        <TechChip
                          key={tech}
                          icon={<TechIcon className={`w-3.5 h-3.5 ${getTechnologyColor(tech)}`} />}
                          label={tech}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}