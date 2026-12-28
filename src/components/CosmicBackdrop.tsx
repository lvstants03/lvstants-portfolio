"use client";

import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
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

    const starCount = width < 768 ? 48 : 96;
    const stars: Star[] = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() < 0.14 ? 1.4 : 0.7 + Math.random() * 0.6,
      baseAlpha: 0.12 + Math.random() * 0.32,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.06,
      vy: -0.025 - Math.random() * 0.045,
      gold: i % 5 === 0,
    }));

    let frameId = 0;
    let isRunning = !document.hidden;
    let lastDraw = 0;
    let t = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;
    const FRAME_INTERVAL = 33; // ~30fps for calm background stars

    const handleScroll = () => {
      if (prefersReducedMotion) return;
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      // Accumulate smooth clamped velocity for gentle starlight warp
      scrollVelocity = Math.max(-28, Math.min(28, scrollVelocity + delta * 0.14));
    };

    const renderFrame = (now: number) => {
      if (!isRunning) return;
      frameId = window.requestAnimationFrame(renderFrame);

      if (lastDraw && now - lastDraw < FRAME_INTERVAL) return;
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);

      // Exponential decay so starlight warp eases smoothly back to calm drift
      const warp = prefersReducedMotion ? 0 : scrollVelocity;
      scrollVelocity *= 0.84;
      if (Math.abs(scrollVelocity) < 0.05) scrollVelocity = 0;

      for (const s of stars) {
        if (!prefersReducedMotion) {
          s.x += s.vx;
          s.y += s.vy - warp * (0.28 + s.r * 0.22);
          if (s.x < -4) s.x = width + 4;
          if (s.x > width + 4) s.x = -4;
          if (s.y < -12) s.y = height + 8;
          if (s.y > height + 12) s.y = -8;
        }

        const twinkle = prefersReducedMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
        const alpha = Math.min(0.9, s.baseAlpha * twinkle + Math.abs(warp) * 0.012);
        const color = s.gold
          ? `rgba(229, 184, 92, ${alpha.toFixed(3)})`
          : `rgba(245, 245, 244, ${alpha.toFixed(3)})`;

        // Draw subtle starlight warp streak when scrolling rapidly
        if (Math.abs(warp) > 1.8) {
          const streakLen = Math.min(22, Math.abs(warp) * (0.55 + s.r * 0.35));
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x, s.y + Math.sign(warp) * streakLen);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(0.7, s.r * 0.85);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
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
