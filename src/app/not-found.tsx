"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";

  return (
    <div className="min-h-[84vh] bg-transparent text-ink-primary flex items-center justify-center px-6 pt-24 pb-16">
      <div className="relative surface-panel bg-surface-1/92 rounded-2xl max-w-xl w-full text-center px-8 py-14 sm:py-16 space-y-7 overflow-hidden">
        {/* Architectural Corner Brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-accent/45" />
        <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t border-r border-accent/45" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b border-l border-accent/45" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b border-r border-accent/45" />

        {/* New Moon Total Eclipse SVG */}
        <div className="flex justify-center">
          <svg viewBox="0 0 140 140" className="w-28 h-28" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id="notfound-corona" cx="50%" cy="50%" r="50%">
                <stop offset="48%" stopColor="#E5B85C" stopOpacity="0.45" />
                <stop offset="66%" stopColor="#E5B85C" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="70" cy="70" r="64" fill="url(#notfound-corona)" />
            <circle cx="70" cy="70" r="46" stroke="rgba(229,184,92,0.35)" strokeWidth="1" strokeDasharray="3 5" />
            <circle cx="70" cy="70" r="32" fill="#0A0A0B" stroke="#E5B85C" strokeWidth="1.6" />
            <circle cx="70" cy="70" r="35" stroke="rgba(247,223,164,0.45)" strokeWidth="0.9" />
            <text
              x="70"
              y="75"
              textAnchor="middle"
              fill="#E5B85C"
              fontSize="15"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              404
            </text>
          </svg>
        </div>

        <div className="inline-flex items-center gap-3 text-xs text-ink-muted">
          <span className="text-accent font-mono tabular">000° · NEW MOON</span>
          <span className="h-px w-6 bg-white/[0.14]" />
          <span className="font-sans font-medium uppercase tracking-[0.14em]">
            {isVi ? "Mất tín hiệu Quỹ đạo" : "Orbital Signal Lost"}
          </span>
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-[-0.025em]">
            {isVi ? "Không tìm thấy tọa độ này" : "Coordinates not found"}
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary leading-[1.7] max-w-md mx-auto">
            {isVi
              ? "Đường dẫn bạn tìm kiếm đã rời khỏi quỹ đạo, được đổi tên hoặc không còn tồn tại."
              : "The route you are looking for has drifted out of orbit, been renamed, or no longer exists."}
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isVi ? "Quay về Đài Quan Sát" : "Return to Observatory"}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}