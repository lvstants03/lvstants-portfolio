"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BrandMark } from "@/components/BrandMark";

/**
 * Generates a procedural lunar surface albedo + bump texture on offscreen canvas
 * (zero external image downloads, crisp micro-craters in obsidian & champagne tones).
 */
function createLunarTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Base obsidian-silver lunar regolith
  cCtx.fillStyle = "#2b2b30";
  cCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  // Deterministic pseudo-random generator so the moon looks consistent every load
  let seed = 24062003;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Large lunar maria (darker basalt plains)
  for (let i = 0; i < 18; i++) {
    const x = rand() * w;
    const y = 24 + rand() * (h - 48);
    const r = 18 + rand() * 44;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(18, 18, 22, 0.55)");
    g.addColorStop(1, "rgba(18, 18, 22, 0)");
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Medium & small craters with lit rims
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const y = 12 + rand() * (h - 24);
    const r = 1.6 + Math.pow(rand(), 2.2) * 14;

    // Color depression + subtle warm rim
    const cg = cCtx.createRadialGradient(x, y, r * 0.15, x, y, r);
    cg.addColorStop(0, "rgba(16, 16, 20, 0.52)");
    cg.addColorStop(0.75, "rgba(38, 37, 42, 0.25)");
    cg.addColorStop(0.92, "rgba(229, 184, 92, 0.16)");
    cg.addColorStop(1, "rgba(43, 43, 48, 0)");
    cCtx.fillStyle = cg;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    // Bump crater
    const bg = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bg.addColorStop(0, "rgba(40, 40, 40, 0.7)");
    bg.addColorStop(0.78, "rgba(195, 195, 195, 0.65)");
    bg.addColorStop(1, "rgba(128, 128, 128, 0)");
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(229, 184, 92, 0.32)");
  grad.addColorStop(0.45, "rgba(229, 184, 92, 0.10)");
  grad.addColorStop(1, "rgba(10, 10, 11, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Hero 3D WebGL Sculpted Crescent Moon + Orbital Ring (echoing the LVSTANTS Orbital Crescent logo).
 * Reacts smoothly to mouse parallax and respects prefers-reduced-motion.
 */
export default function HeroLunarScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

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
      setFallback(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 10.2);

    // Dramatic crescent lighting: warm Champagne Gold key light from upper-left/back-side
    const ambient = new THREE.AmbientLight(0x27272a, 0.45);
    scene.add(ambient);

    const crescentKey = new THREE.DirectionalLight(0xf7dfa4, 4.4);
    crescentKey.position.set(-5.8, 3.2, -1.6);
    scene.add(crescentKey);

    const rimFill = new THREE.DirectionalLight(0xe5b85c, 1.45);
    rimFill.position.set(-4.5, -2.5, 3.5);
    scene.add(rimFill);

    const coolEdge = new THREE.DirectionalLight(0x7dd3fc, 0.35);
    coolEdge.position.set(5, 2, -4);
    scene.add(coolEdge);

    // Master parallax group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Procedural Lunar Sphere
    const { map, bumpMap } = createLunarTextures();
    const moonGeo = new THREE.SphereGeometry(2.05, 64, 64);
    const moonMat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.08,
      color: new THREE.Color("#d4d4d8"),
      roughness: 0.88,
      metalness: 0.14,
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    rootGroup.add(moonMesh);

    // Subtle atmospheric crescent halo behind moon
    const haloTex = createHaloTexture();
    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(6.8, 6.8, 1);
    haloSprite.position.set(-0.45, 0.2, -1.4);
    rootGroup.add(haloSprite);

    // Signature tilted Champagne Gold Orbital Ring (matching Option 2 logo)
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(1.18, 0.16, -0.42);
    rootGroup.add(orbitGroup);

    const primaryRingGeo = new THREE.TorusGeometry(3.05, 0.022, 16, 140);
    const primaryRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#E5B85C"),
      emissive: new THREE.Color("#B98732"),
      emissiveIntensity: 0.7,
      metalness: 0.75,
      roughness: 0.25,
      transparent: true,
      opacity: 0.85,
    });
    const primaryRing = new THREE.Mesh(primaryRingGeo, primaryRingMat);
    orbitGroup.add(primaryRing);

    const outerRingGeo = new THREE.TorusGeometry(3.65, 0.01, 12, 140);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#F7DFA4"),
      transparent: true,
      opacity: 0.22,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.set(0.35, 0.25, 0.15);
    orbitGroup.add(outerRing);

    // Orbiting Gold Satellite Node (mirrors the dot in the Orbital Crescent logo)
    const satGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const satMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#F7DFA4"),
      emissive: new THREE.Color("#E5B85C"),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const satellite = new THREE.Mesh(satGeo, satMat);
    orbitGroup.add(satellite);

    const satGlowMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const satGlow = new THREE.Sprite(satGlowMat);
    satGlow.scale.set(0.85, 0.85, 1);
    satellite.add(satGlow);

    // Subtle dust ring particles around the moon
    const dustCount = 120;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const angle = (i / dustCount) * Math.PI * 2 + Math.random() * 0.2;
      const radius = 2.6 + Math.random() * 1.5;
      dustPositions[i * 3] = Math.cos(angle) * radius;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.45;
      dustPositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xe5b85c,
      size: 0.045,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.rotation.set(0.32, 0, -0.36);
    rootGroup.add(dustPoints);

    // Smooth Mouse Parallax
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };

    const handleMouseMove = (e: MouseEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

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

    const clock = new THREE.Clock();
    let frameId = 0;
    let isInView = true;
    let isActive = !document.hidden;

    const animate = () => {
      if (!isInView || !isActive) return;
      frameId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        moonMesh.rotation.y += dt * 0.11;
        dustPoints.rotation.y -= dt * 0.06;
        outerRing.rotation.z += dt * 0.05;

        const satAngle = elapsed * 0.45 + 0.6;
        satellite.position.set(Math.cos(satAngle) * 3.05, Math.sin(satAngle) * 3.05, 0);

        currentMouse.x += (targetMouse.x - currentMouse.x) * 0.04;
        currentMouse.y += (targetMouse.y - currentMouse.y) * 0.04;
        rootGroup.rotation.y = currentMouse.x * 0.22;
        rootGroup.rotation.x = currentMouse.y * 0.14;
      } else {
        satellite.position.set(Math.cos(0.6) * 3.05, Math.sin(0.6) * 3.05, 0);
      }

      renderer.render(scene, camera);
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

    // Render initial frame immediately
    renderer.render(scene, camera);
    syncLoop();

    return () => {
      window.cancelAnimationFrame(frameId);
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("mousemove", handleMouseMove);
      resizeObserver.disconnect();
      moonGeo.dispose();
      moonMat.dispose();
      map.dispose();
      bumpMap.dispose();
      haloTex.dispose();
      haloMat.dispose();
      primaryRingGeo.dispose();
      primaryRingMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      satGeo.dispose();
      satMat.dispose();
      satGlowMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
    };
  }, []);

  if (fallback) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-40 h-40 opacity-90">
          <BrandMark />
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-hidden="true" />;
}
