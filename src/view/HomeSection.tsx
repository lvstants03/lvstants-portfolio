"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import avatarImg from "../../public/avatar.jpg";
import { Button } from "@/components/ui/button";
import { Github, Linkedin, Mail, Facebook, Download, ArrowUpRight, MapPin } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation, Trans } from "react-i18next";
import homeData from "@/data/home.json";
import { getTechnologyIcon, getTechnologyColor } from "../utils/technology";
import { BrandMark } from "@/components/BrandMark";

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

const coreTechnologies = [
  "Next.js 15",
  "React 19",
  "TypeScript",
  "Tailwind CSS",
  "Node.js",
  "Express.js",
  "NestJS",
  "Python (FastAPI)",
  "PostgreSQL",
  "MSSQL",
  "Redis",
  "Docker",
];

export default function HomeView() {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const isVi = i18n.language === "vi";

  const metrics = [
    {
      value: "1+",
      label: isVi ? "Năm KN Production" : "Year Production",
    },
    {
      value: "2",
      label: isVi ? "Hệ thống Cảng vận hành" : "Production Port Systems",
    },
    {
      value: "5",
      label: isVi ? "Chứng chỉ Quốc tế" : "Global Credentials",
    },
  ];

  return (
    <div className="min-h-[94vh] bg-transparent flex flex-col justify-center pt-28 sm:pt-36 pb-16 lg:pb-24 relative overflow-hidden">
      {/* Subtle Lunar Horizon Glow */}
      <div
        className="pointer-events-none absolute -top-36 right-[-10%] w-[780px] h-[520px] opacity-100"
        style={{
          background:
            "radial-gradient(ellipse at 60% 35%, rgba(229, 184, 92, 0.085) 0%, rgba(229, 184, 92, 0.02) 45%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-6xl w-full px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Editorial Typography & Core Actions */}
          <motion.div
            className="lg:col-span-7 space-y-8 text-left"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Clean Location & Observatory Role Eyebrow */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-mono text-ink-muted">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <MapPin className="w-3.5 h-3.5 text-accent" />
                <span>{t("home.location", { defaultValue: "Ho Chi Minh City, Vietnam" })}</span>
              </span>
              <span className="text-white/20" aria-hidden="true">
                /
              </span>
              <span className="uppercase tracking-[0.14em]">
                {t("home.status", { defaultValue: "Full-Stack Software Engineer" })}
              </span>
            </div>

            {/* Commanding Headline */}
            <div className="space-y-5">
              <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-semibold text-ink-primary tracking-[-0.035em] leading-[1.12]">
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

              <p className="text-base sm:text-[17px] text-ink-secondary leading-[1.7] max-w-xl font-normal">
                <Trans
                  i18nKey="home.description"
                  values={{
                    name: homeData.name,
                    bio: t("home.bio_desc", {
                      defaultValue:
                        "Kỹ sư Phần mềm Full-Stack với hơn 1 năm kinh nghiệm thực chiến xây dựng Hệ thống Điều hành Cảng biển (GTOS) và ứng dụng web doanh nghiệp.",
                    }),
                  }}
                >
                  Tôi là <span className="text-ink-primary font-semibold">{homeData.name}</span> —{" "}
                  {t("home.bio_desc")}
                </Trans>
              </p>
            </div>

            {/* Primary Actions & Social Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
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

              <div className="flex items-center gap-1.5 sm:ml-2">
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
                    className="w-10 h-10 rounded-xl border border-white/[0.08] bg-surface-1/60 hover:bg-white/[0.06] hover:border-white/[0.18] flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors backdrop-blur-sm"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Hairline Metrics Bar */}
            <div className="pt-8 border-t border-white/[0.08] grid grid-cols-3 gap-6 max-w-lg">
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <div className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-[-0.03em] tabular">
                    {metric.value}
                  </div>
                  <div className="text-xs font-mono text-ink-muted mt-1">{metric.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Interactive 3D Lunar Centerpiece + Studio Identity Card */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
            <div className="relative w-full max-w-[420px]">
              {/* 3D WebGL Sculpted Crescent Moon & Orbital Ring */}
              <div className="relative aspect-square w-full">
                {/* Architectural Hairline Reticle Frame behind Moon */}
                <div
                  className="pointer-events-none absolute inset-6 rounded-full border border-white/[0.05]"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-12 rounded-full border border-dashed border-accent/[0.12]"
                  aria-hidden="true"
                />
                <HeroLunarScene />
              </div>

              {/* Compact Studio Identity Dossier docked beneath the Moon */}
              <div className="-mt-4 relative z-10 surface-panel bg-surface-1/85 backdrop-blur-xl rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-white/[0.12] shrink-0 bg-canvas">
                    <Image
                      src={avatarImg}
                      alt={homeData.name}
                      fill
                      priority
                      loading="eager"
                      placeholder="blur"
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink-primary tracking-tight truncate">
                      {homeData.name}
                    </div>
                    <div className="text-[11px] font-mono text-ink-secondary truncate mt-0.5">
                      {t("home.university", { defaultValue: "FPT University" })} · 10.82°N
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2 border-l border-white/[0.08]">
                  <span className="text-[11px] font-mono text-accent tracking-[0.14em] uppercase block">
                    LVSTANTS
                  </span>
                  <span className="text-[10px] font-mono text-ink-muted block mt-0.5">
                    {isVi ? "Hệ Quỹ Đạo" : "Lunar Core"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Architectural Core Stack Strip */}
        <div className="mt-16 lg:mt-20 pt-8 border-t border-white/[0.07]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted shrink-0">
              {t("home.core_tech_title", { defaultValue: "Core Technologies" })}
            </span>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 lg:pr-56">
              {coreTechnologies.map((tech) => {
                const Icon = getTechnologyIcon(tech);
                return (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    <Icon className={`w-3.5 h-3.5 ${getTechnologyColor(tech)}`} />
                    <span>{tech}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}