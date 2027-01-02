"use client";

import { useTranslation } from "react-i18next";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import aboutData from "@/data/about.json";
import { SectionHeader } from "@/components/ui/section-header";

const EarthVietnamAtlas = dynamic(() => import("@/components/EarthVietnamAtlas"), {
  ssr: false,
  loading: () => (
    <div className="surface-panel bg-surface-1/90 rounded-2xl border border-white/[0.08] h-[561px] sm:h-[671px] flex items-center justify-center text-xs font-sans text-ink-muted">
      Loading Planetary Atlas...
    </div>
  ),
});

export default function AboutSection() {
  const { t, i18n } = useTranslation();
  const isVi = Boolean(i18n.language?.startsWith("vi"));

  const specs = [
    {
      label: t("about.formal_edu", { defaultValue: "Education" }),
      value: t("about.education.university", { defaultValue: "FPT University" }),
    },
    {
      label: t("about.major", { defaultValue: "Major" }),
      value: t("about.major_val", { defaultValue: "Software Engineering" }),
    },
    {
      label: isVi ? "Niên khóa" : "Duration",
      value: t("about.education.duration", { defaultValue: "11/2021 - 05/2026" }),
    },
    {
      label: t("about.career_vision", { defaultValue: "Languages" }),
      value: t("about.career_vision_val", {
        defaultValue: "Vietnamese (Native) · English (Intermediate)",
      }),
      accent: true,
    },
    {
      label: isVi ? "Trọng tâm" : "Core Stack",
      value: "Next.js 16 · Node.js · FastAPI · PostgreSQL · MSSQL",
    },
  ];

  return (
    <div className="py-24 md:py-32 bg-transparent text-ink-primary relative">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="01"
          phase="crescent"
          badge={t("about.education.title", { defaultValue: "BACKGROUND & PHILOSOPHY" })}
          title={isVi ? "Nền tảng &" : "Background &"}
          accent={isVi ? "Tư duy Kỹ thuật" : "Engineering Focus"}
          action={
            <Link
              href="/about-us"
              className="inline-flex items-center gap-1.5 text-xs font-sans font-medium tracking-[0.04em] text-ink-secondary hover:text-accent transition-colors group"
            >
              <span>{isVi ? "Xem hồ sơ chi tiết" : "Full Engineering Dossier"}</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          }
        />

        {/* Editorial Manifesto + Observatory Telemetry Spec Sheet */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left: Engineering Manifesto */}
          <div className="lg:col-span-7 space-y-6">
            <h3 className="text-2xl sm:text-[1.75rem] font-semibold text-ink-primary tracking-[-0.025em] leading-[1.3]">
              {t("about.philosophy_title", {
                defaultValue: "Building reliable software with scalable architectures",
              })}
            </h3>

            <p className="text-[15px] sm:text-base text-ink-secondary leading-[1.75]">
              {t("about.philosophy_desc", {
                defaultValue:
                  "Tôi tập trung vào việc phát triển các giải pháp phần mềm toàn diện từ backend đến frontend, chú trọng tính mở rộng (scalability), hiệu năng cao và trải nghiệm người dùng tinh tế.",
              })}
            </p>

            {/* Two Engineering Principles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-7 border-t border-white/[0.08]">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-accent">
                  <span className="font-mono tabular">01</span>
                  <span className="text-accent/50">/</span>
                  <span>{isVi ? "Kiến trúc" : "Architecture"}</span>
                </span>
                <h4 className="text-base font-semibold text-ink-primary">
                  {t("about.clean_code", { defaultValue: "Clean Code & Architecture" })}
                </h4>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  {t("about.clean_code_desc", {
                    defaultValue: "Maintainable, Modular, Testable",
                  })}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-accent">
                  <span className="font-mono tabular">02</span>
                  <span className="text-accent/50">/</span>
                  <span>{isVi ? "Hiệu năng" : "Performance"}</span>
                </span>
                <h4 className="text-base font-semibold text-ink-primary">
                  {t("about.perf_ui", { defaultValue: "Performance-First UI" })}
                </h4>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  {t("about.perf_ui_desc", {
                    defaultValue: "Fast LCP, Zero Layout Shifts",
                  })}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Observatory Dossier Card */}
          <div className="lg:col-span-5 relative overflow-hidden surface-panel bg-surface-1/92 rounded-2xl p-6 sm:p-7">
            {/* Subtle Architectural Corner Brackets */}
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/40" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/40" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/40" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/40" />

            {/* Slow-Rotating Pure-SVG Astrolabe Watermark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 240 240"
              className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 text-accent/[0.1] motion-safe:animate-[spin_90s_linear_infinite]"
              fill="none"
            >
              <circle cx="120" cy="120" r="104" stroke="currentColor" strokeWidth="0.9" />
              <circle
                cx="120"
                cy="120"
                r="78"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeDasharray="3 6"
              />
              <circle cx="120" cy="120" r="46" stroke="currentColor" strokeWidth="0.75" />
              <line x1="120" y1="8" x2="120" y2="232" stroke="currentColor" strokeWidth="0.6" />
              <line x1="8" y1="120" x2="232" y2="120" stroke="currentColor" strokeWidth="0.6" />
              <ellipse
                cx="120"
                cy="120"
                rx="104"
                ry="42"
                transform="rotate(-24 120 120)"
                stroke="currentColor"
                strokeWidth="0.7"
              />
              <circle cx="198" cy="120" r="2.5" fill="currentColor" />
              <circle cx="120" cy="42" r="2" fill="currentColor" />
            </svg>

            <div className="relative z-10 flex items-center justify-between text-[11px] font-sans font-medium text-ink-muted pb-4 mb-5 border-b border-white/[0.07]">
              <span className="inline-flex items-center gap-2 uppercase tracking-[0.12em]">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>{isVi ? "Hồ sơ Quan sát" : "Observatory Profile"}</span>
              </span>
              <span className="text-accent font-mono tabular">10.82°N · 106.63°E</span>
            </div>

            <div className="relative z-10 pb-5 border-b border-white/[0.08] space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative w-11 h-11 shrink-0 rounded-lg overflow-hidden bg-white p-1.5 border border-white/10">
                  <Image
                    src={aboutData.education.logo}
                    alt="FPT University Logo"
                    fill
                    sizes="44px"
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink-primary leading-snug">
                    {t("about.education.degree", {
                      defaultValue: "Bachelor of Software Engineering",
                    })}
                  </div>
                  <div className="text-xs font-sans text-ink-muted mt-0.5">
                    {t("about.education.university", { defaultValue: "FPT University" })}
                  </div>
                </div>
              </div>

              {/* Orbital Education Trajectory Track */}
              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] font-sans font-medium text-ink-muted mb-2">
                  <span className="font-mono tabular">11/2021</span>
                  <span className="text-accent tracking-[0.06em]">
                    {isVi ? "Quỹ đạo Đào tạo" : "Academic Orbit"}
                  </span>
                  <span className="font-mono tabular text-ink-primary">05/2026</span>
                </div>
                <div className="relative h-1.5 w-full rounded-full bg-white/[0.06] overflow-visible flex items-center">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-accent/35 via-accent/75 to-accent" />
                  <span
                    aria-hidden="true"
                    className="absolute left-0 w-2 h-2 rounded-full bg-accent/60 border border-canvas"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute right-0 w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_10px_rgba(229,184,92,0.8)] border border-canvas"
                  />
                </div>
              </div>
            </div>

            <dl className="relative z-10 divide-y divide-white/[0.07]">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="py-3.5 flex items-baseline justify-between gap-4 text-sm"
                >
                  <dt className="text-xs font-sans font-medium text-ink-muted shrink-0">
                    {spec.label}
                  </dt>
                  <dd
                    className={`text-right font-medium leading-snug ${
                      spec.accent
                        ? "text-accent font-sans text-xs"
                        : "text-ink-primary text-xs sm:text-[13px]"
                    }`}
                  >
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Interactive Planetary Atlas: 3D Earth Globe -> Expanded 63-Province Vietnam Map */}
        <div className="mt-16 pt-12 border-t border-white/[0.08] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-sans font-medium uppercase tracking-[0.12em] text-accent">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>{isVi ? "Bản đồ Địa lý & Dấu ấn Thực tế" : "Planetary & Geographic Footprint"}</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-semibold text-ink-primary tracking-[-0.02em] mt-1.5">
                {isVi
                  ? "Từ Sa Đéc, Đồng Tháp đến các hệ thống vận hành khắp Việt Nam"
                  : "From Sa Dec, Dong Thap to live production systems across Vietnam"}
              </h3>
            </div>
            <p className="text-xs sm:text-sm font-sans text-ink-secondary max-w-md">
              {isVi
                ? "Xoay Hành tinh Trái Đất 3D hoặc bấm vào Việt Nam để mở rộng bản đồ chi tiết 63 tỉnh/thành cùng toàn bộ dự án gắn theo địa danh."
                : "Orbit the 3D Earth globe or click Vietnam to expand the detailed 63-province vector atlas with every location-bound milestone."}
            </p>
          </div>

          <EarthVietnamAtlas />
        </div>

        {/* 3 Core Disciplines — Connected Constellation Nodes */}
        <div className="mt-16 pt-12 border-t border-white/[0.08] relative">
          {/* Horizontal Constellation Connector Spine (Desktop) */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute top-[57px] left-3 right-3 h-px bg-gradient-to-r from-accent/40 via-white/[0.14] to-accent/40"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
            {aboutData.expertiseCategories.map((item, index) => {
              const key = item.id as "frontend" | "backend" | "uiux";
              return (
                <div
                  key={item.id}
                  className="group relative flex flex-col justify-between space-y-3.5 md:pt-0"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="relative z-10 inline-flex items-center gap-2.5 pr-3 bg-canvas text-accent tabular">
                      <span className="relative flex items-center justify-center w-4 h-4 rounded-full border border-accent/40 bg-canvas group-hover:border-accent transition-colors">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent group-hover:shadow-[0_0_10px_rgba(229,184,92,0.9)] transition-shadow" />
                      </span>
                      <span>NODE 0{index + 1}</span>
                    </span>
                    <span className="relative z-10 px-2.5 bg-canvas text-ink-muted">
                      {t(`about.expertiseCategories.${key}.experience`)}
                    </span>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    <h4 className="text-lg font-semibold text-ink-primary tracking-tight group-hover:text-accent transition-colors">
                      {t(`about.expertiseCategories.${key}.title`)}
                    </h4>

                    <p className="text-sm text-ink-secondary leading-[1.7]">
                      {t(`about.expertiseCategories.${key}.desc`)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}