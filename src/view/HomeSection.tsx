"use client";

import Image from "next/image";
import avatarImg from "../../public/avatar.jpg";
import { Button } from "@/components/ui/button";
import { Github, Linkedin, Mail, Facebook, Download, ArrowUpRight, MapPin } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation, Trans } from "react-i18next";
import homeData from "@/data/home.json";
import { getTechnologyIcon, getTechnologyColor } from "../utils/technology";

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
  "Node.js",
  "NestJS",
  ".NET 9.0",
  "PostgreSQL",
  "SQL Server",
  "Redis",
  "Docker",
  "Tailwind CSS",
];

export default function HomeView() {
  const { t, i18n } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const isVi = i18n.language === "vi";

  const metrics = [
    {
      value: "2+",
      label: isVi ? "Năm kinh nghiệm" : "Years Production",
    },
    {
      value: "10+",
      label: isVi ? "Hệ thống & Dự án" : "Shipped Systems",
    },
    {
      value: "1.2km+",
      label: isVi ? "Bản đồ cầu bến 2D" : "2D Berth Mapped",
    },
  ];

  return (
    <div className="min-h-[94vh] bg-canvas flex flex-col justify-center pt-28 sm:pt-36 pb-16 lg:pb-24 relative overflow-hidden">
      {/* Ultra-subtle top architectural wash (non-neon) */}
      <div
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[380px] opacity-100"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(229, 184, 92, 0.07) 0%, rgba(229, 184, 92, 0.02) 45%, transparent 75%)",
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-6xl w-full px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Editorial Typography & Core Actions */}
          <motion.div
            className="lg:col-span-7 space-y-8 text-left"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Flat Editorial Metadata Line (No cliché biscuit pill) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-ink-secondary">
              <span className="inline-flex items-center gap-2 text-ink-primary">
                <span className="w-2 h-2 rounded-full bg-live" />
                <span>
                  {t("home.status", {
                    defaultValue: "Available for full-time & contract roles",
                  })}
                </span>
              </span>
              <span className="text-white/20" aria-hidden="true">
                /
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
                <MapPin className="w-3.5 h-3.5" />
                <span>{t("home.location", { defaultValue: "Ho Chi Minh City, VN" })}</span>
              </span>
            </div>

            {/* Commanding Editorial Headline */}
            <div className="space-y-5">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold text-ink-primary tracking-[-0.035em] leading-[1.06]">
                {isVi ? (
                  <>
                    Kỹ sư Phần mềm kiến tạo hệ thống{" "}
                    <span className="font-display italic font-medium text-accent tracking-normal text-[1.12em]">
                      bền vững &amp; quy mô.
                    </span>
                  </>
                ) : (
                  <>
                    Software Engineer crafting{" "}
                    <span className="font-display italic font-medium text-accent tracking-normal text-[1.12em]">
                      resilient enterprise systems.
                    </span>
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
                        "Chuyên xây dựng hệ thống backend mạnh mẽ, kiến trúc microservices scalable và giao diện web hiện đại, tối ưu hiệu năng.",
                    }),
                  }}
                >
                  Tôi là <span className="text-ink-primary font-semibold">{homeData.name}</span>.{" "}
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
                    className="w-10 h-10 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/[0.18] flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Hairline Metrics Bar (No boxed cards) */}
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

          {/* Right Column: Exhibition Portrait Frame */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <figure className="w-full max-w-[380px]">
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-surface-1 border border-white/[0.1] shadow-[0_32px_64px_-28px_rgba(0,0,0,0.9)] group">
                <Image
                  src={avatarImg}
                  alt={homeData.name}
                  fill
                  priority
                  loading="eager"
                  placeholder="blur"
                  sizes="(max-width: 768px) 380px, 400px"
                  className="object-cover w-full h-full grayscale-[35%] contrast-[1.04] group-hover:grayscale-0 group-hover:scale-[1.02] transition-all duration-700 ease-out"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-canvas/70 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between">
                  <div>
                    <div className="text-sm font-semibold text-ink-primary tracking-tight">
                      {homeData.name}
                    </div>
                    <div className="text-xs font-mono text-ink-secondary mt-0.5">
                      Software Engineer
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-accent tracking-wider uppercase">
                    LVSTANTS
                  </span>
                </div>
              </div>

              <figcaption className="mt-3.5 px-1 flex items-center justify-between text-[11px] font-mono text-ink-muted">
                <span>{t("home.university", { defaultValue: "FPT University" })}</span>
                <span>{t("home.motto", { defaultValue: "MERN, NestJS & .NET" })}</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Architectural Core Stack Strip */}
        <div className="mt-16 lg:mt-20 pt-8 border-t border-white/[0.07]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted shrink-0">
              {t("home.core_tech_title", { defaultValue: "Core Technologies" })}
            </span>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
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