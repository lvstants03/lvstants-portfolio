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
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { GitHubRepo } from "@/app/api/github/route";
import {
  createSunTextures,
  createOceanPlanetTextures,
  createGasGiantTextures,
  createDesertPlanetTextures,
  createObsidianPlanetTextures,
  createCrateredMoonTextures,
} from "@/utils/solar-system-textures";

interface ProjectsGraphViewProps {
  repos: GitHubRepo[];
}

interface CelestialNodeData {
  id: string;
  name: string;
  type: "root" | "category" | "project";
  position: THREE.Vector3;
  color: string;
  category?: string;
  count?: number;
  repo?: GitHubRepo;
}

interface CelestialEdgeData {
  id: string;
  fromId: string;
  toId: string;
  curve: THREE.QuadraticBezierCurve3;
  color: string;
  category?: string;
  type: "core-planet" | "planet-repo";
  repoId?: number;
}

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

function createGlowTexture(hex: string): THREE.CanvasTexture {
  const size = 128;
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
    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`);
    gradient.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.42)`);
    gradient.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.1)`);
    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createOrbitRing(
  radius: number,
  colorHex: string,
  opacity: number,
  segments = 128
): THREE.LineLoop {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(theta) * radius, 0, Math.sin(theta) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return new THREE.LineLoop(geometry, material);
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 12.5, 31);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

export default function ProjectsGraphView({ repos }: ProjectsGraphViewProps) {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const p = "projects.projects";

  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const mountRef = useRef<HTMLDivElement>(null);
  const labelElsRef = useRef<Map<string, HTMLButtonElement | HTMLDivElement>>(new Map());

  // Mutable refs for animation loop without causing React re-renders
  const selectedRepoIdRef = useRef<number | null>(null);
  const hoveredNodeIdRef = useRef<string | null>(null);
  const autoRotateRef = useRef(true);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const flyTargetCamRef = useRef<THREE.Vector3 | null>(null);
  const flyTargetLookRef = useRef<THREE.Vector3 | null>(null);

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

  useEffect(() => {
    selectedRepoIdRef.current = selectedRepo?.id ?? null;
  }, [selectedRepo]);

  useEffect(() => {
    hoveredNodeIdRef.current = hoveredNodeId;
  }, [hoveredNodeId]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Build deterministic 3D Celestial Orbital Coordinates
  const { nodes, edges, planetTilts } = useMemo(() => {
    const computedNodes: CelestialNodeData[] = [];
    const computedEdges: CelestialEdgeData[] = [];
    const tilts: Array<{
      id: string;
      radius: number;
      tiltX: number;
      tiltZ: number;
      color: string;
      center: THREE.Vector3;
      subRadius: number;
      subTiltX: number;
      subTiltZ: number;
    }> = [];

    const rootNode: CelestialNodeData = {
      id: "root",
      name: "LVSTANTS",
      type: "root",
      position: new THREE.Vector3(0, 0, 0),
      color: "#E5B85C",
    };
    computedNodes.push(rootNode);

    const groups: Record<string, GitHubRepo[]> = {};
    validRepos.forEach((repo) => {
      const lang = repo.language || "Other";
      if (!groups[lang]) groups[lang] = [];
      groups[lang].push(repo);
    });

    const categories = Object.keys(groups);
    const catCount = Math.max(categories.length, 1);

    const planetOrbitRadius = catCount === 1 ? 6.5 : 10.6;
    const presetTilts: Array<[number, number]> = [
      [0.28, -0.18],
      [-0.32, 0.24],
      [0.18, 0.34],
      [-0.22, -0.3],
      [0.36, 0.12],
    ];

    categories.forEach((cat, cIdx) => {
      const palette = getLangPalette(cat);
      const baseAngle = (cIdx / catCount) * Math.PI * 2 - Math.PI / 6;
      const [tiltX, tiltZ] = presetTilts[cIdx % presetTilts.length];

      const planeEuler = new THREE.Euler(tiltX, 0, tiltZ, "XYZ");
      const planetPos = new THREE.Vector3(
        Math.cos(baseAngle) * planetOrbitRadius,
        0,
        Math.sin(baseAngle) * planetOrbitRadius
      ).applyEuler(planeEuler);

      const catNode: CelestialNodeData = {
        id: `cat-${cat}`,
        name: cat,
        type: "category",
        position: planetPos,
        color: palette.hex,
        category: cat,
        count: groups[cat].length,
      };
      computedNodes.push(catNode);

      // Curved arc from Core to Planet
      const midCorePlanet = planetPos.clone().multiplyScalar(0.5);
      midCorePlanet.y += (cIdx % 2 === 0 ? 1 : -1) * 1.45;
      computedEdges.push({
        id: `edge-root-${cat}`,
        fromId: rootNode.id,
        toId: catNode.id,
        curve: new THREE.QuadraticBezierCurve3(
          rootNode.position.clone(),
          midCorePlanet,
          planetPos.clone()
        ),
        color: palette.hex,
        category: cat,
        type: "core-planet",
      });

      const catRepos = groups[cat];
      const subOrbitRadius = catRepos.length <= 2 ? 3.5 : Math.min(5.2, 3.6 + catRepos.length * 0.24);
      const subTiltX = tiltX + (cIdx % 2 === 0 ? 0.35 : -0.32);
      const subTiltZ = tiltZ + (cIdx % 2 === 0 ? -0.25 : 0.28);
      const subEuler = new THREE.Euler(subTiltX, 0, subTiltZ, "XYZ");

      tilts.push({
        id: catNode.id,
        radius: planetOrbitRadius,
        tiltX,
        tiltZ,
        color: palette.hex,
        center: planetPos.clone(),
        subRadius: subOrbitRadius,
        subTiltX,
        subTiltZ,
      });

      catRepos.forEach((repo, rIdx) => {
        const satAngle = (rIdx / Math.max(catRepos.length, 1)) * Math.PI * 2 + cIdx * 0.7;
        const localOffset = new THREE.Vector3(
          Math.cos(satAngle) * subOrbitRadius,
          Math.sin(satAngle * 2) * 0.45,
          Math.sin(satAngle) * subOrbitRadius
        ).applyEuler(subEuler);

        const satPos = planetPos.clone().add(localOffset);

        const satNode: CelestialNodeData = {
          id: `repo-${repo.id}`,
          name: repo.name,
          type: "project",
          position: satPos,
          color: palette.hex,
          category: cat,
          repo,
        };
        computedNodes.push(satNode);

        // Curved arc from Planet to Satellite
        const midPlanetSat = planetPos.clone().lerp(satPos, 0.5);
        midPlanetSat.y += 0.65;
        computedEdges.push({
          id: `edge-${cat}-${repo.id}`,
          fromId: catNode.id,
          toId: satNode.id,
          curve: new THREE.QuadraticBezierCurve3(
            planetPos.clone(),
            midPlanetSat,
            satPos.clone()
          ),
          color: palette.hex,
          category: cat,
          type: "planet-repo",
          repoId: repo.id,
        });
      });
    });

    return { nodes: computedNodes, edges: computedEdges, planetTilts: tilts };
  }, [validRepos]);

  // Smooth cinematic fly-to when user clicks a repo or planet
  const flyToNode = useCallback((node: CelestialNodeData) => {
    if (node.type === "root") {
      flyTargetLookRef.current = DEFAULT_TARGET.clone();
      flyTargetCamRef.current = DEFAULT_CAMERA_POS.clone();
      return;
    }

    const pos = node.position.clone();
    const radialDir = pos.clone().normalize();
    if (radialDir.lengthSq() < 0.001) radialDir.set(0, 0, 1);

    const distance = node.type === "category" ? 10.5 : 8.8;
    const desiredCam = pos
      .clone()
      .addScaledVector(radialDir, distance)
      .add(new THREE.Vector3(0, 3.2, 0));

    flyTargetLookRef.current = pos.clone().multiplyScalar(0.72);
    flyTargetCamRef.current = desiredCam;
  }, []);

  const handleSelectNode = useCallback(
    (node: CelestialNodeData) => {
      if (node.type === "project" && node.repo) {
        setSelectedRepo(node.repo);
      }
      flyToNode(node);
    },
    [flyToNode]
  );

  const handleZoomIn = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    flyTargetCamRef.current = null;
    flyTargetLookRef.current = null;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextDist = Math.max(ctrl.minDistance, dir.length() * 0.82);
    dir.setLength(nextDist);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const handleZoomOut = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    flyTargetCamRef.current = null;
    flyTargetLookRef.current = null;
    const dir = cam.position.clone().sub(ctrl.target);
    const nextDist = Math.min(ctrl.maxDistance, dir.length() * 1.22);
    dir.setLength(nextDist);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  const handleResetView = () => {
    flyTargetLookRef.current = DEFAULT_TARGET.clone();
    flyTargetCamRef.current = DEFAULT_CAMERA_POS.clone();
    setAutoRotate(true);
  };

  // Three.js WebGL Scene Setup & Animation Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 580;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 240);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 7;
    controls.maxDistance = 56;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 0.42;
    controls.target.copy(DEFAULT_TARGET);
    controlsRef.current = controls;

    // Cancel fly-to if user manually drags/zooms
    const onControlStart = () => {
      flyTargetCamRef.current = null;
      flyTargetLookRef.current = null;
    };
    controls.addEventListener("start", onControlStart);

    // Authentic Solar System Lighting: Sun PointLight at origin + subtle cosmic fill
    const ambientLight = new THREE.AmbientLight(0xd4d4d8, 0.36);
    scene.add(ambientLight);

    const sunLight = new THREE.PointLight(0xfff1cc, 6.2, 85, 1.15);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(18, 22, 16);
    scene.add(rimLight);

    const backLight = new THREE.DirectionalLight(0xe5b85c, 0.32);
    backLight.position.set(-20, -14, -18);
    scene.add(backLight);

    // Texture tracking for clean WebGL disposal
    const textureCache = new Map<string, THREE.CanvasTexture>();
    const disposableTextures: THREE.Texture[] = [];
    const registerTex = (tex?: THREE.CanvasTexture) => {
      if (tex) disposableTextures.push(tex);
      return tex;
    };
    const getGlow = (hex: string) => {
      if (!textureCache.has(hex)) {
        textureCache.set(hex, createGlowTexture(hex));
      }
      return textureCache.get(hex)!;
    };

    // 1. Deep Cosmic Starfield
    const starCount = width < 768 ? 350 : 600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starPalette = [
      new THREE.Color("#F5F5F4"),
      new THREE.Color("#E5B85C"),
      new THREE.Color("#7DD3FC"),
      new THREE.Color("#A1A1AA"),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 46 + Math.random() * 62;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const c = starPalette[i % starPalette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.24,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const starfield = new THREE.Points(starGeo, starMat);
    scene.add(starfield);

    // 2. Central Star — The Sun ("LVSTANTS") with Photosphere Plasma + Solar Corona
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const sunTex = createSunTextures();
    registerTex(sunTex.map);

    const coreSphereGeo = new THREE.SphereGeometry(1.92, 48, 48);
    const coreSphereMat = new THREE.MeshBasicMaterial({
      map: sunTex.map,
    });
    const coreMesh = new THREE.Mesh(coreSphereGeo, coreSphereMat);
    coreMesh.userData = { nodeId: "root" };
    coreGroup.add(coreMesh);

    // Delicate equatorial heliosphere guide ring
    const helioRingGeo = new THREE.TorusGeometry(2.75, 0.015, 10, 96);
    const helioRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#E5B85C"),
      transparent: true,
      opacity: 0.28,
    });
    const helioRing = new THREE.Mesh(helioRingGeo, helioRingMat);
    helioRing.rotation.set(Math.PI / 2.25, 0.14, 0);
    coreGroup.add(helioRing);

    // Multi-layer Solar Corona Halo (hot inner core + warm outer bloom)
    const innerCoronaMat = new THREE.SpriteMaterial({
      map: getGlow("#FFF3C4"),
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerCorona = new THREE.Sprite(innerCoronaMat);
    innerCorona.scale.set(7.6, 7.6, 1);
    coreGroup.add(innerCorona);

    const coreGlowMat = new THREE.SpriteMaterial({
      map: getGlow("#E5B85C"),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreGlow = new THREE.Sprite(coreGlowMat);
    coreGlow.scale.set(13.5, 13.5, 1);
    coreGroup.add(coreGlow);

    // 3. Inclined Orbital Paths (Main Planetary Orbits & Lunar Sub-Orbits)
    planetTilts.forEach((tInfo) => {
      const mainOrbit = createOrbitRing(tInfo.radius, tInfo.color, 0.16);
      mainOrbit.rotation.set(tInfo.tiltX, 0, tInfo.tiltZ);
      scene.add(mainOrbit);

      const subOrbit = createOrbitRing(tInfo.subRadius, tInfo.color, 0.12, 72);
      subOrbit.position.copy(tInfo.center);
      subOrbit.rotation.set(tInfo.subTiltX, 0, tInfo.subTiltZ);
      scene.add(subOrbit);
    });

    // 4. Interactive Textured Planets & Cratered Moons
    const interactiveMeshes: THREE.Object3D[] = [coreMesh];
    const spinningBodies: Array<{ mesh: THREE.Object3D; speed: number }> = [
      { mesh: coreMesh, speed: 0.12 },
    ];
    const nodeMeshMap = new Map<
      string,
      {
        mesh: THREE.Object3D;
        glow: THREE.Sprite;
        data: CelestialNodeData;
        baseScale: number;
      }
    >();
    nodeMeshMap.set("root", {
      mesh: coreMesh,
      glow: coreGlow,
      data: nodes[0],
      baseScale: 1,
    });

    const satSphereGeo = new THREE.SphereGeometry(0.46, 28, 28);

    nodes.forEach((node, nIdx) => {
      if (node.type === "root") return;

      if (node.type === "category") {
        // Distinct planetary anatomy per programming language
        const planetGroup = new THREE.Group();
        planetGroup.position.copy(node.position);
        scene.add(planetGroup);

        let texSet;
        let radius = 1.05;
        let axialTiltZ = 0.22;

        if (node.name === "TypeScript") {
          // Oceanic Earth-like planet with continents & drifting clouds
          texSet = createOceanPlanetTextures();
          radius = 1.12;
          axialTiltZ = 0.38;
        } else if (node.name === "Python") {
          // Saturn-like Ringed Gas Giant with banded atmosphere & Cassini ring
          texSet = createGasGiantTextures();
          radius = 1.18;
          axialTiltZ = 0.44;
        } else if (node.name === "JavaScript") {
          // Amber Mars-like Desert planet with canyons & craters
          texSet = createDesertPlanetTextures();
          radius = 1.04;
          axialTiltZ = 0.28;
        } else {
          texSet = createObsidianPlanetTextures();
          radius = 0.98;
          axialTiltZ = 0.18;
        }

        registerTex(texSet.map);
        registerTex(texSet.bumpMap);
        registerTex(texSet.cloudMap);
        registerTex(texSet.ringMap);

        const pGeo = new THREE.SphereGeometry(radius, 40, 40);
        const pMat = new THREE.MeshStandardMaterial({
          map: texSet.map,
          bumpMap: texSet.bumpMap,
          bumpScale: 0.06,
          roughness: node.name === "TypeScript" ? 0.62 : 0.82,
          metalness: 0.08,
        });
        const planetMesh = new THREE.Mesh(pGeo, pMat);
        planetMesh.rotation.z = axialTiltZ;
        planetMesh.userData = { nodeId: node.id };
        planetGroup.add(planetMesh);
        interactiveMeshes.push(planetMesh);
        spinningBodies.push({ mesh: planetMesh, speed: 0.24 + (nIdx % 3) * 0.06 });

        // Independent Cloud Layer for Oceanic Earth-like planet (TypeScript)
        if (texSet.cloudMap) {
          const cloudGeo = new THREE.SphereGeometry(radius * 1.032, 36, 36);
          const cloudMat = new THREE.MeshStandardMaterial({
            map: texSet.cloudMap,
            transparent: true,
            opacity: 0.82,
            depthWrite: false,
            roughness: 0.95,
          });
          const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
          cloudMesh.rotation.z = axialTiltZ;
          planetGroup.add(cloudMesh);
          spinningBodies.push({ mesh: cloudMesh, speed: 0.34 });
        }

        // Textured Planetary Ring with Cassini Division for Gas Giant (Python)
        if (texSet.ringMap) {
          const ringPlaneGeo = new THREE.PlaneGeometry(radius * 4.2, radius * 4.2);
          const ringPlaneMat = new THREE.MeshBasicMaterial({
            map: texSet.ringMap,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const ringDisc = new THREE.Mesh(ringPlaneGeo, ringPlaneMat);
          ringDisc.rotation.set(Math.PI / 2 - 0.36, 0.16, 0.28);
          planetGroup.add(ringDisc);
        }

        const glowMat = new THREE.SpriteMaterial({
          map: getGlow(node.color),
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const glow = new THREE.Sprite(glowMat);
        glow.position.copy(node.position);
        glow.scale.set(5.4, 5.4, 1);
        scene.add(glow);

        nodeMeshMap.set(node.id, { mesh: planetGroup, glow, data: node, baseScale: 1 });
      } else if (node.type === "project") {
        // Cratered Lunar Satellite for each GitHub Repository
        const moonTex = createCrateredMoonTextures(node.color, 900 + nIdx * 137);
        registerTex(moonTex.map);
        registerTex(moonTex.bumpMap);

        const mat = new THREE.MeshStandardMaterial({
          map: moonTex.map,
          bumpMap: moonTex.bumpMap,
          bumpScale: 0.055,
          roughness: 0.88,
          metalness: 0.1,
        });
        const mesh = new THREE.Mesh(satSphereGeo, mat);
        mesh.position.copy(node.position);
        mesh.userData = { nodeId: node.id };
        scene.add(mesh);
        interactiveMeshes.push(mesh);
        spinningBodies.push({ mesh, speed: 0.18 + (nIdx % 4) * 0.05 });

        const glowMat = new THREE.SpriteMaterial({
          map: getGlow(node.color),
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const glow = new THREE.Sprite(glowMat);
        glow.position.copy(node.position);
        glow.scale.set(2.3, 2.3, 1);
        scene.add(glow);

        nodeMeshMap.set(node.id, { mesh, glow, data: node, baseScale: 1 });
      }
    });

    // Selected Satellite Target Reticle Ring
    const reticleGeo = new THREE.TorusGeometry(0.76, 0.028, 10, 48);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#E5B85C"),
      transparent: true,
      opacity: 0.9,
    });
    const reticleRing = new THREE.Mesh(reticleGeo, reticleMat);
    reticleRing.visible = false;
    scene.add(reticleRing);

    // 5. 3D Curved Connections + Animated Energy Pulses
    const edgeVisuals: Array<{
      line: THREE.Line;
      material: THREE.LineBasicMaterial;
      pulse: THREE.Sprite;
      pulseMat: THREE.SpriteMaterial;
      data: CelestialEdgeData;
      phase: number;
      speed: number;
    }> = [];

    edges.forEach((edge, idx) => {
      const pts = edge.curve.getPoints(36);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(edge.color),
        transparent: true,
        opacity: edge.type === "core-planet" ? 0.35 : 0.2,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);

      const pulseMat = new THREE.SpriteMaterial({
        map: getGlow(edge.color),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pulse = new THREE.Sprite(pulseMat);
      pulse.scale.set(0.65, 0.65, 1);
      scene.add(pulse);

      edgeVisuals.push({
        line,
        material: mat,
        pulse,
        pulseMat,
        data: edge,
        phase: (idx * 0.23) % 1,
        speed: edge.type === "core-planet" ? 0.22 : 0.32,
      });
    });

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
      if (dist > 6) return; // Was a drag, not a click
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const nodeId = hits[0].object.userData?.nodeId as string | undefined;
        const found = nodeId ? nodeMeshMap.get(nodeId) : undefined;
        if (found) {
          handleSelectNode(found.data);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation Loop (auto-pauses when scrolled off-screen or tab hidden)
    const clock = new THREE.Clock();
    const projected = new THREE.Vector3();
    let frameId = 0;
    let isInView = true;
    let isActive = !document.hidden;

    const animate = () => {
      if (!isInView || !isActive) return;
      frameId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Gentle axial rotation for Sun, planets, clouds, and moons
      starfield.rotation.y += dt * 0.012;
      helioRing.rotation.z += dt * 0.08;
      for (const body of spinningBodies) {
        body.mesh.rotation.y += dt * body.speed;
      }

      // Smooth Camera Fly-To
      if (flyTargetCamRef.current && flyTargetLookRef.current) {
        camera.position.lerp(flyTargetCamRef.current, 0.065);
        controls.target.lerp(flyTargetLookRef.current, 0.075);
        if (
          camera.position.distanceTo(flyTargetCamRef.current) < 0.08 &&
          controls.target.distanceTo(flyTargetLookRef.current) < 0.05
        ) {
          flyTargetCamRef.current = null;
          flyTargetLookRef.current = null;
        }
      }

      controls.update();

      const activeRepoId = selectedRepoIdRef.current;
      const activeNodeId = activeRepoId ? `repo-${activeRepoId}` : null;
      const hoverId = hoveredNodeIdRef.current;

      // Determine active category for highlighting
      let activeCategory: string | undefined;
      if (hoverId) {
        activeCategory = nodeMeshMap.get(hoverId)?.data.category;
      } else if (activeNodeId) {
        activeCategory = nodeMeshMap.get(activeNodeId)?.data.category;
      }

      // Update reticle & node scales
      let reticlePlaced = false;
      nodeMeshMap.forEach(({ mesh, glow, data }) => {
        const isSelected = data.id === activeNodeId;
        const isHovered = data.id === hoverId;
        const isSameCat = activeCategory && data.category === activeCategory;

        const targetScale =
          data.type === "root"
            ? 1 + Math.sin(elapsed * 2) * 0.025
            : isSelected
              ? 1.48
              : isHovered
                ? 1.32
                : 1;
        mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);

        const glowBase =
          data.type === "root" ? 11.5 : data.type === "category" ? 5.2 : 2.4;
        const glowMult = isSelected ? 1.65 : isHovered ? 1.4 : isSameCat ? 1.15 : 0.85;
        glow.scale.set(glowBase * glowMult, glowBase * glowMult, 1);

        if (isSelected && data.type === "project") {
          reticleRing.visible = true;
          reticleRing.position.copy(data.position);
          reticleRing.rotation.x = elapsed * 0.9;
          reticleRing.rotation.y = elapsed * 1.25;
          reticleMat.color.set(data.color);
          reticlePlaced = true;
        }
      });
      if (!reticlePlaced) {
        reticleRing.visible = false;
      }

      // Update edges & animated data pulses
      edgeVisuals.forEach((ev) => {
        const isHighlighted =
          (ev.data.type === "planet-repo" &&
            (ev.data.repoId === activeRepoId || ev.data.toId === hoverId)) ||
          (ev.data.type === "core-planet" &&
            activeCategory &&
            ev.data.category === activeCategory);

        ev.material.opacity = isHighlighted
          ? 0.88
          : ev.data.type === "core-planet"
            ? 0.24
            : 0.14;

        ev.phase = (ev.phase + dt * ev.speed * (isHighlighted ? 1.55 : 0.8)) % 1;
        ev.data.curve.getPoint(ev.phase, ev.pulse.position);
        ev.pulseMat.opacity = isHighlighted ? 0.95 : ev.data.type === "core-planet" ? 0.4 : 0.18;
        const pScale = isHighlighted ? 0.88 : 0.45;
        ev.pulse.scale.set(pScale, pScale, 1);
      });

      renderer.render(scene, camera);

      // Project 3D positions to crisp HTML overlay labels (zero React re-renders!)
      const canvasW = renderer.domElement.clientWidth;
      const canvasH = renderer.domElement.clientHeight;
      nodes.forEach((node) => {
        const el = labelElsRef.current.get(node.id);
        if (!el) return;

        projected.copy(node.position);
        projected.y -= node.type === "root" ? 2.45 : node.type === "category" ? 1.55 : 0.95;
        projected.project(camera);

        if (projected.z > 1) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          return;
        }

        const sx = (projected.x * 0.5 + 0.5) * canvasW;
        const sy = (-projected.y * 0.5 + 0.5) * canvasH;

        const dist = camera.position.distanceTo(node.position);
        const depthFactor = THREE.MathUtils.clamp(1.28 - dist / 55, 0.52, 1);
        const isFocus = node.id === activeNodeId || node.id === hoverId || node.type !== "project";
        const opacity = isFocus ? Math.min(1, depthFactor + 0.25) : depthFactor * 0.82;

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, 0) scale(${(
          0.78 +
          depthFactor * 0.24
        ).toFixed(3)})`;
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = String(Math.round((1 - projected.z) * 100));
        el.style.pointerEvents = "auto";
      });
    };

    const syncLoop = () => {
      window.cancelAnimationFrame(frameId);
      if (isInView && isActive) {
        clock.getDelta();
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
      isActive = !document.hidden;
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
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          obj.material?.dispose();
        }
      });
      textureCache.forEach((tex) => tex.dispose());
      disposableTextures.forEach((tex) => tex.dispose());
      renderer.dispose();
    };
  }, [nodes, edges, planetTilts, handleSelectNode]);

  const activePalette = getLangPalette(selectedRepo?.language);

  return (
    <div className="surface-panel rounded-2xl overflow-hidden select-none flex flex-col lg:flex-row">
      {/* Left: 3D WebGL Solar System Stage */}
      <div className="relative flex-1 min-h-[480px] lg:h-[620px] bg-[#060608] overflow-hidden">
        {/* Subtle Cosmic Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(229, 184, 92, 0.05) 0%, rgba(6, 6, 8, 0) 58%, rgba(6, 6, 8, 0.65) 100%)",
          }}
          aria-hidden="true"
        />

        {/* Top-Left HUD Badge (Crisp Be Vietnam Pro — No AI mono Vietnamese) */}
        <div className="hidden sm:flex absolute top-4 left-4 z-20 items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-1/90 border border-white/[0.08] text-xs font-medium text-ink-secondary">
          <Orbit className="w-3.5 h-3.5 text-accent shrink-0" />
          <span>
            {isVi
              ? "Hệ Mặt Trời 3D · Kéo xoay 360° · Nhấp thiên thể để bay tới"
              : "3D Solar System · Drag to orbit 360° · Click any body to focus"}
          </span>
        </div>

        {/* Bottom-Left Pure Geometric SVG Celestial Legend (ZERO emojis) */}
        <div className="hidden sm:flex absolute bottom-4 left-4 z-20 items-center gap-4 px-3.5 py-2 rounded-lg bg-surface-1/90 border border-white/[0.08] text-[11px] font-medium text-ink-secondary">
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
              <circle cx="8" cy="8" r="4.2" fill="#7DD3FC" fillOpacity="0.8" />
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
            onClick={() => setAutoRotate((prev) => !prev)}
            title={autoRotate ? (isVi ? "Tạm dừng xoay" : "Pause orbit") : isVi ? "Tự động xoay" : "Auto orbit"}
            aria-label="Toggle auto rotate"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              autoRotate
                ? "text-accent bg-accent/10"
                : "text-ink-secondary hover:text-ink-primary hover:bg-white/[0.07]"
            }`}
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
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
          <div className="w-full h-full flex items-center justify-center p-6 text-center text-xs font-mono text-ink-muted">
            {isVi
              ? "Trình duyệt không hỗ trợ WebGL. Vui lòng chuyển sang chế độ Bảng dữ liệu."
              : "WebGL is unavailable on this browser. Please switch to Table view."}
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Projected 3D Crisp HTML Labels Overlay */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {nodes.map((node) => {
            const isSelected = node.type === "project" && selectedRepo?.id === node.repo?.id;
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
                  className="absolute top-0 left-0 px-2.5 py-0.5 rounded-md bg-canvas/92 border border-accent/45 text-accent text-[10px] font-mono font-semibold tracking-[0.14em] uppercase cursor-pointer transition-colors hover:border-accent will-change-transform"
                  style={{ opacity: 0 }}
                >
                  LVSTANTS · {validRepos.length}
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
                  className="absolute top-0 left-0 px-2.5 py-0.5 rounded-md bg-canvas/92 border text-[10px] font-mono font-medium text-ink-primary cursor-pointer whitespace-nowrap transition-colors will-change-transform"
                  style={{
                    opacity: 0,
                    borderColor: isHovered ? node.color : `${node.color}55`,
                  }}
                >
                  {node.name} · {node.count}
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
                className={`absolute top-0 left-0 px-2 py-0.5 rounded-md text-[10px] font-mono whitespace-nowrap cursor-pointer transition-colors border will-change-transform ${
                  isSelected
                    ? "bg-surface-2 text-ink-primary font-semibold shadow-lg"
                    : isHovered
                      ? "bg-surface-2/95 text-ink-primary"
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

      {/* Right: Dedicated Non-Overlapping Inspector Panel */}
      <div className="w-full lg:w-[340px] xl:w-[370px] border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-surface-1 p-6 flex flex-col justify-between">
        <AnimatePresence mode="wait">
          {selectedRepo ? (
            <motion.div
              key={selectedRepo.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Header */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                    <Layers className="w-3.5 h-3.5 text-accent" />
                    <span>{isVi ? "Chi tiết Thiên thể" : "Celestial Inspector"}</span>
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-mono rounded-md border ${activePalette.badge}`}
                  >
                    {selectedRepo.language}
                  </span>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-ink-primary tracking-tight break-words leading-snug">
                    {selectedRepo.name}
                  </h4>
                  <p className="text-xs font-mono text-ink-muted truncate mt-1">
                    {selectedRepo.fullName}
                  </p>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm text-ink-secondary leading-[1.65] border-l-2 border-accent/60 pl-3.5">
                {selectedRepo.description}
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

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-4 py-4 border-y border-white/[0.08] tabular">
                <div>
                  <div className="flex items-center gap-1.5 text-ink-primary font-semibold text-sm">
                    <Star className="w-3.5 h-3.5 text-accent" />
                    <span>{selectedRepo.stars}</span>
                  </div>
                  <div className="text-[11px] font-mono text-ink-muted mt-0.5">Stars</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-ink-primary font-semibold text-sm">
                    <GitFork className="w-3.5 h-3.5 text-ink-muted" />
                    <span>{selectedRepo.forks}</span>
                  </div>
                  <div className="text-[11px] font-mono text-ink-muted mt-0.5">Forks</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-ink-primary font-semibold text-xs pt-0.5">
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
                  <div className="text-[11px] font-mono text-ink-muted mt-0.5">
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
                    className="flex-1 h-10 px-3 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>{t(`${p}.live_demo`, { defaultValue: "Live Demo" })}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <a
                  href={selectedRepo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-10 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-ink-primary font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>{t(`${p}.view_repo`, { defaultValue: "Source" })}</span>
                </a>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex items-center justify-center text-xs font-mono text-ink-muted">
              {isVi
                ? "Chọn một hành tinh dự án trong vũ trụ 3D"
                : "Select a project satellite in the 3D universe"}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
