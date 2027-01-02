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
import { VIETNAM_GLOBE_RINGS, WORLD_CONTINENT_RINGS } from "@/data/world-globe-outlines";
import { getRealTimeLunarPhase } from "@/utils/lunar-phase";

type AtlasViewMode = "earth" | "vietnam";
type FilterKey = "all" | "hometown" | "production" | "hub" | "credential";

interface ZoomTarget {
  scale: number;
  tx: number;
  ty: number;
}

const DEFAULT_ZOOM: ZoomTarget = { scale: 1, tx: 0, ty: 0 };

const REGION_PRESETS: Record<
  "all" | "south" | "central" | "north" | "islands",
  { label: { vi: string; en: string }; view: ZoomTarget }
> = {
  all: {
    label: { vi: "Toàn quốc", en: "All Vietnam" },
    view: { scale: 1, tx: 0, ty: 0 },
  },
  south: {
    label: { vi: "Miền Nam", en: "South" },
    view: { scale: 2.15, tx: 95, ty: -230 },
  },
  central: {
    label: { vi: "Miền Trung", en: "Central" },
    view: { scale: 1.95, tx: 28, ty: -10 },
  },
  north: {
    label: { vi: "Miền Bắc", en: "North" },
    view: { scale: 2.05, tx: 90, ty: 195 },
  },
  islands: {
    label: { vi: "Hoàng Sa · Trường Sa", en: "Hoang Sa & Truong Sa" },
    view: { scale: 1.42, tx: -158, ty: -214 },
  },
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
 * Generates an equirectangular 2048x1024 Earth texture procedurally:
 * - Deep Warm Obsidian ocean with subtle graticule grid
 * - Minimalist muted slate-silver silhouettes for other countries
 * - Luminous Champagne Gold highlight strictly for Vietnam + Hoang Sa & Truong Sa
 */
function buildEarthProceduralTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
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

    // 15-degree Observatory graticule grid
    ctx.lineWidth = 1;
    for (let lon = -180; lon <= 180; lon += 15) {
      const x = lonToX(lon);
      ctx.strokeStyle = lon === 0 ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.038)";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = latToY(lat);
      ctx.strokeStyle = lat === 0 ? "rgba(229,184,92,0.12)" : "rgba(255,255,255,0.038)";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Minimalist world continent outlines (intentionally understated)
    ctx.fillStyle = "#161B26";
    ctx.strokeStyle = "rgba(161, 161, 170, 0.34)";
    ctx.lineWidth = 1.2;
    for (const ring of WORLD_CONTINENT_RINGS) {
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

    // Warm golden ambient halo centered on Vietnam (16°N, 107.5°E)
    const vnCenterX = lonToX(107.5);
    const vnCenterY = latToY(15.8);
    const vnHalo = ctx.createRadialGradient(vnCenterX, vnCenterY, 4, vnCenterX, vnCenterY, 92);
    vnHalo.addColorStop(0, "rgba(229, 184, 92, 0.42)");
    vnHalo.addColorStop(0.45, "rgba(229, 184, 92, 0.14)");
    vnHalo.addColorStop(1, "rgba(229, 184, 92, 0)");
    ctx.fillStyle = vnHalo;
    ctx.beginPath();
    ctx.arc(vnCenterX, vnCenterY, 92, 0, Math.PI * 2);
    ctx.fill();

    // Detailed glowing Champagne Gold Vietnam landmass
    ctx.fillStyle = "#E5B85C";
    ctx.strokeStyle = "#FFF0C7";
    ctx.lineWidth = 2.1;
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
      const archGlow = ctx.createRadialGradient(ax, ay, 2, ax, ay, 28);
      archGlow.addColorStop(0, "rgba(247, 223, 164, 0.52)");
      archGlow.addColorStop(0.55, "rgba(229, 184, 92, 0.18)");
      archGlow.addColorStop(1, "rgba(229, 184, 92, 0)");
      ctx.fillStyle = archGlow;
      ctx.beginPath();
      ctx.arc(ax, ay, 28, 0, Math.PI * 2);
      ctx.fill();

      // Dashed golden sovereignty ring around archipelago on Earth texture
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = "rgba(247, 223, 164, 0.72)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ax, ay, arch.id === "truong-sa" ? 18 : 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Individual bright golden islets
      for (const islet of arch.islets) {
        const ix = lonToX(islet.lon);
        const iy = latToY(islet.lat);
        ctx.fillStyle = islet.major ? "#FFF3CC" : "#E5B85C";
        ctx.beginPath();
        ctx.arc(ix, iy, islet.major ? 2.5 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Major offshore Vietnamese islands (Phu Quoc, Con Dao, Bach Long Vi, Ly Son, Phu Quy)
    for (const isl of VIETNAM_MAJOR_ISLANDS) {
      const ix = lonToX(isl.lon);
      const iy = latToY(isl.lat);
      ctx.fillStyle = "#F7DFA4";
      ctx.beginPath();
      ctx.arc(ix, iy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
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
  const targetRotRef = useRef(getGlobeFocusRotation(15.2, 107.6));
  const [hoveredName, setHoveredName] = useState<string | null>(null);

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
      return;
    }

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

    // Earth Sphere with Procedural Vector Texture
    const earthTexture = buildEarthProceduralTexture();
    const earthGeo = new THREE.SphereGeometry(globeRadius, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.78,
      metalness: 0.12,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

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

    // Interactive Station Markers + Hit Targets
    const markerGeo = new THREE.SphereGeometry(0.036, 14, 14);
    const hitGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const markerMaterials: THREE.MeshBasicMaterial[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const pulseRings: { mesh: THREE.Mesh; phase: number; baseScale: number }[] = [];
    const pulseGeo = new THREE.RingGeometry(0.052, 0.068, 28);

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
        dot.scale.setScalar(1.3);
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
          opacity: 0.65,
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
          baseScale: station.id === "vn-hcm" ? 1.25 : 0.95,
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
        opacity: 0.72,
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
        baseScale: arch.id === "truong-sa" ? 1.35 : 1.05,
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
        if (data.station) {
          const st = data.station as AtlasStation;
          setHoveredName(isVi ? st.name.vi : st.name.en);
          renderer.domElement.style.cursor = "pointer";
          return;
        }
        if (data.archipelago) {
          const arch = data.archipelago as SovereigntyArchipelago;
          setHoveredName(
            `${isVi ? arch.name.vi : arch.name.en} (${isVi ? arch.adminRegion.vi : arch.adminRegion.en})`
          );
          renderer.domElement.style.cursor = "pointer";
          return;
        }
        if (data.isVietnamZone) {
          setHoveredName(isVi ? "Việt Nam — Bấm để mở rộng bản đồ chi tiết" : "Vietnam — Click to expand detailed map");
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
        pr.mesh.scale.setScalar(pr.baseScale * (0.85 + wave * 1.45));
        (pr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.65;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);

      earthGeo.dispose();
      earthMat.dispose();
      earthTexture.dispose();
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
  }, [isVi, onExpandVietnam, onSelectStation]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={
          isVi
            ? "Quả cầu Hành tinh Trái Đất 3D — kéo để xoay và bấm vào Việt Nam để mở rộng bản đồ chi tiết"
            : "3D Earth Planet Globe — drag to rotate and click Vietnam to expand detailed map"
        }
      />

      {/* Hover Tooltip Pill */}
      {hoveredName && (
        <div className="pointer-events-none absolute top-12 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-lg bg-canvas/95 border border-accent/45 text-xs font-sans font-medium text-ink-primary shadow-xl whitespace-nowrap">
          {hoveredName}
        </div>
      )}

      {/* Bottom Legend & Primary Expand Vietnam CTA */}
      <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-lg bg-canvas/90 border border-white/[0.08] text-[11px] font-sans text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span>{isVi ? "Việt Nam (6 địa danh)" : "Vietnam (6 hubs)"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
            <span>{isVi ? "Quê hương Sa Đéc" : "Sa Dec Origin"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#94A3B8]" />
            <span>{isVi ? "Chứng chỉ Quốc tế" : "Global Certs"}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onExpandVietnam}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-sans font-semibold shadow-[0_0_24px_rgba(229,184,92,0.35)] transition-all cursor-pointer"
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
  const [zoom, setZoom] = useState<ZoomTarget>(DEFAULT_ZOOM);
  const [hoveredProvince, setHoveredProvince] = useState<VietnamProvincePath | null>(null);
  const [hoveredArchipelago, setHoveredArchipelago] = useState<SovereigntyArchipelago | null>(null);
  const [hoveredIsland, setHoveredIsland] = useState<OffshoreIsland | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; tx: number; ty: number }>({
    active: false,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
  });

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

  const handleZoomBy = (delta: number) => {
    setZoom((prev) => {
      const nextScale = Math.max(1, Math.min(3.2, Number((prev.scale + delta).toFixed(2))));
      if (nextScale === 1) return DEFAULT_ZOOM;
      return { ...prev, scale: nextScale };
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom.scale <= 1) return;
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      tx: zoom.tx,
      ty: zoom.ty,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const limit = 260 * zoom.scale;
    setZoom((prev) => ({
      ...prev,
      tx: Math.max(-limit, Math.min(limit, dragRef.current.tx + dx)),
      ty: Math.max(-limit, Math.min(limit, dragRef.current.ty + dy)),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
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
    <div className="relative w-full h-full bg-[#070A10] overflow-hidden select-none">
      {/* Top-Left Region Quick Focus Pills */}
      <div className="absolute top-12 left-4 z-20 flex flex-wrap items-center gap-1.5">
        {(Object.keys(REGION_PRESETS) as Array<keyof typeof REGION_PRESETS>).map((key) => {
          const preset = REGION_PRESETS[key];
          const active =
            Math.abs(zoom.scale - preset.view.scale) < 0.05 &&
            Math.abs(zoom.tx - preset.view.tx) < 10;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setZoom(preset.view)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-sans font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-accent/20 border-accent/60 text-accent"
                  : "bg-canvas/90 border-white/[0.09] text-ink-muted hover:text-ink-primary hover:border-white/[0.2]"
              }`}
            >
              {isVi ? preset.label.vi : preset.label.en}
            </button>
          );
        })}
      </div>

      {/* Top-Right Zoom & Fullscreen Controls */}
      <div className="absolute top-12 right-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => handleZoomBy(0.45)}
          aria-label={isVi ? "Phóng to" : "Zoom in"}
          className="w-8 h-8 rounded-lg bg-canvas/92 border border-white/[0.12] hover:border-accent text-ink-primary hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoomBy(-0.45)}
          aria-label={isVi ? "Thu nhỏ" : "Zoom out"}
          className="w-8 h-8 rounded-lg bg-canvas/92 border border-white/[0.12] hover:border-accent text-ink-primary hover:text-accent flex items-center justify-center transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(DEFAULT_ZOOM)}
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
      </div>

      {/* Hovered Province / Archipelago / Offshore Island Live Cartographic Tooltip */}
      {(hoveredArchipelago || hoveredIsland || hoveredProvince) && (
        <div className="pointer-events-none absolute bottom-16 left-4 z-20 px-3.5 py-2.5 rounded-xl bg-canvas/96 border border-accent/35 shadow-xl max-w-[260px]">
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
          ) : hoveredIsland ? (
            <>
              <div className="text-xs font-sans font-semibold text-accent">
                {isVi ? hoveredIsland.name.vi : hoveredIsland.name.en}
              </div>
              <div className="text-[11px] font-sans text-ink-muted mt-0.5">
                {isVi ? hoveredIsland.province.vi : hoveredIsland.province.en} ·{" "}
                <span className="font-mono tabular">
                  {formatGeoCoords(hoveredIsland.lat, hoveredIsland.lon)}
                </span>
              </div>
            </>
          ) : hoveredProvince ? (
            <>
              <div className="text-xs font-sans font-semibold text-ink-primary">
                {hoveredProvince.name}
              </div>
              <div className="text-[11px] font-sans text-ink-muted flex items-center gap-2 mt-0.5">
                <span>{getRegionLabel(hoveredProvince.region, isVi)}</span>
                {provinceStationMap.has(hoveredProvince.id) && (
                  <span className="text-accent font-medium">
                    · {isVi ? "Có dấu ấn hồ sơ" : "Active milestone"}
                  </span>
                )}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* High-Precision 63-Province Vietnam SVG */}
      <svg
        viewBox={`0 0 ${VIETNAM_MAP_BOUNDS.width} ${VIETNAM_MAP_BOUNDS.height}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          setHoveredProvince(null);
          setHoveredArchipelago(null);
          setHoveredIsland(null);
        }}
        className={`w-full h-full ${zoom.scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
        role="img"
        aria-label={
          isVi
            ? "Bản đồ chi tiết 63 tỉnh thành Việt Nam cùng quần đảo Hoàng Sa, Trường Sa và các đảo ven bờ"
            : "Detailed 63-province map of Vietnam including Hoang Sa, Truong Sa, and offshore islands"
        }
      >
        <defs>
          <radialGradient id="vnSeaGlow" cx="46%" cy="54%" r="54%">
            <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.09" />
            <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.04" />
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
            transformOrigin: "320px 380px",
            transition: dragRef.current.active ? "none" : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Observatory Latitude / Longitude Grid Lines */}
          {[10, 14, 18, 22].map((lat) => {
            const p1 = projectVietnamCoord(101.8, lat);
            const p2 = projectVietnamCoord(115.8, lat);
            return (
              <g key={`lat-${lat}`}>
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
                  x={VIETNAM_MAP_BOUNDS.width - 14}
                  y={p1.y - 4}
                  textAnchor="end"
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
            const p1 = projectVietnamCoord(lon, 23.8);
            const p2 = projectVietnamCoord(lon, 7.8);
            const labelY = lon === 104 ? 660 : 76;
            return (
              <g key={`lon-${lon}`}>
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

          {/* East Sea Label */}
          <text
            x={472}
            y={476}
            textAnchor="middle"
            fill="rgba(125,211,252,0.24)"
            fontSize={11 / Math.sqrt(zoom.scale)}
            letterSpacing="0.28em"
            fontFamily="var(--font-sans)"
            fontWeight="600"
          >
            {isVi ? "BIỂN ĐÔNG" : "EAST SEA"}
          </text>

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
                  : "rgba(255,255,255,0.16)";

            return (
              <path
                key={prov.id}
                d={prov.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={(isSelected ? 1.5 : station ? 1.1 : 0.65) / Math.sqrt(zoom.scale)}
                className={station ? "cursor-pointer transition-colors duration-200" : "transition-colors duration-150"}
                onMouseEnter={() => {
                  setHoveredArchipelago(null);
                  setHoveredIsland(null);
                  setHoveredProvince(prov);
                }}
                onClick={() => {
                  if (station) onSelectStation(station);
                }}
              />
            );
          })}

          {/* Sovereign Archipelagos: Hoang Sa (Da Nang) & Truong Sa (Khanh Hoa) */}
          {VIETNAM_ARCHIPELAGOS.map((arch) => {
            const center = projectVietnamCoord(arch.lng, arch.lat);
            const mainland = projectVietnamCoord(arch.mainlandAnchor.lon, arch.mainlandAnchor.lat);
            const isHovered = hoveredArchipelago?.id === arch.id;
            const inv = 1 / Math.sqrt(zoom.scale);
            const labelY =
              arch.envelope.labelPosition === "top"
                ? center.y - arch.envelope.ry - 18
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
                onClick={() => setZoom(REGION_PRESETS.islands.view)}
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
                        const isWestSide = viName === "Đảo Trường Sa Lớn";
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
                onClick={() => onSelectStation(station)}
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

                {/* Label (hide west-edge label when zoomed far east onto islands) */}
                {!(zoom.tx < -100 && station.id === "vn-dong-thap") && (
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
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom Controls: Back to 3D Earth + Sovereignty Note */}
      <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <button
          type="button"
          onClick={onBackToEarth}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-canvas/94 hover:bg-surface-2 border border-white/[0.14] hover:border-accent text-xs font-sans font-medium text-ink-primary transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-accent" />
          <span>{isVi ? "Thu về Trái Đất 3D" : "Back to 3D Earth"}</span>
        </button>

        <div className="px-3 py-1.5 rounded-lg bg-canvas/90 border border-white/[0.08] text-[11px] font-sans text-ink-muted">
          <span className="font-mono text-accent tabular">63</span>{" "}
          {isVi ? "tỉnh/thành · Hoàng Sa & Trường Sa" : "provinces · Hoang Sa & Truong Sa"}
        </div>
      </div>
    </div>
  );
}

export default function EarthVietnamAtlas() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";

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
          {/* Floating Telemetry Strip */}
          <div className="pointer-events-none absolute top-3.5 inset-x-4 z-20 flex items-center justify-between text-[11px] font-sans text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-accent" />
              <span>
                {viewMode === "earth"
                  ? isVi
                    ? "Kéo xoay 360° · Bấm vào Việt Nam để phóng lớn"
                    : "Drag 360° · Click Vietnam to zoom in"
                  : isVi
                    ? "Bản đồ 63 tỉnh/thành · Di chuột xem địa danh"
                    : "63-province vector map · Hover any province"}
              </span>
            </span>
            <span className="font-mono text-accent tabular hidden sm:inline">
              {formatGeoCoords(selectedStation.lat, selectedStation.lng)}
            </span>
          </div>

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
