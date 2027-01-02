"use client";

import { useState, useMemo } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Award } from "lucide-react";
import certData from "@/data/certificates.json";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SectionHeader } from "@/components/ui/section-header";
import { getRealTimeLunarPhase, RealTimeLunarInfo } from "@/utils/lunar-phase";

interface Certificate {
  id: string | number;
  name: string;
  organization: string;
  image?: string;
  url?: string;
  category: string;
  description?: string;
  issueDate: {
    month: string | number;
    year: string | number;
  };
}

/**
 * Generates an accurate SVG path for the sunlit portion of a lunar disk
 * given cycleFraction (0 = New, 0.25 = First Quarter, 0.5 = Full, 0.75 = Last Quarter).
 */
function buildLunarLitPath(cx: number, cy: number, r: number, cycleFraction: number): string {
  const f = ((cycleFraction % 1) + 1) % 1;
  if (f < 0.015 || f > 0.985) return ""; // New Moon (0% lit)
  if (Math.abs(f - 0.5) < 0.015) {
    // Full Moon (100% lit circle)
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  }

  const rx = Math.max(0.4, Math.abs(Math.cos(f * Math.PI * 2)) * r);
  const topY = cy - r;
  const botY = cy + r;

  if (f < 0.5) {
    // Waxing (right side illuminated in Northern Hemisphere)
    const innerSweep = f < 0.25 ? 0 : 1;
    return `M ${cx} ${topY} A ${r} ${r} 0 0 1 ${cx} ${botY} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${topY} Z`;
  } else {
    // Waning (left side illuminated in Northern Hemisphere)
    const innerSweep = f < 0.75 ? 0 : 1;
    return `M ${cx} ${topY} A ${r} ${r} 0 0 0 ${cx} ${botY} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${topY} Z`;
  }
}

/**
 * Astronomical Birth-Moon Medallion rendered in pure SVG for a certificate's exact issue date.
 */
function BirthMoonMedallion({
  lunar,
  size = "sm",
  active = false,
  uid,
}: {
  lunar: RealTimeLunarInfo;
  size?: "sm" | "lg";
  active?: boolean;
  uid: string;
}) {
  const isLg = size === "lg";
  const box = isLg ? 148 : 64;
  const c = box / 2;
  const moonR = isLg ? 42 : 20;
  const litPath = buildLunarLitPath(c, c, moonR, lunar.cycleFraction);

  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      className={isLg ? "w-36 h-36 shrink-0" : "w-14 h-14 shrink-0"}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`moon-clip-${uid}`}>
          <circle cx={c} cy={c} r={moonR} />
        </clipPath>
        <radialGradient id={`moon-glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E5B85C" stopOpacity={active ? "0.28" : "0.12"} />
          <stop offset="100%" stopColor="#E5B85C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft gold ambient aura */}
      <circle cx={c} cy={c} r={c - 2} fill={`url(#moon-glow-${uid})`} />

      {/* Outer engraved medallion rings */}
      <circle
        cx={c}
        cy={c}
        r={moonR + (isLg ? 18 : 7)}
        stroke={active ? "rgba(229,184,92,0.55)" : "rgba(255,255,255,0.12)"}
        strokeWidth={isLg ? "1" : "0.85"}
        strokeDasharray={isLg ? "3 5" : "2 3.5"}
      />
      {isLg && (
        <>
          <circle
            cx={c}
            cy={c}
            r={moonR + 27}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.9"
          />
          {/* Cardinal observatory notches */}
          <line x1={c} y1="6" x2={c} y2="14" stroke="#E5B85C" strokeWidth="1.2" />
          <line x1={c} y1={box - 14} x2={c} y2={box - 6} stroke="#E5B85C" strokeWidth="1.2" />
          <line x1="6" y1={c} x2="14" y2={c} stroke="#E5B85C" strokeWidth="1.2" />
          <line x1={box - 14} y1={c} x2={box - 6} y2={c} stroke="#E5B85C" strokeWidth="1.2" />
        </>
      )}

      {/* Dark shadowed lunar body */}
      <circle
        cx={c}
        cy={c}
        r={moonR}
        fill="#101014"
        stroke={active ? "#E5B85C" : "rgba(255,255,255,0.22)"}
        strokeWidth={isLg ? "1.35" : "1"}
      />

      {/* Illuminated astronomical phase portion */}
      {litPath && <path d={litPath} fill={active ? "#E5B85C" : "rgba(229,184,92,0.82)"} />}

      {/* Subtle lunar maria/crater texture clipped inside disk */}
      <g clipPath={`url(#moon-clip-${uid})`} opacity={isLg ? 0.24 : 0.18}>
        <circle cx={c - moonR * 0.28} cy={c - moonR * 0.18} r={moonR * 0.22} fill="#0A0A0B" />
        <circle cx={c + moonR * 0.3} cy={c + moonR * 0.22} r={moonR * 0.16} fill="#0A0A0B" />
        <circle cx={c + moonR * 0.12} cy={c - moonR * 0.34} r={moonR * 0.12} fill="#0A0A0B" />
        <circle cx={c - moonR * 0.18} cy={c + moonR * 0.32} r={moonR * 0.14} fill="#0A0A0B" />
      </g>
    </svg>
  );
}

export default function CertificatesSection() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const prefersReducedMotion = useReducedMotion();

  const allCertificates = certData.certificates as Certificate[];
  const [activeIdx, setActiveIdx] = useState(0);

  // Deterministically compute the astronomical Birth-Moon phase for each certificate's issue month/year
  const enrichedCerts = useMemo(() => {
    return allCertificates.map((cert) => {
      const year = Number(cert.issueDate.year) || 2025;
      const month = Number(cert.issueDate.month) || 1;
      const issueUtc = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
      const lunar = getRealTimeLunarPhase(issueUtc);
      return { cert, lunar };
    });
  }, [allCertificates]);

  const activeItem = enrichedCerts[activeIdx] ?? enrichedCerts[0];
  const total = enrichedCerts.length;

  const stepCert = (dir: -1 | 1) => {
    setActiveIdx((prev) => (prev + dir + total) % total);
  };

  return (
    <div className="py-24 md:py-32 bg-transparent relative text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="05"
          phase="eclipse"
          badge={t("certificates.badge", { defaultValue: "ACCREDITATIONS & CREDENTIALS" })}
          title={t("certificates.title", { defaultValue: "Certificates" })}
          accent={`& ${t("certificates.subtitle", { defaultValue: "Recognitions" })}`}
          description={t("certificates.description", {
            defaultValue:
              "Chứng chỉ quốc tế từ các tổ chức và trường đại học hàng đầu về kỹ thuật phần mềm, UI/UX và quản lý dự án.",
          })}
        />

        {/* PART 1 (1A + 1B): LUNAR ECLIPSE VAULT — 5-MOON ORBITAL ARC */}
        <div className="space-y-6">
          <div className="relative">
            {/* Curved Gold Orbital Arc connecting all 5 Birth-Moon Medallions (Desktop) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1100 120"
              preserveAspectRatio="none"
              className="hidden sm:block pointer-events-none absolute top-9 left-8 right-8 w-[calc(100%-64px)] h-20"
              fill="none"
            >
              <path
                d="M 20 74 Q 550 -10 1080 74"
                stroke="rgba(229,184,92,0.28)"
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />
            </svg>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 relative z-10">
              {enrichedCerts.map(({ cert, lunar }, idx) => {
                const isSelected = idx === activeIdx;
                // Gentle arc vertical lift on desktop so the 5 moons form a celestial arch
                const archLift =
                  idx === 2
                    ? "sm:-translate-y-3"
                    : idx === 1 || idx === 3
                      ? "sm:-translate-y-1.5"
                      : "sm:translate-y-1";

                return (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-pressed={isSelected}
                    className={`group relative rounded-2xl border p-4 flex flex-col items-center text-center gap-2.5 transition-all duration-300 cursor-pointer ${archLift} ${
                      isSelected
                        ? "bg-surface-1/96 border-accent/60 shadow-[0_14px_40px_-16px_rgba(229,184,92,0.35)]"
                        : "bg-surface-1/80 border-white/[0.08] hover:border-accent/35 hover:bg-surface-1/95"
                    }`}
                  >
                    <div className="w-full flex items-center justify-between text-[10px] font-mono tabular">
                      <span className={isSelected ? "text-accent" : "text-ink-muted"}>
                        0{idx + 1}
                      </span>
                      <span className="text-ink-muted">
                        {cert.issueDate.month}/{cert.issueDate.year}
                      </span>
                    </div>

                    <BirthMoonMedallion
                      lunar={lunar}
                      size="sm"
                      active={isSelected}
                      uid={`arc-${cert.id}`}
                    />

                    <div className="space-y-0.5 w-full">
                      <div
                        className={`text-xs font-semibold line-clamp-1 transition-colors ${
                          isSelected
                            ? "text-ink-primary"
                            : "text-ink-secondary group-hover:text-ink-primary"
                        }`}
                      >
                        {cert.organization}
                      </div>
                      <div className="text-[10px] font-mono text-accent/90 tabular">
                        {lunar.illuminationPct}% · {lunar.angleDeg}°
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PART 2: SELECTED BIRTH-MOON SEAL DOSSIER */}
          <div className="relative surface-panel bg-surface-1/94 rounded-2xl p-6 sm:p-8 lg:p-9">
            {/* Architectural Corner Brackets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

            <AnimatePresence mode="wait">
              <motion.div
                key={activeItem.cert.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-center"
              >
                {/* Left: Large Birth-Moon Astronomical Seal */}
                <div className="md:col-span-4 flex flex-col items-center text-center md:border-r md:border-white/[0.08] md:pr-8 space-y-3">
                  <div className="text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                    {isVi ? "Pha Trăng Thời Điểm Cấp" : "Issue-Date Birth Moon"}
                  </div>

                  <BirthMoonMedallion
                    lunar={activeItem.lunar}
                    size="lg"
                    active={true}
                    uid={`seal-${activeItem.cert.id}`}
                  />

                  <div className="space-y-1">
                    <div className="text-xs font-sans font-medium text-accent">
                      {isVi ? activeItem.lunar.name.vi : activeItem.lunar.name.en}
                    </div>
                    <div className="text-[11px] font-sans text-ink-muted">
                      <span>{isVi ? "Độ sáng" : "Lit"} </span>
                      <span className="font-mono tabular">
                        {activeItem.lunar.illuminationPct}% ·{" "}
                        {String(activeItem.lunar.angleDeg).padStart(3, "0")}° ·{" "}
                        {activeItem.cert.issueDate.month}/{activeItem.cert.issueDate.year}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Certificate Details & Verification CTA */}
                <div className="md:col-span-8 flex flex-col justify-between space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08] text-xs font-mono">
                    <span className="inline-flex items-center gap-2 text-accent uppercase tracking-[0.14em]">
                      <Award className="w-4 h-4" />
                      <span>
                        SEAL 0{activeIdx + 1} / 0{total}
                      </span>
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-canvas/80 border border-white/[0.08] font-sans text-ink-secondary">
                      {activeItem.cert.organization}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xl sm:text-2xl font-bold text-ink-primary tracking-[-0.02em] leading-snug">
                      {activeItem.cert.name}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.72]">
                      {t(`certificates.items.${activeItem.cert.id}`, {
                        defaultValue:
                          activeItem.cert.description || "Chứng chỉ chuyên môn quốc tế.",
                      })}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => stepCert(-1)}
                        aria-label={isVi ? "Chứng chỉ trước" : "Previous certificate"}
                        className="w-9 h-9 rounded-lg bg-canvas/80 border border-white/[0.1] hover:border-accent text-ink-secondary hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepCert(1)}
                        aria-label={isVi ? "Chứng chỉ tiếp theo" : "Next certificate"}
                        className="w-9 h-9 rounded-lg bg-canvas/80 border border-white/[0.1] hover:border-accent text-ink-secondary hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-sans text-ink-muted ml-1">
                        <span>{isVi ? "Cấp tháng" : "Issued"} </span>
                        <span className="font-mono tabular">
                          {activeItem.cert.issueDate.month}/{activeItem.cert.issueDate.year}
                        </span>
                      </span>
                    </div>

                    {activeItem.cert.url ? (
                      <a
                        href={activeItem.cert.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-accent/50 bg-accent/[0.12] hover:bg-accent text-accent hover:text-canvas text-xs font-sans font-semibold transition-all duration-200"
                      >
                        <span>{t("certificates.verify_btn", { defaultValue: "Verify" })}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs font-sans text-ink-muted">
                        {t("certificates.updating", { defaultValue: "Documented" })}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}