"use client";

import { useState, useEffect, useMemo, startTransition } from "react";
import dynamic from "next/dynamic";
import { Network, Table2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGitHubProjects } from "@/hooks/useGitHubProjects";
import ProjectsTableView from "@/components/ProjectsTableView";
import OrbitalProjectsDeck from "@/components/OrbitalProjectsDeck";
import { SectionHeader } from "@/components/ui/section-header";
import { enterpriseCaseStudies } from "@/data/case-studies";

const ProjectsGraphView = dynamic(() => import("@/components/ProjectsGraphView"), {
  ssr: false,
  loading: () => (
    <div className="surface-panel rounded-2xl h-[480px] lg:h-[600px] flex items-center justify-center text-xs font-sans text-ink-muted">
      Initializing 3D Celestial Universe...
    </div>
  ),
});

export default function ProjectSections() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"graph" | "table">("graph");
  const [focusRepoRequest, setFocusRepoRequest] = useState<{
    name: string;
    nonce: number;
  } | null>(null);

  const { repos, loading: githubLoading } = useGitHubProjects();
  const p = "projects.projects";

  const handleInspectRepoInSolarSystem = (repoName: string) => {
    setActiveFilter("ALL");
    setViewMode("graph");
    setFocusRepoRequest({ name: repoName, nonce: Date.now() });
    const el = document.getElementById("github-solar-system");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setViewMode("table");
    }

    const handleVoiceFilter = (e: Event) => {
      const ce = e as CustomEvent<{ target?: string }>;
      if (ce.detail?.target) {
        setActiveFilter(ce.detail.target.toLowerCase() === "all" ? "ALL" : ce.detail.target);
      }
    };
    window.addEventListener("portfolio:filter-projects", handleVoiceFilter);
    return () => window.removeEventListener("portfolio:filter-projects", handleVoiceFilter);
  }, []);

  const githubLanguages = useMemo(() => {
    const langs = Array.from(new Set(repos.map((r) => r.language).filter(Boolean)));
    return ["ALL", ...langs];
  }, [repos]);

  const filteredGithub = useMemo(() => {
    if (activeFilter === "ALL") return repos;
    return repos.filter((item) => item.language?.toLowerCase() === activeFilter.toLowerCase());
  }, [repos, activeFilter]);

  return (
    <div className="py-24 md:py-32 relative bg-transparent text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="03"
          phase="gibbous"
          badge={t(`${p}.badge`, { defaultValue: "SELECTED WORK & OPEN SOURCE" })}
          title={t(`${p}.title`, { defaultValue: "Featured" })}
          accent={t(`${p}.subtitle`, { defaultValue: "Projects" })}
          description={t(`${p}.description`, {
            defaultValue:
              "Các hệ thống doanh nghiệp vận hành thực tế cùng toàn bộ kho mã nguồn mở được đồng bộ trực tiếp từ GitHub.",
          })}
        />

        {/* Layer 1: 3D Orbital Projects Deck (5 Flagship Missions Synced with CV) */}
        <OrbitalProjectsDeck
          studies={enterpriseCaseStudies}
          isVi={isVi}
          onInspectRepo={handleInspectRepoInSolarSystem}
        />

        {/* Layer 2: Open-Source Archive (GitHub Live Sync) */}
        <div id="github-solar-system" className="scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="space-y-3">
              <span className="text-[11px] font-sans font-medium uppercase tracking-[0.16em] text-ink-muted block">
                {isVi ? "Kho Mã Nguồn Mở · Đồng bộ GitHub" : "Open-Source Archive · Live GitHub"}
              </span>

              {/* Minimalist Language Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {githubLanguages.map((filter) => {
                  const count =
                    filter !== "ALL"
                      ? repos.filter((r) => r.language?.toLowerCase() === filter.toLowerCase()).length
                      : repos.length;
                  const label =
                    filter === "ALL" ? t(`${p}.all_filter`, { defaultValue: "All" }) : filter;
                  const isActive = activeFilter.toUpperCase() === filter.toUpperCase();

                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => startTransition(() => setActiveFilter(filter))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-sans transition-colors duration-200 inline-flex items-center gap-2 cursor-pointer border ${
                        isActive
                          ? "bg-white/[0.1] border-white/[0.18] text-ink-primary font-medium"
                          : "bg-transparent border-white/[0.07] text-ink-muted hover:text-ink-primary hover:border-white/[0.14]"
                      }`}
                    >
                      <span>{label}</span>
                      <span className="text-[10px] font-mono text-ink-muted tabular">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* View Mode Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-surface-1 border border-white/[0.08] self-start md:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("graph")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-sans transition-colors flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "graph"
                    ? "bg-white/[0.1] text-ink-primary font-medium"
                    : "text-ink-muted hover:text-ink-primary"
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                <span>{t(`${p}.view_graph`, { defaultValue: "Graph" })}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-sans transition-colors flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white/[0.1] text-ink-primary font-medium"
                    : "text-ink-muted hover:text-ink-primary"
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>{t(`${p}.view_table`, { defaultValue: "Table" })}</span>
              </button>
            </div>
          </div>

          {/* Dynamic GitHub Repositories View */}
          {githubLoading ? (
            <div className="rounded-2xl border border-white/[0.08] bg-surface-1 p-6 space-y-4">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-12 rounded-lg bg-white/[0.03] animate-pulse"
                />
              ))}
            </div>
          ) : filteredGithub.length > 0 ? (
            viewMode === "graph" ? (
              <ProjectsGraphView
                repos={filteredGithub}
                focusRepoRequest={focusRepoRequest}
              />
            ) : (
              <ProjectsTableView repos={filteredGithub} />
            )
          ) : (
            <div className="text-center py-16 text-ink-muted text-sm border border-white/[0.08] rounded-2xl bg-surface-1">
              {t(`${p}.no_repos`, {
                defaultValue: "Không tìm thấy kho mã nguồn nào phù hợp với bộ lọc.",
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}