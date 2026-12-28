"use client";

import Link from "next/link";
import { Github, Linkedin, Mail, Facebook, ArrowUpRight, ArrowUp, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import homeData from "@/data/home.json";
import { BrandMark } from "@/components/BrandMark";

export default function Footer() {
  const { t, i18n } = useTranslation();
  const f = "footer";
  const isVi = i18n.language === "vi";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative z-10 bg-canvas/90 backdrop-blur-md border-t border-white/[0.08] pt-20 md:pt-28 pb-24 sm:pb-24 text-ink-primary overflow-hidden">
      {/* Subtle Lunar Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[760px] h-[220px]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(229, 184, 92, 0.09) 0%, rgba(229, 184, 92, 0.02) 45%, transparent 72%)",
        }}
      />
      <div className="mx-auto max-w-6xl px-6 lg:px-8 relative z-10">
        {/* Monumental Editorial CTA */}
        <div className="pb-16 md:pb-20 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-3 text-xs font-mono text-ink-muted">
              <span className="h-px w-6 bg-accent" aria-hidden="true" />
              <span className="uppercase tracking-[0.18em]">
                {isVi ? "Hợp tác & Trao đổi" : "Collaboration & Inquiries"}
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
              className="inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.1] hover:border-white/[0.2] text-ink-primary font-medium text-sm transition-colors"
            >
              <Mail className="w-4 h-4 text-ink-secondary" />
              <span>{homeData.email}</span>
            </a>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="py-14 grid grid-cols-1 md:grid-cols-12 gap-12 border-b border-white/[0.08]">
          {/* Brand Column */}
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
                  Lý Văn Mỹ · Software Engineer
                </span>
              </div>
            </Link>

            <p className="text-sm text-ink-secondary leading-[1.7] max-w-sm">
              {t(`${f}.bio`, {
                defaultValue:
                  "Chuyên gia phát triển phần mềm toàn diện, kiến trúc microservices phân tán và hệ thống web hiệu năng cao.",
              })}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted font-mono">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                <span>{t("home.location", { defaultValue: homeData.location })}</span>
              </span>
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
                  className="w-9 h-9 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.2] flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-6 grid grid-cols-2 gap-8 sm:gap-12">
            <div>
              <h3 className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-5">
                {t(`${f}.sitemap`, { defaultValue: "Navigation" })}
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="/about-us"
                    className="text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    {t(`${f}.links.about`, { defaultValue: "Giới thiệu" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/projects"
                    className="text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    {t(`${f}.links.projects`, { defaultValue: "Dự án" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    {t(`${f}.links.contact`, { defaultValue: "Liên hệ" })}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted mb-5">
                {t(`${f}.legal`, { defaultValue: "Legal & System" })}
              </h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    {t(`${f}.links.privacy`, { defaultValue: "Chính sách bảo mật" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms-of-service"
                    className="text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    {t(`${f}.links.terms`, { defaultValue: "Điều khoản dịch vụ" })}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/community-us"
                    className="text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    {t(`${f}.links.community`, { defaultValue: "Cộng đồng" })}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-ink-muted">
          <p suppressHydrationWarning className="font-mono text-[11px] tracking-wide">
            © {new Date().getFullYear()} {isVi ? "LÝ VĂN MỸ" : "LY VAN MY"}.{" "}
            {t(`${f}.all_rights`, { defaultValue: "ALL RIGHTS RESERVED." })}
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 text-xs font-mono text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer group"
            aria-label="Back to top"
          >
            <span>{isVi ? "Lên đầu trang" : "Back to top"}</span>
            <span className="w-7 h-7 rounded-lg border border-white/[0.1] group-hover:border-white/[0.25] flex items-center justify-center transition-colors">
              <ArrowUp className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform" />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}