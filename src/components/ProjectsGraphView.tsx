"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitFork,
  Star,
  ExternalLink,
  Github,
  Code2,
  Info,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Calendar,
  Layers,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { GitHubRepo } from "@/app/api/github/route";

interface ProjectsGraphViewProps {
  repos: GitHubRepo[];
}

interface NodePosition {
  id: string;
  name: string;
  type: "root" | "category" | "project";
  x: number;
  y: number;
  category?: string;
  count?: number;
  repo?: GitHubRepo;
}

interface Edge {
  id: string;
  from: NodePosition;
  to: NodePosition;
  category?: string;
}

const LANG_COLORS: Record<string, { stroke: string; fill: string; badge: string }> = {
  TypeScript: {
    stroke: "#38bdf8",
    fill: "rgba(56, 189, 248, 0.16)",
    badge: "text-sky-400 bg-sky-500/10 border-sky-500/30",
  },
  Python: {
    stroke: "#34d399",
    fill: "rgba(52, 211, 153, 0.16)",
    badge: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  },
  JavaScript: {
    stroke: "#facc15",
    fill: "rgba(250, 204, 21, 0.16)",
    badge: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  },
};

function getLangPalette(lang?: string) {
  if (lang && LANG_COLORS[lang]) return LANG_COLORS[lang];
  return {
    stroke: "#a78bfa",
    fill: "rgba(167, 139, 250, 0.16)",
    badge: "text-violet-400 bg-violet-500/10 border-violet-500/30",
  };
}

export default function ProjectsGraphView({ repos }: ProjectsGraphViewProps) {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const p = "projects.projects";

  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showCtrlHint, setShowCtrlHint] = useState(false);
  const hintTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const validRepos = useMemo(() => {
    return (repos || []).map((repo) => ({
      ...repo,
      description: repo.description?.trim()
        ? repo.description
        : isVi
          ? "Dự án mã nguồn mở phát triển bởi lvstants03."
          : "Open-source project developed by lvstants03.",
      language: repo.language || "Other",
      homepage: repo.homepage && repo.homepage.startsWith("http") ? repo.homepage : undefined,
    }));
  }, [repos, isVi]);

  // Keep selectedRepo synced when filter changes
  useEffect(() => {
    if (validRepos.length === 0) {
      setSelectedRepo(null);
      return;
    }
    if (!selectedRepo || !validRepos.some((r) => r.id === selectedRepo.id)) {
      setSelectedRepo(validRepos[0]);
    }
  }, [validRepos, selectedRepo]);

  // Compute orbital graph coordinates safely inside 920x720 viewBox
  const { nodes, edges } = useMemo(() => {
    const centerX = 460;
    const centerY = 360;

    const computedNodes: NodePosition[] = [];
    const computedEdges: Edge[] = [];

    const rootNode: NodePosition = {
      id: "root",
      name: "LVSTANTS",
      type: "root",
      x: centerX,
      y: centerY,
    };
    computedNodes.push(rootNode);

    const categoryMap: Record<string, GitHubRepo[]> = {};
    validRepos.forEach((repo) => {
      const cat = repo.language;
      if (!categoryMap[cat]) categoryMap[cat] = [];
      categoryMap[cat].push(repo);
    });

    const categories = Object.keys(categoryMap);
    const categoryRadius = 140;

    categories.forEach((cat, catIdx) => {
      const catAngle = (catIdx / Math.max(1, categories.length)) * 2 * Math.PI - Math.PI / 2;
      const catX = centerX + categoryRadius * Math.cos(catAngle);
      const catY = centerY + categoryRadius * Math.sin(catAngle);

      const childRepos = categoryMap[cat];
      const catNode: NodePosition = {
        id: `cat-${cat}`,
        name: cat,
        type: "category",
        x: catX,
        y: catY,
        category: cat,
        count: childRepos.length,
      };
      computedNodes.push(catNode);

      computedEdges.push({
        id: `edge-root-${cat}`,
        from: rootNode,
        to: catNode,
        category: cat,
      });

      const sectorSpan = (2 * Math.PI) / Math.max(1, categories.length);
      const maxSpread = Math.min(sectorSpan * 0.82, Math.max(0.45, 0.36 * childRepos.length));

      childRepos.forEach((repo, childIdx) => {
        const offset =
          childRepos.length === 1
            ? 0
            : (childIdx - (childRepos.length - 1) / 2) * (maxSpread / (childRepos.length - 1));
        const projectAngle = catAngle + offset;

        const leafRadius = childIdx % 2 === 0 ? 235 : 292;
        const projX = centerX + leafRadius * Math.cos(projectAngle);
        const projY = centerY + leafRadius * Math.sin(projectAngle);

        const projNode: NodePosition = {
          id: `proj-${repo.id}`,
          name: repo.name,
          type: "project",
          category: cat,
          repo,
          x: projX,
          y: projY,
        };
        computedNodes.push(projNode);

        computedEdges.push({
          id: `edge-${cat}-${repo.id}`,
          from: catNode,
          to: projNode,
          category: cat,
        });
      });
    });

    return { nodes: computedNodes, edges: computedEdges };
  }, [validRepos]);

  // Wheel zoom with Ctrl/Cmd
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const zoomStep = -e.deltaY > 0 ? 0.08 : -0.08;
        setZoom((prev) => Math.min(2.2, Math.max(0.55, Number((prev + zoomStep).toFixed(2)))));
      } else {
        setShowCtrlHint(true);
        if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
        hintTimeoutRef.current = setTimeout(() => setShowCtrlHint(false), 1500);
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
      if (hintTimeoutRef.current) clearTimeout(hintTimeoutRef.current);
    };
  }, []);

  const handleZoomIn = () => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))));
  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const tag = (e.target as HTMLElement).tagName.toLowerCase();
    if (tag === "circle" || tag === "button" || tag === "text" || tag === "rect") return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    },
    [isDragging, dragStart]
  );

  const handleMouseUp = () => setIsDragging(false);

  const activeCategory = useMemo(() => {
    if (hoveredNodeId) {
      const hoveredNode = nodes.find((n) => n.id === hoveredNodeId);
      if (hoveredNode?.category) return hoveredNode.category;
    }
    return selectedRepo?.language || null;
  }, [hoveredNodeId, nodes, selectedRepo]);

  const activePalette = getLangPalette(selectedRepo?.language);

  return (
    <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 shadow-2xl overflow-hidden backdrop-blur-xl select-none flex flex-col lg:flex-row">
      {/* Left: Interactive Orbital Graph Canvas */}
      <div
        ref={containerRef}
        tabIndex={0}
        className="relative flex-1 min-h-[460px] lg:h-[600px] focus:outline-none overflow-hidden"
      >
        {/* Subtle Radial Glow & Dot Grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(250, 204, 21, 0.06) 0%, rgba(9, 9, 11, 0) 62%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.14] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(#52525b 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Top Bar: Hint + Zoom Controls */}
        <div className="hidden sm:flex absolute top-4 left-4 z-20 items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-300 backdrop-blur-md">
          <Info className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
          <span>{t(`${p}.graph_hint`, { defaultValue: "Nhấp vào Node để xem chi tiết" })}</span>
        </div>

        <AnimatePresence>
          {showCtrlHint && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-xl bg-zinc-900/95 border border-yellow-500/40 text-yellow-300 text-xs font-medium shadow-xl backdrop-blur-md pointer-events-none flex items-center gap-2"
            >
              <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-white">
                Ctrl
              </span>
              <span>+</span>
              <span>{isVi ? "Cuộn chuột để thu phóng" : "Scroll to zoom"}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute top-4 right-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-zinc-900/90 border border-zinc-800 shadow-md backdrop-blur-md">
          <button
            onClick={handleZoomOut}
            title={t(`${p}.zoom_out`, { defaultValue: "Thu nhỏ" })}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono text-zinc-300 px-1.5 font-semibold min-w-[46px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            title={t(`${p}.zoom_in`, { defaultValue: "Phóng to" })}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-zinc-800 mx-0.5" />
          <button
            onClick={handleResetZoom}
            title={t(`${p}.reset_zoom`, { defaultValue: "Đặt lại" })}
            aria-label="Reset zoom"
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* SVG Canvas */}
        <div
          className={`w-full h-full flex items-center justify-center ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <svg viewBox="0 0 920 720" className="w-full h-full max-h-[580px]">
            <defs>
              <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g
              transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
              style={{
                transformOrigin: "460px 360px",
                transition: isDragging ? "none" : "transform 0.15s ease-out",
              }}
            >
              {/* Orbital Guide Rings */}
              <circle
                cx={460}
                cy={360}
                r={140}
                fill="none"
                stroke="#27272a"
                strokeWidth={1}
                strokeDasharray="4 6"
              />
              <circle
                cx={460}
                cy={360}
                r={264}
                fill="none"
                stroke="#18181b"
                strokeWidth={1.2}
                strokeDasharray="2 8"
              />

              {/* Edges */}
              <g>
                {edges.map((edge) => {
                  const isSelectedProject = selectedRepo && edge.to.repo?.id === selectedRepo.id;
                  const isHoveredProject = hoveredNodeId === edge.to.id;
                  const isRootToActiveCat =
                    edge.from.type === "root" &&
                    activeCategory &&
                    edge.category === activeCategory;
                  const isHighlighted = isSelectedProject || isHoveredProject || isRootToActiveCat;
                  const palette = getLangPalette(edge.category);

                  const dx = edge.to.x - edge.from.x;
                  const dy = edge.to.y - edge.from.y;
                  const cx1 = edge.from.x + dx * 0.42;
                  const cy1 = edge.from.y + dy * 0.12;
                  const cx2 = edge.from.x + dx * 0.58;
                  const cy2 = edge.to.y - dy * 0.12;
                  const pathD = `M ${edge.from.x} ${edge.from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${edge.to.x} ${edge.to.y}`;

                  return (
                    <g key={edge.id}>
                      {isHighlighted && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={palette.stroke}
                          strokeWidth={3.5}
                          strokeOpacity={0.35}
                          filter="url(#nodeGlow)"
                        />
                      )}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isHighlighted ? palette.stroke : "#3f3f46"}
                        strokeWidth={isHighlighted ? 2 : 1.1}
                        strokeOpacity={isHighlighted ? 0.95 : activeCategory ? 0.22 : 0.45}
                        strokeDasharray={isHighlighted ? "none" : "4 4"}
                        className="transition-all duration-300"
                      />
                    </g>
                  );
                })}
              </g>

              {/* Nodes */}
              <g>
                {nodes.map((node) => {
                  const isRoot = node.type === "root";
                  const isCategory = node.type === "category";
                  const isProject = node.type === "project";
                  const isSelected = isProject && selectedRepo?.id === node.repo?.id;
                  const isHovered = hoveredNodeId === node.id;
                  const palette = getLangPalette(node.category);

                  const dimmed =
                    !isRoot &&
                    activeCategory &&
                    node.category !== activeCategory &&
                    !isHovered;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className={isProject ? "cursor-pointer" : "cursor-default"}
                      style={{ opacity: dimmed ? 0.35 : 1, transition: "opacity 0.25s ease" }}
                      onClick={() => {
                        if (isProject && node.repo) setSelectedRepo(node.repo);
                      }}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                    >
                      {/* Root Node */}
                      {isRoot && (
                        <g filter="url(#nodeGlow)">
                          <circle r={38} fill="#09090b" stroke="#facc15" strokeWidth={2} />
                          <circle r={30} fill="#facc15" fillOpacity={0.1} />
                          <text
                            textAnchor="middle"
                            dy="-1"
                            fill="#facc15"
                            fontSize="10"
                            fontWeight="800"
                            letterSpacing="1.2"
                          >
                            LVSTANTS
                          </text>
                          <text
                            textAnchor="middle"
                            dy="12"
                            fill="#a1a1aa"
                            fontSize="8.5"
                            fontWeight="600"
                          >
                            {validRepos.length} REPOS
                          </text>
                        </g>
                      )}

                      {/* Category Node */}
                      {isCategory && (
                        <g>
                          <circle
                            r={21}
                            fill="#111114"
                            stroke={palette.stroke}
                            strokeWidth={1.8}
                          />
                          <circle r={8} fill={palette.stroke} fillOpacity={0.85} />
                          {(() => {
                            const label = `${node.name} · ${node.count ?? 0}`;
                            const w = Math.max(76, label.length * 7.2 + 16);
                            return (
                              <g>
                                <rect
                                  x={-w / 2}
                                  y={25}
                                  width={w}
                                  height={20}
                                  rx={10}
                                  fill="#09090b"
                                  fillOpacity={0.92}
                                  stroke={palette.stroke}
                                  strokeOpacity={0.5}
                                  strokeWidth={1}
                                />
                                <text
                                  textAnchor="middle"
                                  dy={38.5}
                                  fill="#f4f4f5"
                                  fontSize="10.5"
                                  fontWeight="700"
                                >
                                  {label}
                                </text>
                              </g>
                            );
                          })()}
                        </g>
                      )}

                      {/* Project Leaf Node */}
                      {isProject && (
                        <g
                          style={{
                            transform: isSelected || isHovered ? "scale(1.14)" : "scale(1)",
                            transition: "transform 0.2s ease",
                          }}
                        >
                          {isSelected && (
                            <circle
                              r={22}
                              fill="none"
                              stroke={palette.stroke}
                              strokeWidth={1.8}
                              strokeDasharray="4 3"
                              className="animate-spin"
                              style={{ transformOrigin: "0 0", animationDuration: "10s" }}
                            />
                          )}
                          <circle
                            r={14}
                            fill={isSelected ? palette.stroke : "#18181b"}
                            stroke={isSelected || isHovered ? palette.stroke : "#3f3f46"}
                            strokeWidth={isSelected ? 2 : 1.5}
                            filter={isSelected ? "url(#nodeGlow)" : undefined}
                          />
                          <circle r={4.5} fill={isSelected ? "#09090b" : palette.stroke} />

                          {(() => {
                            const displayName =
                              node.name.length > 18 ? `${node.name.slice(0, 16)}…` : node.name;
                            const pillW = Math.max(66, displayName.length * 6.8 + 18);
                            return (
                              <g>
                                <rect
                                  x={-pillW / 2}
                                  y={20}
                                  width={pillW}
                                  height={20}
                                  rx={10}
                                  fill={isSelected ? "#18181b" : "#09090b"}
                                  fillOpacity={0.95}
                                  stroke={isSelected ? palette.stroke : isHovered ? "#71717a" : "#27272a"}
                                  strokeWidth={isSelected ? 1.4 : 1}
                                />
                                <text
                                  textAnchor="middle"
                                  dy={33.5}
                                  fill={isSelected ? "#ffffff" : isHovered ? "#ffffff" : "#d4d4d8"}
                                  fontSize="10.5"
                                  fontWeight={isSelected ? "700" : "500"}
                                  className="pointer-events-none"
                                >
                                  {displayName}
                                </text>
                              </g>
                            );
                          })()}
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* Right: Dedicated Non-Overlapping Inspector Panel */}
      <div className="w-full lg:w-[340px] xl:w-[370px] border-t lg:border-t-0 lg:border-l border-zinc-800/80 bg-zinc-900/40 p-6 flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {selectedRepo ? (
            <motion.div
              key={selectedRepo.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {/* Header */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400">
                    <Layers className="w-3.5 h-3.5 text-yellow-400" />
                    <span>{isVi ? "CHI TIẾT NODE" : "NODE INSPECTOR"}</span>
                  </span>
                  <span className={`px-2.5 py-0.5 text-xs font-mono font-semibold rounded-full border ${activePalette.badge}`}>
                    {selectedRepo.language}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-yellow-400 shrink-0">
                    <Code2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-lg font-bold text-white tracking-tight break-words leading-snug">
                      {selectedRepo.name}
                    </h4>
                    <p className="text-xs font-mono text-zinc-500 truncate mt-0.5">
                      {selectedRepo.fullName}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm text-zinc-300 leading-relaxed border-l-2 border-yellow-500/40 pl-3">
                {selectedRepo.description}
              </p>

              {/* Topics */}
              {selectedRepo.topics && selectedRepo.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedRepo.topics.slice(0, 6).map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-300"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800/80">
                  <div className="flex items-center gap-1 text-yellow-400 font-bold text-sm">
                    <Star className="w-3.5 h-3.5 fill-yellow-400" />
                    <span>{selectedRepo.stars}</span>
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">Stars</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800/80">
                  <div className="flex items-center gap-1 text-zinc-200 font-bold text-sm">
                    <GitFork className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{selectedRepo.forks}</span>
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">Forks</div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800/80">
                  <div className="flex items-center gap-1 text-zinc-200 font-bold text-xs">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">
                      {new Date(selectedRepo.updatedAt).toLocaleDateString(isVi ? "vi-VN" : "en-US", {
                        month: "short",
                        year: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">{isVi ? "Cập nhật" : "Updated"}</div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2.5 pt-2">
                {selectedRepo.homepage && (
                  <a
                    href={selectedRepo.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-yellow-500/15 transition-colors"
                  >
                    <span>{t(`${p}.live_demo`, { defaultValue: "Xem Demo" })}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <a
                  href={selectedRepo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>{t(`${p}.view_repo`, { defaultValue: "Mã nguồn" })}</span>
                </a>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-zinc-500">
              {isVi ? "Chọn một node dự án trên đồ thị" : "Select a project node on the graph"}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
