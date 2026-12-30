import * as THREE from "three";
import {
  createNoisePermutation,
  createSeededRandom,
  fbm3,
  latLonToUnitSphere,
  ridgedFbm3,
  vnoise3,
  type MoonArchetypeId,
  type PlanetArchetypeId,
} from "./solar-system-kinematics";

export interface PlanetaryTextureSet {
  map: THREE.DataTexture;
  normalMap?: THREE.DataTexture;
  roughnessMap?: THREE.DataTexture;
  emissiveMap?: THREE.DataTexture;
  cloudMap?: THREE.DataTexture;
}

interface RawTextureBuffers {
  width: number;
  height: number;
  albedo: Uint8Array;
  normal?: Uint8Array;
  roughness?: Uint8Array;
  emissive?: Uint8Array;
  cloud?: Uint8Array;
  cloudWidth?: number;
  cloudHeight?: number;
}

// Module-level raw CPU buffer cache (100% WebGL-context-safe: each mount wraps buffers in fresh DataTextures)
const RAW_BUFFER_CACHE = new Map<string, RawTextureBuffers>();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(
  out: [number, number, number],
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number
): void {
  const f = clamp01(t);
  out[0] = a[0] + (b[0] - a[0]) * f;
  out[1] = a[1] + (b[1] - a[1]) * f;
  out[2] = a[2] + (b[2] - a[2]) * f;
}

function wrapDataTexture(
  data: Uint8Array,
  width: number,
  height: number,
  isSRGB: boolean
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function materializeTextureSet(buffers: RawTextureBuffers): PlanetaryTextureSet {
  const { width, height } = buffers;
  return {
    map: wrapDataTexture(buffers.albedo, width, height, true),
    normalMap: buffers.normal
      ? wrapDataTexture(buffers.normal, width, height, false)
      : undefined,
    roughnessMap: buffers.roughness
      ? wrapDataTexture(buffers.roughness, width, height, false)
      : undefined,
    emissiveMap: buffers.emissive
      ? wrapDataTexture(buffers.emissive, width, height, true)
      : undefined,
    cloudMap: buffers.cloud
      ? wrapDataTexture(
          buffers.cloud,
          buffers.cloudWidth ?? width,
          buffers.cloudHeight ?? height,
          true
        )
      : undefined,
  };
}

/**
 * Derive spherical tangent-space normal map from equirectangular heightfield
 * with longitude wrapping and polar cos(lat) compensation (zero seam, zero polar pinching).
 */
function buildSphericalNormalMap(
  heights: Float32Array,
  width: number,
  height: number,
  strength: number
): Uint8Array {
  const normal = new Uint8Array(width * height * 4);
  const halfPi = Math.PI * 0.5;

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    const cosLatSafe = Math.max(Math.abs(Math.cos(lat)), 0.2);
    const yUp = Math.min(height - 1, y + 1);
    const yDown = Math.max(0, y - 1);
    const rowOff = y * width;
    const rowUp = yUp * width;
    const rowDown = yDown * width;

    // Taper normal perturbation smoothly very close to poles
    const poleFade = smoothstep(halfPi, halfPi - 0.14, Math.abs(lat));
    const effStrength = strength * poleFade;

    for (let x = 0; x < width; x++) {
      const xRight = (x + 1) % width;
      const xLeft = (x - 1 + width) % width;

      // Sobel-weighted spherical gradient
      const hL =
        heights[rowDown + xLeft] +
        2 * heights[rowOff + xLeft] +
        heights[rowUp + xLeft];
      const hR =
        heights[rowDown + xRight] +
        2 * heights[rowOff + xRight] +
        heights[rowUp + xRight];
      const hD =
        heights[rowDown + xLeft] +
        2 * heights[rowDown + x] +
        heights[rowDown + xRight];
      const hU =
        heights[rowUp + xLeft] +
        2 * heights[rowUp + x] +
        heights[rowUp + xRight];

      const dhdu = ((hR - hL) * 0.125) / cosLatSafe;
      const dhdv = (hU - hD) * 0.125;

      let nx = -dhdu * effStrength;
      let ny = -dhdv * effStrength;
      let nz = 1;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (rowOff + x) * 4;
      normal[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normal[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normal[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normal[idx + 3] = 255;
    }
  }

  return normal;
}

interface SphericalCrater {
  x: number;
  y: number;
  z: number;
  radius: number;
  depth: number;
}

function generateSphericalCraters(
  count: number,
  seed: number,
  minRad: number,
  maxRad: number
): SphericalCrater[] {
  const rand = createSeededRandom(seed);
  const craters: SphericalCrater[] = [];
  for (let i = 0; i < count; i++) {
    // Uniform area distribution on the sphere
    const z = rand() * 2 - 1;
    const lon = rand() * Math.PI * 2;
    const rXY = Math.sqrt(Math.max(0, 1 - z * z));
    const radius = minRad + Math.pow(rand(), 2.2) * (maxRad - minRad);
    craters.push({
      x: rXY * Math.cos(lon),
      y: z,
      z: rXY * Math.sin(lon),
      radius,
      depth: 0.45 + rand() * 0.45,
    });
  }
  return craters;
}

function evaluateCraters(
  sx: number,
  sy: number,
  sz: number,
  craters: readonly SphericalCrater[]
): { deltaH: number; rimFactor: number; floorFactor: number } {
  let deltaH = 0;
  let rimFactor = 0;
  let floorFactor = 0;

  for (let i = 0; i < craters.length; i++) {
    const c = craters[i];
    const dot = sx * c.x + sy * c.y + sz * c.z;
    // Fast chord-distance reject before acos
    const maxChordSq = (c.radius * 1.45) * (c.radius * 1.45);
    const chordSq = 2 - 2 * dot;
    if (chordSq > maxChordSq) continue;

    const angDist = Math.sqrt(Math.max(0, chordSq));
    const t = angDist / c.radius;
    if (t < 1.0) {
      // Smooth bowl depression
      const bowl = (t * t - 1) * c.depth * 0.32;
      deltaH += bowl;
      floorFactor = Math.max(floorFactor, (1 - t * t) * c.depth);
    }
    if (t >= 0.72 && t <= 1.38) {
      // Raised impact rim
      const rim = Math.exp(-Math.pow((t - 1.0) * 5.2, 2)) * c.depth;
      deltaH += rim * 0.14;
      rimFactor = Math.max(rimFactor, rim);
    }
  }

  return { deltaH, rimFactor, floorFactor };
}

/**
 * 1. TypeScript — Terrestrial Ocean/Continental Planet (512x256)
 *    Sapphire specular oceans, lush continents, ridged mountains, jagged polar caps,
 *    night-side Champagne Gold coastal city lights, and 3D-swirled cloud shell.
 */
function bakeOceanPlanetBuffers(): RawTextureBuffers {
  const width = 512;
  const height = 256;
  const cloudWidth = 256;
  const cloudHeight = 128;
  const permLand = createNoisePermutation(20261);
  const permDetail = createNoisePermutation(20903);
  const permCloud = createNoisePermutation(21487);

  const albedo = new Uint8Array(width * height * 4);
  const roughness = new Uint8Array(width * height * 4);
  const emissive = new Uint8Array(width * height * 4);
  const cloud = new Uint8Array(cloudWidth * cloudHeight * 4);
  const heights = new Float32Array(width * height);

  const cDeepOcean: [number, number, number] = [10, 36, 68];
  const cMidOcean: [number, number, number] = [16, 68, 108];
  const cShelf: [number, number, number] = [44, 148, 182];
  const cCoastForest: [number, number, number] = [30, 88, 74];
  const cLushLand: [number, number, number] = [56, 118, 78];
  const cOchrePlateau: [number, number, number] = [154, 134, 88];
  const cRockPeak: [number, number, number] = [118, 112, 104];
  const cSnowIce: [number, number, number] = [232, 242, 248];
  const tmpCol: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    const absLat = Math.abs(lat);

    for (let x = 0; x < width; x++) {
      const lon = (x / width) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      // Domain-warped continental plates (2-octave warp preserves coastline sharpness at ~33% lower CPU cost)
      const warpX = fbm3(sx * 1.9 + 3.1, sy * 1.9, sz * 1.9, 2, 2.0, 0.5, permDetail) - 0.5;
      const warpY = fbm3(sx * 1.9, sy * 1.9 + 5.7, sz * 1.9, 2, 2.0, 0.5, permDetail) - 0.5;
      const warpZ = fbm3(sx * 1.9, sy * 1.9, sz * 1.9 + 2.3, 2, 2.0, 0.5, permDetail) - 0.5;

      const continent = fbm3(
        (sx + warpX * 0.45) * 2.35,
        (sy + warpY * 0.45) * 2.35,
        (sz + warpZ * 0.45) * 2.35,
        5,
        2.08,
        0.52,
        permLand
      );
      const ridges = ridgedFbm3(sx * 5.2, sy * 5.2, sz * 5.2, 4, 2.1, 0.5, permDetail);
      const moisture = fbm3(sx * 3.4 + 9.1, sy * 3.4, sz * 3.4 - 4.2, 3, 2.0, 0.5, permDetail);

      const seaLevel = 0.495;
      const elev = continent - seaLevel;

      // Jagged polar ice boundary modulated by 3D noise
      const iceThreshold = 1.18 + (continent - 0.5) * 0.28 + (ridges - 0.5) * 0.14;
      const polarIce = smoothstep(iceThreshold, iceThreshold + 0.14, absLat);

      let roughVal = 0.86;
      let hVal = 0;
      let cityGlow = 0;

      if (elev < 0) {
        // Ocean biome (smooth low roughness 0.22 for crisp solar glint)
        const depthT = smoothstep(-0.24, 0, elev);
        const shelfT = smoothstep(-0.045, 0, elev);
        mixRgb(tmpCol, cDeepOcean, cMidOcean, depthT);
        mixRgb(tmpCol, tmpCol, cShelf, shelfT * 0.72);
        roughVal = lerp(0.2, 0.26, shelfT);
        hVal = 0;
      } else {
        // Continental landmass with mountain chains
        const landT = clamp01(elev / 0.28);
        const mountainMask = smoothstep(0.05, 0.22, elev) * smoothstep(0.42, 0.86, ridges);
        mixRgb(tmpCol, cCoastForest, cLushLand, smoothstep(0.0, 0.35, landT) * moisture);
        const aridMask = smoothstep(0.55, 0.25, moisture) * smoothstep(0.05, 0.24, elev) * (1 - smoothstep(0.55, 0.95, absLat));
        mixRgb(tmpCol, tmpCol, cOchrePlateau, aridMask * 0.78);
        mixRgb(tmpCol, tmpCol, cRockPeak, mountainMask * 0.68);
        mixRgb(tmpCol, tmpCol, cSnowIce, smoothstep(0.58, 0.95, mountainMask) * 0.72);

        hVal = clamp01(0.18 + elev * 1.55 + mountainMask * 0.55);
        roughVal = lerp(0.84, 0.94, mountainMask);

        // Coastal & temperate Champagne Gold city clusters for night hemisphere
        if (elev > 0.005 && elev < 0.145 && absLat < 1.05 && polarIce < 0.2) {
          const urbanCluster = fbm3(sx * 18, sy * 18, sz * 18, 2, 2.1, 0.5, permDetail);
          const urbanSpark = vnoise3(sx * 46 + 7.2, sy * 46, sz * 46 - 3.1, permLand);
          const coastAffinity = 1 - smoothstep(0.015, 0.135, elev);
          const density = urbanCluster * 0.55 + urbanSpark * 0.45 + coastAffinity * 0.16;
          cityGlow = smoothstep(0.71, 0.92, density);
        }
      }

      // Blend polar ice caps
      if (polarIce > 0.01) {
        mixRgb(tmpCol, tmpCol, cSnowIce, polarIce);
        roughVal = lerp(roughVal, 0.42, polarIce);
        hVal = Math.max(hVal, polarIce * 0.28);
      }

      const idx = (y * width + x) * 4;
      albedo[idx] = Math.round(tmpCol[0]);
      albedo[idx + 1] = Math.round(tmpCol[1]);
      albedo[idx + 2] = Math.round(tmpCol[2]);
      albedo[idx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      roughness[idx] = rByte;
      roughness[idx + 1] = rByte;
      roughness[idx + 2] = rByte;
      roughness[idx + 3] = 255;

      // Champagne Gold (#F5C76A) night-side city lights
      emissive[idx] = Math.round(245 * cityGlow);
      emissive[idx + 1] = Math.round(199 * cityGlow);
      emissive[idx + 2] = Math.round(106 * cityGlow);
      emissive[idx + 3] = 255;

      heights[y * width + x] = hVal;
    }
  }

  // Dedicated 256x128 cloud pass (4x fewer pixels; soft atmospheric swirls stay silky via linear mipmaps + anisotropy=4)
  for (let y = 0; y < cloudHeight; y++) {
    const lat = ((y + 0.5) / cloudHeight - 0.5) * Math.PI;
    const polarCloudFade = smoothstep(1.12, 1.38, Math.abs(lat));

    for (let x = 0; x < cloudWidth; x++) {
      const lon = (x / cloudWidth) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      const cwX = fbm3(sx * 2.8 + 4.1, sy * 2.8, sz * 2.8, 2, 2.0, 0.5, permCloud) - 0.5;
      const cwZ = fbm3(sx * 2.8, sy * 2.8 + 2.7, sz * 2.8 - 1.9, 2, 2.0, 0.5, permCloud) - 0.5;
      const swirl = fbm3(
        (sx + cwX * 0.72) * 3.6,
        sy * 5.2,
        (sz + cwZ * 0.72) * 3.6,
        4,
        2.15,
        0.52,
        permCloud
      );
      const cloudAlpha = smoothstep(0.51, 0.78, swirl) * (0.85 - polarCloudFade * 0.25);

      const cIdx = (y * cloudWidth + x) * 4;
      cloud[cIdx] = 242;
      cloud[cIdx + 1] = 248;
      cloud[cIdx + 2] = 255;
      cloud[cIdx + 3] = Math.round(clamp01(cloudAlpha) * 235);
    }
  }

  const normal = buildSphericalNormalMap(heights, width, height, 3.2);
  return {
    width,
    height,
    albedo,
    normal,
    roughness,
    emissive,
    cloud,
    cloudWidth,
    cloudHeight,
  };
}

/**
 * 2. Python — Ringed Saturnian Gas Giant (512x256)
 *    Domain-warped emerald/jade/champagne zonal bands, Kelvin-Helmholtz swirls,
 *    and an anticyclonic Great Oval Storm.
 */
function bakeGasGiantBuffers(): RawTextureBuffers {
  const width = 512;
  const height = 256;
  const permFlow = createNoisePermutation(30337);
  const permFine = createNoisePermutation(31153);

  const albedo = new Uint8Array(width * height * 4);
  const roughness = new Uint8Array(width * height * 4);
  const heights = new Float32Array(width * height);

  const bandStops: Array<[number, [number, number, number]]> = [
    [0.0, [14, 42, 40]],
    [0.14, [28, 78, 70]],
    [0.26, [84, 158, 134]],
    [0.37, [202, 184, 126]],
    [0.47, [36, 98, 86]],
    [0.56, [229, 184, 92]],
    [0.65, [110, 206, 172]],
    [0.75, [28, 76, 68]],
    [0.86, [156, 210, 186]],
    [1.0, [16, 46, 44]],
  ];

  // Great Oval Storm center on unit sphere (southern mid-latitude)
  const stormLat = -0.34;
  const stormLon = 1.42;
  const stormCenter = latLonToUnitSphere(stormLat, stormLon);
  const tmpCol: [number, number, number] = [0, 0, 0];
  const stormCoreCol: [number, number, number] = [244, 214, 146];
  const stormRimCol: [number, number, number] = [208, 148, 66];
  const stormShadowCol: [number, number, number] = [18, 52, 48];

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    const baseBandPos = (lat / Math.PI) + 0.5;

    for (let x = 0; x < width; x++) {
      const lon = (x / width) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      // Zonal Kelvin-Helmholtz turbulence warping band latitude
      const eddy = fbm3(sx * 3.8, sy * 9.5, sz * 3.8, 4, 2.05, 0.52, permFlow) - 0.5;
      const microJet = vnoise3(sx * 11.0 + eddy * 2.4, sy * 22.0, sz * 11.0, permFine) - 0.5;

      const warpedPos = clamp01(baseBandPos + eddy * 0.085 + microJet * 0.022);

      // Sample multi-stop gas band ramp
      let seg = 0;
      while (seg < bandStops.length - 2 && warpedPos > bandStops[seg + 1][0]) {
        seg++;
      }
      const [t0, col0] = bandStops[seg];
      const [t1, col1] = bandStops[seg + 1];
      const frac = clamp01((warpedPos - t0) / Math.max(t1 - t0, 1e-4));
      mixRgb(tmpCol, col0, col1, frac);

      // Fine bright ammonia-ice & champagne filaments
      const filament = smoothstep(0.54, 0.85, fbm3(sx * 6.5 + eddy * 3.0, sy * 16.0, sz * 6.5, 3, 2.0, 0.5, permFine));
      tmpCol[0] = lerp(tmpCol[0], Math.min(255, tmpCol[0] + 34), filament * 0.5);
      tmpCol[1] = lerp(tmpCol[1], Math.min(255, tmpCol[1] + 28), filament * 0.5);
      tmpCol[2] = lerp(tmpCol[2], Math.min(255, tmpCol[2] + 18), filament * 0.5);

      let hVal = 0.5 + eddy * 0.35 + filament * 0.22;
      let roughVal = lerp(0.68, 0.84, 1 - filament * 0.5);

      // Anticyclonic Great Oval Storm (evaluated in spherical lat/lon tangent frame)
      const dotStorm = sx * stormCenter.x + sy * stormCenter.y + sz * stormCenter.z;
      if (dotStorm > 0.86) {
        let dLon = lon - stormLon;
        if (dLon > Math.PI) dLon -= Math.PI * 2;
        if (dLon < -Math.PI) dLon += Math.PI * 2;
        const dLat = lat - stormLat;
        const ex = (dLon * Math.cos(stormLat)) / 0.28;
        const ey = dLat / 0.145;
        const rEll = Math.sqrt(ex * ex + ey * ey);
        if (rEll < 1.35) {
          const theta = Math.atan2(ey, ex) + (1.35 - rEll) * 3.6;
          const spiral = 0.5 + 0.5 * Math.sin(theta * 2.0 + rEll * 7.0);
          const collar = smoothstep(1.32, 1.0, rEll) * (1 - smoothstep(0.95, 0.72, rEll));
          const body = smoothstep(1.02, 0.28, rEll);
          mixRgb(tmpCol, tmpCol, stormShadowCol, collar * 0.6);
          mixRgb(tmpCol, tmpCol, spiral > 0.5 ? stormCoreCol : stormRimCol, body * 0.86);
          hVal += body * 0.28 - collar * 0.14;
          roughVal = lerp(roughVal, 0.62, body);
        }
      }

      const idx = (y * width + x) * 4;
      albedo[idx] = Math.round(tmpCol[0]);
      albedo[idx + 1] = Math.round(tmpCol[1]);
      albedo[idx + 2] = Math.round(tmpCol[2]);
      albedo[idx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      roughness[idx] = rByte;
      roughness[idx + 1] = rByte;
      roughness[idx + 2] = rByte;
      roughness[idx + 3] = 255;

      heights[y * width + x] = hVal;
    }
  }

  const normal = buildSphericalNormalMap(heights, width, height, 1.25);
  return { width, height, albedo, normal, roughness };
}

/**
 * 3. JavaScript — Amber Canyon / Desert World (512x256)
 *    Champagne-Amber regolith, dark volcanic basalt plains, sinuous equatorial rift valley,
 *    42 3D spherical impact craters, and subtle polar frost.
 */
function bakeDesertPlanetBuffers(): RawTextureBuffers {
  const width = 512;
  const height = 256;
  const permTerrain = createNoisePermutation(40499);
  const permDetail = createNoisePermutation(41203);
  const craters = generateSphericalCraters(42, 42117, 0.04, 0.2);

  const albedo = new Uint8Array(width * height * 4);
  const roughness = new Uint8Array(width * height * 4);
  const heights = new Float32Array(width * height);

  const cBasalt: [number, number, number] = [74, 46, 26];
  const cOchre: [number, number, number] = [174, 118, 46];
  const cChampagneSand: [number, number, number] = [229, 184, 92];
  const cCanyonFloor: [number, number, number] = [44, 24, 12];
  const cRimHighlight: [number, number, number] = [246, 218, 152];
  const cPolarFrost: [number, number, number] = [242, 234, 212];
  const tmpCol: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    const absLat = Math.abs(lat);

    for (let x = 0; x < width; x++) {
      const lon = (x / width) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      const baseNoise = fbm3(sx * 2.8, sy * 2.8, sz * 2.8, 5, 2.08, 0.52, permTerrain);
      const dunes = ridgedFbm3(sx * 7.4, sy * 7.4, sz * 7.4, 3, 2.1, 0.5, permDetail);
      const mariaMask = smoothstep(0.46, 0.28, baseNoise);

      mixRgb(tmpCol, cOchre, cChampagneSand, smoothstep(0.42, 0.78, baseNoise));
      mixRgb(tmpCol, tmpCol, cBasalt, mariaMask * 0.78);

      let hVal = baseNoise * 0.65 + dunes * 0.22;
      let roughVal = lerp(0.92, 0.68, mariaMask);

      // Sinuous equatorial rift canyon (Valles Marineris inspired)
      const riftCenterLat = 0.08 * Math.sin(lon * 2.4 + 0.8) + (dunes - 0.5) * 0.05;
      const inRiftLon = smoothstep(0.55, 0.9, lon) * (1 - smoothstep(2.65, 3.05, lon));
      const riftDist = Math.abs(lat - riftCenterLat);
      const riftMask = (1 - smoothstep(0.015, 0.058, riftDist)) * inRiftLon;
      if (riftMask > 0.01) {
        mixRgb(tmpCol, tmpCol, cCanyonFloor, riftMask * 0.82);
        hVal -= riftMask * 0.42;
      }

      // 3D Spherical impact craters
      const cr = evaluateCraters(sx, sy, sz, craters);
      hVal += cr.deltaH;
      if (cr.floorFactor > 0.02) {
        mixRgb(tmpCol, tmpCol, cCanyonFloor, cr.floorFactor * 0.38);
      }
      if (cr.rimFactor > 0.02) {
        mixRgb(tmpCol, tmpCol, cRimHighlight, cr.rimFactor * 0.42);
      }

      // Subtle polar frost
      const frost = smoothstep(1.28 + (baseNoise - 0.5) * 0.16, 1.44, absLat);
      if (frost > 0.01) {
        mixRgb(tmpCol, tmpCol, cPolarFrost, frost * 0.78);
        roughVal = lerp(roughVal, 0.46, frost);
      }

      const idx = (y * width + x) * 4;
      albedo[idx] = Math.round(tmpCol[0]);
      albedo[idx + 1] = Math.round(tmpCol[1]);
      albedo[idx + 2] = Math.round(tmpCol[2]);
      albedo[idx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      roughness[idx] = rByte;
      roughness[idx + 1] = rByte;
      roughness[idx + 2] = rByte;
      roughness[idx + 3] = 255;

      heights[y * width + x] = hVal;
    }
  }

  const normal = buildSphericalNormalMap(heights, width, height, 3.6);
  return { width, height, albedo, normal, roughness };
}

/**
 * 4. Other (4th) — Obsidian Volcanic Tectonic Planet (512x256)
 *    Obsidian glass & volcanic ash crust split by molten Champagne Gold tectonic veins.
 */
function bakeVolcanicPlanetBuffers(): RawTextureBuffers {
  const width = 512;
  const height = 256;
  const permCrust = createNoisePermutation(50511);
  const permVein = createNoisePermutation(51437);

  const albedo = new Uint8Array(width * height * 4);
  const roughness = new Uint8Array(width * height * 4);
  const emissive = new Uint8Array(width * height * 4);
  const heights = new Float32Array(width * height);

  const cObsidian: [number, number, number] = [26, 27, 34];
  const cAshSlate: [number, number, number] = [66, 67, 78];
  const cEmberCrust: [number, number, number] = [138, 84, 34];
  const tmpCol: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = (x / width) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      const crust = fbm3(sx * 3.5, sy * 3.5, sz * 3.5, 4, 2.08, 0.52, permCrust);
      const rift = ridgedFbm3(sx * 4.4, sy * 4.4, sz * 4.4, 4, 2.15, 0.5, permVein);

      // Sharp tectonic lava fissures where ridged noise peaks sharply
      const lava = smoothstep(0.76, 0.91, rift);

      mixRgb(tmpCol, cObsidian, cAshSlate, smoothstep(0.32, 0.72, crust));
      mixRgb(tmpCol, tmpCol, cEmberCrust, lava * 0.75);

      const roughVal = lerp(0.36, 0.9, smoothstep(0.28, 0.68, crust));
      const hVal = crust * 0.6 + (1 - lava) * 0.35;

      const idx = (y * width + x) * 4;
      albedo[idx] = Math.round(tmpCol[0]);
      albedo[idx + 1] = Math.round(tmpCol[1]);
      albedo[idx + 2] = Math.round(tmpCol[2]);
      albedo[idx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      roughness[idx] = rByte;
      roughness[idx + 1] = rByte;
      roughness[idx + 2] = rByte;
      roughness[idx + 3] = 255;

      // Glowing molten Champagne Gold (#E5B85C / #F59E0B) tectonic veins
      emissive[idx] = Math.round(240 * lava);
      emissive[idx + 1] = Math.round(176 * lava);
      emissive[idx + 2] = Math.round(68 * lava);
      emissive[idx + 3] = 255;

      heights[y * width + x] = hVal;
    }
  }

  const normal = buildSphericalNormalMap(heights, width, height, 3.4);
  return { width, height, albedo, normal, roughness, emissive };
}

/**
 * 5. Other (5th+) — Crystalline Ice World (512x256)
 */
function bakeIcePlanetBuffers(): RawTextureBuffers {
  const width = 512;
  const height = 256;
  const permIce = createNoisePermutation(60611);
  const permCrack = createNoisePermutation(61291);

  const albedo = new Uint8Array(width * height * 4);
  const roughness = new Uint8Array(width * height * 4);
  const heights = new Float32Array(width * height);

  const cGlacier: [number, number, number] = [196, 224, 238];
  const cFrostPeak: [number, number, number] = [238, 248, 254];
  const cCrevasse: [number, number, number] = [48, 86, 118];
  const tmpCol: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = (x / width) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      const sheet = fbm3(sx * 3.1, sy * 3.1, sz * 3.1, 4, 2.05, 0.5, permIce);
      const cracks = ridgedFbm3(sx * 5.2, sy * 5.2, sz * 5.2, 4, 2.1, 0.5, permCrack);
      const fissure = smoothstep(0.72, 0.89, cracks);

      mixRgb(tmpCol, cGlacier, cFrostPeak, smoothstep(0.35, 0.78, sheet));
      mixRgb(tmpCol, tmpCol, cCrevasse, fissure * 0.85);

      const roughVal = lerp(0.3, 0.58, fissure);
      const hVal = sheet * 0.5 - fissure * 0.45;

      const idx = (y * width + x) * 4;
      albedo[idx] = Math.round(tmpCol[0]);
      albedo[idx + 1] = Math.round(tmpCol[1]);
      albedo[idx + 2] = Math.round(tmpCol[2]);
      albedo[idx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      roughness[idx] = rByte;
      roughness[idx + 1] = rByte;
      roughness[idx + 2] = rByte;
      roughness[idx + 3] = 255;

      heights[y * width + x] = hVal;
    }
  }

  const normal = buildSphericalNormalMap(heights, width, height, 3.0);
  return { width, height, albedo, normal, roughness };
}

/**
 * 6. Shared Geological Moon Archetypes (256x128, O(1) constant VRAM across all repos)
 */
function bakeMoonArchetypeBuffers(archetype: MoonArchetypeId): RawTextureBuffers {
  const width = 256;
  const height = 128;

  const seedOffset =
    archetype === "silicate"
      ? 70101
      : archetype === "icy"
        ? 70207
        : archetype === "volcanic"
          ? 70309
          : 70423;

  const permA = createNoisePermutation(seedOffset);
  const permB = createNoisePermutation(seedOffset + 977);
  const craters = generateSphericalCraters(
    archetype === "icy" ? 16 : 34,
    seedOffset + 313,
    0.055,
    0.26
  );

  const albedo = new Uint8Array(width * height * 4);
  const roughness = new Uint8Array(width * height * 4);
  const heights = new Float32Array(width * height);
  const tmpCol: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = (x / width) * Math.PI * 2;
      const { x: sx, y: sy, z: sz } = latLonToUnitSphere(lat, lon);

      const base = fbm3(sx * 3.4, sy * 3.4, sz * 3.4, 4, 2.05, 0.52, permA);
      const ridge = ridgedFbm3(sx * 5.8, sy * 5.8, sz * 5.8, 3, 2.1, 0.5, permB);
      const cr = evaluateCraters(sx, sy, sz, craters);

      let hVal = base * 0.55 + cr.deltaH;
      let roughVal = 0.9;

      if (archetype === "silicate") {
        // Classic Lunar highland regolith + dark basalt maria
        const maria = smoothstep(0.45, 0.28, base);
        mixRgb(tmpCol, [132, 134, 142], [178, 178, 182], smoothstep(0.45, 0.8, base));
        mixRgb(tmpCol, tmpCol, [64, 66, 74], maria * 0.72);
        mixRgb(tmpCol, tmpCol, [52, 54, 60], cr.floorFactor * 0.35);
        mixRgb(tmpCol, tmpCol, [214, 214, 218], cr.rimFactor * 0.38);
        roughVal = lerp(0.88, 0.96, 1 - maria * 0.2);
      } else if (archetype === "icy") {
        // Europa-style pale ice shell with crisscrossing amber/slate lineae
        const lineae = smoothstep(0.7, 0.88, ridge);
        mixRgb(tmpCol, [188, 206, 218], [228, 238, 244], smoothstep(0.35, 0.78, base));
        mixRgb(tmpCol, tmpCol, [134, 108, 86], lineae * 0.62);
        hVal = base * 0.35 - lineae * 0.28 + cr.deltaH * 0.5;
        roughVal = lerp(0.36, 0.66, lineae);
      } else if (archetype === "volcanic") {
        // Basalt-amber caldera world (Io-inspired, restrained obsidian palette)
        const sulfur = smoothstep(0.58, 0.82, ridge);
        mixRgb(tmpCol, [72, 70, 68], [122, 106, 84], smoothstep(0.32, 0.74, base));
        mixRgb(tmpCol, tmpCol, [196, 152, 76], sulfur * 0.62);
        mixRgb(tmpCol, tmpCol, [44, 42, 42], cr.floorFactor * 0.45);
        roughVal = lerp(0.78, 0.94, 1 - sulfur * 0.3);
      } else {
        // Metallic iron-nickel Psyche asteroid moon
        const facet = smoothstep(0.42, 0.82, ridge);
        mixRgb(tmpCol, [92, 96, 106], [164, 168, 178], facet);
        mixRgb(tmpCol, tmpCol, [58, 60, 68], cr.floorFactor * 0.4);
        mixRgb(tmpCol, tmpCol, [212, 216, 224], cr.rimFactor * 0.35);
        hVal += ridge * 0.25;
        roughVal = lerp(0.46, 0.84, 1 - facet * 0.65);
      }

      const idx = (y * width + x) * 4;
      albedo[idx] = Math.round(tmpCol[0]);
      albedo[idx + 1] = Math.round(tmpCol[1]);
      albedo[idx + 2] = Math.round(tmpCol[2]);
      albedo[idx + 3] = 255;

      const rByte = Math.round(clamp01(roughVal) * 255);
      roughness[idx] = rByte;
      roughness[idx + 1] = rByte;
      roughness[idx + 2] = rByte;
      roughness[idx + 3] = 255;

      heights[y * width + x] = hVal;
    }
  }

  const normal = buildSphericalNormalMap(heights, width, height, 3.1);
  return { width, height, albedo, normal, roughness };
}

function getOrBakeBuffers(
  cacheKey: string,
  baker: () => RawTextureBuffers
): RawTextureBuffers {
  let cached = RAW_BUFFER_CACHE.get(cacheKey);
  if (!cached) {
    cached = baker();
    RAW_BUFFER_CACHE.set(cacheKey, cached);
  }
  return cached;
}

export function createOceanPlanetTextures(): PlanetaryTextureSet {
  return materializeTextureSet(getOrBakeBuffers("planet:ocean", bakeOceanPlanetBuffers));
}

export function createGasGiantTextures(): PlanetaryTextureSet {
  return materializeTextureSet(getOrBakeBuffers("planet:gas-giant", bakeGasGiantBuffers));
}

export function createDesertPlanetTextures(): PlanetaryTextureSet {
  return materializeTextureSet(getOrBakeBuffers("planet:desert", bakeDesertPlanetBuffers));
}

export function createObsidianPlanetTextures(): PlanetaryTextureSet {
  return materializeTextureSet(getOrBakeBuffers("planet:volcanic", bakeVolcanicPlanetBuffers));
}

export function createIcePlanetTextures(): PlanetaryTextureSet {
  return materializeTextureSet(getOrBakeBuffers("planet:ice", bakeIcePlanetBuffers));
}

export function createPlanetTexturesByArchetype(
  archetype: PlanetArchetypeId
): PlanetaryTextureSet {
  switch (archetype) {
    case "ocean":
      return createOceanPlanetTextures();
    case "gas-giant":
      return createGasGiantTextures();
    case "desert":
      return createDesertPlanetTextures();
    case "ice":
      return createIcePlanetTextures();
    case "volcanic":
    default:
      return createObsidianPlanetTextures();
  }
}

export function createMoonArchetypeTextures(
  archetype: MoonArchetypeId
): PlanetaryTextureSet {
  return materializeTextureSet(
    getOrBakeBuffers(`moon:${archetype}`, () => bakeMoonArchetypeBuffers(archetype))
  );
}
