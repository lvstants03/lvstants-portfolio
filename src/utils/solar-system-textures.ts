import * as THREE from "three";

export interface PlanetaryTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

function makeSeededRand(initialSeed: number) {
  let s = initialSeed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finishTexture(canvas: HTMLCanvasElement, repeatS = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function finishBumpTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Central Star (The Sun — LVSTANTS): Boiling photosphere granulation & solar filaments.
 */
export function createSunTextures(): PlanetaryTextureSet {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#B45309");
  base.addColorStop(0.25, "#E5A93B");
  base.addColorStop(0.5, "#F7D98C");
  base.addColorStop(0.75, "#E5A93B");
  base.addColorStop(1, "#9A3412");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(10001);

  // Solar convection plasma cells (warm glowing granules)
  for (let i = 0; i < 240; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 8 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const isHot = rand() > 0.38;
    if (isHot) {
      g.addColorStop(0, "rgba(255, 250, 225, 0.72)");
      g.addColorStop(0.45, "rgba(245, 198, 92, 0.35)");
      g.addColorStop(1, "rgba(217, 119, 6, 0)");
    } else {
      g.addColorStop(0, "rgba(154, 52, 18, 0.55)");
      g.addColorStop(0.55, "rgba(180, 83, 9, 0.22)");
      g.addColorStop(1, "rgba(180, 83, 9, 0)");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle glowing prominence streaks along solar equator
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 28; i++) {
    const y = 30 + rand() * (h - 60);
    const x = rand() * w;
    const len = 35 + rand() * 90;
    const grad = ctx.createLinearGradient(x, y, x + len, y);
    grad.addColorStop(0, "rgba(255,245,200,0)");
    grad.addColorStop(0.5, "rgba(255,245,200,0.38)");
    grad.addColorStop(1, "rgba(255,245,200,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2 + rand() * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (rand() - 0.5) * 18, x + len, y);
    ctx.stroke();
  }

  return { map: finishTexture(canvas) };
}

/**
 * 2. TypeScript — Oceanic Earth-like Planet with continents, polar caps & drifting cloud layer.
 */
export function createOceanPlanetTextures(): PlanetaryTextureSet {
  const w = 512;
  const h = 256;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Deep sapphire ocean
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, "#1E3A5F");
  ocean.addColorStop(0.5, "#0C3B5E");
  ocean.addColorStop(1, "#16304E");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = "#505050";
  bCtx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(20261);

  // Sculpted continental landmasses with warm coastal shelves
  for (let c = 0; c < 11; c++) {
    const cx = rand() * w;
    const cy = 36 + rand() * (h - 72);
    const blobs = 5 + Math.floor(rand() * 5);

    for (let b = 0; b < blobs; b++) {
      const bx = cx + (rand() - 0.5) * 78;
      const by = cy + (rand() - 0.5) * 44;
      const rx = 18 + rand() * 34;
      const ry = 12 + rand() * 24;

      // Shallow turquoise coastal shelf
      ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
      ctx.beginPath();
      ctx.ellipse(bx, by, rx + 5, ry + 4, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      // Continental terrain (deep jade-olive + subtle gold desert interior)
      const landGrad = ctx.createRadialGradient(bx, by, 2, bx, by, Math.max(rx, ry));
      landGrad.addColorStop(0, "#7C6F46");
      landGrad.addColorStop(0.55, "#234E47");
      landGrad.addColorStop(1, "#163B3D");
      ctx.fillStyle = landGrad;
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();

      // Elevation bump
      const bg = bCtx.createRadialGradient(bx, by, 1, bx, by, Math.max(rx, ry));
      bg.addColorStop(0, "rgba(240, 240, 240, 0.85)");
      bg.addColorStop(1, "rgba(80, 80, 80, 0)");
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  // Polar ice caps
  const northCap = ctx.createLinearGradient(0, 0, 0, 26);
  northCap.addColorStop(0, "rgba(224, 242, 254, 0.92)");
  northCap.addColorStop(1, "rgba(224, 242, 254, 0)");
  ctx.fillStyle = northCap;
  ctx.fillRect(0, 0, w, 26);

  const southCap = ctx.createLinearGradient(0, h - 26, 0, h);
  southCap.addColorStop(0, "rgba(224, 242, 254, 0)");
  southCap.addColorStop(1, "rgba(224, 242, 254, 0.92)");
  ctx.fillStyle = southCap;
  ctx.fillRect(0, h - 26, w, 26);

  // Separate translucent atmospheric cloud layer
  const cloudCanvas = document.createElement("canvas");
  cloudCanvas.width = w;
  cloudCanvas.height = h;
  const clCtx = cloudCanvas.getContext("2d")!;
  clCtx.clearRect(0, 0, w, h);

  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    const y = 20 + rand() * (h - 40);
    const rx = 20 + rand() * 58;
    const ry = 4 + rand() * 11;
    const g = clCtx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, "rgba(240, 249, 255, 0.52)");
    g.addColorStop(0.6, "rgba(186, 230, 253, 0.18)");
    g.addColorStop(1, "rgba(240, 249, 255, 0)");
    clCtx.fillStyle = g;
    clCtx.beginPath();
    clCtx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
    clCtx.fill();
  }

  return {
    map: finishTexture(colorCanvas),
    bumpMap: finishBumpTexture(bumpCanvas),
    cloudMap: finishTexture(cloudCanvas),
  };
}

/**
 * 3. Python — Ringed Gas Giant (Saturn-inspired) with banded atmosphere, storm vortex & Cassini rings.
 */
export function createGasGiantTextures(): PlanetaryTextureSet {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Multi-tier atmospheric gas bands (jade, emerald mist, warm champagne, deep teal)
  const bandColors = [
    "#0D2E2A",
    "#185249",
    "#34A083",
    "#6EE7B7",
    "#C4B17A",
    "#236B5E",
    "#E5B85C",
    "#1D564E",
    "#4CC7A4",
    "#153F3A",
    "#9AD7BE",
    "#10302D",
  ];
  const bandGrad = ctx.createLinearGradient(0, 0, 0, h);
  bandColors.forEach((col, i) => {
    bandGrad.addColorStop(i / (bandColors.length - 1), col);
  });
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(30337);

  // Turbulent zonal wind streaks
  for (let i = 0; i < 85; i++) {
    const y = rand() * h;
    const thickness = 2 + rand() * 8;
    ctx.fillStyle =
      i % 3 === 0
        ? "rgba(229, 184, 92, 0.16)"
        : i % 2 === 0
          ? "rgba(110, 231, 183, 0.16)"
          : "rgba(6, 24, 22, 0.24)";
    ctx.fillRect(0, y, w, thickness);

    bCtx.fillStyle = i % 2 === 0 ? "rgba(165,165,165,0.3)" : "rgba(90,90,90,0.3)";
    bCtx.fillRect(0, y, w, thickness);
  }

  // Signature Great Oval Storm Vortex
  const sx = w * 0.64;
  const sy = h * 0.58;
  const stormGrad = ctx.createRadialGradient(sx, sy, 3, sx, sy, 28);
  stormGrad.addColorStop(0, "rgba(247, 223, 164, 0.85)");
  stormGrad.addColorStop(0.5, "rgba(229, 184, 92, 0.45)");
  stormGrad.addColorStop(1, "rgba(16, 48, 45, 0)");
  ctx.fillStyle = stormGrad;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 30, 14, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Concentric Planetary Ring Texture with crisp Cassini Division gap
  const rSize = 512;
  const ringCanvas = document.createElement("canvas");
  ringCanvas.width = rSize;
  ringCanvas.height = rSize;
  const rCtx = ringCanvas.getContext("2d")!;
  const rc = rSize / 2;
  rCtx.clearRect(0, 0, rSize, rSize);

  for (let rad = 112; rad < 248; rad += 1.5) {
    // Crisp dark Cassini Division gap
    if (rad > 176 && rad < 192) continue;
    // Inner faint C-ring, bright B-ring, outer crisp A-ring
    const normalized = (rad - 112) / (248 - 112);
    const wave = 0.55 + 0.45 * Math.sin(rad * 0.42);
    const alpha =
      rad < 130
        ? 0.18 * wave
        : rad < 176
          ? 0.58 * wave
          : (0.42 - (normalized - 0.55) * 0.35) * wave;
    const isGoldBand = Math.floor(rad / 7) % 2 === 0;
    rCtx.strokeStyle = isGoldBand
      ? `rgba(229, 184, 92, ${Math.max(0.05, alpha).toFixed(3)})`
      : `rgba(110, 231, 183, ${Math.max(0.04, alpha * 0.85).toFixed(3)})`;
    rCtx.lineWidth = 1.6;
    rCtx.beginPath();
    rCtx.arc(rc, rc, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }

  return {
    map: finishTexture(canvas),
    bumpMap: finishBumpTexture(bumpCanvas),
    ringMap: finishTexture(ringCanvas, false),
  };
}

/**
 * 4. JavaScript — Terrestrial Amber Desert Planet (Mars-inspired) with canyons, craters & polar frost.
 */
export function createDesertPlanetTextures(): PlanetaryTextureSet {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#6E4C24");
  base.addColorStop(0.3, "#B57D32");
  base.addColorStop(0.52, "#D49B45");
  base.addColorStop(0.75, "#9A6326");
  base.addColorStop(1, "#5C3D1B");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(40499);

  // Dark basalt plains
  for (let i = 0; i < 16; i++) {
    const x = rand() * w;
    const y = 26 + rand() * (h - 52);
    const rx = 24 + rand() * 52;
    const ry = 14 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, "rgba(56, 33, 14, 0.58)");
    g.addColorStop(1, "rgba(56, 33, 14, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Equatorial rift canyon (Valles Marineris inspired)
  ctx.strokeStyle = "rgba(44, 24, 10, 0.72)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.18, h * 0.52);
  ctx.bezierCurveTo(w * 0.34, h * 0.44, w * 0.52, h * 0.58, w * 0.74, h * 0.49);
  ctx.stroke();

  bCtx.strokeStyle = "rgba(25, 25, 25, 0.85)";
  bCtx.lineWidth = 5;
  bCtx.beginPath();
  bCtx.moveTo(w * 0.18, h * 0.52);
  bCtx.bezierCurveTo(w * 0.34, h * 0.44, w * 0.52, h * 0.58, w * 0.74, h * 0.49);
  bCtx.stroke();

  // Impact craters & bright amber rims
  for (let i = 0; i < 75; i++) {
    const x = rand() * w;
    const y = 18 + rand() * (h - 36);
    const r = 2 + Math.pow(rand(), 2) * 14;
    const cg = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
    cg.addColorStop(0, "rgba(48, 28, 12, 0.5)");
    cg.addColorStop(0.82, "rgba(247, 223, 164, 0.35)");
    cg.addColorStop(1, "rgba(212, 155, 69, 0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bg.addColorStop(0, "rgba(38, 38, 38, 0.75)");
    bg.addColorStop(0.8, "rgba(210, 210, 210, 0.65)");
    bg.addColorStop(1, "rgba(128, 128, 128, 0)");
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle polar frost
  const cap = ctx.createLinearGradient(0, 0, 0, 18);
  cap.addColorStop(0, "rgba(254, 243, 199, 0.65)");
  cap.addColorStop(1, "rgba(254, 243, 199, 0)");
  ctx.fillStyle = cap;
  ctx.fillRect(0, 0, w, 18);

  return {
    map: finishTexture(canvas),
    bumpMap: finishBumpTexture(bumpCanvas),
  };
}

/**
 * 5. Other Languages — Silver-Obsidian Rocky Mineral Planet.
 */
export function createObsidianPlanetTextures(): PlanetaryTextureSet {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  ctx.fillStyle = "#3F3F46";
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(50511);
  for (let i = 0; i < 90; i++) {
    const x = rand() * w;
    const y = 14 + rand() * (h - 28);
    const r = 3 + rand() * 16;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, "rgba(24, 24, 27, 0.6)");
    g.addColorStop(0.85, "rgba(228, 228, 231, 0.25)");
    g.addColorStop(1, "rgba(63, 63, 70, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bCtx.createRadialGradient(x, y, 1, x, y, r);
    bg.addColorStop(0, "rgba(45,45,45,0.7)");
    bg.addColorStop(0.8, "rgba(200,200,200,0.6)");
    bg.addColorStop(1, "rgba(128,128,128,0)");
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finishTexture(canvas),
    bumpMap: finishBumpTexture(bumpCanvas),
  };
}

/**
 * 6. Repository Moons — Cratered lunar rock tinted subtly with the parent language's palette.
 */
export function createCrateredMoonTextures(
  tintHex: string,
  seed = 777
): PlanetaryTextureSet {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  const tint = new THREE.Color(tintHex);
  const baseCol = new THREE.Color("#52525B").lerp(tint, 0.38);
  ctx.fillStyle = `#${baseCol.getHexString()}`;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(seed);

  // Maria dark patches
  for (let i = 0; i < 8; i++) {
    const x = rand() * w;
    const y = 14 + rand() * (h - 28);
    const r = 10 + rand() * 20;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, "rgba(16, 16, 20, 0.45)");
    g.addColorStop(1, "rgba(16, 16, 20, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Micro-craters with sunlit rims
  for (let i = 0; i < 55; i++) {
    const x = rand() * w;
    const y = 10 + rand() * (h - 20);
    const r = 1.5 + Math.pow(rand(), 2) * 8;
    const cg = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    cg.addColorStop(0, "rgba(18, 18, 22, 0.55)");
    cg.addColorStop(0.84, "rgba(255, 255, 255, 0.28)");
    cg.addColorStop(1, "rgba(82, 82, 91, 0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bg = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bg.addColorStop(0, "rgba(40,40,40,0.75)");
    bg.addColorStop(0.82, "rgba(210,210,210,0.65)");
    bg.addColorStop(1, "rgba(128,128,128,0)");
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finishTexture(canvas),
    bumpMap: finishBumpTexture(bumpCanvas),
  };
}
