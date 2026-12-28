"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const TRANSIT_STATIONS = [
  { id: "home", code: "00", labelVi: "Mặt Trăng", labelEn: "Lunar Core" },
  { id: "introduce", code: "01", labelVi: "Giới thiệu", labelEn: "About" },
  { id: "skills", code: "02", labelVi: "Kỹ năng", labelEn: "Skills" },
  { id: "projects", code: "03", labelVi: "Dự án", labelEn: "Projects" },
  { id: "experience", code: "04", labelVi: "Kinh nghiệm", labelEn: "Experience" },
  { id: "certificates", code: "05", labelVi: "Chứng chỉ", labelEn: "Certificates" },
];

function buildMiniMoonPath(f: number): string {
  const cx = 12;
  const cy = 12;
  const r = 8.5;
  const clamped = ((f % 1) + 1) % 1;
  if (clamped < 0.02 || clamped > 0.98) return "";
  if (Math.abs(clamped - 0.5) < 0.02) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  }
  const rx = Math.max(0.3, Math.abs(Math.cos(clamped * Math.PI * 2)) * r);
  if (clamped < 0.5) {
    const sweep = clamped < 0.25 ? 0 : 1;
    return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z`;
  }
  const sweep = clamped < 0.75 ? 0 : 1;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z`;
}

/**
 * Fixed desktop-only Lunar Scroll Transit Rail along the right edge.
 * Continuously morphs a miniature SVG Moon through 0° -> 360° as the visitor scrolls.
 */
export default function LunarTransitRail() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";

  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("home");

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const p = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      setProgress(p);

      // Determine active section based on scroll position
      const markerY = window.scrollY + window.innerHeight * 0.35;
      let current = "home";
      for (const station of TRANSIT_STATIONS) {
        const el = document.getElementById(station.id);
        if (el && el.offsetTop <= markerY) {
          current = station.id;
        }
      }
      setActiveId(current);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 84;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  };

  const angleDeg = Math.round(progress * 360);
  const litPath = buildMiniMoonPath(progress);

  return (
    <aside
      aria-label={isVi ? "Trục hành trình Mặt Trăng" : "Lunar scroll transit rail"}
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3 py-3 px-2 rounded-full bg-surface-1/85 border border-white/[0.08]"
    >
      {/* Dynamic Scroll-Linked Mini Moon Phase Disk */}
      <div className="flex flex-col items-center gap-1 pb-2 border-b border-white/[0.08]">
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#0A0A0B" stroke="rgba(229,184,92,0.55)" strokeWidth="1.1" />
          {litPath && <path d={litPath} fill="#E5B85C" />}
        </svg>
        <span className="text-[9px] font-mono text-accent tabular">
          {String(angleDeg).padStart(3, "0")}°
        </span>
      </div>

      {/* 6 Orbital Section Nodes */}
      <nav className="flex flex-col items-center gap-2.5 py-1">
        {TRANSIT_STATIONS.map((station) => {
          const isActive = activeId === station.id;
          const label = isVi ? station.labelVi : station.labelEn;
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => scrollToSection(station.id)}
              title={`${station.code} · ${label}`}
              aria-label={`${station.code} ${label}`}
              className="group relative flex items-center justify-center w-5 h-5 cursor-pointer"
            >
              <span
                className={`rounded-full transition-all duration-200 ${
                  isActive
                    ? "w-2.5 h-2.5 bg-accent shadow-[0_0_10px_rgba(229,184,92,0.9)]"
                    : "w-1.5 h-1.5 bg-white/25 group-hover:bg-accent/70 group-hover:scale-125"
                }`}
              />
              {/* Hover Tooltip on Left */}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute right-7 px-2.5 py-1 rounded-md bg-canvas border border-white/[0.12] text-[10px] font-mono text-ink-primary whitespace-nowrap shadow-lg">
                <span className="text-accent mr-1.5">{station.code}</span>
                <span>{label}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
