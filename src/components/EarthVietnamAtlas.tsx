"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowUpRight,
  Compass,
  Globe2,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Waves,
  X,
} from "lucide-react";
import {
  ATLAS_STATIONS,
  AtlasCategory,
  AtlasStation,
  formatGeoCoords,
  getGlobeFocusRotation,
  GLOBAL_STATIONS,
  latLngToSphereVector,
  OffshoreIsland,
  SovereigntyArchipelago,
  VIETNAM_ARCHIPELAGOS,
  VIETNAM_MAJOR_ISLANDS,
  VIETNAM_STATIONS,
} from "@/data/earth-vietnam-atlas";
import {
  projectVietnamCoord,
  VIETNAM_MAP_BOUNDS,
  VIETNAM_PROVINCES,
  VietnamProvincePath,
  VietnamRegion,
} from "@/data/vietnam-map-paths";
import {
  LonLatRing,
  VIETNAM_GLOBE_RINGS,
  WORLD_BATHYMETRY_RINGS,
  WORLD_CONTINENT_RINGS,
} from "@/data/world-globe-outlines";
import {
  SEA_AREA_LABELS,
  SEA_BATHYMETRY_BANDS,
  SEA_NEIGHBOR_COUNTRIES,
  VIETNAM_OUTER_COASTLINE_D,
} from "@/data/sea-context-paths";
import { VIETNAM_RIVERS } from "@/data/vietnam-rivers";
import { getRealTimeLunarPhase } from "@/utils/lunar-phase";
import {
  clampVietnamMapPan,
  clientDeltaToSvgDelta,
  clientPointToSvgPoint,
  computeRegionPresetView,
  DEFAULT_MAP_ZOOM,
  matchActiveRegionPreset,
  MAX_MAP_ZOOM,
  MIN_MAP_ZOOM,
  VietnamMapViewport,
  VietnamMapZoomState,
  VietnamRegionPresetKey,
  ZOOM_STEP,
  zoomAroundSvgPoint,
} from "@/utils/vietnam-map-viewport";

type AtlasViewMode = "earth" | "vietnam";
type FilterKey = "all" | "hometown" | "production" | "hub" | "credential";

const REGION_PRESET_KEYS: VietnamRegionPresetKey[] = [
  "all",
  "south",
  "central",
  "north",
  "islands",
];

const REGION_PRESET_LABELS: Record<VietnamRegionPresetKey, { vi: string; en: string }> = {
  all: { vi: "Toàn quốc", en: "All Vietnam" },
  south: { vi: "Miền Nam", en: "South" },
  central: { vi: "Miền Trung", en: "Central" },
  north: { vi: "Miền Bắc", en: "North" },
  islands: { vi: "Hoàng Sa · Trường Sa", en: "Hoang Sa & Truong Sa" },
};

function getCategoryColor(cat: AtlasCategory): string {
  switch (cat) {
    case "hometown":
      return "#F59E0B";
    case "hub":
      return "#E5B85C";
    case "production":
      return "#38BDF8";
    case "fintech":
      return "#34D399";
    case "personal":
      return "#C084FC";
    case "credential":
      return "#94A3B8";
  }
}

function getCategoryLabel(cat: AtlasCategory, isVi: boolean): string {
  switch (cat) {
    case "hometown":
      return isVi ? "Quê hương" : "Hometown";
    case "hub":
      return isVi ? "Trụ sở & Học vấn" : "Base & Education";
    case "production":
      return isVi ? "Hệ thống Production" : "Live Production";
    case "fintech":
      return isVi ? "FinTech & Hạ tầng" : "FinTech & Gateway";
    case "personal":
      return isVi ? "Dự án Cá nhân" : "Personal Lab";
    case "credential":
      return isVi ? "Chứng chỉ Quốc tế" : "Global Credential";
  }
}

function getRegionLabel(region: VietnamRegion, isVi: boolean): string {
  if (region === "north") return isVi ? "Miền Bắc" : "Northern Vietnam";
  if (region === "central") return isVi ? "Miền Trung" : "Central Vietnam";
  return isVi ? "Miền Nam" : "Southern Vietnam";
}

/**
 * Generates an adaptive equirectangular Earth texture (4096x2048 or 2048x1024) procedurally:
 * - Deep Warm Obsidian ocean with subtle graticule grid & static bathymetry shelves
 * - Muted slate-silver fill for world continents (1:50m)
 * - Luminous Champagne Gold highlight strictly for Vietnam (1:10m) + Hoang Sa & Truong Sa
 */
function buildEarthProceduralTexture(width: number, height: number): THREE.CanvasTexture {
  const scaleFactor = width / 2048;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep oceanic obsidian gradient
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
    oceanGrad.addColorStop(0, "#0A0E16");
    oceanGrad.addColorStop(0.5, "#070A11");
    oceanGrad.addColorStop(1, "#0A0E16");
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, width, height);

    const lonToX = (lon: number) => ((lon + 180) / 360) * width;
    const latToY = (lat: number) => ((90 - lat) / 180) * height;

    // Static global bathymetry shelves (-200m)
    ctx.fillStyle = "rgba(56, 189, 248, 0.032)";
    for (const ring of WORLD_BATHYMETRY_RINGS) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        if (i > 0 && Math.abs(ring[i][0] - ring[i - 1][0]) > 180) continue;
        const x = lonToX(ring[i][0]);
        const y = latToY(ring[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    // 15-degree Observatory graticule grid
    ctx.lineWidth = 0.85 * scaleFactor;
    for (let lon = -180; lon <= 180; lon += 15) {
      const x = lonToX(lon);
      ctx.strokeStyle = lon === 0 ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.036)";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = latToY(lat);
      ctx.strokeStyle = lat === 0 ? "rgba(229,184,92,0.12)" : "rgba(255,255,255,0.036)";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // World continent fills (crisp vector borders are rendered on top via 3D LineSegments)
    ctx.fillStyle = "#161B26";
    ctx.strokeStyle = "rgba(161, 161, 170, 0.24)";
    ctx.lineWidth = 0.9 * scaleFactor;
    for (const ring of WORLD_CONTINENT_RINGS) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        if (i > 0 && Math.abs(ring[i][0] - ring[i - 1][0]) > 180) continue;
        const x = lonToX(ring[i][0]);
        const y = latToY(ring[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Warm golden ambient halo centered on Vietnam (16°N, 107.5°E)
    const vnCenterX = lonToX(107.5);
    const vnCenterY = latToY(15.8);
    const haloRadius = 86 * scaleFactor;
    const vnHalo = ctx.createRadialGradient(vnCenterX, vnCenterY, 4 * scaleFactor, vnCenterX, vnCenterY, haloRadius);
    vnHalo.addColorStop(0, "rgba(229, 184, 92, 0.42)");
    vnHalo.addColorStop(0.45, "rgba(229, 184, 92, 0.14)");
    vnHalo.addColorStop(1, "rgba(229, 184, 92, 0)");
    ctx.fillStyle = vnHalo;
    ctx.beginPath();
    ctx.arc(vnCenterX, vnCenterY, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Detailed glowing Champagne Gold Vietnam landmass (1:10m)
    ctx.fillStyle = "#E5B85C";
    ctx.strokeStyle = "#FFF0C7";
    ctx.lineWidth = 1.6 * scaleFactor;
    for (const ring of VIETNAM_GLOBE_RINGS) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        const x = lonToX(ring[i][0]);
        const y = latToY(ring[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Hoang Sa & Truong Sa sovereign archipelagos glowing prominently in Champagne Gold on the 3D globe
    for (const arch of VIETNAM_ARCHIPELAGOS) {
      const ax = lonToX(arch.lng);
      const ay = latToY(arch.lat);
      const gRad = 24 * scaleFactor;
      const archGlow = ctx.createRadialGradient(ax, ay, 2 * scaleFactor, ax, ay, gRad);
      archGlow.addColorStop(0, "rgba(247, 223, 164, 0.48)");
      archGlow.addColorStop(0.55, "rgba(229, 184, 92, 0.16)");
      archGlow.addColorStop(1, "rgba(229, 184, 92, 0)");
      ctx.fillStyle = archGlow;
      ctx.beginPath();
      ctx.arc(ax, ay, gRad, 0, Math.PI * 2);
      ctx.fill();

      // Dashed golden sovereignty ring around archipelago on Earth texture
      ctx.save();
      ctx.setLineDash([3 * scaleFactor, 3 * scaleFactor]);
      ctx.strokeStyle = "rgba(247, 223, 164, 0.68)";
      ctx.lineWidth = 1.15 * scaleFactor;
      ctx.beginPath();
      ctx.arc(ax, ay, (arch.id === "truong-sa" ? 15 : 11) * scaleFactor, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Individual bright golden islets
      for (const islet of arch.islets) {
        const ix = lonToX(islet.lon);
        const iy = latToY(islet.lat);
        ctx.fillStyle = islet.major ? "#FFF3CC" : "#E5B85C";
        ctx.beginPath();
        ctx.arc(ix, iy, (islet.major ? 2.1 : 1.4) * scaleFactor, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Major offshore Vietnamese islands
    for (const isl of VIETNAM_MAJOR_ISLANDS) {
      const ix = lonToX(isl.lon);
      const iy = latToY(isl.lat);
      ctx.fillStyle = "#F7DFA4";
      ctx.beginPath();
      ctx.arc(ix, iy, 1.9 * scaleFactor, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Builds a single GPU LineSegments mesh from lon/lat rings with Great-Circle Subdivision
 * (max segment angle <= maxStepDeg) so long straight borders never sink into the sphere surface.
 */
function buildGlobeLineSegments(
  rings: LonLatRing[],
  radius: number,
  colorHex: number,
  opacity: number,
  maxStepDeg = 2.5
): THREE.LineSegments {
  const maxStepRad = (maxStepDeg * Math.PI) / 180;
  const positions: number[] = [];

  for (const ring of rings) {
    if (ring.length < 2) continue;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (Math.abs(b[0] - a[0]) > 180) continue;

      const pa = latLngToSphereVector(a[1], a[0], 1);
      const pb = latLngToSphereVector(b[1], b[0], 1);
      const va = new THREE.Vector3(pa.x, pa.y, pa.z);
      const vb = new THREE.Vector3(pb.x, pb.y, pb.z);
      const dot = THREE.MathUtils.clamp(va.dot(vb), -1, 1);
      const angle = Math.acos(dot);

      if (angle <= maxStepRad || angle < 1e-5) {
        positions.push(va.x * radius, va.y * radius, va.z * radius);
        positions.push(vb.x * radius, vb.y * radius, vb.z * radius);
      } else {
        const steps = Math.ceil(angle / maxStepRad);
        const sinAngle = Math.sin(angle);
        let prev = va.clone().multiplyScalar(radius);
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          let interp: THREE.Vector3;
          if (sinAngle > 1e-5) {
            const w1 = Math.sin((1 - t) * angle) / sinAngle;
            const w2 = Math.sin(t * angle) / sinAngle;
            interp = va.clone().multiplyScalar(w1).add(vb.clone().multiplyScalar(w2)).normalize().multiplyScalar(radius);
          } else {
            interp = va.clone().lerp(vb, t).normalize().multiplyScalar(radius);
          }
          positions.push(prev.x, prev.y, prev.z, interp.x, interp.y, interp.z);
          prev = interp;
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
  });
  return new THREE.LineSegments(geometry, material);
}

interface EarthGlobeCanvasProps {
  selectedStation: AtlasStation;
  onSelectStation: (station: AtlasStation) => void;
  onExpandVietnam: () => void;
  isZoomingIntoVietnam: boolean;
  isVi: boolean;
}

function EarthGlobeCanvas({
  selectedStation,
  onSelectStation,
  onExpandVietnam,
  isZoomingIntoVietnam,
  isVi,
}: EarthGlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef(selectedStation.id);
  const zoomingRef = useRef(isZoomingIntoVietnam);
  const isViRef = useRef(isVi);
  const targetRotRef = useRef(getGlobeFocusRotation(15.2, 107.6));
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  useEffect(() => {
    isViRef.current = isVi;
  }, [isVi]);

  useEffect(() => {
    selectedIdRef.current = selectedStation.id;
    targetRotRef.current = getGlobeFocusRotation(selectedStation.lat, selectedStation.lng);
  }, [selectedStation]);

  useEffect(() => {
    zoomingRef.current = isZoomingIntoVietnam;
    if (isZoomingIntoVietnam) {
      targetRotRef.current = getGlobeFocusRotation(15.5, 107.6);
    }
  }, [isZoomingIntoVietnam]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglLost(true);
      return;
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const nav = navigator as Navigator & { deviceMemory?: number };
    const isLowMemory = typeof nav.deviceMemory === "number" && nav.deviceMemory < 4;
    const isMobileViewport = window.innerWidth < 768;
    const maxTex = renderer.capabilities.maxTextureSize;
    const use4K = maxTex >= 4096 && !isMobileViewport && !isLowMemory;
    const texWidth = use4K ? 4096 : 2048;
    const texHeight = use4K ? 2048 : 1024;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const globeRadius = 1.85;
    const globeGroup = new THREE.Group();
    const initRot = getGlobeFocusRotation(15.2, 107.6);
    globeGroup.rotation.set(initRot.rotX, initRot.rotY, 0);
    scene.add(globeGroup);

    // Subtle Observatory Lighting
    const ambient = new THREE.AmbientLight(0xdce6f5, 1.35);
    scene.add(ambient);
    const sunLight = new THREE.DirectionalLight(0xfff1d0, 1.45);
    sunLight.position.set(5, 3, 6);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.55);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Earth Sphere with Adaptive Procedural Texture + Crisp 3D Vector LineSegments
    const earthTexture = buildEarthProceduralTexture(texWidth, texHeight);
    const earthGeo = new THREE.SphereGeometry(globeRadius, 96, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.78,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    const worldLines = buildGlobeLineSegments(
      WORLD_CONTINENT_RINGS,
      globeRadius * 1.0025,
      0xa1a1aa,
      0.42,
      2.5
    );
    const vnLines = buildGlobeLineSegments(
      VIETNAM_GLOBE_RINGS,
      globeRadius * 1.003,
      0xfff0c7,
      0.92,
      2.0
    );
    globeGroup.add(worldLines);
    globeGroup.add(vnLines);

    // Fresnel Lunar-Atmospheric Rim Shader
    const atmoGeo = new THREE.SphereGeometry(globeRadius * 1.055, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(1.0 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 2.8);
          vec3 col = mix(vec3(0.32, 0.62, 0.94), vec3(0.90, 0.72, 0.36), rim);
          gl_FragColor = vec4(col, rim * 0.52);
        }
      `,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    globeGroup.add(atmoMesh);

    // Subtle Outer Orbital Ring
    const ringGeo = new THREE.RingGeometry(globeRadius * 1.18, globeRadius * 1.186, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe5b85c,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
    });
    const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
    orbitalRing.rotation.x = Math.PI / 2 - 0.32;
    orbitalRing.rotation.y = 0.25;
    scene.add(orbitalRing);

    // Interactive Station Markers + Hit Targets (refined smaller radius to keep Vietnam coastline clear)
    const markerGeo = new THREE.SphereGeometry(0.024, 14, 14);
    const hitGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const markerMaterials: THREE.MeshBasicMaterial[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const pulseRings: { mesh: THREE.Mesh; phase: number; baseScale: number }[] = [];
    const pulseGeo = new THREE.RingGeometry(0.034, 0.044, 28);

    // Invisible Vietnam click-to-expand hotspot sphere right over Central Vietnam
    const vnHotspotVec = latLngToSphereVector(15.6, 107.6, globeRadius * 1.02);
    const vnHotspotGeo = new THREE.SphereGeometry(0.28, 12, 12);
    const vnHotspot = new THREE.Mesh(vnHotspotGeo, hitMat);
    vnHotspot.position.set(vnHotspotVec.x, vnHotspotVec.y, vnHotspotVec.z);
    vnHotspot.userData = { isVietnamZone: true };
    globeGroup.add(vnHotspot);
    hitMeshes.push(vnHotspot);

    const stationPositions = new Map<string, THREE.Vector3>();

    for (let i = 0; i < ATLAS_STATIONS.length; i++) {
      const station = ATLAS_STATIONS[i];
      const pos = latLngToSphereVector(station.lat, station.lng, globeRadius * 1.012);
      const vec = new THREE.Vector3(pos.x, pos.y, pos.z);
      stationPositions.set(station.id, vec);

      const colorHex = getCategoryColor(station.primaryCategory);
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
      markerMaterials.push(mat);

      const dot = new THREE.Mesh(markerGeo, mat);
      dot.position.copy(vec);
      if (station.id === "vn-hcm" || station.id === "vn-dong-thap") {
        dot.scale.setScalar(1.15);
      }
      globeGroup.add(dot);

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.copy(vec);
      hit.userData = { station };
      globeGroup.add(hit);
      hitMeshes.push(hit);

      // Pulsing beacon ring for Vietnam stations
      if (station.scope === "vietnam") {
        const pMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex),
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        });
        markerMaterials.push(pMat);
        const pRing = new THREE.Mesh(pulseGeo, pMat);
        pRing.position.copy(vec.clone().multiplyScalar(1.004));
        pRing.lookAt(vec.clone().multiplyScalar(2));
        globeGroup.add(pRing);
        pulseRings.push({
          mesh: pRing,
          phase: i * 0.9,
          baseScale: station.id === "vn-hcm" ? 1.05 : 0.85,
        });
      }
    }

    // Dedicated 3D Sovereignty Beacons for Hoang Sa & Truong Sa Archipelagos on the Globe
    const archMat = new THREE.MeshBasicMaterial({ color: 0xfff0c7 });
    markerMaterials.push(archMat);
    for (let aIdx = 0; aIdx < VIETNAM_ARCHIPELAGOS.length; aIdx++) {
      const arch = VIETNAM_ARCHIPELAGOS[aIdx];
      const aPos = latLngToSphereVector(arch.lat, arch.lng, globeRadius * 1.012);
      const aVec = new THREE.Vector3(aPos.x, aPos.y, aPos.z);

      // Render cluster dots for each major island in 3D space
      for (const islet of arch.islets) {
        if (!islet.major) continue;
        const ip = latLngToSphereVector(islet.lat, islet.lon, globeRadius * 1.012);
        const dot = new THREE.Mesh(markerGeo, archMat);
        dot.position.set(ip.x, ip.y, ip.z);
        dot.scale.setScalar(0.62);
        globeGroup.add(dot);
      }

      // Pulsing golden sovereignty ring
      const aRingMat = new THREE.MeshBasicMaterial({
        color: 0xe5b85c,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      });
      markerMaterials.push(aRingMat);
      const aRing = new THREE.Mesh(pulseGeo, aRingMat);
      aRing.position.copy(aVec.clone().multiplyScalar(1.005));
      aRing.lookAt(aVec.clone().multiplyScalar(2));
      globeGroup.add(aRing);
      pulseRings.push({
        mesh: aRing,
        phase: 2.2 + aIdx * 1.1,
        baseScale: arch.id === "truong-sa" ? 1.05 : 0.88,
      });

      // Clickable hover hotspot -> clicking expands straight into Vietnam & Islands map
      const aHit = new THREE.Mesh(hitGeo, hitMat);
      aHit.position.copy(aVec);
      aHit.scale.setScalar(1.25);
      aHit.userData = { archipelago: arch };
      globeGroup.add(aHit);
      hitMeshes.push(aHit);
    }

    // 3D Curved Telemetry Arcs connecting Vietnam stations & Global certs to Ho Chi Minh City Hub
    const hcmVec = stationPositions.get("vn-hcm");
    const arcGeometries: THREE.BufferGeometry[] = [];
    const arcMaterials: THREE.LineBasicMaterial[] = [];

    if (hcmVec) {
      for (const station of ATLAS_STATIONS) {
        if (!station.connectToId || station.id === "vn-hcm") continue;
        const fromVec = stationPositions.get(station.id);
        const toVec = stationPositions.get(station.connectToId) || hcmVec;
        if (!fromVec || !toVec) continue;

        const dist = fromVec.distanceTo(toVec);
        const mid = fromVec
          .clone()
          .add(toVec)
          .multiplyScalar(0.5)
          .normalize()
          .multiplyScalar(globeRadius + Math.min(0.95, 0.14 + dist * 0.24));

        const curve = new THREE.QuadraticBezierCurve3(fromVec, mid, toVec);
        const pts = curve.getPoints(44);
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const isGlobal = station.scope === "global";
        const isOrigin = station.id === "vn-dong-thap";
        const mat = new THREE.LineBasicMaterial({
          color: isOrigin ? 0xf59e0b : isGlobal ? 0x94a3b8 : 0xe5b85c,
          transparent: true,
          opacity: isOrigin ? 0.9 : isGlobal ? 0.36 : 0.72,
        });
        arcGeometries.push(geo);
        arcMaterials.push(mat);
        globeGroup.add(new THREE.Line(geo, mat));
      }
    }

    // Pointer Interaction (drag to rotate 360°, click station or Vietnam zone)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let movedDistance = 0;
    let prevX = 0;
    let prevY = 0;
    let userInteracting = false;
    let manualSpinActive = false;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      userInteracting = true;
      manualSpinActive = true;
      movedDistance = 0;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        movedDistance += Math.hypot(dx, dy);
        prevX = e.clientX;
        prevY = e.clientY;
        globeGroup.rotation.y += dx * 0.006;
        globeGroup.rotation.x = THREE.MathUtils.clamp(
          globeGroup.rotation.x + dy * 0.005,
          -1.05,
          1.05
        );
        return;
      }

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        const viMode = isViRef.current;
        if (data.station) {
          const st = data.station as AtlasStation;
          setHoveredName(viMode ? st.name.vi : st.name.en);
          renderer.domElement.style.cursor = "pointer";
          return;
        }
        if (data.archipelago) {
          const arch = data.archipelago as SovereigntyArchipelago;
          setHoveredName(
            `${viMode ? arch.name.vi : arch.name.en} (${viMode ? arch.adminRegion.vi : arch.adminRegion.en})`
          );
          renderer.domElement.style.cursor = "pointer";
          return;
        }
        if (data.isVietnamZone) {
          setHoveredName(viMode ? "Việt Nam — Bấm để mở rộng bản đồ chi tiết" : "Vietnam — Click to expand detailed map");
          renderer.domElement.style.cursor = "pointer";
          return;
        }
      }
      setHoveredName(null);
      renderer.domElement.style.cursor = "grab";
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      userInteracting = false;

      if (movedDistance < 6) {
        updatePointer(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        if (hits.length > 0) {
          const stationHit = hits.find((h) => h.object.userData.station);
          if (stationHit) {
            manualSpinActive = false;
            onSelectStation(stationHit.object.userData.station as AtlasStation);
            return;
          }
          const archOrVnHit = hits.find(
            (h) => h.object.userData.archipelago || h.object.userData.isVietnamZone
          );
          if (archOrVnHit) {
            manualSpinActive = false;
            onExpandVietnam();
          }
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Pause WebGL cleanly when scrolled offscreen or tab hidden
    let isVisible = true;
    let isTabVisible = !document.hidden;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const onVisChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisChange);

    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible || !isTabVisible) return;

      const t = clock.getElapsedTime();

      if (zoomingRef.current) {
        // Smooth camera zoom into Vietnam before switching to 2D detailed SVG
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, 2.75, 0.1);
        globeGroup.rotation.y = THREE.MathUtils.lerp(
          globeGroup.rotation.y,
          targetRotRef.current.rotY,
          0.14
        );
        globeGroup.rotation.x = THREE.MathUtils.lerp(
          globeGroup.rotation.x,
          targetRotRef.current.rotX,
          0.14
        );
      } else {
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, 5.4, 0.08);
        if (!userInteracting) {
          if (!manualSpinActive) {
            globeGroup.rotation.y = THREE.MathUtils.lerp(
              globeGroup.rotation.y,
              targetRotRef.current.rotY + Math.sin(t * 0.25) * 0.06,
              0.045
            );
            globeGroup.rotation.x = THREE.MathUtils.lerp(
              globeGroup.rotation.x,
              targetRotRef.current.rotX,
              0.045
            );
          } else {
            globeGroup.rotation.y += 0.0014;
          }
        }
      }

      // Pulse beacon rings
      for (const pr of pulseRings) {
        const wave = ((t * 0.8 + pr.phase) % 1.6) / 1.6;
        pr.mesh.scale.setScalar(pr.baseScale * (0.85 + wave * 1.15));
        (pr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.42;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);

      earthGeo.dispose();
      earthMat.dispose();
      earthTexture.dispose();
      worldLines.geometry.dispose();
      (worldLines.material as THREE.Material).dispose();
      vnLines.geometry.dispose();
      (vnLines.material as THREE.Material).dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      markerGeo.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      vnHotspotGeo.dispose();
      pulseGeo.dispose();
      for (const m of markerMaterials) m.dispose();
      for (const g of arcGeometries) g.dispose();
      for (const m of arcMaterials) m.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onExpandVietnam, onSelectStation]);

  return (
    <div className="relative w-full h-full">
      {webglLost ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6 text-center bg-[#070A10]">
          <p className="text-xs font-sans text-ink-muted max-w-xs">
            {isVi
              ? "Trình duyệt tạm ngưng ngữ cảnh WebGL 3D. Bạn có thể chuyển trực tiếp sang Bản đồ Việt Nam 2D độ nét cao."
              : "WebGL 3D context is unavailable. Switch directly to the high-precision 2D Vietnam Vector Map."}
          </p>
          <button
            type="button"
            onClick={onExpandVietnam}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-sans font-semibold cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{isVi ? "Mở Bản đồ Việt Nam 2D" : "Open 2D Vietnam Map"}</span>
          </button>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label={
            isVi
              ? "Quả cầu Hành tinh Trái Đất 3D — kéo để xoay và bấm vào Việt Nam để mở rộng bản đồ chi tiết"
              : "3D Earth Planet Globe — drag to rotate and click Vietnam to expand detailed map"
          }
        />
      )}

      {/* Hover Tooltip Pill */}
      {hoveredName && !webglLost && (
        <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-lg bg-canvas/95 border border-accent/45 text-xs font-sans font-medium text-ink-primary shadow-xl whitespace-nowrap">
          {hoveredName}
        </div>
      )}

      {/* Bottom Legend & Primary Expand Vietnam CTA */}
      <div className="absolute bottom-3.5 inset-x-3.5 sm:inset-x-4 z-20 flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center justify-between gap-2 sm:gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center justify-center sm:justify-start gap-2.5 sm:gap-3 px-2.5 sm:px-3 py-1.5 rounded-lg bg-canvas/90 border border-white/[0.08] text-[10px] sm:text-[11px] font-sans text-ink-muted whitespace-nowrap overflow-x-auto no-scrollbar">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
            <span>{isVi ? "Việt Nam (6)" : "Vietnam (6)"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0" />
            <span>{isVi ? "Sa Đéc" : "Sa Dec"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#94A3B8] shrink-0" />
            <span>{isVi ? "Quốc tế" : "Global"}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onExpandVietnam}
          className="pointer-events-auto inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-sans font-semibold shadow-[0_0_24px_rgba(229,184,92,0.35)] transition-all cursor-pointer shrink-0"
        >
          <MapIcon className="w-3.5 h-3.5" />
          <span>{isVi ? "Mở rộng Bản đồ Việt Nam" : "Expand Vietnam Map"}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface VietnamDetailedSvgProps {
  selectedStation: AtlasStation;
  visibleStations: AtlasStation[];
  onSelectStation: (station: AtlasStation) => void;
  onBackToEarth: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isVi: boolean;
}

function VietnamDetailedSvg({
  selectedStation,
  visibleStations,
  onSelectStation,
  onBackToEarth,
  isFullscreen,
  onToggleFullscreen,
  isVi,
}: VietnamDetailedSvgProps) {
  const [zoom, setZoom] = useState<VietnamMapZoomState>(DEFAULT_MAP_ZOOM);
  const [viewport, setViewport] = useState<VietnamMapViewport>({
    width: VIETNAM_MAP_BOUNDS.width,
    height: VIETNAM_MAP_BOUNDS.height,
  });
  const [isInteracting, setIsInteracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredProvince, setHoveredProvince] = useState<VietnamProvincePath | null>(null);
  const [hoveredArchipelago, setHoveredArchipelago] = useState<SovereigntyArchipelago | null>(null);
  const [hoveredIsland, setHoveredIsland] = useState<OffshoreIsland | null>(null);
  const [tappedInfo, setTappedInfo] = useState<
    | { kind: "province"; data: VietnamProvincePath }
    | { kind: "island"; data: OffshoreIsland }
    | null
  >(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewportRef = useRef<VietnamMapViewport>(viewport);
  const wheelTimerRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    prevX: number;
    prevY: number;
    movedDistance: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    prevX: 0,
    prevY: 0,
    movedDistance: 0,
  });
  const lastMovedRef = useRef(0);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  // Measure real untransformed viewport container size & re-clamp pan on resize or fullscreen toggle
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const syncViewport = () => {
      const nextViewport: VietnamMapViewport = {
        width: el.clientWidth || VIETNAM_MAP_BOUNDS.width,
        height: el.clientHeight || VIETNAM_MAP_BOUNDS.height,
      };
      viewportRef.current = nextViewport;
      setViewport((prev) =>
        prev.width === nextViewport.width && prev.height === nextViewport.height
          ? prev
          : nextViewport
      );
      setZoom((prev) =>
        clampVietnamMapPan(prev.tx, prev.ty, prev.scale, nextViewport, VIETNAM_MAP_BOUNDS)
      );
    };

    syncViewport();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(syncViewport);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [isFullscreen]);

  // Non-passive wheel zoom anchored around cursor position with deltaMode normalization
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const vp = viewportRef.current;
      const deltaPx =
        e.deltaMode === 1
          ? e.deltaY * 16
          : e.deltaMode === 2
            ? e.deltaY * vp.height
            : e.deltaY;
      if (!Number.isFinite(deltaPx) || deltaPx === 0) return;

      const factor = Math.exp(-deltaPx * 0.0018);
      const rect = svg.getBoundingClientRect();
      const focusSvg = clientPointToSvgPoint(
        e.clientX,
        e.clientY,
        rect,
        vp,
        VIETNAM_MAP_BOUNDS
      );

      setIsInteracting(true);
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
      }
      wheelTimerRef.current = window.setTimeout(() => {
        wheelTimerRef.current = null;
        if (!dragRef.current.active && pointersRef.current.size < 2) {
          setIsInteracting(false);
        }
      }, 140);

      setZoom((prev) =>
        zoomAroundSvgPoint(prev, prev.scale * factor, focusSvg, vp, VIETNAM_MAP_BOUNDS)
      );
    };

    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      svg.removeEventListener("wheel", onWheel);
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
        wheelTimerRef.current = null;
      }
    };
  }, []);

  // Global window pointer listeners keep 1-finger drag and 2-finger pinch smooth across HUD edges
  useEffect(() => {
    const onWindowPointerMove = (e: PointerEvent) => {
      if (pointersRef.current.has(e.pointerId)) {
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (pointersRef.current.size === 2 && pinchRef.current) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const dMidX = midX - pinchRef.current.midX;
        const dMidY = midY - pinchRef.current.midY;
        const ratio = dist / pinchRef.current.dist;
        pinchRef.current = { dist, midX, midY };

        const vp = viewportRef.current;
        const panDelta = clientDeltaToSvgDelta(dMidX, dMidY, vp, VIETNAM_MAP_BOUNDS);
        const svgEl = svgRef.current;
        const focusSvg = svgEl
          ? clientPointToSvgPoint(midX, midY, svgEl.getBoundingClientRect(), vp, VIETNAM_MAP_BOUNDS)
          : { x: VIETNAM_MAP_BOUNDS.width / 2, y: VIETNAM_MAP_BOUNDS.height / 2 };

        lastMovedRef.current = Math.max(lastMovedRef.current, 10);
        setIsInteracting(true);
        setZoom((prev) => {
          const panned = clampVietnamMapPan(
            prev.tx + panDelta.dx,
            prev.ty + panDelta.dy,
            prev.scale,
            vp,
            VIETNAM_MAP_BOUNDS
          );
          return zoomAroundSvgPoint(
            panned,
            panned.scale * ratio,
            focusSvg,
            vp,
            VIETNAM_MAP_BOUNDS
          );
        });
        return;
      }

      if (!dragRef.current.active || e.pointerId !== dragRef.current.pointerId) return;

      const stepDx = e.clientX - dragRef.current.prevX;
      const stepDy = e.clientY - dragRef.current.prevY;
      dragRef.current.prevX = e.clientX;
      dragRef.current.prevY = e.clientY;

      const totalMoved = Math.hypot(
        e.clientX - dragRef.current.startX,
        e.clientY - dragRef.current.startY
      );
      dragRef.current.movedDistance = Math.max(dragRef.current.movedDistance, totalMoved);
      lastMovedRef.current = dragRef.current.movedDistance;

      if (dragRef.current.movedDistance >= 4 && !isDraggingRef.current) {
        isDraggingRef.current = true;
        setIsDragging(true);
        setIsInteracting(true);
      }

      if (stepDx === 0 && stepDy === 0) return;

      const vp = viewportRef.current;
      const delta = clientDeltaToSvgDelta(stepDx, stepDy, vp, VIETNAM_MAP_BOUNDS);
      setZoom((prev) =>
        clampVietnamMapPan(
          prev.tx + delta.dx,
          prev.ty + delta.dy,
          prev.scale,
          vp,
          VIETNAM_MAP_BOUNDS
        )
      );
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) {
        pinchRef.current = null;
      }

      if (dragRef.current.active && e.pointerId === dragRef.current.pointerId) {
        lastMovedRef.current = dragRef.current.movedDistance;
        dragRef.current.active = false;
        dragRef.current.pointerId = null;
        isDraggingRef.current = false;
        setIsDragging(false);
        if (wheelTimerRef.current === null) {
          setIsInteracting(false);
        }
      } else if (pointersRef.current.size === 0 && wheelTimerRef.current === null) {
        isDraggingRef.current = false;
        setIsDragging(false);
        setIsInteracting(false);
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
    };
  }, []);

  const provinceStationMap = useMemo(() => {
    const m = new Map<string, AtlasStation>();
    for (const st of visibleStations) {
      if (st.provinceId) m.set(st.provinceId, st);
    }
    return m;
  }, [visibleStations]);

  const projectedStations = useMemo(() => {
    return visibleStations
      .filter((s) => s.scope === "vietnam")
      .map((station) => ({
        station,
        ...projectVietnamCoord(station.lng, station.lat),
      }));
  }, [visibleStations]);

  const hcmPos = useMemo(() => projectVietnamCoord(106.6297, 10.8231), []);

  const activePreset = useMemo(
    () => matchActiveRegionPreset(zoom, viewport, VIETNAM_MAP_BOUNDS),
    [zoom, viewport]
  );

  // Scale bar calibration at 16°N (1 deg lon = 111.32 * cos(16°) km)
  const scaleBarMetrics = useMemo(() => {
    const pA = projectVietnamCoord(106, 16);
    const pB = projectVietnamCoord(107, 16);
    const pxPerDegLon = Math.max(1, Math.abs(pB.x - pA.x));
    const kmPerDegLon = 111.32 * VIETNAM_MAP_BOUNDS.cosLat;
    const kmPerSvgPx = kmPerDegLon / pxPerDegLon;
    const targetKm = Math.max(25, Math.round(200 / zoom.scale / 25) * 25);
    const barSvgPx = (targetKm / kmPerSvgPx) * zoom.scale;
    const nm = Math.round(targetKm / 1.852);
    return { km: targetKm, nm, widthPx: Math.max(36, Math.min(76, Math.round(barSvgPx * 0.56))) };
  }, [zoom.scale]);

  const handleZoomBy = (delta: number) => {
    setIsInteracting(false);
    const centerSvg = {
      x: VIETNAM_MAP_BOUNDS.width / 2,
      y: VIETNAM_MAP_BOUNDS.height / 2,
    };
    setZoom((prev) =>
      zoomAroundSvgPoint(prev, prev.scale + delta, centerSvg, viewportRef.current, VIETNAM_MAP_BOUNDS)
    );
  };

  const handleResetView = () => {
    setIsInteracting(false);
    setZoom(computeRegionPresetView("all", viewportRef.current, VIETNAM_MAP_BOUNDS));
  };

  const handleSelectPreset = (key: VietnamRegionPresetKey) => {
    setIsInteracting(false);
    setZoom(computeRegionPresetView(key, viewportRef.current, VIETNAM_MAP_BOUNDS));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchRef.current = { dist, midX, midY };
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
      isDraggingRef.current = false;
      setIsDragging(false);
      return;
    }

    lastMovedRef.current = 0;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      prevX: e.clientX,
      prevY: e.clientY,
      movedDistance: 0,
    };
  };

  // Non-overlapping label offsets for the 6 Vietnamese stations
  const labelOffset = (id: string): { dx: number; dy: number; anchor: "start" | "end" } => {
    switch (id) {
      case "vn-dong-thap":
        return { dx: -12, dy: -9, anchor: "end" };
      case "vn-hcm":
        return { dx: 14, dy: 4, anchor: "start" };
      case "vn-quang-ngai":
        return { dx: -14, dy: 6, anchor: "end" };
      case "vn-quang-tri":
        return { dx: 14, dy: -4, anchor: "start" };
      case "vn-hai-phong":
        return { dx: 14, dy: 4, anchor: "start" };
      case "vn-ha-noi":
        return { dx: -14, dy: -6, anchor: "end" };
      default:
        return { dx: 12, dy: 4, anchor: "start" };
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#070A10] overflow-hidden select-none">
      {/* Unified 2D Top HUD Zone: Row 1 Telemetry + Row 2 Presets & Right Zoom Column */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 bg-gradient-to-b from-[#070A10]/94 via-[#070A10]/72 to-transparent px-3 sm:px-4 pt-2.5 pb-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px] font-sans text-ink-muted">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <Compass className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="truncate">
              {isVi
                ? "Kéo 4 hướng · Cuộn thu phóng · Chạm địa danh"
                : "Drag 4 ways · Scroll zoom · Tap location"}
            </span>
          </span>
          <span className="font-mono text-accent tabular hidden sm:inline shrink-0 ml-2">
            {formatGeoCoords(selectedStation.lat, selectedStation.lng)}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar pointer-events-none pb-0.5">
            <div className="inline-flex items-center gap-1.5 pointer-events-auto">
              {REGION_PRESET_KEYS.map((key) => {
                const label = REGION_PRESET_LABELS[key];
                const active = activePreset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPreset(key)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-sans font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? "bg-accent/20 border-accent/60 text-accent"
                        : "bg-canvas/90 border-white/[0.09] text-ink-muted hover:text-ink-primary hover:border-white/[0.2]"
                    }`}
                  >
                    {isVi ? label.vi : label.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-8 shrink-0 flex flex-col items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => handleZoomBy(ZOOM_STEP)}
              disabled={zoom.scale >= MAX_MAP_ZOOM}
              aria-label={isVi ? "Phóng to" : "Zoom in"}
              className="w-8 h-8 rounded-lg bg-canvas/92 border border-white/[0.12] hover:border-accent text-ink-primary hover:text-accent flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomBy(-ZOOM_STEP)}
              disabled={zoom.scale <= MIN_MAP_ZOOM}
              aria-label={isVi ? "Thu nhỏ" : "Zoom out"}
              className="w-8 h-8 rounded-lg bg-canvas/92 border border-white/[0.12] hover:border-accent text-ink-primary hover:text-accent flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label={isVi ? "Đặt lại góc nhìn" : "Reset view"}
              className="w-8 h-8 rounded-lg bg-canvas/92 border border-white/[0.12] hover:border-accent text-ink-primary hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? (isVi ? "Thu gọn" : "Exit fullscreen") : (isVi ? "Mở rộng toàn màn hình" : "Fullscreen map")}
              className="w-8 h-8 rounded-lg bg-canvas/92 border border-accent/40 hover:bg-accent text-accent hover:text-canvas flex items-center justify-center transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <div className="w-8 py-0.5 rounded-md bg-canvas/90 border border-white/[0.08] text-[9.5px] font-mono text-accent tabular text-center">
              {zoom.scale.toFixed(1)}x
            </div>
          </div>
        </div>
      </div>

      {/* Hovered or Tapped Province / Archipelago / Offshore Island Floating Bottom Card */}
      {(hoveredArchipelago || hoveredIsland || hoveredProvince || tappedInfo) && (
        <div className="absolute bottom-14 left-3 sm:left-4 z-20 px-3.5 py-2.5 rounded-xl bg-canvas/96 border border-accent/35 shadow-xl max-w-[250px] flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            {hoveredArchipelago ? (
              <>
                <div className="text-xs font-sans font-semibold text-accent">
                  {isVi ? hoveredArchipelago.name.vi : hoveredArchipelago.name.en}
                </div>
                <div className="text-[11px] font-sans text-ink-secondary mt-0.5">
                  {isVi ? hoveredArchipelago.adminRegion.vi : hoveredArchipelago.adminRegion.en}
                </div>
                <div className="text-[10px] font-sans text-ink-muted mt-1 leading-relaxed">
                  {hoveredArchipelago.islets
                    .filter((it) => it.major)
                    .map((it) => (isVi ? it.name.vi : it.name.en))
                    .join(" · ")}
                </div>
              </>
            ) : hoveredIsland || tappedInfo?.kind === "island" ? (
              (() => {
                const isl = hoveredIsland || (tappedInfo?.kind === "island" ? tappedInfo.data : null);
                if (!isl) return null;
                return (
                  <>
                    <div className="text-xs font-sans font-semibold text-accent">
                      {isVi ? isl.name.vi : isl.name.en}
                    </div>
                    <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                      {isVi ? isl.province.vi : isl.province.en} ·{" "}
                      <span className="font-mono tabular">
                        {formatGeoCoords(isl.lat, isl.lon)}
                      </span>
                    </div>
                  </>
                );
              })()
            ) : (hoveredProvince || tappedInfo?.kind === "province") ? (
              (() => {
                const prov = hoveredProvince || (tappedInfo?.kind === "province" ? tappedInfo.data : null);
                if (!prov) return null;
                return (
                  <>
                    <div className="text-xs font-sans font-semibold text-ink-primary">
                      {prov.name}
                    </div>
                    <div className="text-[11px] font-sans text-ink-muted flex items-center gap-2 mt-0.5">
                      <span>{getRegionLabel(prov.region, isVi)}</span>
                      {provinceStationMap.has(prov.id) && (
                        <span className="text-accent font-medium">
                          · {isVi ? "Có dấu ấn hồ sơ" : "Active milestone"}
                        </span>
                      )}
                    </div>
                  </>
                );
              })()
            ) : null}
          </div>

          {tappedInfo && !hoveredProvince && !hoveredIsland && !hoveredArchipelago && (
            <button
              type="button"
              onClick={() => setTappedInfo(null)}
              aria-label={isVi ? "Đóng thông tin địa danh" : "Close location card"}
              className="shrink-0 w-5 h-5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-ink-muted hover:text-ink-primary flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* High-Precision 63-Province Vietnam SVG + Regional Context */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIETNAM_MAP_BOUNDS.width} ${VIETNAM_MAP_BOUNDS.height}`}
        style={{ touchAction: "none" }}
        onPointerDown={handlePointerDown}
        onPointerLeave={() => {
          setHoveredProvince(null);
          setHoveredArchipelago(null);
          setHoveredIsland(null);
        }}
        className={`w-full h-full ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        role="img"
        aria-label={
          isVi
            ? "Bản đồ chi tiết 63 tỉnh thành Việt Nam cùng bối cảnh khu vực, sông ngòi, quần đảo Hoàng Sa, Trường Sa"
            : "Detailed 63-province map of Vietnam with regional context, rivers, Hoang Sa and Truong Sa"
        }
      >
        <defs>
          <radialGradient id="vnSeaGlow" cx="46%" cy="54%" r="54%">
            <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.09" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.045" />
            <stop offset="100%" stopColor="#070A10" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="archipelagoHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#E5B85C" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#E5B85C" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width={VIETNAM_MAP_BOUNDS.width} height={VIETNAM_MAP_BOUNDS.height} fill="url(#vnSeaGlow)" />

        {/* Pan/Zoom Transform Group */}
        <g
          style={{
            transform: `translate(${zoom.tx}px, ${zoom.ty}px) scale(${zoom.scale})`,
            transformOrigin: `${VIETNAM_MAP_BOUNDS.width / 2}px ${VIETNAM_MAP_BOUNDS.height / 2}px`,
            transition: isInteracting ? "none" : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Regional Static Bathymetry (-200m continental shelf) */}
          {SEA_BATHYMETRY_BANDS.map((d, idx) => (
            <path
              key={`bathy-${idx}`}
              d={d}
              fill="rgba(56, 189, 248, 0.032)"
              stroke="rgba(56, 189, 248, 0.085)"
              strokeWidth={0.65 / Math.sqrt(zoom.scale)}
              strokeDasharray="3 4"
              pointerEvents="none"
            />
          ))}

          {/* Muted Neighboring Countries Context (China, Laos, Cambodia, Thailand, Malaysia, Philippines, Myanmar) */}
          {SEA_NEIGHBOR_COUNTRIES.map((country) => (
            <g key={`nbr-${country.id}`} pointerEvents="none">
              <path
                d={country.d}
                fill="#0D1018"
                stroke="rgba(255, 255, 255, 0.065)"
                strokeWidth={0.55 / Math.sqrt(zoom.scale)}
              />
              <text
                x={country.labelPos.x}
                y={country.labelPos.y}
                textAnchor="middle"
                fill="rgba(161, 161, 170, 0.28)"
                fontSize={9 / Math.sqrt(zoom.scale)}
                letterSpacing="0.22em"
                fontFamily="var(--font-sans)"
                fontWeight="500"
              >
                {isVi ? country.name.vi : country.name.en}
              </text>
            </g>
          ))}

          {/* Observatory Latitude / Longitude Grid Lines */}
          {[10, 14, 18, 22].map((lat) => {
            const p1 = projectVietnamCoord(VIETNAM_MAP_BOUNDS.minLon, lat);
            const p2 = projectVietnamCoord(VIETNAM_MAP_BOUNDS.maxLon, lat);
            return (
              <g key={`lat-${lat}`} pointerEvents="none">
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="rgba(255,255,255,0.045)"
                  strokeWidth={0.8 / zoom.scale}
                  strokeDasharray="3 6"
                />
                <text
                  x={VIETNAM_MAP_BOUNDS.padX + 6}
                  y={p1.y - 4}
                  textAnchor="start"
                  fill="rgba(161,161,170,0.42)"
                  fontSize={8.5 / Math.sqrt(zoom.scale)}
                  fontFamily="var(--font-mono)"
                >
                  {lat}°N
                </text>
              </g>
            );
          })}
          {[104, 108, 112].map((lon) => {
            const p1 = projectVietnamCoord(lon, VIETNAM_MAP_BOUNDS.maxLat);
            const p2 = projectVietnamCoord(lon, VIETNAM_MAP_BOUNDS.minLat);
            const labelY = lon === 104 ? 742 : 104;
            return (
              <g key={`lon-${lon}`} pointerEvents="none">
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="rgba(255,255,255,0.045)"
                  strokeWidth={0.8 / zoom.scale}
                  strokeDasharray="3 6"
                />
                <text
                  x={p1.x + 4}
                  y={labelY}
                  fill="rgba(161,161,170,0.42)"
                  fontSize={8.5 / Math.sqrt(zoom.scale)}
                  fontFamily="var(--font-mono)"
                >
                  {lon}°E
                </text>
              </g>
            );
          })}

          {/* Marine & Gulf Bilingual Labels (East Sea, Gulf of Tonkin, Gulf of Thailand) */}
          {SEA_AREA_LABELS.map((lbl) => (
            <text
              key={lbl.id}
              x={lbl.pos.x}
              y={lbl.pos.y}
              textAnchor="middle"
              fill={`rgba(125, 211, 252, ${lbl.opacity})`}
              fontSize={lbl.size / Math.sqrt(zoom.scale)}
              letterSpacing="0.28em"
              fontFamily="var(--font-sans)"
              fontWeight="600"
              pointerEvents="none"
            >
              {isVi ? lbl.name.vi : lbl.name.en}
            </text>
          ))}

          {/* All 63 Vietnam Provinces */}
          {VIETNAM_PROVINCES.map((prov) => {
            const station = provinceStationMap.get(prov.id);
            const isSelected = station?.id === selectedStation.id;
            const isHovered = hoveredProvince?.id === prov.id;
            const isHometown = prov.id === "dongthap";

            const fill = isSelected
              ? isHometown
                ? "rgba(245, 158, 11, 0.42)"
                : "rgba(229, 184, 92, 0.38)"
              : station
                ? isHometown
                  ? "rgba(245, 158, 11, 0.25)"
                  : "rgba(229, 184, 92, 0.20)"
                : isHovered
                  ? "#1F2430"
                  : "#131720";

            const stroke = isSelected
              ? "#FDE68A"
              : station
                ? isHometown
                  ? "rgba(245,158,11,0.85)"
                  : "rgba(229,184,92,0.72)"
                : isHovered
                  ? "rgba(229,184,92,0.52)"
                  : "rgba(255,255,255,0.12)";

            return (
              <path
                key={prov.id}
                d={prov.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={(isSelected ? 1.5 : station ? 1.1 : 0.55) / Math.sqrt(zoom.scale)}
                className="cursor-pointer transition-colors duration-150"
                onMouseEnter={() => {
                  setHoveredArchipelago(null);
                  setHoveredIsland(null);
                  setHoveredProvince(prov);
                }}
                onClick={() => {
                  if (lastMovedRef.current >= 4) return;
                  if (station) {
                    setTappedInfo(null);
                    onSelectStation(station);
                  } else {
                    setTappedInfo({ kind: "province", data: prov });
                  }
                }}
              />
            );
          })}

          {/* 2-Layer Outer Vietnam Coastline (restrained rim + crisp shore) */}
          <path
            d={VIETNAM_OUTER_COASTLINE_D}
            fill="none"
            stroke="rgba(229, 184, 92, 0.14)"
            strokeWidth={2.2 / Math.sqrt(zoom.scale)}
            strokeLinejoin="round"
            pointerEvents="none"
          />
          <path
            d={VIETNAM_OUTER_COASTLINE_D}
            fill="none"
            stroke="rgba(247, 223, 164, 0.42)"
            strokeWidth={0.9 / Math.sqrt(zoom.scale)}
            strokeLinejoin="round"
            pointerEvents="none"
          />

          {/* 11 Major Vietnamese River Systems */}
          {VIETNAM_RIVERS.map((river) => (
            <g key={river.id} pointerEvents="none">
              <path
                d={river.d}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity={0.25}
                strokeWidth={0.85 / Math.sqrt(zoom.scale)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {zoom.scale >= 1.5 && (
                <text
                  x={river.labelPos.x}
                  y={river.labelPos.y}
                  textAnchor="middle"
                  fill="rgba(125, 211, 252, 0.72)"
                  fontSize={7.2 / Math.sqrt(zoom.scale)}
                  fontStyle="italic"
                  fontFamily="var(--font-sans)"
                  style={{
                    paintOrder: "stroke",
                    stroke: "#070A10",
                    strokeWidth: `${2.2 / Math.sqrt(zoom.scale)}px`,
                  }}
                >
                  {isVi ? river.name.vi : river.name.en}
                </text>
              )}
            </g>
          ))}

          {/* Sovereign Archipelagos: Hoang Sa (Da Nang) & Truong Sa (Khanh Hoa) */}
          {VIETNAM_ARCHIPELAGOS.map((arch) => {
            const center = projectVietnamCoord(arch.lng, arch.lat);
            const mainland = projectVietnamCoord(arch.mainlandAnchor.lon, arch.mainlandAnchor.lat);
            const isHovered = hoveredArchipelago?.id === arch.id;
            const inv = 1 / Math.sqrt(zoom.scale);
            const labelY =
              arch.envelope.labelPosition === "top"
                ? center.y - arch.envelope.ry - 24
                : center.y + arch.envelope.ry + 16;

            return (
              <g
                key={arch.id}
                onMouseEnter={() => {
                  setHoveredProvince(null);
                  setHoveredIsland(null);
                  setHoveredArchipelago(arch);
                }}
                onMouseLeave={() => setHoveredArchipelago(null)}
                onClick={() => {
                  if (lastMovedRef.current >= 4) return;
                  handleSelectPreset("islands");
                }}
                className="cursor-pointer"
              >
                {/* Administrative Maritime Link to Mainland Province (Da Nang / Khanh Hoa) */}
                <line
                  x1={mainland.x}
                  y1={mainland.y}
                  x2={center.x}
                  y2={center.y}
                  stroke="rgba(229,184,92,0.28)"
                  strokeWidth={0.9 * inv}
                  strokeDasharray="2 5"
                />

                {/* Luminous Sovereignty Envelope covering 100% of islets */}
                <ellipse
                  cx={center.x}
                  cy={center.y}
                  rx={arch.envelope.rx}
                  ry={arch.envelope.ry}
                  transform={`rotate(${arch.envelope.rotateDeg} ${center.x} ${center.y})`}
                  fill="url(#archipelagoHalo)"
                  stroke={isHovered ? "#FCE4A6" : "rgba(229,184,92,0.58)"}
                  strokeWidth={(isHovered ? 1.4 : 1.0) * inv}
                  strokeDasharray="4 4"
                />

                {/* Named Islands & Islets */}
                {arch.islets.map((islet, i) => {
                  const pt = projectVietnamCoord(islet.lon, islet.lat);
                  return (
                    <g key={`${arch.id}-${i}`}>
                      {islet.major && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={6.5 * inv}
                          fill="#E5B85C"
                          opacity={isHovered ? 0.34 : 0.2}
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={(islet.major ? 3.2 : 2.1) * inv}
                        fill={islet.major ? "#FFF3CC" : "#E5B85C"}
                        stroke="#070A10"
                        strokeWidth={0.65 * inv}
                      />
                      {/* Show individual major island names when zoomed in or hovered */}
                      {islet.major && (zoom.scale >= 1.4 || isHovered) && (() => {
                        const viName = islet.name.vi;
                        const dyShift =
                          viName === "Đảo Phú Lâm" || viName === "Đảo Nam Yết"
                            ? -4
                            : viName === "Đảo Linh Côn" || viName === "Đảo Sinh Tồn"
                              ? 8
                              : 3;
                        const isWestSide =
                          viName === "Đảo Trường Sa Lớn" || viName === "Đảo Hoàng Sa";
                        return (
                          <text
                            x={pt.x + (isWestSide ? -6 : 6) * inv}
                            y={pt.y + dyShift * inv}
                            textAnchor={isWestSide ? "end" : "start"}
                            fill="#FDE68A"
                            fontSize={7.8 * inv}
                            fontWeight="500"
                            fontFamily="var(--font-sans)"
                            style={{
                              paintOrder: "stroke",
                              stroke: "#070A10",
                              strokeWidth: `${2.4 * inv}px`,
                            }}
                          >
                            {isVi ? islet.name.vi : islet.name.en}
                          </text>
                        );
                      })()}
                    </g>
                  );
                })}

                {/* Prominent Archipelago Title + Sovereignty Attribution */}
                <text
                  x={center.x}
                  y={labelY}
                  textAnchor="middle"
                  fill="#FDE68A"
                  fontSize={11 * inv}
                  fontWeight="700"
                  fontFamily="var(--font-sans)"
                  style={{
                    paintOrder: "stroke",
                    stroke: "#070A10",
                    strokeWidth: `${3.2 * inv}px`,
                  }}
                >
                  {isVi ? arch.name.vi : arch.name.en}
                </text>
                <text
                  x={center.x}
                  y={labelY + 13 * inv}
                  textAnchor="middle"
                  fill="#D4D4D8"
                  fontSize={8.8 * inv}
                  fontWeight="500"
                  fontFamily="var(--font-sans)"
                  style={{
                    paintOrder: "stroke",
                    stroke: "#070A10",
                    strokeWidth: `${2.5 * inv}px`,
                  }}
                >
                  ({isVi ? arch.adminRegion.vi : arch.adminRegion.en})
                </text>
              </g>
            );
          })}

          {/* Major Offshore Vietnamese Islands (Phu Quoc, Con Dao, Bach Long Vi, Ly Son, Phu Quy, Con Co, Tho Chu) */}
          {VIETNAM_MAJOR_ISLANDS.map((isl) => {
            const pt = projectVietnamCoord(isl.lon, isl.lat);
            const isHovered = hoveredIsland?.id === isl.id;
            const inv = 1 / Math.sqrt(zoom.scale);
            return (
              <g
                key={isl.id}
                onMouseEnter={() => {
                  setHoveredProvince(null);
                  setHoveredArchipelago(null);
                  setHoveredIsland(isl);
                }}
                onMouseLeave={() => setHoveredIsland(null)}
                onClick={() => {
                  if (lastMovedRef.current >= 4) return;
                  setTappedInfo({ kind: "island", data: isl });
                }}
                className="cursor-pointer"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={(isHovered ? 7.5 : 5.2) * inv}
                  fill="#E5B85C"
                  opacity={isHovered ? 0.34 : 0.18}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={(isHovered ? 3.2 : 2.5) * inv}
                  fill="#F7DFA4"
                  stroke="#070A10"
                  strokeWidth={0.7 * inv}
                />
                <text
                  x={pt.x + isl.labelDx * inv}
                  y={pt.y + isl.labelDy * inv}
                  textAnchor={isl.anchor}
                  fill={isHovered ? "#FFF3CC" : "rgba(247, 223, 164, 0.88)"}
                  fontSize={8.4 * inv}
                  fontWeight={isHovered ? "600" : "500"}
                  fontFamily="var(--font-sans)"
                  style={{
                    paintOrder: "stroke",
                    stroke: "#070A10",
                    strokeWidth: `${2.5 * inv}px`,
                  }}
                >
                  {isVi ? isl.name.vi : isl.name.en}
                </text>
              </g>
            );
          })}

          {/* Orbital Telemetry Arcs Connecting Active Vietnam Hubs */}
          {projectedStations.map(({ station, x, y }) => {
            if (station.id === "vn-hcm") return null;
            const isOrigin = station.id === "vn-dong-thap";
            const midX = (x + hcmPos.x) / 2 + (isOrigin ? -18 : 34);
            const midY = (y + hcmPos.y) / 2 + (isOrigin ? 16 : -14);
            const active =
              selectedStation.id === station.id || selectedStation.id === "vn-hcm";
            return (
              <path
                key={`arc-${station.id}`}
                d={`M ${hcmPos.x} ${hcmPos.y} Q ${midX} ${midY} ${x} ${y}`}
                fill="none"
                stroke={isOrigin ? "#F59E0B" : "#E5B85C"}
                strokeWidth={(active ? 1.7 : 1.05) / Math.sqrt(zoom.scale)}
                strokeOpacity={active ? 0.85 : 0.35}
                strokeDasharray={isOrigin ? "none" : "4 4"}
              />
            );
          })}

          {/* Glowing Star Beacons + Labels for All Active Vietnam Stations */}
          {projectedStations.map(({ station, x, y }) => {
            const isSelected = selectedStation.id === station.id;
            const color = getCategoryColor(station.primaryCategory);
            const off = labelOffset(station.id);
            const inv = 1 / Math.sqrt(zoom.scale);
            return (
              <g
                key={station.id}
                onClick={() => {
                  if (lastMovedRef.current >= 4) return;
                  onSelectStation(station);
                }}
                className="cursor-pointer"
              >
                {/* Halo */}
                <circle
                  cx={x}
                  cy={y}
                  r={(isSelected ? 15 : 10) * inv}
                  fill={color}
                  opacity={isSelected ? 0.24 : 0.14}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={(isSelected ? 8.5 : 6) * inv}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.1 * inv}
                  opacity={isSelected ? 0.9 : 0.55}
                />
                {/* Core Star */}
                <circle
                  cx={x}
                  cy={y}
                  r={(isSelected ? 4.4 : 3.4) * inv}
                  fill={color}
                  stroke="#0A0A0B"
                  strokeWidth={1 * inv}
                />

                {/* Label */}
                <text
                  x={x + off.dx * inv}
                  y={y + off.dy * inv}
                  textAnchor={off.anchor}
                  fill={isSelected ? "#FFF3D1" : "#E4E4E7"}
                  fontSize={(isSelected ? 11 : 9.8) * inv}
                  fontWeight={isSelected ? "700" : "600"}
                  fontFamily="var(--font-sans)"
                  style={{ paintOrder: "stroke", stroke: "#070A10", strokeWidth: `${3.2 * inv}px` }}
                >
                  {isVi ? station.name.vi : station.name.en}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom Zone: Back to 3D Earth + Compact Compass/Scalebar + Sovereignty Note (single row on mobile & desktop) */}
      <div className="absolute bottom-3 inset-x-2.5 sm:inset-x-4 z-20 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 pointer-events-none">
        <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 min-w-0 pointer-events-auto">
          <button
            type="button"
            onClick={onBackToEarth}
            aria-label={isVi ? "Thu về Trái Đất 3D" : "Back to 3D Earth"}
            className="inline-flex items-center gap-1 sm:gap-1.5 h-8 px-2.5 sm:px-3 rounded-xl bg-canvas/94 hover:bg-surface-2 border border-white/[0.14] hover:border-accent text-[11px] sm:text-xs font-sans font-medium text-ink-primary transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-accent shrink-0" />
            <span className="sm:hidden">3D</span>
            <span className="hidden sm:inline">
              {isVi ? "Thu về Trái Đất 3D" : "Back to 3D Earth"}
            </span>
          </button>

          <div
            className="h-8 px-2 sm:px-2.5 rounded-xl bg-canvas/90 border border-white/[0.08] flex items-center gap-1.5 sm:gap-2 shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0">
              <circle cx="12" cy="12" r="9.5" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" />
              <polygon points="12,3.5 14,11.5 12,10 10,11.5" fill="#E5B85C" />
              <polygon points="12,20.5 14,12.5 12,14 10,12.5" fill="rgba(161,161,170,0.45)" />
              <line x1="5" y1="12" x2="19" y2="12" stroke="rgba(161,161,170,0.3)" strokeWidth="0.65" />
              <text x="12" y="3" textAnchor="middle" fill="#E5B85C" fontSize="3.8" fontWeight="700" fontFamily="var(--font-mono)">
                N
              </text>
            </svg>
            <div className="flex flex-col items-start gap-0.5">
              <div className="flex items-center gap-1 text-[8.5px] sm:text-[9px] leading-none font-mono text-ink-muted tabular whitespace-nowrap">
                <span className="text-ink-secondary">{scaleBarMetrics.km} km</span>
                <span>·</span>
                <span>{scaleBarMetrics.nm} nm</span>
              </div>
              <div
                className="h-1 border-b border-l border-r border-accent/70"
                style={{ width: `${scaleBarMetrics.widthPx}px` }}
              />
            </div>
          </div>
        </div>

        <div className="pointer-events-auto h-8 inline-flex items-center px-2 sm:px-2.5 rounded-xl bg-canvas/90 border border-white/[0.08] text-[10.5px] sm:text-[11px] font-sans text-ink-muted shrink-0 whitespace-nowrap">
          <span className="font-mono text-accent tabular mr-1">63</span>
          <span className="hidden xl:inline">
            {isVi ? "tỉnh/thành · Hoàng Sa & Trường Sa" : "provinces · Hoang Sa & Truong Sa"}
          </span>
          <span className="xl:hidden">
            {isVi ? "tỉnh · HS & TS" : "prov · HS & TS"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function EarthVietnamAtlas() {
  const { i18n } = useTranslation();
  const isVi = Boolean(i18n.language?.startsWith("vi"));

  const [viewMode, setViewMode] = useState<AtlasViewMode>("earth");
  const [isZoomingIntoVietnam, setIsZoomingIntoVietnam] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedId, setSelectedId] = useState<string>("vn-hcm");
  const todayLunar = useMemo(() => getRealTimeLunarPhase(new Date()), []);

  const filteredStations = useMemo(() => {
    const base = viewMode === "vietnam" ? VIETNAM_STATIONS : ATLAS_STATIONS;
    if (filter === "all") return base;
    if (filter === "hub") {
      return base.filter(
        (s) =>
          s.primaryCategory === "hub" ||
          s.primaryCategory === "fintech" ||
          s.items.some((it) => it.category === "personal" || it.category === "hub")
      );
    }
    return base.filter(
      (s) => s.primaryCategory === filter || s.items.some((it) => it.category === filter)
    );
  }, [filter, viewMode]);

  const selectedStation = useMemo(() => {
    return (
      ATLAS_STATIONS.find((s) => s.id === selectedId) ||
      filteredStations[0] ||
      VIETNAM_STATIONS[0]
    );
  }, [selectedId, filteredStations]);

  const handleSelectStation = useCallback((station: AtlasStation) => {
    setSelectedId(station.id);
  }, []);

  const handleExpandVietnam = useCallback(() => {
    if (viewMode === "vietnam") return;
    setIsZoomingIntoVietnam(true);
    window.setTimeout(() => {
      setViewMode("vietnam");
      setIsZoomingIntoVietnam(false);
      // Ensure a Vietnam station is selected when entering Vietnam Atlas
      setSelectedId((prev) =>
        VIETNAM_STATIONS.some((s) => s.id === prev) ? prev : "vn-dong-thap"
      );
    }, 600);
  }, [viewMode]);

  const handleBackToEarth = useCallback(() => {
    setIsFullscreen(false);
    setViewMode("earth");
  }, []);

  // ESC closes fullscreen first, or returns to 3D Earth
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isFullscreen) setIsFullscreen(false);
        else if (viewMode === "vietnam") setViewMode("earth");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen, viewMode]);

  const filters: { key: FilterKey; label: { vi: string; en: string } }[] = [
    { key: "all", label: { vi: "Tất cả", en: "All" } },
    { key: "hometown", label: { vi: "Quê hương", en: "Hometown" } },
    { key: "production", label: { vi: "Production", en: "Production" } },
    { key: "hub", label: { vi: "Trụ sở & Cá nhân", en: "Base & Labs" } },
    ...(viewMode === "earth"
      ? [{ key: "credential" as FilterKey, label: { vi: "Quốc tế", en: "Global" } }]
      : []),
  ];

  const atlasBody = (
    <div
      className={`relative surface-panel bg-surface-1/94 rounded-2xl overflow-hidden border border-white/[0.09] ${
        isFullscreen ? "w-full h-full flex flex-col" : ""
      }`}
    >
      {/* Observatory Corner Brackets */}
      <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 z-30 w-2.5 h-2.5 border-t border-l border-accent/45" />
      <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-30 w-2.5 h-2.5 border-t border-r border-accent/45" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-30 w-2.5 h-2.5 border-b border-l border-accent/45" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-30 w-2.5 h-2.5 border-b border-r border-accent/45" />

      {/* Top Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/[0.08] bg-canvas/70">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_rgba(229,184,92,0.85)]" />
          <span className="text-xs font-sans font-semibold uppercase tracking-[0.12em] text-ink-primary">
            {isVi
              ? "Bản Đồ Hành Tinh Trái Đất · Việt Nam"
              : "Planet Earth · Vietnam Atlas"}
          </span>
          <span className="text-xs font-sans text-ink-muted hidden sm:inline">
            ·{" "}
            <span className="font-mono text-accent tabular">0{VIETNAM_STATIONS.length}</span>{" "}
            {isVi ? "tỉnh VN" : "VN hubs"} ·{" "}
            <span className="font-mono text-ink-secondary tabular">0{GLOBAL_STATIONS.length}</span>{" "}
            {isVi ? "trạm quốc tế" : "global hubs"}
          </span>
        </div>

        <div className="inline-flex items-center p-1 rounded-full bg-surface-1 border border-white/[0.09]">
          <button
            type="button"
            onClick={handleBackToEarth}
            aria-pressed={viewMode === "earth"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-colors cursor-pointer ${
              viewMode === "earth"
                ? "bg-accent text-canvas font-semibold"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>{isVi ? "Trái Đất 3D" : "3D Earth"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (viewMode === "earth") handleExpandVietnam();
            }}
            aria-pressed={viewMode === "vietnam"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-sans font-medium transition-colors cursor-pointer ${
              viewMode === "vietnam"
                ? "bg-accent text-canvas font-semibold"
                : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{isVi ? "Bản đồ Việt Nam" : "Vietnam Map"}</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid: Interactive Map Viewport + Station Inspector */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 ${
          isFullscreen ? "flex-1 min-h-0" : ""
        }`}
      >
        {/* Left: 3D Earth Globe or Detailed 63-Province Vietnam SVG */}
        <div
          className={`lg:col-span-7 relative border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#070A10] ${
            isFullscreen ? "h-[52vh] lg:h-full" : "h-[500px] sm:h-[610px]"
          }`}
        >
          {/* Floating Telemetry Strip with Safe Gradient Backdrop (3D Earth view only; 2D view renders unified Top HUD) */}
          {viewMode === "earth" && (
            <div className="pointer-events-none absolute top-0 inset-x-0 z-20 bg-gradient-to-b from-[#070A10]/92 via-[#070A10]/68 to-transparent pt-2.5 pb-6 px-3.5 sm:px-4 flex items-center justify-between text-[11px] font-sans text-ink-muted">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Compass className="w-3.5 h-3.5 text-accent shrink-0" />
                <span className="truncate">
                  {isVi
                    ? "Kéo xoay 360° · Bấm Việt Nam để phóng lớn"
                    : "Drag 360° · Click Vietnam to zoom in"}
                </span>
              </span>
              <span className="font-mono text-accent tabular hidden sm:inline shrink-0 ml-2">
                {formatGeoCoords(selectedStation.lat, selectedStation.lng)}
              </span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {viewMode === "earth" ? (
              <motion.div
                key="earth-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.06 }}
                transition={{ duration: 0.3 }}
                className="w-full h-full"
              >
                <EarthGlobeCanvas
                  selectedStation={selectedStation}
                  onSelectStation={handleSelectStation}
                  onExpandVietnam={handleExpandVietnam}
                  isZoomingIntoVietnam={isZoomingIntoVietnam}
                  isVi={isVi}
                />
              </motion.div>
            ) : (
              <motion.div
                key="vietnam-view"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full h-full"
              >
                <VietnamDetailedSvg
                  selectedStation={selectedStation}
                  visibleStations={filteredStations.filter((s) => s.scope === "vietnam")}
                  onSelectStation={handleSelectStation}
                  onBackToEarth={handleBackToEarth}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={() => setIsFullscreen((v) => !v)}
                  isVi={isVi}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Observatory Location Inspector */}
        <div
          className={`lg:col-span-5 flex flex-col bg-surface-1/96 ${
            isFullscreen ? "h-[48vh] lg:h-full overflow-hidden" : "lg:h-[610px]"
          }`}
        >
          {/* Filter + Quick Station Selector */}
          <div className="p-4 sm:p-5 border-b border-white/[0.08] space-y-3 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-sans font-medium border transition-colors cursor-pointer ${
                    filter === f.key
                      ? "bg-accent/15 border-accent/55 text-accent"
                      : "bg-canvas/70 border-white/[0.08] text-ink-muted hover:text-ink-primary"
                  }`}
                >
                  {isVi ? f.label.vi : f.label.en}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filteredStations.map((st) => {
                const active = st.id === selectedStation.id;
                const dotColor = getCategoryColor(st.primaryCategory);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectStation(st)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-sans font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-white/[0.09] border-accent/60 text-ink-primary"
                        : "bg-canvas/60 border-white/[0.07] text-ink-muted hover:text-ink-primary hover:border-white/[0.16]"
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span>{isVi ? st.name.vi : st.name.en}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Station Dossier */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="space-y-2 pb-4 border-b border-white/[0.08]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-accent/10 border border-accent/30 text-[11px] font-mono text-accent tabular">
                  <MapPin className="w-3 h-3" />
                  <span>{selectedStation.code}</span>
                </span>
                <span className="text-[11px] font-mono text-ink-muted tabular">
                  {formatGeoCoords(selectedStation.lat, selectedStation.lng)}
                </span>
              </div>

              <h4 className="text-lg font-bold text-ink-primary tracking-tight">
                {isVi ? selectedStation.name.vi : selectedStation.name.en}
              </h4>
              <p className="text-xs font-sans text-ink-secondary">
                {isVi ? selectedStation.subtitle.vi : selectedStation.subtitle.en}
              </p>

              {/* Coastal Lunar Tide Telemetry (Links Moon -> Earth -> Vietnam Seaports) */}
              {selectedStation.coastalTide && (
                <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#38BDF8]/[0.08] border border-[#38BDF8]/25 text-xs font-sans text-[#7DD3FC]">
                  <Waves className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isVi ? "Thủy triều theo pha Trăng:" : "Lunar Tide:"}{" "}
                    <strong className="font-semibold">
                      {isVi ? todayLunar.tide.label.vi : todayLunar.tide.label.en}
                    </strong>{" "}
                    <span className="font-mono tabular">
                      (+{todayLunar.tide.rangeMeters.toFixed(1)}m)
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Bound Projects / CV Items at this Location */}
            <div className="space-y-3">
              {selectedStation.items.map((item) => {
                const badgeColor = getCategoryColor(item.category);
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-canvas/75 border border-white/[0.08] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span
                        className="inline-flex items-center gap-1.5 font-sans font-medium"
                        style={{ color: badgeColor }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: badgeColor }}
                        />
                        <span>{getCategoryLabel(item.category, isVi)}</span>
                      </span>
                      {item.period && (
                        <span className="font-mono text-ink-muted tabular">
                          {isVi ? item.period.vi : item.period.en}
                        </span>
                      )}
                    </div>

                    <div>
                      <h5 className="text-sm font-semibold text-ink-primary leading-snug">
                        {isVi ? item.title.vi : item.title.en}
                      </h5>
                      {item.role && (
                        <div className="text-xs font-sans text-accent/90 mt-0.5">
                          {isVi ? item.role.vi : item.role.en}
                        </div>
                      )}
                    </div>

                    <p className="text-xs font-sans text-ink-secondary leading-[1.68]">
                      {isVi ? item.summary.vi : item.summary.en}
                    </p>

                    {(item.jumpTarget || item.url) && (
                      <div className="pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                        {item.jumpTarget && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsFullscreen(false);
                              if (item.jumpTarget?.studyId) {
                                window.dispatchEvent(
                                  new CustomEvent("portfolio:focus-case-study", {
                                    detail: { studyId: item.jumpTarget.studyId },
                                  })
                                );
                              }
                              const el = document.getElementById(item.jumpTarget!.sectionId);
                              el?.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-accent hover:text-accent-hover transition-colors cursor-pointer"
                          >
                            <span>
                              {isVi ? item.jumpTarget.label.vi : item.jumpTarget.label.en}
                            </span>
                            <span aria-hidden="true">↓</span>
                          </button>
                        )}
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-live hover:underline"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-live" />
                            <span>
                              {item.urlLabel
                                ? isVi
                                  ? item.urlLabel.vi
                                  : item.urlLabel.en
                                : isVi
                                  ? "Đường dẫn sản phẩm"
                                  : "Product Link"}
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isVi ? "Bản đồ Việt Nam Toàn màn hình" : "Fullscreen Vietnam Map"}
        className="fixed inset-0 z-[120] bg-canvas/95 p-3 sm:p-6 flex items-center justify-center"
      >
        <div className="w-full max-w-7xl h-full">{atlasBody}</div>
      </div>
    );
  }

  return atlasBody;
}
