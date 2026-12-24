"use client";

import { useTranslation } from "react-i18next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import aboutData from "@/data/about.json";
import { SectionHeader } from "@/components/ui/section-header";

export default function AboutSection() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";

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
      label: isVi ? "Niên khóa" : "Class",
      value: t("about.education.duration", { defaultValue: "2021 - 2025 (Graduated)" }),
    },
    {
      label: t("about.career_vision", { defaultValue: "Career Vision" }),
      value: t("about.career_vision_val", {
        defaultValue: "Software Architect (Enterprise & Microservices)",
      }),
      accent: true,
    },
    {
      label: isVi ? "Trọng tâm" : "Core Stack",
      value: "Next.js 15 · NestJS · .NET 9.0 · PostgreSQL",
    },
  ];

  return (
    <div className="py-24 md:py-32 bg-canvas text-ink-primary relative">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="01"
          badge={t("about.education.title", { defaultValue: "BACKGROUND & PHILOSOPHY" })}
          title={isVi ? "Nền tảng &" : "Background &"}
          accent={isVi ? "Tư duy Kỹ thuật" : "Engineering Focus"}
          action={
            <Link
              href="/about-us"
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-ink-secondary hover:text-accent transition-colors group"
            >
              <span>{isVi ? "Xem hồ sơ chi tiết" : "Full Engineering Dossier"}</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          }
        />

        {/* Editorial Manifesto + Architectural Spec Sheet */}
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

            {/* Two Engineering Principles separated by hairline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-7 border-t border-white/[0.08]">
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-accent">
                  01 / {isVi ? "Kiến trúc" : "Architecture"}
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
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-accent">
                  02 / {isVi ? "Hiệu năng" : "Performance"}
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

          {/* Right: Architectural Spec Sheet (No nested boxes) */}
          <div className="lg:col-span-5 surface-panel rounded-2xl p-6 sm:p-7">
            <div className="flex items-center gap-4 pb-6 border-b border-white/[0.08]">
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
                <div className="text-xs font-mono text-ink-muted mt-0.5">
                  {t("about.education.university", { defaultValue: "FPT University" })}
                </div>
              </div>
            </div>

            <dl className="divide-y divide-white/[0.07]">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="py-3.5 flex items-baseline justify-between gap-4 text-sm"
                >
                  <dt className="text-xs font-mono text-ink-muted shrink-0">{spec.label}</dt>
                  <dd
                    className={`text-right font-medium leading-snug ${
                      spec.accent ? "text-accent font-mono text-xs" : "text-ink-primary text-xs sm:text-[13px]"
                    }`}
                  >
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* 3 Core Disciplines — Clean Hairline Columns (Zero card repetition) */}
        <div className="mt-16 pt-12 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-0 md:divide-x md:divide-white/[0.08]">
          {aboutData.expertiseCategories.map((item, index) => {
            const key = item.id as "frontend" | "backend" | "uiux";
            return (
              <div
                key={item.id}
                className="md:px-8 first:md:pl-0 last:md:pr-0 flex flex-col justify-between space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-accent tabular">0{index + 1}</span>
                  <span className="text-ink-muted">
                    {t(`about.expertiseCategories.${key}.experience`)}
                  </span>
                </div>

                <h4 className="text-lg font-semibold text-ink-primary tracking-tight">
                  {t(`about.expertiseCategories.${key}.title`)}
                </h4>

                <p className="text-sm text-ink-secondary leading-[1.7]">
                  {t(`about.expertiseCategories.${key}.desc`)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}