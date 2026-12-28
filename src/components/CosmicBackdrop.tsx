"use client";

import { useEffect, useRef } from "react";

interface Star {
  /** Normalized 0..1 coordinates so stars stay evenly distributed across any viewport resize */
  nx: number;
  ny: number;
  r: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  vx: number;
  vy: number;
  gold: boolean;
}

/**
 * Ultra-lightweight ambient starfield canvas for the Lunar Observatory theme.
 * Throttled to ~30fps, pauses when tab is hidden or reduced-motion is enabled.
 * Uses smooth parallax drift on scroll without vertical streak artifacts.
 */
export default function CosmicBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const starCount = width < 768 ? 48 : 90;
    // Stratified horizontal placement + random jitter guarantees uniform coverage with zero clumping
    const stars: Star[] = Array.from({ length: starCount }, (_, i) => ({
      nx: (i + Math.random()) / starCount,
      ny: Math.random(),
      r: Math.random() < 0.14 ? 1.35 : 0.65 + Math.random() * 0.55,
      baseAlpha: 0.12 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.85,
      vx: ((Math.random() - 0.5) * 0.04) / Math.max(width, 1),
      vy: (-0.02 - Math.random() * 0.035) / Math.max(height, 1),
      gold: i % 5 === 0,
    }));

    let frameId = 0;
    let isRunning = !document.hidden;
    let lastDraw = 0;
    let t = 0;
    let lastScrollY = window.scrollY;
    let scrollMomentum = 0;
    const FRAME_INTERVAL = 33; // ~30fps for calm background stars

    const handleScroll = () => {
      if (prefersReducedMotion) return;
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      // Gentle clamped parallax impulse on scroll (no harsh streaks)
      scrollMomentum = Math.max(-10, Math.min(10, scrollMomentum + delta * 0.045));
    };

    const renderFrame = (now: number) => {
      if (!isRunning) return;
      frameId = window.requestAnimationFrame(renderFrame);

      if (lastDraw && now - lastDraw < FRAME_INTERVAL) return;
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);

      const parallaxShift = prefersReducedMotion ? 0 : scrollMomentum;
      scrollMomentum *= 0.82;
      if (Math.abs(scrollMomentum) < 0.03) scrollMomentum = 0;

      for (const s of stars) {
        if (!prefersReducedMotion) {
          s.nx += s.vx;
          s.ny += s.vy - (parallaxShift * (0.14 + s.r * 0.12)) / Math.max(height, 1);
          if (s.nx < 0) s.nx += 1;
          if (s.nx > 1) s.nx -= 1;
          if (s.ny < 0) s.ny += 1;
          if (s.ny > 1) s.ny -= 1;
        }

        const x = s.nx * width;
        const y = s.ny * height;
        const twinkle = prefersReducedMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle;

        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold
          ? `rgba(229, 184, 92, ${alpha.toFixed(3)})`
          : `rgba(245, 245, 244, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      t += 0.032;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        isRunning = false;
        window.cancelAnimationFrame(frameId);
      } else if (!prefersReducedMotion) {
        isRunning = true;
        lastDraw = 0;
        frameId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion) {
      isRunning = true;
      renderFrame(0);
      isRunning = false;
    } else if (isRunning) {
      frameId = window.requestAnimationFrame(renderFrame);
    }

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isRunning = false;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-85"
    />
  );
}
