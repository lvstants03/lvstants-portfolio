"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitFork,
  Star,
  ExternalLink,
  Github,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Calendar,
  Layers,
  Pause,
  Play,
  Orbit,
  Compass,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { GitHubRepo } from "@/app/api/github/route";
import {
  computeEllipsePosition,
  computeInertialAxialQuaternion,
  computeOrbitPlaneQuaternion,
  computeSolarSystemLayout,
  computeSunlitFlyToPose,
  createSeededRandom,
  disposeThreeSceneResources,
  layoutProjectedLabels,
  type LabelCandidate,
  type MoonArchetypeId,
  type OccluderSphere,
  type PlanetOrbitLayout,
  type Rect2D,
} from "@/utils/solar-system-kinematics";
import {
  applyNightLightsShader,
  createAtmosphereMaterial,
  createPlanetaryRingMaterial,
  createStarfieldMaterial,
  createSunChromosphereMaterial,
  createSunCoronaMaterial,
  createSunPhotosphereMaterial,
} from "@/utils/solar-system-shaders";
import {
  createMoonArchetypeTextures,
  createPlanetTexturesByArchetype,
  type PlanetaryTextureSet,
} from "@/utils/solar-system-textures";

interface ProjectsGraphViewProps {
  repos: GitHubRepo[];
  focusRepoRequest?: { name: string; nonce: number } | null;
}

/**
 * Concise repository-level technical specs used when a GitHub repo omits its `description`,
 * keeping the 3D Solar System focused strictly on codebase architecture (distinct from the Orbital Deck).
 */
const REPO_TECHNICAL_SPECS: Record<
  string,
  { vi: string; en: string; flagshipCode?: string }
> = {
  "global-osint-core": {
    flagshipCode: "M-05",
    vi: "Kho mã nguồn FastAPI · crawler RSS bất đồng bộ, lược đồ PostgreSQL, Redis Pub/Sub & WebSocket gateway (Docker Compose).",
    en: "FastAPI codebase · async RSS crawler, PostgreSQL search schema, Redis Pub/Sub & WebSocket gateway (Docker Compose).",
  },
  "domious-investor-vn": {
    flagshipCode: "M-04",
    vi: "Kho mã nguồn Python/FastAPI · kết nối TCBS API, mô-đun phát hiện lệnh khối BSA & worker PostgreSQL/Redis đóng gói Docker.",
    en: "Python/FastAPI codebase · TCBS API client, BSA block-trade signal workers & Dockerized PostgreSQL/Redis pipeline.",
  },
  "dominus-os": {
    vi: "Kho mã nguồn Python thực nghiệm kiến trúc điều phối tác vụ tự động và quy trình xử lý dữ liệu đa mô-đun.",
    en: "Experimental Python repository for modular automation orchestration and multi-stage data pipelines.",
  },
  "markovbrain": {
    vi: "Kho mã nguồn Python mô phỏng chuỗi Markov & mô hình hóa chuyển trạng thái xác suất.",
    en: "Python repository exploring Markov chain modeling and probabilistic state transitions.",
  },
  "didicrew": {
    vi: "Kho mã nguồn ứng dụng web phối hợp đội nhóm và quản lý luồng tác vụ theo thời gian thực.",
    en: "Web application repository for team collaboration and real-time workflow coordination.",
  },
  "lvstants-portfolio": {
    vi: "Kho mã nguồn Portfolio Đài Quan Sát Mặt Trăng · Next.js 16, React 19, Three.js PBR/GLSL, Tailwind CSS & Bản đồ 63 tỉnh Việt Nam.",
    en: "Lunar Observatory Portfolio codebase · Next.js 16, React 19, Three.js PBR/GLSL, Tailwind CSS & 63-province Vietnam Atlas.",
  },
};

interface CelestialNodeMeta {
  id: string;
  name: string;
  type: "root" | "category" | "project";
  color: string;
  radius: number;
  category?: string;
  count?: number;
  repo?: GitHubRepo;
  planetLayout?: PlanetOrbitLayout;
}

interface CelestialEdgeMeta {
  id: string;
  fromId: string;
  toId: string;
  color: string;
  category?: string;
  type: "core-planet" | "planet-repo";
  repoId?: number;
  lift: number;
}

type InspectorFocus =
  | { type: "root" }
  | { type: "category"; category: string }
  | { type: "project"; repoId: number };

const LANG_COLORS: Record<string, { hex: string; badge: string }> = {
  TypeScript: {
    hex: "#7DD3FC",
    badge: "text-sky-300 bg-sky-400/10 border-sky-400/20",
  },
  Python: {
    hex: "#6EE7B7",
    badge: "text-emerald-300 bg-emerald-400/10 border-emerald-400/20",
  },
  JavaScript: {
    hex: "#E5B85C",
    badge: "text-accent bg-accent/10 border-accent/25",
  },
};

function getLangPalette(lang?: string) {
  if (lang && LANG_COLORS[lang]) return LANG_COLORS[lang];
  return {
    hex: "#A1A1AA",
    badge: "text-ink-secondary bg-white/[0.04] border-white/[0.12]",
  };
}

function getArchetypeLabel(archetype: string, isVi: boolean): string {
  switch (archetype) {
    case "ocean":
      return isVi ? "Hành tinh Đại dương" : "Oceanic World";
    case "gas-giant":
      return isVi ? "Khí khổng lồ có vành đai" : "Ringed Gas Giant";
    case "desert":
      return isVi ? "Hành tinh Hẻm núi Hổ phách" : "Amber Canyon World";
    case "ice":
      return isVi ? "Hành tinh Băng tinh thể" : "Crystalline Ice World";
    default:
      return isVi ? "Hành tinh Kiến tạo Hắc diện thạch" : "Obsidian Tectonic World";
  }
}

function createGlowTexture(hex: string): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const color = new THREE.Color(hex);
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.92)`);
    gradient.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.36)`);
    gradient.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.08)`);
    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createEllipticalOrbitLine(
  semiMajorAxis: number,
  eccentricity: number,
  colorHex: string,
  opacity: number,
  segments = 144
): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const anomaly = (i / segments) * Math.PI * 2;
    pts.push(computeEllipsePosition(semiMajorAxis, eccentricity, anomaly));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(pts);
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return new THREE.LineLoop(geometry, material);
}

function createCircularOrbitLine(
  radius: number,
  colorHex: string,
  opacity: number,
  segments = 72
): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(pts);
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return new THREE.LineLoop(geometry, material);
}

/**
 * Precision hairline billboarded observatory selection reticle (outer thin ring + 4 cardinal ticks).
 */
function createSelectionReticleGroup(): {
  group: THREE.Group;
  ticks: THREE.LineSegments;
  ringMat: THREE.MeshBasicMaterial;
  tickMat: THREE.LineBasicMaterial;
} {
  const group = new THREE.Group();

  const ringGeo = new THREE.RingGeometry(1.34, 1.356, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#E5B85C"),
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  group.add(ringMesh);

  const tickCoords: number[] = [];
  const tickCount = 4;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    tickCoords.push(ca * 1.25, sa * 1.25, 0, ca * 1.47, sa * 1.47, 0);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(tickCoords, 3));
  const tickMat = new THREE.LineBasicMaterial({
    color: new THREE.Color("#E5B85C"),
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const ticks = new THREE.LineSegments(tickGeo, tickMat);
  group.add(ticks);

  group.visible = false;
  return { group, ticks, ringMat, tickMat };
}

const SUN_RADIUS = 2.0;
const MOON_RADIUS = 0.46;
const ARC_SEGMENTS = 36;

export default function ProjectsGraphView({
  repos,
  focusRepoRequest,
}: ProjectsGraphViewProps) {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const p = "projects.projects";

  const [inspectorFocus, setInspectorFocus] = useState<InspectorFocus | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [motionActive, setMotionActive] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const mountRef = useRef<HTMLDivElement>(null);
  const labelElsRef = useRef<Map<string, HTMLButtonElement | HTMLDivElement>>(new Map());
  const labelMetricsRef = useRef<Map<string, { w: number; h: number }>>(new Map());

  // Mutable animation refs (zero React re-renders per frame)
  const focusedNodeIdRef = useRef<string>("root");
  const hoveredNodeIdRef = useRef<string | null>(null);
  const motionActiveRef = useRef<boolean>(true);
  const reducedMotionRef = useRef<boolean>(false);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const flyRequestRef = useRef<{ nodeId: string } | null>(null);

  // Decouple isVi from WebGL scene dependencies so switching VI <-> EN never rebuilds WebGL!
  const normalizedRepos = useMemo(() => {
    return (repos || []).map((repo) => ({
      ...repo,
      description: repo.description?.trim() ?? "",
      language: repo.language || "Other",
      homepage: repo.homepage && repo.homepage.startsWith("http") ? repo.homepage : undefined,
    }));
  }, [repos]);

  // Honor prefers-reduced-motion on initial client mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    if (mq.matches) {
      setMotionActive(false);
      motionActiveRef.current = false;
    }
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      if (e.matches) {
        setMotionActive(false);
        motionActiveRef.current = false;
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Build deterministic concentric Keplerian layout, nodes, and edges (pure data, independent of isVi)
  const { layout, nodes, edges, repoMap, categoryReposMap } = useMemo(() => {
    const groups = new Map<string, GitHubRepo[]>();
    const rMap = new Map<number, GitHubRepo>();

    normalizedRepos.forEach((repo) => {
      rMap.set(repo.id, repo);
      const lang = repo.language || "Other";
      const list = groups.get(lang) ?? [];
      list.push(repo);
      groups.set(lang, list);
    });

    const categoriesInput = Array.from(groups.entries()).map(([name, list]) => ({
      name,
      repoIds: list.map((r) => r.id),
    }));

    const solvedLayout = computeSolarSystemLayout(categoriesInput);

    const computedNodes: CelestialNodeMeta[] = [
      {
        id: "root",
        name: "LVSTANTS",
        type: "root",
        color: "#E5B85C",
        radius: SUN_RADIUS,
        count: normalizedRepos.length,
      },
    ];
    const computedEdges: CelestialEdgeMeta[] = [];

    solvedLayout.planets.forEach((planet, pIdx) => {
      const palette = getLangPalette(planet.name);
      const catId = `cat-${planet.name}`;
      const catRepos = groups.get(planet.name) ?? [];

      computedNodes.push({
        id: catId,
        name: planet.name,
        type: "category",
        color: palette.hex,
        radius: planet.config.radius,
        category: planet.name,
        count: catRepos.length,
        planetLayout: planet,
      });

      computedEdges.push({
        id: `edge-root-${planet.name}`,
        fromId: "root",
        toId: catId,
        color: palette.hex,
        category: planet.name,
        type: "core-planet",
        lift: (pIdx % 2 === 0 ? 1 : -1) * 1.35,
      });

      catRepos.forEach((repo) => {
        const repoNodeId = `repo-${repo.id}`;
        computedNodes.push({
          id: repoNodeId,
          name: repo.name,
          type: "project",
          color: palette.hex,
          radius: MOON_RADIUS,
          category: planet.name,
          repo,
        });

        computedEdges.push({
          id: `edge-${planet.name}-${repo.id}`,
          fromId: catId,
          toId: repoNodeId,
          color: palette.hex,
          category: planet.name,
          type: "planet-repo",
          repoId: repo.id,
          lift: 0.52,
        });
      });
    });

    return {
      layout: solvedLayout,
      nodes: computedNodes,
      edges: computedEdges,
      repoMap: rMap,
      categoryReposMap: groups,
    };
  }, [normalizedRepos]);

  // Keep inspector focus valid and reset camera tracking when filtered repos change
  useEffect(() => {
    focusedNodeIdRef.current = "root";
    flyRequestRef.current = null;
    if (normalizedRepos.length === 0) {
      setInspectorFocus(null);
      return;
    }
    setInspectorFocus((prev) => {
      if (!prev) {
        return { type: "project", repoId: normalizedRepos[0].id };
      }
      if (prev.type === "project" && !repoMap.has(prev.repoId)) {
        return { type: "project", repoId: normalizedRepos[0].id };
      }
      if (prev.type === "category" && !categoryReposMap.has(prev.category)) {
        return { type: "project", repoId: normalizedRepos[0].id };
      }
      return prev;
    });
  }, [normalizedRepos, repoMap, categoryReposMap]);

  useEffect(() => {
    hoveredNodeIdRef.current = hoveredNodeId;
  }, [hoveredNodeId]);

  useEffect(() => {
    motionActiveRef.current = motionActive;
    if (controlsRef.current) {
      controlsRef.current.autoRotate =
        motionActive && !reducedMotionRef.current && focusedNodeIdRef.current === "root";
    }
  }, [motionActive]);

  // Cache DOM label dimensions outside animate() to ensure zero layout thrashing
  const measureLabelMetrics = useCallback(() => {
    const next = new Map<string, { w: number; h: number }>();
    labelElsRef.current.forEach((el, id) => {
      const w = el.offsetWidth || 88;
      const h = el.offsetHeight || 22;
      next.set(id, { w, h });
    });
    labelMetricsRef.current = next;
  }, []);

  useEffect(() => {
    measureLabelMetrics();
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureLabelMetrics();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [nodes, isVi, measureLabelMetrics]);

  const handleSelectNode = useCallback((node: CelestialNodeMeta) => {
    focusedNodeIdRef.current = node.id;
    flyRequestRef.current = { nodeId: node.id };

    if (node.type === "root") {
      setInspectorFocus({ type: "root" });
      if (controlsRef.current) {
        controlsRef.current.autoRotate =
          motionActiveRef.current && !reducedMotionRef.current;
      }
      return;
    }

    // Stop camera auto-orbit when inspecting a specific planet or moon so axial spin reads clearly
    if (controlsRef.current) {
      controlsRef.current.autoRotate = false;
    }

    if (node.type === "category" && node.category) {
      setInspectorFocus({ type: "category", category: node.category });
    } else if (node.type === "project" && node.repo) {
      setInspectorFocus({ type: "project", repoId: node.repo.id });
    }
  }, []);

  const handleZoomIn = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    flyRequestRef.current = null;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextDist = Math.max(ctrl.minDistance, dir.length() * 0.8);
    dir.setLength(nextDist);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const handleZoomOut = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    flyRequestRef.current = null;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextDist = Math.min(ctrl.maxDistance, dir.length() * 1.24);
    dir.setLength(nextDist);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const handleResetView = () => {
    focusedNodeIdRef.current = "root";
    flyRequestRef.current = { nodeId: "root" };
    setInspectorFocus({ type: "root" });
    if (!reducedMotionRef.current) {
      setMotionActive(true);
      motionActiveRef.current = true;
    }
    if (controlsRef.current) {
      controlsRef.current.autoRotate = !reducedMotionRef.current;
    }
  };

  // Three.js WebGL Scene Setup, Strict Zero-Precession Hierarchy & 60fps Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Reset focus & fly tracking on every scene rebuild (e.g. language filter switch)
    // so the overview Sun never inherits stale orbital-velocity tracking or disabled autoRotate.
    focusedNodeIdRef.current = "root";
    flyRequestRef.current = null;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    let viewportW = Math.max(1, container.clientWidth || 720);
    let viewportH = Math.max(1, container.clientHeight || 580);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(viewportW, viewportH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, viewportW / viewportH, 0.1, 280);
    camera.position.copy(layout.defaultCameraPos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 6.5;
    controls.maxDistance = Math.max(60, layout.systemRadius * 2.8);
    controls.autoRotate =
      motionActiveRef.current &&
      !reducedMotionRef.current &&
      focusedNodeIdRef.current === "root";
    controls.autoRotateSpeed = 0.34;
    controls.target.copy(layout.defaultTarget);
    controlsRef.current = controls;

    // -------------------------------------------------------------------------
    // Lighting: Dramatic Solar PointLight at origin + subtle cosmic HemisphereLight
    // -------------------------------------------------------------------------
    const sunLight = new THREE.PointLight(0xfff4d6, 10.5, 140, 0.45);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const cosmicHemi = new THREE.HemisphereLight(0x8ba8d0, 0x1a1510, 0.24);
    scene.add(cosmicHemi);

    // Track textures created locally (glow sprites, PBR DataTextures) for guaranteed disposal
    const extraTextures = new Set<THREE.Texture>();
    const glowTexCache = new Map<string, THREE.CanvasTexture>();
    const registerTextureSet = (set: PlanetaryTextureSet) => {
      if (set.map) extraTextures.add(set.map);
      if (set.normalMap) extraTextures.add(set.normalMap);
      if (set.roughnessMap) extraTextures.add(set.roughnessMap);
      if (set.emissiveMap) extraTextures.add(set.emissiveMap);
      if (set.cloudMap) extraTextures.add(set.cloudMap);
    };
    const getGlowTex = (hex: string) => {
      let tex = glowTexCache.get(hex);
      if (!tex) {
        tex = createGlowTexture(hex);
        glowTexCache.set(hex, tex);
        extraTextures.add(tex);
      }
      return tex;
    };

    // -------------------------------------------------------------------------
    // 1. Circular Airy-Disk Twinkling Starfield + Faint Ecliptic Dust
    // -------------------------------------------------------------------------
    const starRand = createSeededRandom(19883);
    const starCount = viewportW < 768 ? 380 : 720;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);
    const starPalette = [
      new THREE.Color("#F5F5F4"),
      new THREE.Color("#E5B85C"),
      new THREE.Color("#F5D693"),
      new THREE.Color("#93C5FD"),
      new THREE.Color("#A1A1AA"),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 64 + starRand() * 95;
      const theta = starRand() * Math.PI * 2;
      const phi = Math.acos(2 * starRand() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const c = starPalette[Math.floor(starRand() * starPalette.length)];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;

      const u = starRand();
      // Power-law stellar magnitude distribution (80% faint pinpoint, 16% mid, 4% bright anchor)
      starSizes[i] = u > 0.96 ? 2.4 + starRand() * 1.1 : u > 0.8 ? 1.45 + starRand() * 0.7 : 0.75 + starRand() * 0.55;
      starPhases[i] = starRand() * Math.PI * 2;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
    const starMat = createStarfieldMaterial();
    starMat.uniforms.uPixelRatio.value = pixelRatio;
    const starfield = new THREE.Points(starGeo, starMat);
    scene.add(starfield);

    // Subtle ecliptic dust belt
    const dustCount = 180;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 6 + starRand() * (layout.systemRadius * 1.25);
      const a = starRand() * Math.PI * 2;
      dustPositions[i * 3] = Math.cos(a) * r;
      dustPositions[i * 3 + 1] = (starRand() - 0.5) * 1.8;
      dustPositions[i * 3 + 2] = Math.sin(a) * r;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color("#E5B85C"),
      map: getGlowTex("#E5B85C"),
      size: 0.22,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const eclipticDust = new THREE.Points(dustGeo, dustMat);
    scene.add(eclipticDust);

    // -------------------------------------------------------------------------
    // 2. Central Star — The Sun ("LVSTANTS")
    //    sunSystemGroup -> sunVisualScaleGroup -> sunAxialGroup (7.25°) -> sunSpinGroup (ONLY rotation.y)
    // -------------------------------------------------------------------------
    const sunSystemGroup = new THREE.Group();
    scene.add(sunSystemGroup);

    const sunVisualScaleGroup = new THREE.Group();
    sunSystemGroup.add(sunVisualScaleGroup);

    const sunAxialGroup = new THREE.Group();
    const sunObliquity = (7.25 * Math.PI) / 180;
    sunAxialGroup.quaternion.copy(
      computeInertialAxialQuaternion(new THREE.Quaternion(), sunObliquity, 0.3)
    );
    sunVisualScaleGroup.add(sunAxialGroup);

    const sunSpinGroup = new THREE.Group();
    sunAxialGroup.add(sunSpinGroup);

    const sunGeo = new THREE.SphereGeometry(SUN_RADIUS, 64, 64);
    const sunPhotosphereMat = createSunPhotosphereMaterial();
    const sunMesh = new THREE.Mesh(sunGeo, sunPhotosphereMat);
    sunMesh.userData = { nodeId: "root" };
    sunSpinGroup.add(sunMesh);

    // Ultra-thin equatorial heliosphere hairline ring locked to solar equator
    const helioRingGeo = new THREE.TorusGeometry(2.85, 0.009, 10, 112);
    const helioRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#E5B85C"),
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const sunEquatorialRing = new THREE.Mesh(helioRingGeo, helioRingMat);
    sunEquatorialRing.rotation.x = -Math.PI / 2;
    sunAxialGroup.add(sunEquatorialRing);

    // BackSide volumetric Fresnel chromosphere shell
    const sunChromoGeo = new THREE.SphereGeometry(SUN_RADIUS * 1.12, 48, 48);
    const sunChromoMat = createSunChromosphereMaterial();
    const sunChromosphereMesh = new THREE.Mesh(sunChromoGeo, sunChromoMat);
    sunSystemGroup.add(sunChromosphereMesh);

    // Camera-facing dual-exponential polar-streamer corona billboard
    const sunCoronaGeo = new THREE.PlaneGeometry(11.4, 11.4);
    const sunCoronaMat = createSunCoronaMaterial();
    const sunCoronaBillboard = new THREE.Mesh(sunCoronaGeo, sunCoronaMat);
    sunSystemGroup.add(sunCoronaBillboard);

    // -------------------------------------------------------------------------
    // 3. Planets, Clouds, Atmospheres, Shadowed Rings & Coplanar Moons
    // -------------------------------------------------------------------------
    const interactiveMeshes: THREE.Object3D[] = [sunMesh];
    const spinningBodies: Array<{ group: THREE.Group; speed: number }> = [
      { group: sunSpinGroup, speed: 0.08 },
    ];
    const orbitingPlanets: Array<{
      carrier: THREE.Group;
      semiMajorAxis: number;
      eccentricity: number;
      phase: number;
      angularSpeed: number;
    }> = [];
    const orbitingMoons: Array<{
      carrier: THREE.Group;
      radius: number;
      phase: number;
      angularSpeed: number;
    }> = [];

    const nodeRuntimeMap = new Map<
      string,
      {
        carrier: THREE.Object3D;
        visualScaleGroup: THREE.Group;
        meta: CelestialNodeMeta;
        isOccluder: boolean;
      }
    >();

    const rootMeta = nodes[0];
    nodeRuntimeMap.set("root", {
      carrier: sunSystemGroup,
      visualScaleGroup: sunVisualScaleGroup,
      meta: rootMeta,
      isOccluder: true,
    });

    const nodeMetaById = new Map<string, CelestialNodeMeta>();
    nodes.forEach((n) => nodeMetaById.set(n.id, n));

    // Shared moon SphereGeometry + 4 shared PBR archetype texture sets (O(1) VRAM)
    const sharedMoonGeo = new THREE.SphereGeometry(MOON_RADIUS, 32, 32);
    const moonArchetypeTexCache = new Map<MoonArchetypeId, PlanetaryTextureSet>();
    const getMoonTex = (archetype: MoonArchetypeId) => {
      let texSet = moonArchetypeTexCache.get(archetype);
      if (!texSet) {
        texSet = createMoonArchetypeTextures(archetype);
        registerTextureSet(texSet);
        moonArchetypeTexCache.set(archetype, texSet);
      }
      return texSet;
    };

    const sunOrigin = new THREE.Vector3(0, 0, 0);
    const planetRingShaders: Array<{
      carrier: THREE.Group;
      visualScaleGroup: THREE.Group;
      baseRadius: number;
      ringMat: THREE.ShaderMaterial;
    }> = [];

    layout.planets.forEach((planetLayout) => {
      const catId = `cat-${planetLayout.name}`;
      const catMeta = nodeMetaById.get(catId);
      if (!catMeta) return;

      const cfg = planetLayout.config;

      // 3a. Fixed Orbital Plane Group
      const orbitPlaneQuat = computeOrbitPlaneQuaternion(
        planetLayout.inclinationRad,
        planetLayout.ascendingNodeRad
      );
      const planetOrbitPlaneGroup = new THREE.Group();
      planetOrbitPlaneGroup.quaternion.copy(orbitPlaneQuat);
      scene.add(planetOrbitPlaneGroup);

      // Subtle elliptical orbital guide path in local XZ (y = 0)
      const planetOrbitLine = createEllipticalOrbitLine(
        planetLayout.semiMajorAxis,
        planetLayout.eccentricity,
        catMeta.color,
        0.18
      );
      planetOrbitPlaneGroup.add(planetOrbitLine);

      // 3b. Planet Carrier Group (position = Keplerian ellipse at y=0, rotation ALWAYS identity!)
      const planetCarrierGroup = new THREE.Group();
      computeEllipsePosition(
        planetLayout.semiMajorAxis,
        planetLayout.eccentricity,
        planetLayout.initialPhase,
        planetCarrierGroup.position
      );
      planetOrbitPlaneGroup.add(planetCarrierGroup);

      // 3c. Visual Scale Group (hover/select scale isolated from moonSystemGroup!)
      const planetVisualScaleGroup = new THREE.Group();
      planetCarrierGroup.add(planetVisualScaleGroup);

      // 3d. Inertial Axial Group (fixed polar axis in world space regardless of orbit inclination)
      const axialQuat = computeInertialAxialQuaternion(
        orbitPlaneQuat,
        cfg.axialTiltRad,
        cfg.axialLonRad
      );
      const planetAxialGroup = new THREE.Group();
      planetAxialGroup.quaternion.copy(axialQuat);
      planetVisualScaleGroup.add(planetAxialGroup);

      // 3e. Planet Spin Group (ONLY mutation: rotation.y += dt * spinSpeed * spinDir)
      const planetSpinGroup = new THREE.Group();
      planetAxialGroup.add(planetSpinGroup);

      const texSet = createPlanetTexturesByArchetype(cfg.archetype);
      registerTextureSet(texSet);

      const planetGeo = new THREE.SphereGeometry(cfg.radius, 64, 64);
      const isOcean = cfg.archetype === "ocean";
      const isVolcanic = cfg.archetype === "volcanic";
      const normalStrength =
        cfg.archetype === "gas-giant"
          ? 0.45
          : cfg.archetype === "desert"
            ? 1.45
            : 1.35;

      const planetMatParams: THREE.MeshStandardMaterialParameters = {
        map: texSet.map,
        normalScale: new THREE.Vector2(normalStrength, normalStrength),
        roughness: 1.0,
        metalness: isVolcanic ? 0.14 : isOcean ? 0.06 : 0.04,
      };
      if (texSet.normalMap) planetMatParams.normalMap = texSet.normalMap;
      if (texSet.roughnessMap) planetMatParams.roughnessMap = texSet.roughnessMap;
      if (texSet.emissiveMap) {
        planetMatParams.emissive = new THREE.Color("#FFFFFF");
        planetMatParams.emissiveMap = texSet.emissiveMap;
        planetMatParams.emissiveIntensity = isOcean ? 1.45 : isVolcanic ? 1.25 : 0;
      }
      const planetMat = new THREE.MeshStandardMaterial(planetMatParams);

      if (isOcean && texSet.emissiveMap) {
        applyNightLightsShader(planetMat, sunOrigin);
      }

      const planetMesh = new THREE.Mesh(planetGeo, planetMat);
      planetMesh.userData = { nodeId: catId };
      planetSpinGroup.add(planetMesh);
      interactiveMeshes.push(planetMesh);

      spinningBodies.push({
        group: planetSpinGroup,
        speed: cfg.spinSpeed * cfg.spinDir,
      });

      // 3f. Independent Drifting Cloud Shell (TypeScript Ocean World) — shares planetAxialGroup pole!
      if (texSet.cloudMap && cfg.cloudSpeed) {
        const cloudSpinGroup = new THREE.Group();
        planetAxialGroup.add(cloudSpinGroup);

        const cloudGeo = new THREE.SphereGeometry(cfg.radius * 1.022, 48, 48);
        const cloudMat = new THREE.MeshStandardMaterial({
          map: texSet.cloudMap,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          roughness: 0.94,
          metalness: 0.0,
        });
        const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
        cloudSpinGroup.add(cloudMesh);

        spinningBodies.push({
          group: cloudSpinGroup,
          speed: cfg.cloudSpeed * cfg.spinDir,
        });
      }

      // 3g. Sun-Aware Rayleigh Fresnel Atmosphere Shell
      const atmoGeo = new THREE.SphereGeometry(cfg.radius * 1.058, 48, 48);
      const atmoMat = createAtmosphereMaterial({
        dayColor: cfg.atmosphereDayHex,
        terminatorColor: cfg.atmosphereTerminatorHex,
        power: cfg.atmospherePower,
        intensity: cfg.atmosphereIntensity,
      });
      const atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
      planetAxialGroup.add(atmosphereMesh);

      // 3h. Analytically Planet-Shadowed Saturnian Rings (Python Gas Giant) — strictly equatorial!
      if (cfg.hasRing) {
        const ringSpinGroup = new THREE.Group();
        planetAxialGroup.add(ringSpinGroup);

        const innerR = cfg.radius * cfg.ringInnerFactor;
        const outerR = cfg.radius * cfg.ringOuterFactor;
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 128, 1);
        const ringMat = createPlanetaryRingMaterial({
          innerRadius: innerR,
          outerRadius: outerR,
          planetRadius: cfg.radius,
          accentColor: cfg.accentHex,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        // Strictly coplanar with planetAxialGroup equator (local XZ plane)
        ringMesh.rotation.x = -Math.PI / 2;
        ringSpinGroup.add(ringMesh);

        spinningBodies.push({
          group: ringSpinGroup,
          speed: 0.04,
        });
        planetRingShaders.push({
          carrier: planetCarrierGroup,
          visualScaleGroup: planetVisualScaleGroup,
          baseRadius: cfg.radius,
          ringMat,
        });
      }

      orbitingPlanets.push({
        carrier: planetCarrierGroup,
        semiMajorAxis: planetLayout.semiMajorAxis,
        eccentricity: planetLayout.eccentricity,
        phase: planetLayout.initialPhase,
        angularSpeed: planetLayout.angularSpeed,
      });

      nodeRuntimeMap.set(catId, {
        carrier: planetCarrierGroup,
        visualScaleGroup: planetVisualScaleGroup,
        meta: catMeta,
        isOccluder: true,
      });

      // 3i. Moon System Group (outside planetVisualScaleGroup, aligned to equatorial/Laplace plane)
      const moonSystemGroup = new THREE.Group();
      moonSystemGroup.quaternion.copy(axialQuat);
      planetCarrierGroup.add(moonSystemGroup);

      planetLayout.lunarShells.forEach((shell) => {
        const lunarOrbitPlaneGroup = new THREE.Group();
        lunarOrbitPlaneGroup.quaternion.copy(
          computeOrbitPlaneQuaternion(shell.inclinationRad, shell.ascendingNodeRad)
        );
        moonSystemGroup.add(lunarOrbitPlaneGroup);

        const lunarRing = createCircularOrbitLine(shell.radius, catMeta.color, 0.14, 72);
        lunarOrbitPlaneGroup.add(lunarRing);

        shell.moons.forEach((moonInfo) => {
          const moonNodeId = `repo-${moonInfo.repoId}`;
          const moonMeta = nodeMetaById.get(moonNodeId);
          if (!moonMeta) return;

          const moonCarrierGroup = new THREE.Group();
          moonCarrierGroup.position.set(
            Math.cos(moonInfo.initialPhase) * shell.radius,
            0,
            Math.sin(moonInfo.initialPhase) * shell.radius
          );
          lunarOrbitPlaneGroup.add(moonCarrierGroup);

          const moonVisualScaleGroup = new THREE.Group();
          moonCarrierGroup.add(moonVisualScaleGroup);

          const moonAxialGroup = new THREE.Group();
          moonAxialGroup.quaternion.copy(
            computeInertialAxialQuaternion(
              new THREE.Quaternion(),
              moonInfo.axialTiltRad,
              moonInfo.axialLonRad
            )
          );
          moonVisualScaleGroup.add(moonAxialGroup);

          const moonSpinGroup = new THREE.Group();
          moonAxialGroup.add(moonSpinGroup);

          const moonTex = getMoonTex(moonInfo.archetype);
          // Subtle 16% language tint preserves authentic silicate/icy/volcanic/metallic geology
          const tintColor = new THREE.Color("#FFFFFF").lerp(
            new THREE.Color(catMeta.color),
            0.16
          );
          const moonNormalStrength = moonInfo.archetype === "icy" ? 0.88 : 1.2;
          const moonMatParams: THREE.MeshStandardMaterialParameters = {
            map: moonTex.map,
            normalScale: new THREE.Vector2(moonNormalStrength, moonNormalStrength),
            roughness: 1.0,
            metalness: moonInfo.archetype === "metallic" ? 0.28 : 0.06,
            color: tintColor,
          };
          if (moonTex.normalMap) moonMatParams.normalMap = moonTex.normalMap;
          if (moonTex.roughnessMap) moonMatParams.roughnessMap = moonTex.roughnessMap;
          const moonMat = new THREE.MeshStandardMaterial(moonMatParams);

          const moonMesh = new THREE.Mesh(sharedMoonGeo, moonMat);
          moonMesh.userData = { nodeId: moonNodeId };
          moonSpinGroup.add(moonMesh);
          interactiveMeshes.push(moonMesh);

          spinningBodies.push({
            group: moonSpinGroup,
            speed: moonInfo.spinSpeed,
          });

          orbitingMoons.push({
            carrier: moonCarrierGroup,
            radius: shell.radius,
            phase: moonInfo.initialPhase,
            angularSpeed: shell.angularSpeed,
          });

          nodeRuntimeMap.set(moonNodeId, {
            carrier: moonCarrierGroup,
            visualScaleGroup: moonVisualScaleGroup,
            meta: moonMeta,
            isOccluder: false,
          });
        });
      });
    });

    // -------------------------------------------------------------------------
    // 4. Precision Billboarded Observatory Selection Reticle
    // -------------------------------------------------------------------------
    const reticle = createSelectionReticleGroup();
    scene.add(reticle.group);

    // -------------------------------------------------------------------------
    // 5. Dynamic Energy Arcs (Pre-Allocated Float32Array, Zero Per-Frame Alloc)
    // -------------------------------------------------------------------------
    const edgeVisuals: Array<{
      line: THREE.Line;
      positions: Float32Array;
      posAttr: THREE.BufferAttribute;
      material: THREE.LineBasicMaterial;
      pulse: THREE.Sprite;
      pulseMat: THREE.SpriteMaterial;
      data: CelestialEdgeMeta;
      phase: number;
      speed: number;
    }> = [];

    edges.forEach((edge, idx) => {
      const positions = new Float32Array((ARC_SEGMENTS + 1) * 3);
      const posAttr = new THREE.BufferAttribute(positions, 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", posAttr);
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(edge.color),
        transparent: true,
        opacity: edge.type === "core-planet" ? 0.11 : 0.07,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      scene.add(line);

      const pulseMat = new THREE.SpriteMaterial({
        map: getGlowTex(edge.color),
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pulse = new THREE.Sprite(pulseMat);
      pulse.scale.set(0.42, 0.42, 1);
      scene.add(pulse);

      edgeVisuals.push({
        line,
        positions,
        posAttr,
        material: mat,
        pulse,
        pulseMat,
        data: edge,
        phase: (idx * 0.23) % 1,
        speed: edge.type === "core-planet" ? 0.18 : 0.26,
      });
    });

    // -------------------------------------------------------------------------
    // 6. Camera Fly-To & Moving-Body Tracking State (Zero Allocations)
    // -------------------------------------------------------------------------
    let isFlying = false;
    let hasPrevFocusPos = false;
    const _flyCamOffset = new THREE.Vector3();
    const _flyLookTarget = new THREE.Vector3();
    const _flyCamDest = new THREE.Vector3();
    const _focusPos = new THREE.Vector3();
    const _prevFocusPos = new THREE.Vector3();
    const _deltaPos = new THREE.Vector3();
    const _scaleVec = new THREE.Vector3();
    const _fromPos = new THREE.Vector3();
    const _toPos = new THREE.Vector3();
    const _midPos = new THREE.Vector3();
    const _worldPos = new THREE.Vector3();
    const _projVec = new THREE.Vector3();
    const _ringWorldPos = new THREE.Vector3();

    const onControlStart = () => {
      isFlying = false;
      flyRequestRef.current = null;
    };
    controls.addEventListener("start", onControlStart);

    // Raycaster for 3D Hover & Click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-999, -999);
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const nodeId = hits[0].object.userData?.nodeId as string | undefined;
        if (nodeId && nodeId !== hoveredNodeIdRef.current) {
          setHoveredNodeId(nodeId);
        }
        renderer.domElement.style.cursor = "pointer";
      } else {
        if (hoveredNodeIdRef.current !== null) {
          setHoveredNodeId(null);
        }
        renderer.domElement.style.cursor = "grab";
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const nodeId = hits[0].object.userData?.nodeId as string | undefined;
        const found = nodeId ? nodeMetaById.get(nodeId) : undefined;
        if (found) {
          handleSelectNode(found);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    // Precompute HUD avoidance rects (updated only on ResizeObserver)
    let hudAvoidRects: Rect2D[] = [];
    const rebuildHudAvoidRects = (w: number, h: number) => {
      hudAvoidRects = [
        // Top-right camera controls
        { left: Math.max(0, w - 180), top: 0, right: w, bottom: 58 },
      ];
      if (w >= 640) {
        // Top-left HUD badge
        hudAvoidRects.push({ left: 0, top: 0, right: Math.min(w * 0.62, 430), bottom: 56 });
        // Bottom-left SVG legend
        hudAvoidRects.push({ left: 0, top: Math.max(0, h - 56), right: Math.min(w * 0.72, 470), bottom: h });
      }
    };
    rebuildHudAvoidRects(viewportW, viewportH);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        viewportW = Math.max(1, entry.contentRect.width);
        viewportH = Math.max(1, entry.contentRect.height);
        camera.aspect = viewportW / viewportH;
        camera.updateProjectionMatrix();
        renderer.setSize(viewportW, viewportH);
        rebuildHudAvoidRects(viewportW, viewportH);
        measureLabelMetrics();
      }
    });
    resizeObserver.observe(container);

    // Reusable occluder & candidate scratch arrays for label decluttering
    const occluders: OccluderSphere[] = [];
    const occluderMap = new Map<string, OccluderSphere>();
    nodeRuntimeMap.forEach((entry, id) => {
      if (entry.isOccluder) {
        const occ: OccluderSphere = {
          id,
          center: new THREE.Vector3(),
          radius: entry.meta.radius,
        };
        occluders.push(occ);
        occluderMap.set(id, occ);
      }
    });
    const candidateWorldPositions = new Map<string, THREE.Vector3>();
    nodes.forEach((n) => candidateWorldPositions.set(n.id, new THREE.Vector3()));
    const labelCandidates: LabelCandidate[] = [];

    // -------------------------------------------------------------------------
    // 7. Manual performance.now() + simTime Loop (ZERO THREE.Clock, ZERO Resume Jump)
    // -------------------------------------------------------------------------
    let frameId = 0;
    let lastTimestamp = 0;
    let simTime = 0;
    let isInView = true;
    let isTabActive = !document.hidden;
    let isContextLost = false;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      window.cancelAnimationFrame(frameId);
    };

    const handleContextRestored = () => {
      isContextLost = false;
      syncLoop();
    };

    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const animate = (now: number) => {
      if (!isInView || !isTabActive || isContextLost) return;
      frameId = window.requestAnimationFrame(animate);

      const rawDt = lastTimestamp > 0 ? (now - lastTimestamp) / 1000 : 0.016;
      lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const isReduced = reducedMotionRef.current;
      const isOrbiting = motionActiveRef.current && !isReduced;
      const timeStep = isReduced ? 0 : dt;
      simTime += timeStep;

      // 7a. Advance Keplerian Planetary & Lunar Orbital Phases (local XZ plane, y = 0)
      if (isOrbiting) {
        for (let i = 0; i < orbitingPlanets.length; i++) {
          const pOrb = orbitingPlanets[i];
          pOrb.phase += dt * pOrb.angularSpeed;
          computeEllipsePosition(
            pOrb.semiMajorAxis,
            pOrb.eccentricity,
            pOrb.phase,
            pOrb.carrier.position
          );
        }
        for (let i = 0; i < orbitingMoons.length; i++) {
          const mOrb = orbitingMoons[i];
          mOrb.phase += dt * mOrb.angularSpeed;
          mOrb.carrier.position.set(
            Math.cos(mOrb.phase) * mOrb.radius,
            0,
            Math.sin(mOrb.phase) * mOrb.radius
          );
        }
        starfield.rotation.y += dt * 0.004;
        eclipticDust.rotation.y += dt * 0.006;
      }

      // 7b. Advance Pure Axial Spins (STRICTLY spinGroup.rotation.y — zero precession!)
      const spinScale = isReduced ? 0 : isOrbiting ? 1 : 0.45;
      if (spinScale > 0) {
        for (let i = 0; i < spinningBodies.length; i++) {
          const body = spinningBodies[i];
          body.group.rotation.y += dt * body.speed * spinScale;
        }
      }

      // 7c. Update Shader Time Uniforms
      sunPhotosphereMat.uniforms.uTime.value = simTime;
      sunChromoMat.uniforms.uTime.value = simTime;
      sunCoronaMat.uniforms.uTime.value = simTime;
      starMat.uniforms.uTime.value = simTime;

      // Sync world matrices once before camera tracking, ring shadows, arcs & labels
      scene.updateMatrixWorld();

      // 7d. Sun-Lit Fly-To & Smooth Live Moving-Body Tracking
      const focusedId = focusedNodeIdRef.current;
      const focusedEntry = nodeRuntimeMap.get(focusedId) ?? nodeRuntimeMap.get("root");

      if (flyRequestRef.current && focusedEntry) {
        const isRoot = focusedEntry.meta.type === "root";
        const isMoon = focusedEntry.meta.type === "project";
        focusedEntry.carrier.getWorldPosition(_focusPos);

        const hasRing = Boolean(focusedEntry.meta.planetLayout?.config.hasRing);
        const pose = computeSunlitFlyToPose(
          _focusPos,
          focusedEntry.meta.radius,
          isRoot,
          layout.systemRadius,
          isMoon,
          hasRing
        );
        _flyCamOffset.copy(pose.offset);
        isFlying = true;
        hasPrevFocusPos = false;
        flyRequestRef.current = null;

        controls.minDistance = isRoot ? 6.5 : isMoon ? 2.2 : 3.4;
      }

      if (focusedEntry) {
        const isRoot = focusedEntry.meta.type === "root";
        focusedEntry.carrier.getWorldPosition(_focusPos);

        if (isFlying) {
          const lerpAlpha = 1 - Math.exp(-dt * 4.8);
          if (isRoot) {
            _flyLookTarget.copy(layout.defaultTarget);
            _flyCamDest.copy(layout.defaultCameraPos);
          } else {
            _flyLookTarget.copy(_focusPos);
            _flyCamDest.copy(_focusPos).add(_flyCamOffset);
          }

          camera.position.lerp(_flyCamDest, lerpAlpha);
          controls.target.lerp(_flyLookTarget, lerpAlpha);

          if (
            camera.position.distanceTo(_flyCamDest) < 0.09 &&
            controls.target.distanceTo(_flyLookTarget) < 0.05
          ) {
            isFlying = false;
            _prevFocusPos.copy(_focusPos);
            hasPrevFocusPos = true;
          }
        } else if (!isRoot) {
          // Track moving planet/moon delta seamlessly without interfering with OrbitControls drag
          if (hasPrevFocusPos) {
            _deltaPos.subVectors(_focusPos, _prevFocusPos);
            camera.position.add(_deltaPos);
            controls.target.add(_deltaPos);
          }
          _prevFocusPos.copy(_focusPos);
          hasPrevFocusPos = true;
        }
      }

      controls.update();

      // Billboard the solar corona quad cleanly to camera
      sunCoronaBillboard.quaternion.copy(camera.quaternion);

      // 7e. Visual Scale Highlighting & Observatory Selection Reticle
      const hoverId = hoveredNodeIdRef.current;
      let activeCategory: string | undefined;
      if (hoverId) {
        activeCategory = nodeMetaById.get(hoverId)?.category;
      } else if (focusedEntry?.meta.category) {
        activeCategory = focusedEntry.meta.category;
      }

      let reticlePlaced = false;
      nodeRuntimeMap.forEach((entry, id) => {
        const isSelected = id === focusedId && id !== "root";
        const isHovered = id === hoverId;

        const targetScale =
          entry.meta.type === "root"
            ? 1 + Math.sin(simTime * 1.6) * 0.014
            : isSelected
              ? 1.16
              : isHovered
                ? 1.1
                : 1;

        _scaleVec.set(targetScale, targetScale, targetScale);
        entry.visualScaleGroup.scale.lerp(_scaleVec, 0.14);

        // Update occluder center from live world position
        const occ = occluderMap.get(id);
        if (occ) {
          entry.carrier.getWorldPosition(occ.center);
        }

        if (isSelected) {
          entry.carrier.getWorldPosition(_worldPos);
          reticle.group.visible = true;
          reticle.group.position.copy(_worldPos);
          reticle.group.quaternion.copy(camera.quaternion);
          reticle.group.scale.setScalar(entry.meta.radius * targetScale);
          reticle.ticks.rotation.z = simTime * 0.28;
          reticle.ringMat.color.set(entry.meta.color);
          reticle.tickMat.color.set(entry.meta.color);
          reticlePlaced = true;
        }
      });
      if (!reticlePlaced) {
        reticle.group.visible = false;
      }

      // Sync analytical ray-sphere ring shadow center & scaled radius after visualScaleGroup.scale.lerp
      for (let i = 0; i < planetRingShaders.length; i++) {
        const rs = planetRingShaders[i];
        rs.carrier.getWorldPosition(_ringWorldPos);
        rs.ringMat.uniforms.uPlanetCenter.value.copy(_ringWorldPos);
        rs.ringMat.uniforms.uPlanetRadius.value = rs.baseRadius * rs.visualScaleGroup.scale.x;
      }

      // 7f. Update Dynamic Energy Arcs (in-place Float32Array, zero alloc)
      for (let i = 0; i < edgeVisuals.length; i++) {
        const ev = edgeVisuals[i];
        const fromEntry = nodeRuntimeMap.get(ev.data.fromId);
        const toEntry = nodeRuntimeMap.get(ev.data.toId);
        if (!fromEntry || !toEntry) continue;

        fromEntry.carrier.getWorldPosition(_fromPos);
        toEntry.carrier.getWorldPosition(_toPos);
        _midPos.addVectors(_fromPos, _toPos).multiplyScalar(0.5);
        _midPos.y += ev.data.lift;

        const arr = ev.positions;
        for (let s = 0; s <= ARC_SEGMENTS; s++) {
          const u = s / ARC_SEGMENTS;
          const inv = 1 - u;
          const a = inv * inv;
          const b = 2 * inv * u;
          const c = u * u;
          const idx3 = s * 3;
          arr[idx3] = a * _fromPos.x + b * _midPos.x + c * _toPos.x;
          arr[idx3 + 1] = a * _fromPos.y + b * _midPos.y + c * _toPos.y;
          arr[idx3 + 2] = a * _fromPos.z + b * _midPos.z + c * _toPos.z;
        }
        ev.posAttr.needsUpdate = true;

        const isHighlighted =
          (ev.data.type === "planet-repo" &&
            (ev.data.toId === focusedId || ev.data.toId === hoverId)) ||
          (ev.data.type === "core-planet" &&
            Boolean(activeCategory) &&
            ev.data.category === activeCategory);

        ev.material.opacity = isHighlighted
          ? 0.72
          : ev.data.type === "core-planet"
            ? 0.1
            : 0.065;

        if (!isReduced) {
          ev.phase = (ev.phase + dt * ev.speed * (isHighlighted ? 1.45 : 0.75)) % 1;
        }
        const pu = ev.phase;
        const pinv = 1 - pu;
        const pa = pinv * pinv;
        const pb = 2 * pinv * pu;
        const pc = pu * pu;
        ev.pulse.position.set(
          pa * _fromPos.x + pb * _midPos.x + pc * _toPos.x,
          pa * _fromPos.y + pb * _midPos.y + pc * _toPos.y,
          pa * _fromPos.z + pb * _midPos.z + pc * _toPos.z
        );
        ev.pulseMat.opacity = isHighlighted
          ? 0.88
          : ev.data.type === "core-planet"
            ? 0.24
            : 0.12;
        const pScale = isHighlighted ? 0.68 : 0.34;
        ev.pulse.scale.set(pScale, pScale, 1);
      }

      renderer.render(scene, camera);

      // 7g. Analytical Occlusion & 2D Priority Label Decluttering (Zero DOM Layout Reads)
      labelCandidates.length = 0;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const entry = nodeRuntimeMap.get(node.id);
        if (!entry) continue;

        const wPos = candidateWorldPositions.get(node.id)!;
        entry.carrier.getWorldPosition(wPos);
        _projVec.copy(wPos).project(camera);

        const metrics = labelMetricsRef.current.get(node.id);
        const isFocus = node.id === focusedId || node.id === hoverId;
        const isRootOrCategory = node.type !== "project";
        const priority =
          node.id === hoverId
            ? 100
            : node.id === focusedId
              ? 90
              : node.type === "root"
                ? 70
                : node.type === "category"
                  ? 60
                  : 30;

        labelCandidates.push({
          id: node.id,
          worldPos: wPos,
          worldRadius: node.radius,
          ndcX: _projVec.x,
          ndcY: _projVec.y,
          ndcZ: _projVec.z,
          width: metrics?.w ?? 92,
          height: metrics?.h ?? 22,
          priority,
          isFocus,
          isRootOrCategory,
        });
      }

      const placedLabels = layoutProjectedLabels(
        labelCandidates,
        occluders,
        {
          width: viewportW,
          height: viewportH,
          cameraPos: camera.position,
          fovRad: (camera.fov * Math.PI) / 180,
        },
        hudAvoidRects
      );

      placedLabels.forEach((res, id) => {
        const el = labelElsRef.current.get(id);
        if (!el) return;
        if (!res.visible) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          return;
        }
        el.style.transform = `translate3d(${res.x.toFixed(1)}px, ${res.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${res.scale.toFixed(3)})`;
        el.style.opacity = res.opacity.toFixed(2);
        el.style.zIndex = String(res.zIndex);
        el.style.pointerEvents = res.pointerEvents;
      });
    };

    const syncLoop = () => {
      window.cancelAnimationFrame(frameId);
      if (isInView && isTabActive && !isContextLost) {
        lastTimestamp = 0; // Reset timestamp so pause duration never jumps simTime
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        syncLoop();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      isTabActive = !document.hidden;
      syncLoop();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    syncLoop();

    return () => {
      window.cancelAnimationFrame(frameId);
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;

      disposeThreeSceneResources(scene, extraTextures, undefined, [sharedMoonGeo]);
      glowTexCache.clear();
      extraTextures.clear();

      renderer.renderLists.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [layout, nodes, edges, handleSelectNode, measureLabelMetrics]);

  // Respond to external "Inspect 3D Repo" requests from the Orbital Projects Deck
  useEffect(() => {
    if (!focusRepoRequest?.name) return;
    const targetLower = focusRepoRequest.name.toLowerCase();
    const targetNode = nodes.find(
      (n) => n.type === "project" && n.repo?.name.toLowerCase() === targetLower
    );
    if (targetNode) {
      handleSelectNode(targetNode);
    }
  }, [focusRepoRequest, nodes, handleSelectNode]);

  // Derived Inspector Telemetry Data
  const selectedRepo =
    inspectorFocus?.type === "project" ? repoMap.get(inspectorFocus.repoId) ?? null : null;
  const selectedPlanetLayout =
    inspectorFocus?.type === "category"
      ? layout.planets.find((pl) => pl.name === inspectorFocus.category) ?? null
      : null;
  const selectedPlanetRepos =
    inspectorFocus?.type === "category"
      ? categoryReposMap.get(inspectorFocus.category) ?? []
      : [];
  const totalStarsAll = useMemo(
    () => normalizedRepos.reduce((acc, r) => acc + (r.stars || 0), 0),
    [normalizedRepos]
  );

  const activePalette = getLangPalette(
    selectedRepo?.language ?? selectedPlanetLayout?.name
  );

  const selectedRepoSpec = selectedRepo
    ? REPO_TECHNICAL_SPECS[selectedRepo.name.toLowerCase()] ?? null
    : null;

  const resolvedRepoDescription = selectedRepo
    ? selectedRepo.description ||
      (selectedRepoSpec
        ? isVi
          ? selectedRepoSpec.vi
          : selectedRepoSpec.en
        : isVi
          ? `Kho mã nguồn ${selectedRepo.language || "mã nguồn mở"} được đồng bộ trực tiếp từ GitHub.`
          : `${selectedRepo.language || "Open-source"} repository synced live from GitHub.`)
    : "";

  return (
    <div className="surface-panel rounded-2xl overflow-hidden select-none flex flex-col lg:flex-row">
      {/* Left: 3D WebGL Solar System Stage */}
      <div className="relative flex-1 min-h-[480px] lg:h-[620px] bg-[#060608] overflow-hidden">
        {/* Subtle Warm Obsidian / Champagne Cosmic Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(229, 184, 92, 0.045) 0%, rgba(6, 6, 8, 0) 58%, rgba(6, 6, 8, 0.68) 100%)",
          }}
          aria-hidden="true"
        />

        {/* Top-Left HUD Badge (Be Vietnam Pro) */}
        <div className="hidden sm:flex absolute top-4 left-4 z-20 items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-1/90 border border-white/[0.08] text-xs font-sans font-medium text-ink-secondary">
          <Orbit className="w-3.5 h-3.5 text-accent shrink-0" />
          <span>
            {isVi
              ? "Hệ Mặt Trời 3D · Kéo xoay 360° · Nhấp thiên thể để quan sát"
              : "3D Solar System · Drag to orbit 360° · Click any body to inspect"}
          </span>
        </div>

        {/* Bottom-Left Pure Geometric SVG Celestial Legend (ZERO emojis) */}
        <div className="hidden sm:flex absolute bottom-4 left-4 z-20 items-center gap-4 px-3.5 py-2 rounded-lg bg-surface-1/90 border border-white/[0.08] text-[11px] font-sans font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="4.5" fill="#E5B85C" />
              <circle cx="8" cy="8" r="6.8" stroke="#E5B85C" strokeWidth="0.9" strokeOpacity="0.45" />
            </svg>
            <span className="text-ink-primary">{isVi ? "Mặt Trời" : "Sun"}</span>
            <span className="text-ink-muted">(LVSTANTS)</span>
          </span>
          <span className="w-px h-3 bg-white/[0.1]" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 18 16" className="w-4 h-3.5 shrink-0" fill="none" aria-hidden="true">
              <circle cx="9" cy="8" r="4" fill="#6EE7B7" fillOpacity="0.85" />
              <ellipse cx="9" cy="8" rx="7.6" ry="2.4" transform="rotate(-18 9 8)" stroke="#E5B85C" strokeWidth="1" />
            </svg>
            <span className="text-ink-primary">{isVi ? "Hành tinh" : "Planets"}</span>
            <span className="text-ink-muted">{isVi ? "(Ngôn ngữ)" : "(Languages)"}</span>
          </span>
          <span className="w-px h-3 bg-white/[0.1]" aria-hidden="true" />
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="4.2" fill="#A1A1AA" fillOpacity="0.85" />
              <circle cx="6.7" cy="6.8" r="1.1" fill="#0A0A0B" fillOpacity="0.55" />
              <circle cx="9.6" cy="9.2" r="0.8" fill="#0A0A0B" fillOpacity="0.5" />
            </svg>
            <span className="text-ink-primary">{isVi ? "Vệ tinh" : "Moons"}</span>
            <span className="text-ink-muted">{isVi ? "(Kho mã nguồn)" : "(Repos)"}</span>
          </span>
        </div>

        {/* Top-Right Camera Controls */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-1 p-1 rounded-lg bg-surface-1/90 border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setMotionActive((prev) => !prev)}
            title={
              motionActive
                ? isVi
                  ? "Tạm dừng chuyển động quỹ đạo"
                  : "Pause orbital motion"
                : isVi
                  ? "Tiếp tục chuyển động quỹ đạo"
                  : "Resume orbital motion"
            }
            aria-label="Toggle orbital motion"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              motionActive
                ? "text-accent bg-accent/10"
                : "text-ink-secondary hover:text-ink-primary hover:bg-white/[0.07]"
            }`}
          >
            {motionActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <div className="w-px h-4 bg-white/[0.08] mx-0.5" />
          <button
            type="button"
            onClick={handleZoomOut}
            title={t(`${p}.zoom_out`, { defaultValue: "Thu nhỏ" })}
            aria-label="Zoom out"
            className="p-1.5 rounded-md hover:bg-white/[0.07] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            title={t(`${p}.zoom_in`, { defaultValue: "Phóng to" })}
            aria-label="Zoom in"
            className="p-1.5 rounded-md hover:bg-white/[0.07] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-white/[0.08] mx-0.5" />
          <button
            type="button"
            onClick={handleResetView}
            title={t(`${p}.reset_zoom`, { defaultValue: "Đặt lại góc nhìn" })}
            aria-label="Reset camera"
            className="p-1.5 rounded-md hover:bg-white/[0.07] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* WebGL Mount Container */}
        {webglError ? (
          <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs font-sans text-ink-muted">
            {isVi
              ? "Trình duyệt không hỗ trợ WebGL. Vui lòng chuyển sang chế độ Bảng dữ liệu."
              : "WebGL is unavailable on this browser. Please switch to Table view."}
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Projected 3D Crisp HTML Labels Overlay (Be Vietnam Pro names + IBM Plex Mono numbers) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {nodes.map((node) => {
            const isSelected =
              (node.type === "project" &&
                inspectorFocus?.type === "project" &&
                inspectorFocus.repoId === node.repo?.id) ||
              (node.type === "category" &&
                inspectorFocus?.type === "category" &&
                inspectorFocus.category === node.category) ||
              (node.type === "root" && inspectorFocus?.type === "root");
            const isHovered = hoveredNodeId === node.id;

            if (node.type === "root") {
              return (
                <button
                  key={node.id}
                  type="button"
                  ref={(el) => {
                    if (el) labelElsRef.current.set(node.id, el);
                    else labelElsRef.current.delete(node.id);
                  }}
                  onClick={() => handleSelectNode(node)}
                  className="absolute top-0 left-0 px-2.5 py-0.5 rounded-md bg-canvas/92 border border-accent/45 text-accent text-[10px] font-sans font-semibold tracking-[0.12em] uppercase cursor-pointer whitespace-nowrap transition-colors hover:border-accent will-change-transform inline-flex items-center gap-1.5"
                  style={{ opacity: 0 }}
                >
                  <span>LVSTANTS</span>
                  <span className="text-accent/55">·</span>
                  <span className="font-mono tabular">{normalizedRepos.length}</span>
                </button>
              );
            }

            if (node.type === "category") {
              return (
                <button
                  key={node.id}
                  type="button"
                  ref={(el) => {
                    if (el) labelElsRef.current.set(node.id, el);
                    else labelElsRef.current.delete(node.id);
                  }}
                  onClick={() => handleSelectNode(node)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="absolute top-0 left-0 px-2.5 py-0.5 rounded-md bg-canvas/92 border text-[10px] font-sans font-medium text-ink-primary cursor-pointer whitespace-nowrap transition-colors will-change-transform inline-flex items-center gap-1.5"
                  style={{
                    opacity: 0,
                    borderColor:
                      isSelected || isHovered ? node.color : `${node.color}55`,
                  }}
                >
                  <span>{node.name}</span>
                  <span className="text-ink-muted">·</span>
                  <span className="font-mono tabular text-ink-secondary">{node.count}</span>
                </button>
              );
            }

            const shortName =
              node.name.length > 20 ? `${node.name.slice(0, 18)}…` : node.name;

            return (
              <button
                key={node.id}
                type="button"
                ref={(el) => {
                  if (el) labelElsRef.current.set(node.id, el);
                  else labelElsRef.current.delete(node.id);
                }}
                onClick={() => handleSelectNode(node)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                className={`absolute top-0 left-0 px-2 py-0.5 rounded-md text-[10px] font-sans whitespace-nowrap cursor-pointer transition-colors border will-change-transform ${
                  isSelected
                    ? "bg-surface-2 text-ink-primary font-semibold shadow-lg"
                    : isHovered
                      ? "bg-surface-2/95 text-ink-primary font-medium"
                      : "bg-canvas/88 text-ink-secondary hover:text-ink-primary"
                }`}
                style={{
                  opacity: 0,
                  borderColor: isSelected
                    ? node.color
                    : isHovered
                      ? `${node.color}99`
                      : "rgba(255,255,255,0.1)",
                }}
              >
                {shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Dedicated Non-Overlapping Celestial & Repository Inspector Panel */}
      <div className="w-full lg:w-[340px] xl:w-[370px] border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-surface-1 p-6 flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {inspectorFocus?.type === "project" && selectedRepo ? (
            <motion.div
              key={`repo-${selectedRepo.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Header */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                    <Layers className="w-3.5 h-3.5 text-accent" />
                    <span>{isVi ? "Chi tiết Vệ tinh" : "Moon Inspector"}</span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-sans font-medium rounded-md border ${activePalette.badge}`}
                  >
                    {selectedRepo.language}
                  </span>
                </div>

                <div>
                  {selectedRepoSpec?.flagshipCode && (
                    <div className="mb-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-accent/12 border border-accent/35 text-[11px] font-sans font-medium text-accent">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                      <span>
                        {isVi ? "Mã nguồn của dự án" : "Source for mission"}{" "}
                        <span className="font-mono tabular">{selectedRepoSpec.flagshipCode}</span>
                      </span>
                    </div>
                  )}
                  <h4 className="text-lg font-sans font-semibold text-ink-primary tracking-tight break-words leading-snug">
                    {selectedRepo.name}
                  </h4>
                  <p className="text-xs font-mono text-ink-muted truncate mt-1">
                    {selectedRepo.fullName}
                  </p>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm font-sans text-ink-secondary leading-[1.65] border-l-2 border-accent/60 pl-3.5">
                {resolvedRepoDescription}
              </p>

              {/* Topics */}
              {selectedRepo.topics && selectedRepo.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedRepo.topics.slice(0, 6).map((topic) => (
                    <span
                      key={topic}
                      className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.08] text-[11px] font-mono text-ink-secondary"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              )}

              {/* Metrics (IBM Plex Mono strictly on numeric/date values, Be Vietnam Pro on labels) */}
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-white/[0.08]">
                <div>
                  <div className="flex items-center gap-1.5 text-ink-primary font-mono font-semibold text-sm tabular">
                    <Star className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span>{selectedRepo.stars}</span>
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Sao" : "Stars"}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-ink-primary font-mono font-semibold text-sm tabular">
                    <GitFork className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    <span>{selectedRepo.forks}</span>
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">Forks</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-ink-primary font-mono font-semibold text-xs tabular pt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    <span className="truncate">
                      {new Date(selectedRepo.updatedAt).toLocaleDateString(
                        isVi ? "vi-VN" : "en-US",
                        {
                          month: "short",
                          year: "2-digit",
                        }
                      )}
                    </span>
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Cập nhật" : "Updated"}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2.5">
                {selectedRepo.homepage && (
                  <a
                    href={selectedRepo.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 h-10 px-3 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-sans font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>{t(`${p}.live_demo`, { defaultValue: "Live Demo" })}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <a
                  href={selectedRepo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-10 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-ink-primary font-sans font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>{t(`${p}.view_repo`, { defaultValue: "Source" })}</span>
                </a>
              </div>
            </motion.div>
          ) : inspectorFocus?.type === "category" && selectedPlanetLayout ? (
            <motion.div
              key={`planet-${selectedPlanetLayout.name}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                    <Compass className="w-3.5 h-3.5 text-accent" />
                    <span>{isVi ? "Thông số Hành tinh" : "Planetary Telemetry"}</span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-sans font-medium rounded-md border ${activePalette.badge}`}
                  >
                    {getArchetypeLabel(selectedPlanetLayout.config.archetype, isVi)}
                  </span>
                </div>

                <div>
                  <h4 className="text-lg font-sans font-semibold text-ink-primary tracking-tight">
                    {selectedPlanetLayout.name}
                  </h4>
                  <p className="text-xs font-sans text-ink-muted mt-1">
                    {isVi
                      ? "Hệ hành tinh nhóm theo ngôn ngữ lập trình chính trên GitHub."
                      : "Planetary system grouped by primary GitHub language."}
                  </p>
                </div>
              </div>

              {/* Orbital & Axial Telemetry in IBM Plex Mono */}
              <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/[0.08]">
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {selectedPlanetRepos.length}
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Vệ tinh (Repos)" : "Moons (Repos)"}
                  </div>
                </div>
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {selectedPlanetRepos.reduce((sum, r) => sum + (r.stars || 0), 0)}
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Tổng lượt sao" : "Total Stars"}
                  </div>
                </div>
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {selectedPlanetLayout.config.axialTiltDeg.toFixed(1)}°
                    {selectedPlanetLayout.config.spinDir < 0 ? " R" : ""}
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Độ nghiêng trục" : "Axial Obliquity"}
                  </div>
                </div>
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {(selectedPlanetLayout.semiMajorAxis / 10).toFixed(2)} AU
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Bán kính quỹ đạo" : "Orbital Radius"}
                  </div>
                </div>
              </div>

              {/* Quick-jump Moon Chips */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                  {isVi ? "Vệ tinh đang quay quanh" : "Orbiting Repository Moons"}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-[180px] overflow-y-auto pr-1">
                  {selectedPlanetRepos.map((repo) => {
                    const moonNode = nodes.find((n) => n.id === `repo-${repo.id}`);
                    return (
                      <button
                        key={repo.id}
                        type="button"
                        onClick={() => moonNode && handleSelectNode(moonNode)}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-accent/45 text-xs font-sans text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
                      >
                        {repo.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ) : inspectorFocus?.type === "root" ? (
            <motion.div
              key="sun-root"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                    <Orbit className="w-3.5 h-3.5 text-accent" />
                    <span>{isVi ? "Ngôi sao Trung tâm" : "Central Star"}</span>
                  </span>
                  <span className="px-2.5 py-0.5 text-[11px] font-sans font-medium rounded-md border text-accent bg-accent/10 border-accent/25">
                    {isVi ? "Quang cầu G2V" : "G2V Photosphere"}
                  </span>
                </div>

                <div>
                  <h4 className="text-lg font-sans font-semibold text-ink-primary tracking-tight">
                    LVSTANTS
                  </h4>
                  <p className="text-xs font-sans text-ink-muted mt-1">
                    {isVi
                      ? "Tâm hấp dẫn điều phối toàn bộ kho mã nguồn mở GitHub theo quỹ đạo Kepler."
                      : "Gravitational core orchestrating all GitHub open-source repositories in Keplerian orbits."}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/[0.08]">
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {normalizedRepos.length}
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Tổng kho mã nguồn" : "Total Repositories"}
                  </div>
                </div>
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {layout.planets.length}
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Hành tinh ngôn ngữ" : "Language Planets"}
                  </div>
                </div>
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    {totalStarsAll}
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Tổng lượt sao" : "Total Stars"}
                  </div>
                </div>
                <div>
                  <div className="text-ink-primary font-mono font-semibold text-sm tabular">
                    7.25°
                  </div>
                  <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                    {isVi ? "Độ nghiêng trục" : "Solar Obliquity"}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-[11px] font-sans font-medium uppercase tracking-[0.12em] text-ink-muted">
                  {isVi ? "Bay tới hành tinh" : "Jump to Planet"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {layout.planets.map((pl) => {
                    const pNode = nodes.find((n) => n.id === `cat-${pl.name}`);
                    const count = categoryReposMap.get(pl.name)?.length ?? 0;
                    return (
                      <button
                        key={pl.name}
                        type="button"
                        onClick={() => pNode && handleSelectNode(pNode)}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-accent/45 text-xs font-sans text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <span>{pl.name}</span>
                        <span className="font-mono text-[10px] text-ink-muted tabular">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center text-xs font-sans text-ink-muted text-center">
              {isVi
                ? "Chọn một thiên thể hoặc vệ tinh dự án trong Hệ Mặt Trời 3D"
                : "Select a celestial body or project moon in the 3D Solar System"}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
