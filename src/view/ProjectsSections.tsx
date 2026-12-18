"use client";

import { useState, useEffect, useMemo, startTransition } from "react";
import { 
  Network,
  Table2,
  Anchor,
  ShieldCheck
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGitHubProjects } from "@/hooks/useGitHubProjects";
import ProjectsGraphView from "@/components/ProjectsGraphView";
import ProjectsTableView from "@/components/ProjectsTableView";
import { SectionHeader } from "@/components/ui/section-header";

export default function ProjectSections() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"graph" | "table">("graph");

  const { repos, loading: githubLoading } = useGitHubProjects();
  const p = "projects.projects";

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setViewMode("table");
    }

    const handleVoiceFilter = (e: Event) => {
      const ce = e as CustomEvent<{ target?: string }>;
      if (ce.detail?.target) {
        if (ce.detail.target.toLowerCase() === "all") {
          setActiveFilter("ALL");
        } else {
          setActiveFilter(ce.detail.target);
        }
      }
    };
    window.addEventListener("portfolio:filter-projects", handleVoiceFilter);
    return () => window.removeEventListener("portfolio:filter-projects", handleVoiceFilter);
  }, []);

  // Compute available languages for filtering
  const githubLanguages = useMemo(() => {
    const langs = Array.from(new Set(repos.map(r => r.language).filter(Boolean)));
    return ["ALL", ...langs];
  }, [repos]);

  // Filtered repositories based on selected language
  const filteredGithub = useMemo(() => {
    if (activeFilter === "ALL") return repos;
    return repos.filter(item => item.language?.toLowerCase() === activeFilter.toLowerCase());
  }, [repos, activeFilter]);

  return (
    <div className="py-16 md:py-28 relative overflow-hidden bg-[#09090b] text-white">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6 relative z-10">
        
        {/* Section Header */}
        <SectionHeader
          index="03"
          badge={t(`${p}.badge`, { defaultValue: "FEATURED PROJECTS" })}
          title={t(`${p}.title`, { defaultValue: "Featured" })}
          accent={t(`${p}.subtitle`, { defaultValue: "Projects" })}
          description={t(`${p}.description`, { defaultValue: "Toàn bộ mã nguồn mở và hệ thống phần mềm được đồng bộ hóa trực tiếp thời gian thực từ GitHub." })}
          className="mb-8"
        />

        {/* Enterprise Case Studies Highlight */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-yellow-500/35 transition-colors">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-yellow-400">
                <Anchor className="w-3.5 h-3.5" />
                <span>GTOS · MY THUY PORT (MTIP)</span>
              </span>
              <div className="flex items-center gap-2">
                <a
                  href="https://gtos-mtip.hethongdulieu.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
                >
                  Live Prod ↗
                </a>
                <span className="text-xs font-mono text-zinc-400 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                  1,200m+ Berth
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mb-3">
              {isVi
                ? "Hệ thống điều hành cảng biển Production: điều độ cầu bến 2D (BA Map) & đa cẩu, luồng hợp đồng - tính cước đa tầng OPS/PTC, vòng đời hóa đơn điện tử BKAV (CmdType 303), Idempotency và vận hành cổng."
                : "Production Terminal Operating System: 2D Berth Allocation Map & multi-crane tracking, OPS/PTC multi-tier tariff billing, BKAV e-Invoice lifecycle (CmdType 303), Idempotency, and gate operations."}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["Node.js", "Express.js", "MSSQL", "Knex.js", "Redis", "BKAV e-Invoice"].map((tech) => (
                <span key={tech} className="px-2 py-0.5 text-xs font-mono bg-zinc-950 text-zinc-300 border border-zinc-800 rounded">
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-yellow-500/35 transition-colors">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-yellow-400">
                <Anchor className="w-3.5 h-3.5" />
                <span>GTOS · GEMADEPT DUNG QUAT</span>
              </span>
              <a
                href="https://gtos-dungquat.cehcloud.net/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
              >
                Live Prod ↗
              </a>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mb-3">
              {isVi
                ? "Tái kiến trúc Hybrid Next.js 15 SSR (Layered Architecture) + Custom Server: tích hợp IoT đầu cân VT-200 (Web Serial) & 3-camera live view, BA Map 2D, Block Design, Gate Tracking, Đặt lệnh & BKAV."
                : "Hybrid Next.js 15 SSR (Layered Architecture) + Custom Server rebuild: Web Serial VT-200 weighbridge IoT & 3-camera live view, 2D BA Map, Block Design, Gate Tracking, Booking & BKAV."}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["Next.js 15", "TypeScript", "TanStack Query", "Web Serial", "Node.js", "PostgreSQL"].map((tech) => (
                <span key={tech} className="px-2 py-0.5 text-xs font-mono bg-zinc-950 text-zinc-300 border border-zinc-800 rounded">
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-yellow-500/35 transition-colors">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-yellow-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>SMARTGATE · BIDV BANKING</span>
              </span>
              <span className="text-xs font-mono text-zinc-400 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                OCR &amp; FinTech
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mb-3">
              {isVi
                ? "Tự động hóa kiểm soát container cổng cảng Hải Phòng với camera OCR tốc độ cao và phát triển Dashboard giao dịch bảo mật cho BIDV."
                : "Automated container gate control at Hai Phong Port with high-speed OCR cameras and secure transaction dashboards for BIDV."}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["Next.js", "TypeScript", "Node.js", "PostgreSQL", "Docker"].map((tech) => (
                <span key={tech} className="px-2 py-0.5 text-xs font-mono bg-zinc-950 text-zinc-300 border border-zinc-800 rounded">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mb-10">
          {/* Controls: Language Filter Pills & View Mode Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-8">
            <div className="flex flex-wrap items-center gap-2">
              {githubLanguages.map((filter) => {
                const count = filter !== "ALL"
                  ? repos.filter(r => r.language?.toLowerCase() === filter.toLowerCase()).length
                  : repos.length;

                const label = filter === "ALL" 
                  ? t(`${p}.all_filter`, { defaultValue: "All" })
                  : filter;

                return (
                  <button
                    key={filter}
                    onClick={() => startTransition(() => setActiveFilter(filter))}
                    className={`px-4 py-1.5 rounded-xl text-xs font-mono font-semibold uppercase tracking-wider transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                      activeFilter.toUpperCase() === filter.toUpperCase()
                        ? "bg-yellow-400 text-zinc-950 shadow-md font-bold"
                        : "bg-zinc-900/80 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-800"
                    }`}
                  >
                    <span>{label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${
                      activeFilter.toUpperCase() === filter.toUpperCase()
                        ? "bg-black/20 text-black font-bold"
                        : "bg-black/50 text-zinc-500"
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* View Mode Switcher: Graph vs DataTable */}
            <div className="inline-flex items-center p-1 rounded-xl bg-zinc-900/90 border border-zinc-800 self-start md:self-auto shrink-0 shadow-inner">
              <button
                type="button"
                onClick={() => setViewMode("graph")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "graph"
                    ? "bg-yellow-400 text-zinc-950 font-bold shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>{t(`${p}.view_graph`, { defaultValue: "Đồ thị mạng" })}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "table"
                    ? "bg-yellow-400 text-zinc-950 font-bold shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>{t(`${p}.view_table`, { defaultValue: "Bảng dữ liệu" })}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Projects Content */}
        <div>
          {githubLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-44 rounded-2xl bg-zinc-900/40 border border-zinc-800 animate-pulse p-5 space-y-3">
                  <div className="h-4 w-1/2 bg-zinc-800 rounded" />
                  <div className="h-3 w-full bg-zinc-800/70 rounded" />
                  <div className="h-3 w-3/4 bg-zinc-800/70 rounded" />
                </div>
              ))}
            </div>
          ) : filteredGithub.length > 0 ? (
            viewMode === "graph" ? (
              <ProjectsGraphView repos={filteredGithub} />
            ) : (
              <ProjectsTableView repos={filteredGithub} />
            )
          ) : (
            <div className="text-center py-16 text-zinc-500 text-sm">
              {t(`${p}.no_repos`, { defaultValue: "Không tìm thấy kho mã nguồn nào phù hợp với bộ lọc." })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}