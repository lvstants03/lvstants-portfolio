"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ComingSoonProps {
  title?: string;
  description?: string;
  backUrl?: string;
}

export default function ComingSoon({ title, description, backUrl = "/" }: ComingSoonProps) {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const resolvedTitle = title ?? (isVi ? "Đang hoàn thiện." : "In progress.");
  const resolvedDesc =
    description ??
    (isVi
      ? "Chuyên mục này đang được xây dựng và sẽ sớm ra mắt với nội dung chuyên sâu."
      : "This space is currently being crafted and will launch soon.");
  const backLabel = isVi ? "Quay lại trang chủ" : "Back to Home";

  return (
    <div className="mx-auto max-w-6xl px-6 lg:px-8 py-20 md:py-28">
      <div className="relative surface-panel bg-surface-1/92 rounded-2xl px-8 py-16 sm:py-24 text-center max-w-3xl mx-auto space-y-6 overflow-hidden">
        {/* Architectural Corner Brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-accent/45" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t border-r border-accent/45" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b border-l border-accent/45" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b border-r border-accent/45" />

        {/* Eclipse Orbit Emblem SVG */}
        <div className="flex justify-center">
          <svg viewBox="0 0 120 120" className="w-24 h-24" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id="coming-soon-eclipse" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#E5B85C" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="54" fill="url(#coming-soon-eclipse)" />
            <circle cx="60" cy="60" r="44" stroke="rgba(229,184,92,0.35)" strokeWidth="1" strokeDasharray="3 5" />
            <ellipse
              cx="60"
              cy="60"
              rx="50"
              ry="18"
              transform="rotate(-22 60 60)"
              stroke="#E5B85C"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <circle cx="60" cy="60" r="24" fill="#0A0A0B" stroke="#E5B85C" strokeWidth="1.3" />
            <path d="M 60 36 A 24 24 0 0 1 60 84 A 15 24 0 0 0 60 36 Z" fill="#E5B85C" />
            <circle cx="101" cy="43" r="3" fill="#E5B85C" />
          </svg>
        </div>

        <div className="inline-flex items-center gap-3 text-xs font-sans font-medium text-ink-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.85)]" />
          <span className="uppercase tracking-[0.14em]">
            {isVi ? "Quỹ đạo Đang Thiết lập · Sắp ra mắt" : "Orbit In Preparation · Coming Soon"}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold text-ink-primary tracking-[-0.03em]">
          <span className="text-accent">{resolvedTitle}</span>
        </h1>

        <p className="text-sm sm:text-base text-ink-secondary max-w-md mx-auto leading-[1.7]">
          {resolvedDesc}
        </p>

        <div className="pt-4">
          <Link
            href={backUrl}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}