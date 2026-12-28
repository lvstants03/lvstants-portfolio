"use client";

import { useState, useEffect, useMemo, startTransition } from "react";
import dynamic from "next/dynamic";
import { Network, Table2, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGitHubProjects } from "@/hooks/useGitHubProjects";
import ProjectsTableView from "@/components/ProjectsTableView";
import { SectionHeader } from "@/components/ui/section-header";
import { TechChip } from "@/components/ui/chip";
import { enterpriseCaseStudies } from "@/data/case-studies";

const ProjectsGraphView = dynamic(() => import("@/components/ProjectsGraphView"), {
  ssr: false,
  loading: () => (
    <div className="surface-panel rounded-2xl h-[480px] lg:h-[600px] flex items-center justify-center text-xs font-mono text-ink-muted">
      Initializing 3D Celestial Universe...
    </div>
  ),
});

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

        {/* Layer 1: Flagship Mission Dossiers (Synced with CV) */}
        {(() => {
          const enterpriseMissions = enterpriseCaseStudies.filter((s) => s.scope !== "personal");
          const personalLabs = enterpriseCaseStudies.filter((s) => s.scope === "personal");

          return (
            <div className="mb-20 space-y-12">
              {/* Sector A — Enterprise Production Missions */}
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                    <span>
                      {isVi
                        ? "Phân khu A · Hệ thống Doanh nghiệp Thực chiến"
                        : "Sector A · Enterprise Production Missions"}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono text-accent tabular">
                    M-01 — M-0{enterpriseMissions.length}
                  </span>
                </div>

                <div className="relative surface-panel bg-surface-1/90 rounded-2xl px-6 sm:px-8 divide-y divide-white/[0.08]">
                  <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/40" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/40" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/40" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/40" />

                  {enterpriseMissions.map((study) => (
                    <article
                      key={study.id}
                      className="py-8 sm:py-9 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start group transition-colors duration-200"
                    >
                      {/* Mission Callsign & Domain */}
                      <div className="lg:col-span-3 space-y-2">
                        <div className="inline-flex items-center gap-2 text-xs font-mono text-accent tracking-[0.16em] tabular">
                          <span className="px-2 py-0.5 rounded bg-accent/[0.12] border border-accent/35">
                            M-{study.index}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-ink-secondary block pt-0.5">
                          {isVi ? study.domain.vi : study.domain.en}
                        </span>
                        {study.period && (
                          <span className="text-[11px] font-mono text-ink-muted tabular block">
                            {isVi ? study.period.vi : study.period.en}
                          </span>
                        )}
                      </div>

                      {/* Title, Architecture Summary & Stack */}
                      <div className="lg:col-span-6 space-y-3.5">
                        <h3 className="text-xl sm:text-2xl font-semibold text-ink-primary tracking-[-0.02em] group-hover:text-accent transition-colors">
                          {study.title}
                        </h3>
                        <p className="text-sm sm:text-[15px] text-ink-secondary leading-[1.7]">
                          {isVi ? study.summary.vi : study.summary.en}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {study.techStack.map((tech) => (
                            <TechChip key={tech} label={tech} />
                          ))}
                        </div>
                      </div>

                      {/* Impact Metric & Product Link */}
                      <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-4 lg:text-right h-full">
                        <div>
                          <div className="text-xl sm:text-2xl font-bold text-ink-primary tracking-tight tabular">
                            {study.metric.value}
                          </div>
                          <div className="text-xs font-mono text-ink-muted mt-0.5">
                            {isVi ? study.metric.label.vi : study.metric.label.en}
                          </div>
                        </div>

                        {study.liveUrl ? (
                          <a
                            href={study.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.12] bg-white/[0.03] hover:bg-accent hover:border-accent text-ink-primary hover:text-canvas text-xs font-mono font-medium transition-all duration-200"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-live group-hover:bg-current" />
                            <span>{isVi ? "Đường dẫn sản phẩm" : "Product Link"}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs font-mono text-ink-muted px-3 py-1.5 rounded-lg border border-white/[0.07]">
                            {isVi ? "Nội bộ Doanh nghiệp" : "Enterprise Internal"}
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              {/* Sector B — Personal Deep-Space Labs */}
              {personalLabs.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent/70" />
                      <span>
                        {isVi
                          ? "Phân khu B · Dự án Cá nhân & Nghiên cứu"
                          : "Sector B · Personal Deep-Space Labs"}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-accent tabular">
                      M-0{enterpriseMissions.length + 1} — M-0{enterpriseCaseStudies.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {personalLabs.map((study) => (
                      <article
                        key={study.id}
                        className="relative surface-panel bg-surface-1/90 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 group hover:border-accent/35 transition-colors duration-200"
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="px-2 py-0.5 rounded bg-accent/[0.12] border border-accent/35 text-xs font-mono text-accent tabular">
                              M-{study.index}
                            </span>
                            {study.period && (
                              <span className="text-[11px] font-mono text-ink-muted tabular">
                                {isVi ? study.period.vi : study.period.en}
                              </span>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted block">
                              {isVi ? study.domain.vi : study.domain.en}
                            </span>
                            <h3 className="text-xl font-semibold text-ink-primary tracking-[-0.02em] group-hover:text-accent transition-colors">
                              {study.title}
                            </h3>
                          </div>

                          <p className="text-sm text-ink-secondary leading-[1.7]">
                            {isVi ? study.summary.vi : study.summary.en}
                          </p>
                        </div>

                        <div className="space-y-4 pt-5 border-t border-white/[0.07]">
                          <div className="flex flex-wrap gap-1.5">
                            {study.techStack.map((tech) => (
                              <TechChip key={tech} label={tech} />
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-4 pt-1">
                            <div>
                              <div className="text-lg font-bold text-ink-primary tracking-tight tabular">
                                {study.metric.value}
                              </div>
                              <div className="text-[11px] font-mono text-ink-muted">
                                {isVi ? study.metric.label.vi : study.metric.label.en}
                              </div>
                            </div>

                            {study.liveUrl ? (
                              <a
                                href={study.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] hover:bg-accent hover:border-accent text-ink-primary hover:text-canvas text-xs font-mono font-medium transition-all duration-200"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-live group-hover:bg-current" />
                                <span>{isVi ? "Đường dẫn sản phẩm" : "Product Link"}</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span className="text-[11px] font-mono text-ink-muted px-2.5 py-1 rounded-md border border-white/[0.07]">
                                {isVi ? "Dự án Cá nhân" : "Personal Lab"}
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Layer 2: Open-Source Archive (GitHub Live Sync) */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="space-y-3">
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block">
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors duration-200 inline-flex items-center gap-2 cursor-pointer border ${
                        isActive
                          ? "bg-white/[0.1] border-white/[0.18] text-ink-primary font-medium"
                          : "bg-transparent border-white/[0.07] text-ink-muted hover:text-ink-primary hover:border-white/[0.14]"
                      }`}
                    >
                      <span>{label}</span>
                      <span className="text-[10px] text-ink-muted tabular">{count}</span>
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
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-colors flex items-center gap-1.5 cursor-pointer ${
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
                className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-colors flex items-center gap-1.5 cursor-pointer ${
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
              <ProjectsGraphView repos={filteredGithub} />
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