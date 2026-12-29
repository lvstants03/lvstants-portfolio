"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Github, Linkedin, Mail, Facebook, ArrowUpRight, ArrowUp, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import homeData from "@/data/home.json";
import { BrandMark } from "@/components/BrandMark";
import { getRealTimeLunarPhase, RealTimeLunarInfo } from "@/utils/lunar-phase";
import { LunarTidalWave } from "@/components/ui/lunar-tidal-wave";

export default function Footer() {
  const { t, i18n } = useTranslation();
  const f = "footer";
  const isVi = i18n.language === "vi";
  const [todayLunar, setTodayLunar] = useState<RealTimeLunarInfo | null>(null);

  useEffect(() => {
    setTodayLunar(getRealTimeLunarPhase(new Date()));
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative z-10 bg-canvas/95 border-t border-white/[0.08] pt-24 md:pt-28 pb-32 sm:pb-36 text-ink-primary overflow-hidden">
      {/* Lunar Limb Horizon Arc SVG */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 inset-x-0 w-full h-28 sm:h-36"
        fill="none"
      >
        <defs>
          <radialGradient id="footer-lunar-horizon" cx="50%" cy="0%" r="55%">
            <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.16" />
            <stop offset="50%" stopColor="#E5B85C" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="footer-arc-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(229,184,92,0)" />
            <stop offset="25%" stopColor="rgba(255,255,255,0.1)" />
            <stop offset="50%" stopColor="rgba(229,184,92,0.5)" />
            <stop offset="75%" stopColor="rgba(255,255,255,0.1)" />
            <stop offset="100%" stopColor="rgba(229,184,92,0)" />
          </linearGradient>
        </defs>
        <rect width="1440" height="160" fill="url(#footer-lunar-horizon)" />
        <path d="M 0 124 Q 720 -18 1440 124" stroke="url(#footer-arc-stroke)" strokeWidth="1.2" />
        <path
          d="M 160 138 Q 720 12 1280 138"
          stroke="rgba(255,255,255,0.045)"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
      </svg>

      <div className="mx-auto max-w-6xl px-6 lg:px-8 relative z-10">
        {/* Monumental Observatory CTA */}
        <div className="pb-16 md:pb-20 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex flex-wrap items-center gap-3 text-xs font-medium text-ink-muted">
              <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.85)]" />
              <span className="h-px w-6 bg-accent/70" aria-hidden="true" />
              <span className="uppercase tracking-[0.14em]">
                {isVi ? "Đài Quan Sát · Hợp tác & Trao đổi" : "Observatory · Collaboration & Inquiries"}
              </span>
            </div>

            <h2 className="text-3xl sm:text-5xl lg:text-[3.1rem] font-semibold tracking-[-0.035em] leading-[1.12] text-ink-primary">
              {isVi ? "Cùng kiến tạo những hệ thống" : "Let's build something"}{" "}
              <span className="text-accent">
                {isVi ? "bền vững." : "enduring."}
              </span>
            </h2>

            <p className="text-[15px] sm:text-base text-ink-secondary leading-[1.65] max-w-xl">
              {isVi
                ? "Tư vấn kiến trúc hệ thống, phát triển giải pháp Full-stack và tối ưu hiệu năng cho các sản phẩm doanh nghiệp quy mô lớn."
                : "Systems architecture consulting, full-stack engineering, and high-performance web applications built for longevity."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-sm transition-all duration-200 active:scale-[0.98]"
            >
              <span>{isVi ? "Bắt đầu trao đổi" : "Start a Conversation"}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <a
              href={`mailto:${homeData.email}`}
              className="inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-surface-1/90 hover:bg-white/[0.07] border border-white/[0.1] hover:border-accent/45 text-ink-primary font-medium text-sm transition-colors"
            >
              <Mail className="w-4 h-4 text-accent" />
              <span>{homeData.email}</span>
            </a>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="py-14 grid grid-cols-1 md:grid-cols-12 gap-12 border-b border-white/[0.08]">
          {/* Brand & Live Lunar Telemetry Column */}
          <div className="md:col-span-6 space-y-5">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg p-1.5 border border-white/[0.12] bg-surface-1 flex items-center justify-center group-hover:border-accent/50 transition-colors">
                <BrandMark />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-[-0.02em] text-ink-primary leading-none">
                  LVSTANTS<span className="text-accent">.</span>
                </span>
                <span className="text-xs text-ink-muted mt-1">
                  Lý Văn Mỹ · Lunar Observatory Portfolio
                </span>
              </div>
            </Link>

            <p className="text-sm text-ink-secondary leading-[1.7] max-w-sm">
              {t(`${f}.bio`, {
                defaultValue:
                  "Chuyên gia phát triển phần mềm toàn diện, kiến trúc microservices phân tán và hệ thống web hiệu năng cao.",
              })}
            </p>

            {/* Coordinates + Live Lunar Ephemeris & Ocean Tide Strip */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-accent" />
                <span>{t("home.location", { defaultValue: homeData.location })}</span>
              </span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span className="font-mono text-accent tabular">10.82°N · 106.63°E</span>
              {todayLunar && (
                <>
                  <span className="text-white/20" aria-hidden="true">·</span>
                  <span className="text-ink-secondary">
                    {isVi ? todayLunar.name.vi : todayLunar.name.en}{" "}
                    <span className="font-mono tabular">({todayLunar.illuminationPct}%)</span>
                  </span>
                  <span className="text-white/20" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 text-sky-300/90">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-300/80" />
                    <span>
                      {isVi ? todayLunar.tide.label.vi : todayLunar.tide.label.en}{" "}
                      <span className="font-mono tabular">
                        (+{todayLunar.tide.rangeMeters.toFixed(1)}m)
                      </span>
                    </span>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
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
                  rel={href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                  aria-label={label}
                  className="w-9 h-9 rounded-lg bg-surface-1/90 hover:bg-white/[0.08] border border-white/[0.08] hover:border-accent/45 flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-6 grid grid-cols-2 gap-8 sm:gap-12">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted mb-5">
                {t(`${f}.sitemap`, { defaultValue: "Navigation" })}
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="/about-us"
                    className="text-ink-secondary hover:text-accent transition-colors"
                  >
                    {t(`${f}.links.about`, { defaultValue: "Giới thiệu" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/projects"
                    className="text-ink-secondary hover:text-accent transition-colors"
                  >
                    {t(`${f}.links.projects`, { defaultValue: "Dự án" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="text-ink-secondary hover:text-accent transition-colors"
                  >
                    {t(`${f}.links.contact`, { defaultValue: "Liên hệ" })}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted mb-5">
                {t(`${f}.legal`, { defaultValue: "Legal & System" })}
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-ink-secondary hover:text-accent transition-colors"
                  >
                    {t(`${f}.links.privacy`, { defaultValue: "Chính sách bảo mật" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms-of-service"
                    className="text-ink-secondary hover:text-accent transition-colors"
                  >
                    {t(`${f}.links.terms`, { defaultValue: "Điều khoản dịch vụ" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/community-us"
                    className="text-ink-secondary hover:text-accent transition-colors"
                  >
                    {t(`${f}.links.community`, { defaultValue: "Cộng đồng" })}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip — Aligned flush with right container edge, safely above fixed Sensory Controls via pb-32 */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-ink-muted">
          <p suppressHydrationWarning className="text-xs tracking-wide">
            © {new Date().getFullYear()} {isVi ? "Lý Văn Mỹ" : "Ly Van My"}.{" "}
            {t(`${f}.all_rights`, { defaultValue: "All rights reserved." })}
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2.5 text-xs font-medium text-ink-secondary hover:text-accent transition-colors cursor-pointer group"
            aria-label="Back to top"
          >
            <span>{isVi ? "Lên đầu trang" : "Back to top"}</span>
            <span className="w-8 h-8 rounded-lg border border-white/[0.12] bg-surface-1/85 group-hover:border-accent/55 flex items-center justify-center transition-colors">
              <ArrowUp className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </button>
        </div>
      </div>

      {/* Full-Bleed Ocean Tidal Waves along the very bottom edge of the Footer */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 z-0 w-full opacity-90">
        <LunarTidalWave
          strength={todayLunar ? todayLunar.tide.strength : 0.45}
          className="w-full h-24 sm:h-28"
        />
      </div>
    </footer>
  );
}