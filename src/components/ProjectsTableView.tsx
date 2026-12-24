"use client";

import { useState, useMemo } from "react";
import {
  Search,
  ExternalLink,
  Github,
  Star,
  GitFork,
  ArrowUpDown,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { GitHubRepo } from "@/app/api/github/route";

interface ProjectsTableViewProps {
  repos: GitHubRepo[];
}

type SortField = "name" | "stars" | "updatedAt";
type SortOrder = "asc" | "desc";

const getLanguageDotClass = (lang?: string) => {
  switch (lang?.toLowerCase()) {
    case "typescript":
      return "bg-sky-400";
    case "javascript":
      return "bg-accent";
    case "python":
      return "bg-emerald-400";
    case "c++":
    case "c#":
      return "bg-indigo-400";
    case "go":
      return "bg-cyan-400";
    case "rust":
      return "bg-orange-400";
    default:
      return "bg-ink-muted";
  }
};

export default function ProjectsTableView({ repos }: ProjectsTableViewProps) {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const p = "projects.projects";

  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>("stars");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const filteredAndSortedRepos = useMemo(() => {
    const result = (repos || []).filter((repo) => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        repo.name?.toLowerCase().includes(term) ||
        repo.description?.toLowerCase().includes(term) ||
        repo.language?.toLowerCase().includes(term) ||
        repo.topics?.some((topic) => topic.toLowerCase().includes(term))
      );
    });

    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === "stars") {
        comparison = (a.stars || 0) - (b.stars || 0);
      } else if (sortField === "updatedAt") {
        comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  }, [repos, searchTerm, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Minimalist Search & Count Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t(`${p}.table_search_placeholder`, {
              defaultValue: "Tìm kiếm dự án, công nghệ, mô tả...",
            })}
            className="w-full pl-10 pr-9 h-10 bg-surface-1 border border-white/[0.08] hover:border-white/[0.16] focus:border-accent/60 rounded-xl text-sm text-ink-primary placeholder:text-ink-muted outline-none transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="text-xs font-mono text-ink-muted tabular">
          {t(`${p}.showing_results`, {
            count: filteredAndSortedRepos.length,
            defaultValue: `${filteredAndSortedRepos.length} repositories`,
          })}
        </div>
      </div>

      {/* Swiss Ledger DataTable */}
      <div className="surface-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto max-h-[560px] overflow-y-auto custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead className="sticky top-0 z-10 bg-surface-1/95 backdrop-blur-md border-b border-white/[0.08]">
              <tr className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
                <th className="py-3.5 px-5 w-[28%] font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1.5 hover:text-ink-primary transition-colors cursor-pointer"
                  >
                    <span>{t(`${p}.col_project`, { defaultValue: "Repository" })}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3 w-[14%] font-medium">
                  {t(`${p}.col_language`, { defaultValue: "Language" })}
                </th>
                <th className="py-3.5 px-4 w-[32%] font-medium">
                  {t(`${p}.col_description`, { defaultValue: "Description" })}
                </th>
                <th className="py-3.5 px-3 w-[10%] font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("stars")}
                    className="inline-flex items-center gap-1.5 hover:text-ink-primary transition-colors cursor-pointer"
                  >
                    <span>{t(`${p}.col_stats`, { defaultValue: "Stats" })}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3 w-[10%] font-medium">
                  <button
                    type="button"
                    onClick={() => toggleSort("updatedAt")}
                    className="inline-flex items-center gap-1.5 hover:text-ink-primary transition-colors cursor-pointer"
                  >
                    <span>{t(`${p}.col_updated`, { defaultValue: "Updated" })}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-5 w-[10%] text-right font-medium">
                  {t(`${p}.col_actions`, { defaultValue: "Links" })}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filteredAndSortedRepos.length > 0 ? (
                filteredAndSortedRepos.map((repo) => (
                  <tr
                    key={repo.id}
                    className="hover:bg-white/[0.025] transition-colors group"
                  >
                    <td className="py-4 px-5">
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-ink-primary group-hover:text-accent transition-colors block truncate"
                        title={repo.name}
                      >
                        {repo.name}
                      </a>
                      {repo.topics && repo.topics.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {repo.topics.slice(0, 2).map((topic, tIdx) => (
                            <span
                              key={tIdx}
                              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-ink-muted"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-3">
                      {repo.language ? (
                        <span className="inline-flex items-center gap-2 text-xs font-mono text-ink-secondary">
                          <span
                            className={`w-2 h-2 rounded-full ${getLanguageDotClass(repo.language)}`}
                          />
                          <span>{repo.language}</span>
                        </span>
                      ) : (
                        <span className="text-ink-muted text-xs">—</span>
                      )}
                    </td>

                    <td className="py-4 px-4">
                      <p
                        className="text-ink-secondary text-xs sm:text-[13px] line-clamp-2 leading-relaxed"
                        title={repo.description || ""}
                      >
                        {repo.description?.trim()
                          ? repo.description
                          : isVi
                          ? "Dự án mã nguồn mở phát triển bởi lvstants03."
                          : "Open-source project developed by lvstants03."}
                      </p>
                    </td>

                    <td className="py-4 px-3 font-mono text-xs tabular">
                      <div className="flex items-center gap-3 text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-accent" />
                          <span>{repo.stars || 0}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-ink-muted">
                          <GitFork className="w-3.5 h-3.5" />
                          <span>{repo.forks || 0}</span>
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-3 font-mono text-xs text-ink-muted tabular whitespace-nowrap">
                      {new Date(repo.updatedAt).toLocaleDateString(isVi ? "vi-VN" : "en-US")}
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {repo.homepage && repo.homepage.startsWith("http") && (
                          <a
                            href={repo.homepage}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-accent hover:border-accent text-ink-secondary hover:text-canvas transition-colors"
                            title={t(`${p}.live_demo`, { defaultValue: "Live Demo" })}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:border-white/[0.2] text-ink-secondary hover:text-ink-primary transition-colors"
                          title={t(`${p}.view_repo`, { defaultValue: "Source" })}
                        >
                          <Github className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-ink-muted text-sm">
                    {t(`${p}.no_repos`, {
                      defaultValue: "Không tìm thấy kho mã nguồn nào phù hợp với bộ lọc.",
                    })}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
