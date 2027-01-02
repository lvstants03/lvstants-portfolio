"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { MapPin, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import experienceData from "@/data/experience.json";
import { SectionHeader } from "@/components/ui/section-header";
import { TechChip } from "@/components/ui/chip";

export default function ExperienceSection() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const prefersReducedMotion = useReducedMotion();

  const experiences = experienceData.workExperience;
  // experiences[0] = Software Engineer (05/2026 - Present, Active Lunar Orbit)
  // experiences[1] = Full Stack Developer (02/2025 - 05/2025, Launch Orbit)
  const [selectedId, setSelectedId] = useState(experiences[0]?.id || "");
  const expPrefix = "experience";

  const currentExp = experiences.find((e) => e.id === selectedId) || experiences[0];
  const isLunarStageActive = currentExp.id === experiences[0]?.id;
  const totalSystems = experiences.reduce((acc, item) => acc + item.projects.length, 0);

  return (
    <div className="py-24 md:py-32 bg-transparent text-ink-primary relative">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="04"
          phase="full"
          badge={t(`${expPrefix}.badge`, { defaultValue: "CAREER TIMELINE" })}
          title={t(`${expPrefix}.title`, { defaultValue: "Work" })}
          accent={t(`${expPrefix}.subtitle`, { defaultValue: "Experience" })}
          description={t(`${expPrefix}.description`, {
            defaultValue:
              "Kinh nghiệm tích lũy qua các dự án doanh nghiệp thực tế và giải pháp phần mềm quy mô lớn.",
          })}
        />

        <div className="space-y-6">
          {/* TOP: INTERACTIVE TRANS-LUNAR TRAJECTORY MAP (EARTH -> MOON FLIGHT PATH) */}
          <div className="relative surface-panel bg-surface-1/92 rounded-2xl p-5 sm:p-7 overflow-hidden">
            {/* Architectural Corner Brackets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

            {/* Telemetry Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-2 border-b border-white/[0.07] text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.85)]" />
                <span>
                  {isVi
                    ? "Bản đồ Quỹ đạo Chuyển tiếp Mặt Trăng"
                    : "Trans-Lunar Injection Flight Path"}
                </span>
              </span>
              <span className="text-accent">
                <span className="font-mono tabular">1+</span>{" "}
                {isVi ? "NĂM PRODUCTION" : "YR PRODUCTION"} ·{" "}
                <span className="font-mono tabular">0{totalSystems}</span>{" "}
                {isVi ? "HỆ THỐNG LÕI" : "CORE SYSTEMS"}
              </span>
            </div>

            {/* Pure-SVG Interactive Apollo/Artemis Trajectory Diagram (Desktop & Tablet) */}
            <div className="hidden sm:block relative py-2">
              <svg
                viewBox="0 0 1000 176"
                className="w-full h-auto select-none"
                role="img"
                aria-label={
                  isVi
                    ? "Sơ đồ quỹ đạo sự nghiệp từ điểm khởi phóng 02/2025 đến quỹ đạo Mặt Trăng hiện tại"
                    : "Career trajectory map from 02/2025 Launch Orbit to Active Lunar Orbit"
                }
              >
                <defs>
                  <linearGradient id="tli-gold-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={isLunarStageActive ? "rgba(255,255,255,0.28)" : "#E5B85C"} />
                    <stop offset="48%" stopColor="rgba(229,184,92,0.65)" />
                    <stop offset="100%" stopColor={isLunarStageActive ? "#E5B85C" : "rgba(255,255,255,0.28)"} />
                  </linearGradient>
                  <radialGradient id="lunar-orb-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#E5B85C" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Faint Background Coordinate Grid */}
                <line x1="40" y1="88" x2="960" y2="88" stroke="rgba(255,255,255,0.045)" strokeWidth="1" strokeDasharray="3 6" />
                <line x1="500" y1="16" x2="500" y2="160" stroke="rgba(255,255,255,0.045)" strokeWidth="1" strokeDasharray="3 6" />

                {/* Return / Secondary Orbit Arc */}
                <path
                  d="M 155 112 C 360 168, 630 14, 845 72"
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />

                {/* Primary Trans-Lunar Injection Trajectory Arc */}
                <path
                  d="M 155 68 C 365 8, 625 166, 845 96"
                  fill="none"
                  stroke="url(#tli-gold-grad)"
                  strokeWidth="2"
                />

                {/* 4 Production System Waypoints along the Flight Path */}
                {[
                  { x: 280, y: 45, label: "BIDV UI", stageIdx: 1 },
                  { x: 425, y: 63, label: "SMARTGATE", stageIdx: 1 },
                  { x: 595, y: 112, label: "GTOS MTIP", stageIdx: 0 },
                  { x: 735, y: 118, label: "DUNG QUAT", stageIdx: 0 },
                ].map((wp) => {
                  const wpActive =
                    (wp.stageIdx === 0 && isLunarStageActive) ||
                    (wp.stageIdx === 1 && !isLunarStageActive);
                  return (
                    <g
                      key={wp.label}
                      onClick={() => setSelectedId(experiences[wp.stageIdx]?.id || selectedId)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={wp.x}
                        cy={wp.y}
                        r={wpActive ? 4.5 : 3}
                        fill={wpActive ? "#E5B85C" : "#17171A"}
                        stroke={wpActive ? "#F7DFA4" : "rgba(255,255,255,0.35)"}
                        strokeWidth="1.2"
                      />
                      <text
                        x={wp.x}
                        y={wp.stageIdx === 1 ? wp.y - 12 : wp.y + 18}
                        textAnchor="middle"
                        fill={wpActive ? "#E5B85C" : "rgba(161,161,170,0.68)"}
                        fontSize="9"
                        fontFamily="var(--font-mono)"
                      >
                        {wp.label}
                      </text>
                    </g>
                  );
                })}

                {/* LEFT NODE: STAGE 01 — LAUNCH ORBIT (02/2025 - 05/2025) */}
                <g
                  onClick={() => experiences[1] && setSelectedId(experiences[1].id)}
                  className="cursor-pointer"
                >
                  {!isLunarStageActive && (
                    <circle cx="122" cy="88" r="56" fill="url(#lunar-orb-glow)" />
                  )}
                  <circle
                    cx="122"
                    cy="88"
                    r="40"
                    fill="none"
                    stroke={!isLunarStageActive ? "#E5B85C" : "rgba(255,255,255,0.16)"}
                    strokeWidth={!isLunarStageActive ? "1.3" : "1"}
                    strokeDasharray="3 5"
                  />
                  <circle
                    cx="122"
                    cy="88"
                    r="24"
                    fill="#111113"
                    stroke={!isLunarStageActive ? "#E5B85C" : "rgba(255,255,255,0.32)"}
                    strokeWidth="1.4"
                  />
                  {/* Subtle Earth meridian lines */}
                  <ellipse
                    cx="122"
                    cy="88"
                    rx="11"
                    ry="24"
                    fill="none"
                    stroke={!isLunarStageActive ? "rgba(229,184,92,0.55)" : "rgba(255,255,255,0.15)"}
                    strokeWidth="0.9"
                  />
                  <line
                    x1="98"
                    y1="88"
                    x2="146"
                    y2="88"
                    stroke={!isLunarStageActive ? "rgba(229,184,92,0.55)" : "rgba(255,255,255,0.15)"}
                    strokeWidth="0.9"
                  />
                  <text
                    x="122"
                    y="148"
                    textAnchor="middle"
                    fill={!isLunarStageActive ? "#E5B85C" : "rgba(161,161,170,0.8)"}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    02/2025 · LAUNCH
                  </text>
                </g>

                {/* RIGHT NODE: STAGE 02 — ACTIVE LUNAR ORBIT (05/2026 - Present) */}
                <g
                  onClick={() => experiences[0] && setSelectedId(experiences[0].id)}
                  className="cursor-pointer"
                >
                  {isLunarStageActive && (
                    <circle cx="878" cy="88" r="62" fill="url(#lunar-orb-glow)" />
                  )}
                  <circle
                    cx="878"
                    cy="88"
                    r="44"
                    fill="none"
                    stroke={isLunarStageActive ? "#E5B85C" : "rgba(255,255,255,0.16)"}
                    strokeWidth={isLunarStageActive ? "1.4" : "1"}
                    strokeDasharray="4 5"
                  />
                  {/* Tilted orbital ring around Moon */}
                  <ellipse
                    cx="878"
                    cy="88"
                    rx="48"
                    ry="16"
                    transform="rotate(-18 878 88)"
                    fill="none"
                    stroke={isLunarStageActive ? "rgba(229,184,92,0.65)" : "rgba(255,255,255,0.18)"}
                    strokeWidth="1.1"
                  />
                  {/* Sculpted Crescent Moon Core */}
                  <circle
                    cx="878"
                    cy="88"
                    r="26"
                    fill="#101014"
                    stroke={isLunarStageActive ? "#E5B85C" : "rgba(255,255,255,0.32)"}
                    strokeWidth="1.4"
                  />
                  <path
                    d="M 878 62 A 26 26 0 0 1 878 114 A 15 26 0 0 0 878 62 Z"
                    fill={isLunarStageActive ? "#E5B85C" : "rgba(229,184,92,0.45)"}
                  />
                  {/* Active green telemetry dot */}
                  <circle cx="914" cy="64" r="3.5" fill="#34D399" />
                  <text
                    x="878"
                    y="150"
                    textAnchor="middle"
                    fill={isLunarStageActive ? "#E5B85C" : "rgba(161,161,170,0.8)"}
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    05/2026 · LUNAR ORBIT
                  </text>
                </g>
              </svg>
            </div>

            {/* 2 Interactive Flight Stage Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {experiences.map((exp, idx) => {
                const isSelected = exp.id === currentExp.id;
                const isActiveOrbit = idx === 0;
                const roleName = t(`${expPrefix}.items.${exp.id}.role`, { defaultValue: exp.role });
                const periodText = t(`${expPrefix}.items.${exp.id}.period`, {
                  defaultValue: exp.period,
                });
                const companyShort = t(`${expPrefix}.items.${exp.id}.company_short`, {
                  defaultValue: exp.company,
                });

                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setSelectedId(exp.id)}
                    aria-pressed={isSelected}
                    className={`relative text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer group ${
                      isSelected
                        ? "bg-canvas/90 border-accent/55 shadow-[0_0_24px_-12px_rgba(229,184,92,0.45)]"
                        : "bg-canvas/45 border-white/[0.08] hover:border-white/[0.2]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-2 tabular">
                      <span className={isSelected ? "text-accent" : "text-ink-muted"}>
                        {isActiveOrbit ? "STAGE 02" : "STAGE 01"} · {periodText}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] uppercase tracking-[0.12em] ${
                          isActiveOrbit
                            ? "bg-live/10 text-live border border-live/25"
                            : "bg-white/[0.04] text-ink-muted border border-white/[0.08]"
                        }`}
                      >
                        {isActiveOrbit && <span className="w-1 h-1 rounded-full bg-live" />}
                        <span>
                          {isActiveOrbit
                            ? isVi
                              ? "Quỹ đạo Hoạt động"
                              : "Active Orbit"
                            : isVi
                              ? "Hoàn thành"
                              : "Completed"}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <div
                        className={`text-base font-semibold tracking-tight transition-colors ${
                          isSelected
                            ? "text-ink-primary"
                            : "text-ink-secondary group-hover:text-ink-primary"
                        }`}
                      >
                        {roleName}
                      </div>
                      <span className="text-xs font-sans text-ink-muted shrink-0">
                        <span className="font-mono tabular">0{exp.projects.length}</span>{" "}
                        {isVi ? "hệ thống" : "systems"}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted mt-1 truncate">{companyShort}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* BOTTOM: MISSION TELEMETRY DOSSIER WITH 2-COLUMN DELIVERABLES */}
          <div className="relative surface-panel bg-surface-1/94 rounded-2xl p-6 sm:p-8">
            {/* Architectural Corner Brackets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

            <AnimatePresence mode="wait">
              <motion.div
                key={currentExp.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="space-y-7"
              >
                {/* Mission Header */}
                <div className="pb-6 border-b border-white/[0.08] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-sans">
                      <span className="inline-flex items-center gap-1.5 text-accent uppercase tracking-[0.12em] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                        <span>
                          {t(`${expPrefix}.items.${currentExp.id}.role`, {
                            defaultValue: currentExp.role,
                          })}
                        </span>
                      </span>
                      <span className="text-white/20">/</span>
                      <span className="text-ink-secondary font-mono tabular">
                        {t(`${expPrefix}.items.${currentExp.id}.period`, {
                          defaultValue: currentExp.period,
                        })}
                      </span>
                    </div>

                    {currentExp.website && (
                      <a
                        href={currentExp.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-ink-secondary hover:text-accent transition-colors"
                      >
                        <span>
                          {t(`${expPrefix}.company_website`, { defaultValue: "Company Website" })}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                    <div>
                      <h3 className="text-2xl sm:text-[1.75rem] font-bold text-ink-primary tracking-[-0.025em] leading-snug">
                        {t(`${expPrefix}.items.${currentExp.id}.company`, {
                          defaultValue: currentExp.company,
                        })}
                      </h3>
                      <div className="inline-flex items-center gap-1.5 text-xs font-sans text-ink-muted mt-1.5">
                        <MapPin className="w-3.5 h-3.5 text-accent/80" />
                        <span>
                          {t(`${expPrefix}.items.${currentExp.id}.location`, {
                            defaultValue: currentExp.location,
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.7] border-l-2 border-accent/60 pl-4 max-w-4xl">
                    {t(`${expPrefix}.items.${currentExp.id}.summary`, {
                      defaultValue: currentExp.summary,
                    })}
                  </p>
                </div>

                {/* 2-Column Parallel Mission Deliverables (Eliminates vertical wall-of-text) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-sans font-medium uppercase tracking-[0.14em] text-ink-muted">
                    <span>
                      {t(`${expPrefix}.deliverables`, {
                        defaultValue: "Key Projects & Deliverables",
                      })}
                    </span>
                    <span className="text-accent">
                      <span className="font-mono tabular">0{currentExp.projects.length}</span>{" "}
                      {isVi ? "HỆ THỐNG" : "SYSTEMS"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {currentExp.projects.map((proj, pIdx) => {
                      const translatedProjName = t(
                        `${expPrefix}.items.${currentExp.id}.projects.${pIdx}.name`,
                        { defaultValue: proj.name }
                      );
                      const translatedResList = t(
                        `${expPrefix}.items.${currentExp.id}.projects.${pIdx}.responsibilities` as never,
                        { returnObjects: true, defaultValue: proj.responsibilities }
                      ) as unknown;
                      const resItems = Array.isArray(translatedResList)
                        ? translatedResList
                        : proj.responsibilities;
                      const projUrl = "url" in proj ? (proj as { url?: string }).url : undefined;

                      return (
                        <div
                          key={pIdx}
                          className="rounded-xl bg-canvas/70 border border-white/[0.08] p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-accent/35 transition-colors"
                        >
                          <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
                              <span className="text-[11px] font-mono text-accent tabular px-2 py-0.5 rounded bg-accent/[0.1] border border-accent/30">
                                D-0{pIdx + 1}
                              </span>
                              {projUrl && (
                                <a
                                  href={projUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-live hover:underline"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-live" />
                                  <span>
                                    {isVi ? "Đường dẫn sản phẩm" : "Product Link"}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>

                            <h4 className="text-base sm:text-lg font-semibold text-ink-primary tracking-tight leading-snug">
                              {translatedProjName}
                            </h4>

                            <ul className="space-y-2.5">
                              {resItems.map((res: string, rIdx: number) => (
                                <li
                                  key={rIdx}
                                  className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-secondary leading-[1.68]"
                                >
                                  <span
                                    className="w-2.5 h-px bg-accent/75 mt-[11px] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{res}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="pt-4 border-t border-white/[0.07] flex flex-wrap gap-1.5">
                            {proj.techStack.map((tech) => (
                              <TechChip key={tech} label={tech} />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Takeaways */}
                {(() => {
                  const translatedTakeaways = t(
                    `${expPrefix}.items.${currentExp.id}.takeaways` as never,
                    { returnObjects: true, defaultValue: currentExp.keyTakeaways || [] }
                  ) as unknown;
                  const takeawayItems = Array.isArray(translatedTakeaways)
                    ? translatedTakeaways
                    : currentExp.keyTakeaways || [];

                  return takeawayItems.length > 0 ? (
                    <div className="pt-6 border-t border-white/[0.08]">
                      <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block mb-3">
                        {t(`${expPrefix}.takeaways_label`, {
                          defaultValue: "Core Takeaways",
                        })}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {takeawayItems.map((item: string, tIdx: number) => (
                          <span
                            key={tIdx}
                            className="px-3 py-1.5 rounded-md bg-canvas/75 border border-white/[0.08] text-xs font-mono text-ink-secondary"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}