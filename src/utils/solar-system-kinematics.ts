import * as THREE from "three";

export type PlanetArchetypeId = "ocean" | "gas-giant" | "desert" | "volcanic" | "ice";
export type MoonArchetypeId = "silicate" | "icy" | "volcanic" | "metallic";

export interface PlanetArchetypeConfig {
  archetype: PlanetArchetypeId;
  radius: number;
  axialTiltRad: number;
  axialTiltDeg: number;
  axialLonRad: number;
  spinSpeed: number;
  spinDir: 1 | -1;
  cloudSpeed?: number;
  hasRing: boolean;
  ringInnerFactor: number;
  ringOuterFactor: number;
  sortOrder: number;
  accentHex: string;
  atmosphereDayHex: string;
  atmosphereTerminatorHex: string;
  atmospherePower: number;
  atmosphereIntensity: number;
}

export interface LunarShellLayout {
  shellIndex: number;
  radius: number;
  inclinationRad: number;
  ascendingNodeRad: number;
  angularSpeed: number;
  moons: Array<{
    repoId: number;
    initialPhase: number;
    archetype: MoonArchetypeId;
    axialTiltRad: number;
    axialLonRad: number;
    spinSpeed: number;
  }>;
}

export interface PlanetOrbitLayout {
  name: string;
  config: PlanetArchetypeConfig;
  semiMajorAxis: number;
  eccentricity: number;
  inclinationRad: number;
  ascendingNodeRad: number;
  initialPhase: number;
  angularSpeed: number;
  maxMoonOuterRadius: number;
  lunarShells: LunarShellLayout[];
}

export interface SolarSystemLayout {
  planets: PlanetOrbitLayout[];
  systemRadius: number;
  defaultCameraPos: THREE.Vector3;
  defaultTarget: THREE.Vector3;
}

export interface OccluderSphere {
  id: string;
  center: THREE.Vector3;
  radius: number;
}

export interface Rect2D {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface LabelCandidate {
  id: string;
  worldPos: THREE.Vector3;
  worldRadius: number;
  ndcX: number;
  ndcY: number;
  ndcZ: number;
  width: number;
  height: number;
  priority: number;
  isFocus: boolean;
  isRootOrCategory: boolean;
}

export interface LabelLayoutResult {
  visible: boolean;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  zIndex: number;
  pointerEvents: "auto" | "none";
  occluded: boolean;
}

const DEG_TO_RAD = Math.PI / 180;
const MOON_ARCHETYPES: readonly MoonArchetypeId[] = [
  "silicate",
  "icy",
  "volcanic",
  "metallic",
];

/**
 * Deterministic LCG pseudo-random generator in [0, 1).
 */
export function createSeededRandom(initialSeed: number): () => number {
  let s = initialSeed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Build a 512-entry permutation lookup table for fast 3D value noise.
 */
export function createNoisePermutation(seed: number): Uint8Array {
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  const rand = createSeededRandom(seed);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];
  return perm;
}

/**
 * Map spherical latitude [-PI/2, PI/2] and longitude [0, 2*PI] onto the unit sphere.
 * Guarantees exact seam continuity at lon = 0 and lon = 2*PI.
 */
export function latLonToUnitSphere(
  lat: number,
  lon: number
): { x: number; y: number; z: number } {
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.cos(lon),
    y: Math.sin(lat),
    z: cosLat * Math.sin(lon),
  };
}

/**
 * Fast LUT-backed 3D smooth value noise in [0, 1] with C2 quintic interpolation.
 */
export function vnoise3(x: number, y: number, z: number, perm: Uint8Array): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);

  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;

  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
  const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const w = zf * zf * zf * (zf * (zf * 6 - 15) + 10);

  const X = xi & 255;
  const Y = yi & 255;
  const Z = zi & 255;

  const a = perm[X] + Y;
  const aa = perm[a] + Z;
  const ab = perm[a + 1] + Z;
  const b = perm[X + 1] + Y;
  const ba = perm[b] + Z;
  const bb = perm[b + 1] + Z;

  const inv255 = 1 / 255;
  const c000 = perm[aa] * inv255;
  const c100 = perm[ba] * inv255;
  const c010 = perm[ab] * inv255;
  const c110 = perm[bb] * inv255;
  const c001 = perm[aa + 1] * inv255;
  const c101 = perm[ba + 1] * inv255;
  const c011 = perm[ab + 1] * inv255;
  const c111 = perm[bb + 1] * inv255;

  const x00 = c000 + u * (c100 - c000);
  const x10 = c010 + u * (c110 - c010);
  const x01 = c001 + u * (c101 - c001);
  const x11 = c011 + u * (c111 - c011);

  const y0 = x00 + v * (x10 - x00);
  const y1 = x01 + v * (x11 - x01);

  return y0 + w * (y1 - y0);
}

/**
 * Multi-octave 3D fractional Brownian motion normalized to [0, 1].
 */
export function fbm3(
  x: number,
  y: number,
  z: number,
  octaves: number,
  lacunarity: number,
  gain: number,
  perm: Uint8Array
): number {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * vnoise3(x * freq, y * freq, z * freq, perm);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Multi-octave 3D ridged multifractal noise normalized to [0, 1] for mountains and tectonic rifts.
 */
export function ridgedFbm3(
  x: number,
  y: number,
  z: number,
  octaves: number,
  lacunarity: number,
  gain: number,
  perm: Uint8Array
): number {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = vnoise3(x * freq, y * freq, z * freq, perm);
    const ridge = 1 - Math.abs(n * 2 - 1);
    sum += amp * ridge * ridge;
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return norm > 0 ? sum / norm : 0;
}

/**
 * Deterministic astronomical archetype parameters per programming language.
 */
export function getPlanetArchetypeConfig(
  language: string,
  index = 0
): PlanetArchetypeConfig {
  const key = language.trim().toLowerCase();

  if (key === "javascript") {
    return {
      archetype: "desert",
      radius: 1.02,
      axialTiltDeg: 25.2,
      axialTiltRad: 25.2 * DEG_TO_RAD,
      axialLonRad: 0.85,
      spinSpeed: 0.22,
      spinDir: 1,
      hasRing: false,
      ringInnerFactor: 0,
      ringOuterFactor: 0,
      sortOrder: 0,
      accentHex: "#E5B85C",
      atmosphereDayHex: "#E5B85C",
      atmosphereTerminatorHex: "#D97706",
      atmospherePower: 3.2,
      atmosphereIntensity: 0.58,
    };
  }

  if (key === "typescript") {
    return {
      archetype: "ocean",
      radius: 1.18,
      axialTiltDeg: 23.4,
      axialTiltRad: 23.4 * DEG_TO_RAD,
      axialLonRad: -0.55,
      spinSpeed: 0.26,
      spinDir: 1,
      cloudSpeed: 0.33,
      hasRing: false,
      ringInnerFactor: 0,
      ringOuterFactor: 0,
      sortOrder: 1,
      accentHex: "#7DD3FC",
      atmosphereDayHex: "#67D4FF",
      atmosphereTerminatorHex: "#E5B85C",
      atmospherePower: 2.85,
      atmosphereIntensity: 0.85,
    };
  }

  if (key === "python") {
    return {
      archetype: "gas-giant",
      radius: 1.28,
      axialTiltDeg: 26.7,
      axialTiltRad: 26.7 * DEG_TO_RAD,
      axialLonRad: 0.42,
      spinSpeed: 0.36,
      spinDir: 1,
      hasRing: true,
      ringInnerFactor: 1.36,
      ringOuterFactor: 2.28,
      sortOrder: 2,
      accentHex: "#6EE7B7",
      atmosphereDayHex: "#6EE7B7",
      atmosphereTerminatorHex: "#E5B85C",
      atmospherePower: 3.1,
      atmosphereIntensity: 0.68,
    };
  }

  // 4th+ fallback archetypes: alternate Obsidian Volcanic (retrograde) and Crystalline Ice
  if (index % 2 === 1) {
    return {
      archetype: "ice",
      radius: 1.04,
      axialTiltDeg: 28.5,
      axialTiltRad: 28.5 * DEG_TO_RAD,
      axialLonRad: 1.32,
      spinSpeed: 0.2,
      spinDir: 1,
      hasRing: false,
      ringInnerFactor: 0,
      ringOuterFactor: 0,
      sortOrder: 3 + index,
      accentHex: "#BAE6FD",
      atmosphereDayHex: "#BAE6FD",
      atmosphereTerminatorHex: "#E5B85C",
      atmospherePower: 3.0,
      atmosphereIntensity: 0.64,
    };
  }

  return {
    archetype: "volcanic",
    radius: 1.06,
    axialTiltDeg: 17.5,
    axialTiltRad: 17.5 * DEG_TO_RAD,
    axialLonRad: -1.1,
    spinSpeed: 0.18,
    spinDir: -1, // Retrograde spin
    hasRing: false,
    ringInnerFactor: 0,
    ringOuterFactor: 0,
    sortOrder: 3 + index,
    accentHex: "#A1A1AA",
    atmosphereDayHex: "#F59E0B",
    atmosphereTerminatorHex: "#E5B85C",
    atmospherePower: 3.4,
    atmosphereIntensity: 0.48,
  };
}

export function getMoonArchetypeForIndex(index: number): MoonArchetypeId {
  return MOON_ARCHETYPES[((index % MOON_ARCHETYPES.length) + MOON_ARCHETYPES.length) % MOON_ARCHETYPES.length];
}

/**
 * Kepler's third law angular velocity: omega = omega_ref * (a_ref / a)^(3/2).
 */
export function computeKeplerAngularSpeed(
  semiMajorAxis: number,
  refAxis = 7.8,
  refOmega = 0.052
): number {
  const safeA = Math.max(semiMajorAxis, 1);
  return refOmega * Math.pow(refAxis / safeA, 1.5);
}

/**
 * Compute position on an orbital ellipse in local XZ plane (y === 0 strictly) with Sun at origin focus.
 */
export function computeEllipsePosition(
  semiMajorAxis: number,
  eccentricity: number,
  anomaly: number,
  target: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  const e = Math.min(Math.max(eccentricity, 0), 0.25);
  const b = semiMajorAxis * Math.sqrt(1 - e * e);
  target.set(
    semiMajorAxis * (Math.cos(anomaly) - e),
    0,
    b * Math.sin(anomaly)
  );
  return target;
}

/**
 * Fixed quaternion orienting an orbital plane by ascending node (Y) then inclination (X).
 */
export function computeOrbitPlaneQuaternion(
  inclinationRad: number,
  ascendingNodeRad: number
): THREE.Quaternion {
  const euler = new THREE.Euler(inclinationRad, ascendingNodeRad, 0, "YXZ");
  return new THREE.Quaternion().setFromEuler(euler);
}

/**
 * Compute local quaternion for planetAxialGroup inside an inclined planetOrbitPlaneGroup
 * so that the planet's polar axis remains strictly fixed in inertial world space:
 *   Q_local = inv(Q_orbitPlane) * Q_y(axialLonRad) * Q_z(axialTiltRad)
 */
export function computeInertialAxialQuaternion(
  orbitPlaneQuat: THREE.Quaternion,
  axialTiltRad: number,
  axialLonRad: number
): THREE.Quaternion {
  const qLon = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    axialLonRad
  );
  const qTilt = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    axialTiltRad
  );
  const worldTilt = qLon.multiply(qTilt);
  return orbitPlaneQuat.clone().invert().multiply(worldTilt).normalize();
}

/**
 * Solve concentric non-intersecting planetary orbits & coplanar 1-2 shell lunar orbits.
 */
export function computeSolarSystemLayout(
  categories: Array<{ name: string; repoIds: number[] }>
): SolarSystemLayout {
  if (categories.length === 0) {
    return {
      planets: [],
      systemRadius: 12,
      defaultCameraPos: new THREE.Vector3(0, 11, 24),
      defaultTarget: new THREE.Vector3(0, 0, 0),
    };
  }

  const enriched = categories
    .map((cat, idx) => ({
      name: cat.name,
      repoIds: cat.repoIds,
      config: getPlanetArchetypeConfig(cat.name, idx),
      originalIndex: idx,
    }))
    .sort((a, b) => a.config.sortOrder - b.config.sortOrder || a.originalIndex - b.originalIndex);

  const count = enriched.length;
  const sunClearRadius = 4.6;
  const moonVisualRadius = 0.46;

  // Curated world-azimuth angles avoiding Sun-camera alignment line (+Z / -Z)
  // For 3 planets: inner JS lower-right, mid TS right-back, outer ringed Python upper-left (all 3 framed cleanly on load!)
  const curatedWorldAzimuth3 = [0.48, -0.42, -2.22];
  const curatedWorldAzimuth2 = [0.42, -2.22];
  const curatedInclinations = [0.038, 0.062, 0.048, 0.082, 0.058, 0.072];
  const curatedAscendingNodes = [0.45, 2.15, 4.05, 1.25, 3.15, 5.1];
  const curatedEccentricities = [0.034, 0.022, 0.03, 0.042, 0.028, 0.038];

  const planets: PlanetOrbitLayout[] = [];
  let prevAphelionOuter = sunClearRadius;

  for (let i = 0; i < count; i++) {
    const item = enriched[i];
    const cfg = item.config;
    const ringOuter = cfg.hasRing ? cfg.radius * cfg.ringOuterFactor : 0;
    const minMoonShellRadius = Math.max(ringOuter * 1.16 + 0.65, cfg.radius * 2.4);

    // 1 lunar shell if <= 3 moons, 2 concentric shells if >= 4 moons
    const lunarShells: LunarShellLayout[] = [];
    const repoIds = item.repoIds;
    if (repoIds.length > 0) {
      if (repoIds.length <= 3) {
        const moons = repoIds.map((repoId, mIdx) => {
          const rand = createSeededRandom(repoId * 31 + mIdx * 17 + i * 101);
          return {
            repoId,
            initialPhase: (mIdx / repoIds.length) * Math.PI * 2 + i * 0.85 + 0.35,
            archetype: getMoonArchetypeForIndex(mIdx + i),
            axialTiltRad: (5.5 + rand() * 4.5) * DEG_TO_RAD,
            axialLonRad: rand() * Math.PI * 2,
            spinSpeed: 0.16 + rand() * 0.1,
          };
        });
        lunarShells.push({
          shellIndex: 0,
          radius: minMoonShellRadius,
          inclinationRad: (i % 2 === 0 ? 1 : -1) * 0.055,
          ascendingNodeRad: i * 1.35 + 0.4,
          angularSpeed: 0.125,
          moons,
        });
      } else {
        const innerCount = Math.floor(repoIds.length / 2);
        const innerRepos = repoIds.slice(0, innerCount);
        const outerRepos = repoIds.slice(innerCount);
        const rInner = minMoonShellRadius;
        const rOuter = rInner + 1.08;

        lunarShells.push({
          shellIndex: 0,
          radius: rInner,
          inclinationRad: 0.052,
          ascendingNodeRad: i * 1.15 + 0.3,
          angularSpeed: 0.135,
          moons: innerRepos.map((repoId, mIdx) => {
            const rand = createSeededRandom(repoId * 37 + mIdx * 19 + i * 97);
            return {
              repoId,
              initialPhase: (mIdx / innerRepos.length) * Math.PI * 2 + 0.42 + i * 0.6,
              archetype: getMoonArchetypeForIndex(mIdx + i),
              axialTiltRad: (5 + rand() * 5) * DEG_TO_RAD,
              axialLonRad: rand() * Math.PI * 2,
              spinSpeed: 0.18 + rand() * 0.1,
            };
          }),
        });

        lunarShells.push({
          shellIndex: 1,
          radius: rOuter,
          inclinationRad: -0.072,
          ascendingNodeRad: i * 1.15 + 2.25,
          angularSpeed: 0.084,
          moons: outerRepos.map((repoId, mIdx) => {
            const rand = createSeededRandom(repoId * 41 + mIdx * 23 + i * 89);
            return {
              repoId,
              initialPhase: (mIdx / outerRepos.length) * Math.PI * 2 + 1.15 + i * 0.6,
              archetype: getMoonArchetypeForIndex(mIdx + innerCount + i),
              axialTiltRad: (5.5 + rand() * 4.5) * DEG_TO_RAD,
              axialLonRad: rand() * Math.PI * 2,
              spinSpeed: 0.15 + rand() * 0.09,
            };
          }),
        });
      }
    }

    const maxMoonShell =
      lunarShells.length > 0
        ? lunarShells[lunarShells.length - 1].radius
        : Math.max(ringOuter, cfg.radius);
    const maxMoonOuterRadius =
      lunarShells.length > 0 ? maxMoonShell + moonVisualRadius : Math.max(ringOuter, cfg.radius);

    const eccentricity = curatedEccentricities[i % curatedEccentricities.length];
    const shellGap = i === 0 ? 1.0 : 1.35;
    // Ensure perihelion (a*(1-e) - maxMoonOuterRadius) stays strictly outside previous aphelion + gap
    const minSemiMajorAxis = (prevAphelionOuter + maxMoonOuterRadius + shellGap) / (1 - eccentricity);
    const semiMajorAxis =
      count === 1 ? Math.max(8.4, minSemiMajorAxis) : Math.max(7.6 + i * 5.8, minSemiMajorAxis);

    prevAphelionOuter = semiMajorAxis * (1 + eccentricity) + maxMoonOuterRadius;

    const ascendingNodeRad = curatedAscendingNodes[i % curatedAscendingNodes.length];

    let targetWorldAzimuth: number;
    if (count === 1) {
      targetWorldAzimuth = 0.45;
    } else if (count === 2) {
      targetWorldAzimuth = curatedWorldAzimuth2[i];
    } else if (count === 3) {
      targetWorldAzimuth = curatedWorldAzimuth3[i];
    } else {
      targetWorldAzimuth = -0.62 + i * ((Math.PI * 2) / count) + (i % 2 === 0 ? 0.14 : -0.14);
    }
    // Compensate for +ascendingNodeRad Y-rotation of orbitPlaneGroup (in Three.js Ry(psi) shifts XZ angle by -psi)
    const initialPhase = targetWorldAzimuth + ascendingNodeRad;

    planets.push({
      name: item.name,
      config: cfg,
      semiMajorAxis,
      eccentricity,
      inclinationRad: curatedInclinations[i % curatedInclinations.length],
      ascendingNodeRad,
      initialPhase,
      angularSpeed: computeKeplerAngularSpeed(semiMajorAxis),
      maxMoonOuterRadius,
      lunarShells,
    });
  }

  const systemRadius = Math.max(12, prevAphelionOuter + 1.4);
  const camY = THREE.MathUtils.clamp(systemRadius * 0.64, 13, 30);
  const camZ = THREE.MathUtils.clamp(systemRadius * 1.48, 26, 66);

  return {
    planets,
    systemRadius,
    defaultCameraPos: new THREE.Vector3(0, camY, camZ),
    defaultTarget: new THREE.Vector3(0, 0, 0),
  };
}

/**
 * Compute camera fly-to pose from the sun-lit ~118-degree terminator phase angle,
 * looking directly at the live body position.
 */
export function computeSunlitFlyToPose(
  targetWorldPos: THREE.Vector3,
  bodyRadius: number,
  isRoot: boolean,
  systemRadius: number,
  isMoon = false,
  hasRing = false
): { cameraPos: THREE.Vector3; lookAt: THREE.Vector3; offset: THREE.Vector3 } {
  if (isRoot) {
    const camY = THREE.MathUtils.clamp(systemRadius * 0.64, 13, 30);
    const camZ = THREE.MathUtils.clamp(systemRadius * 1.48, 26, 66);
    const cameraPos = new THREE.Vector3(0, camY, camZ);
    const lookAt = new THREE.Vector3(0, 0, 0);
    return {
      cameraPos,
      lookAt,
      offset: cameraPos.clone(),
    };
  }

  const toSun = targetWorldPos.clone().negate();
  if (toSun.lengthSq() < 1e-6) {
    toSun.set(0, 0, 1);
  } else {
    toSun.normalize();
  }

  const worldUp = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(worldUp, toSun);
  if (side.lengthSq() < 1e-6) {
    side.set(1, 0, 0);
  } else {
    side.normalize();
  }

  // 58-degree phase angle off the Sun vector (122-degree sun-lit phase): shows bright sunlit hemisphere + crisp twilight terminator
  const phaseAngle = 58 * DEG_TO_RAD;
  const elevationBias = hasRing ? 0.42 : 0.28;
  const viewDir = new THREE.Vector3()
    .addScaledVector(toSun, Math.cos(phaseAngle))
    .addScaledVector(side, Math.sin(phaseAngle))
    .addScaledVector(worldUp, elevationBias)
    .normalize();

  const distance = isMoon
    ? Math.max(3.1, bodyRadius * 6.8)
    : hasRing
      ? Math.max(8.2, bodyRadius * 6.5)
      : Math.max(6.2, bodyRadius * 5.4);

  const offset = viewDir.multiplyScalar(distance);
  const lookAt = targetWorldPos.clone();
  const cameraPos = targetWorldPos.clone().add(offset);

  return { cameraPos, lookAt, offset };
}

/**
 * Analytical ray-sphere occlusion check from cameraPos to targetPos against scene occluders.
 */
export function isPointOccludedBySpheres(
  cameraPos: THREE.Vector3,
  targetPos: THREE.Vector3,
  targetId: string,
  occluders: readonly OccluderSphere[]
): boolean {
  const dx = targetPos.x - cameraPos.x;
  const dy = targetPos.y - cameraPos.y;
  const dz = targetPos.z - cameraPos.z;
  const distSq = dx * dx + dy * dy + dz * dz;
  if (distSq < 1e-6) return false;
  const dist = Math.sqrt(distSq);
  const invDist = 1 / dist;
  const dirX = dx * invDist;
  const dirY = dy * invDist;
  const dirZ = dz * invDist;

  for (let i = 0; i < occluders.length; i++) {
    const occ = occluders[i];
    if (occ.id === targetId) continue;

    const ocX = occ.center.x - cameraPos.x;
    const ocY = occ.center.y - cameraPos.y;
    const ocZ = occ.center.z - cameraPos.z;
    const t = ocX * dirX + ocY * dirY + ocZ * dirZ;
    if (t <= 0.1 || t >= dist - occ.radius * 0.2) continue;

    const perpX = ocX - t * dirX;
    const perpY = ocY - t * dirY;
    const perpZ = ocZ - t * dirZ;
    const perpDistSq = perpX * perpX + perpY * perpY + perpZ * perpZ;
    const effR = occ.radius * 0.94;
    if (perpDistSq < effR * effR) {
      return true;
    }
  }
  return false;
}

function rectsOverlap(a: Rect2D, b: Rect2D, pad = 4): boolean {
  return !(
    a.right + pad <= b.left ||
    a.left - pad >= b.right ||
    a.bottom + pad <= b.top ||
    a.top - pad >= b.bottom
  );
}

/**
 * Priority-based 2D label placement with analytical ray-sphere occlusion,
 * screen-space sphere-radius offset, AABB collision avoidance, and edge-margin fading.
 * Pure & allocation-light — performs ZERO DOM layout reads.
 */
export function layoutProjectedLabels(
  candidates: readonly LabelCandidate[],
  occluders: readonly OccluderSphere[],
  viewport: {
    width: number;
    height: number;
    cameraPos: THREE.Vector3;
    fovRad: number;
  },
  hudAvoidRects: readonly Rect2D[] = []
): Map<string, LabelLayoutResult> {
  const results = new Map<string, LabelLayoutResult>();
  const placed: Rect2D[] = [];
  for (let i = 0; i < hudAvoidRects.length; i++) {
    placed.push(hudAvoidRects[i]);
  }

  const tanHalfFov = Math.tan(viewport.fovRad * 0.5);
  const edgePad = 14;
  const edgeFadeBand = 28;

  // Sort highest priority first, tie-break by smaller ndcZ (closer to camera)
  const ordered = candidates.slice().sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.ndcZ - b.ndcZ;
  });

  for (let i = 0; i < ordered.length; i++) {
    const c = ordered[i];
    if (c.ndcZ > 1 || c.ndcZ < -1) {
      results.set(c.id, {
        visible: false,
        x: -9999,
        y: -9999,
        scale: 1,
        opacity: 0,
        zIndex: 0,
        pointerEvents: "none",
        occluded: true,
      });
      continue;
    }

    const sx = (c.ndcX * 0.5 + 0.5) * viewport.width;
    const sy = (-c.ndcY * 0.5 + 0.5) * viewport.height;
    const dist = Math.max(viewport.cameraPos.distanceTo(c.worldPos), 0.5);
    const radiusPx = Math.min(
      viewport.height * 0.32,
      (c.worldRadius * viewport.height) / (2 * dist * tanHalfFov)
    );

    const depthFactor = THREE.MathUtils.clamp(1.24 - dist / 68, 0.56, 1);
    const scale = 0.82 + depthFactor * 0.18;
    const halfW = (c.width * scale) * 0.5;
    const halfH = (c.height * scale) * 0.5;

    const occluded = isPointOccludedBySpheres(
      viewport.cameraPos,
      c.worldPos,
      c.id,
      occluders
    );

    const gap = Math.max(9, radiusPx * 0.16);
    const minCenterX = edgePad + halfW;
    const maxCenterX = Math.max(minCenterX, viewport.width - edgePad - halfW);
    const minCenterY = edgePad + halfH;
    const maxCenterY = Math.max(minCenterY, viewport.height - edgePad - halfH);
    const clampedSx = THREE.MathUtils.clamp(sx, minCenterX, maxCenterX);
    const clampedSy = THREE.MathUtils.clamp(sy, minCenterY, maxCenterY);

    const candidateCenters: Array<[number, number]> = [
      // Ring 1: Primary silhouette-adjacent slots (preserves optimal proximity in normal views)
      [sx, sy + radiusPx + gap + halfH], // below silhouette
      [sx, sy - radiusPx - gap - halfH], // above silhouette
      [sx + radiusPx + gap + halfW, sy], // right
      [sx - radiusPx - gap - halfW, sy], // left
      [sx + radiusPx * 0.72 + halfW, sy + radiusPx * 0.72 + halfH], // bottom-right
      [sx - radiusPx * 0.72 - halfW, sy + radiusPx * 0.72 + halfH], // bottom-left
      [sx + radiusPx * 0.72 + halfW, sy - radiusPx * 0.72 - halfH], // top-right
      [sx - radiusPx * 0.72 - halfW, sy - radiusPx * 0.72 - halfH], // top-left
      // Ring 2: Expanded radial offsets for tight clusters
      [sx, sy + radiusPx + gap + 2.4 * halfH],
      [sx, sy - radiusPx - gap - 2.4 * halfH],
      [sx + radiusPx + gap + halfW * 1.45, sy + halfH * 1.8],
      [sx - radiusPx - gap - halfW * 1.45, sy + halfH * 1.8],
      [sx + radiusPx + gap + halfW * 1.45, sy - halfH * 1.8],
      [sx - radiusPx - gap - halfW * 1.45, sy - halfH * 1.8],
      // Viewport-clamped vertical/horizontal nudges (helps planets near borders or HUD)
      [clampedSx, THREE.MathUtils.clamp(sy + radiusPx + gap + halfH, minCenterY, maxCenterY)],
      [clampedSx, THREE.MathUtils.clamp(sy - radiusPx - gap - halfH, minCenterY, maxCenterY)],
      [clampedSx, THREE.MathUtils.clamp(sy + radiusPx + gap + 2.8 * halfH, minCenterY, maxCenterY)],
      [clampedSx, THREE.MathUtils.clamp(sy - radiusPx - gap - 2.8 * halfH, minCenterY, maxCenterY)],
    ];

    // Add targeted HUD-clearing nudges when a body sits near a HUD avoid rect
    for (let h = 0; h < hudAvoidRects.length; h++) {
      const hud = hudAvoidRects[h];
      const hudPad = 6;
      candidateCenters.push(
        [clampedSx, THREE.MathUtils.clamp(hud.bottom + hudPad + halfH, minCenterY, maxCenterY)],
        [THREE.MathUtils.clamp(hud.left - hudPad - halfW, minCenterX, maxCenterX), clampedSy],
        [THREE.MathUtils.clamp(hud.right + hudPad + halfW, minCenterX, maxCenterX), clampedSy],
        [clampedSx, THREE.MathUtils.clamp(hud.top - hudPad - halfH, minCenterY, maxCenterY)],
        [
          THREE.MathUtils.clamp(hud.left - hudPad - halfW, minCenterX, maxCenterX),
          THREE.MathUtils.clamp(hud.bottom + hudPad + halfH, minCenterY, maxCenterY),
        ]
      );
    }

    // Extra outer ring for focus / root / category pills under extreme clustering
    if (c.isFocus || c.isRootOrCategory) {
      const stepY = halfH * 2 + 8;
      const stepX = halfW * 1.4 + 12;
      candidateCenters.push(
        [clampedSx, THREE.MathUtils.clamp(clampedSy + stepY * 2, minCenterY, maxCenterY)],
        [clampedSx, THREE.MathUtils.clamp(clampedSy - stepY * 2, minCenterY, maxCenterY)],
        [THREE.MathUtils.clamp(clampedSx - stepX, minCenterX, maxCenterX), THREE.MathUtils.clamp(clampedSy + stepY, minCenterY, maxCenterY)],
        [THREE.MathUtils.clamp(clampedSx + stepX, minCenterX, maxCenterX), THREE.MathUtils.clamp(clampedSy + stepY, minCenterY, maxCenterY)],
        [THREE.MathUtils.clamp(clampedSx - stepX, minCenterX, maxCenterX), THREE.MathUtils.clamp(clampedSy - stepY, minCenterY, maxCenterY)],
        [THREE.MathUtils.clamp(clampedSx + stepX, minCenterX, maxCenterX), THREE.MathUtils.clamp(clampedSy - stepY, minCenterY, maxCenterY)],
        [clampedSx, THREE.MathUtils.clamp(clampedSy + stepY * 3, minCenterY, maxCenterY)],
        [clampedSx, THREE.MathUtils.clamp(clampedSy - stepY * 3, minCenterY, maxCenterY)]
      );
    }

    let chosenX = candidateCenters[0][0];
    let chosenY = candidateCenters[0][1];
    let chosenRect: Rect2D = {
      left: chosenX - halfW,
      right: chosenX + halfW,
      top: chosenY - halfH,
      bottom: chosenY + halfH,
    };
    let foundCleanSlot = false;

    for (let s = 0; s < candidateCenters.length; s++) {
      const [cx, cy] = candidateCenters[s];
      const rect: Rect2D = {
        left: cx - halfW,
        right: cx + halfW,
        top: cy - halfH,
        bottom: cy + halfH,
      };
      const inBounds =
        rect.left >= edgePad &&
        rect.right <= viewport.width - edgePad &&
        rect.top >= edgePad &&
        rect.bottom <= viewport.height - edgePad;

      if (!inBounds) continue;

      let overlaps = false;
      for (let p = 0; p < placed.length; p++) {
        if (rectsOverlap(rect, placed[p], 4)) {
          overlaps = true;
          break;
        }
      }

      if (!overlaps) {
        chosenX = cx;
        chosenY = cy;
        chosenRect = rect;
        foundCleanSlot = true;
        break;
      }
    }

    // Edge-margin fade prevents half-clipped stubs at viewport borders
    const marginLeft = chosenRect.left;
    const marginRight = viewport.width - chosenRect.right;
    const marginTop = chosenRect.top;
    const marginBottom = viewport.height - chosenRect.bottom;
    const minMargin = Math.min(marginLeft, marginRight, marginTop, marginBottom);

    let edgeAlpha = 1;
    if (minMargin < 0) {
      edgeAlpha = 0;
    } else if (minMargin < edgeFadeBand) {
      edgeAlpha = THREE.MathUtils.clamp(minMargin / edgeFadeBand, 0, 1);
    }

    let opacity: number;
    let pointerEvents: "auto" | "none" = "auto";

    // Strict AABB non-overlap & HUD-avoidance invariant:
    // Never emit a visible (> 0.25) non-occluded pill when no clean non-overlapping HUD-clear slot exists.
    if (edgeAlpha <= 0.02 || !foundCleanSlot) {
      opacity = 0;
      pointerEvents = "none";
    } else if (c.isFocus) {
      opacity = edgeAlpha;
    } else if (occluded) {
      opacity = Math.min(0.16, depthFactor * 0.22) * edgeAlpha;
      pointerEvents = "none";
    } else {
      opacity =
        (c.isRootOrCategory ? Math.min(1, depthFactor + 0.18) : depthFactor * 0.86) *
        edgeAlpha;
    }

    if (foundCleanSlot && opacity > 0.25 && (!occluded || c.isFocus)) {
      placed.push(chosenRect);
    }

    results.set(c.id, {
      visible: opacity > 0.02,
      x: chosenX,
      y: chosenY,
      scale,
      opacity,
      zIndex: c.isFocus ? 120 : Math.max(1, Math.round((1 - c.ndcZ) * 100)),
      pointerEvents,
      occluded,
    });
  }

  return results;
}

function collectMaterialTextures(
  material: THREE.Material,
  textures: Set<THREE.Texture>
): void {
  const matRecord = material as unknown as Record<string, unknown>;
  const standardSlots = [
    "map",
    "normalMap",
    "bumpMap",
    "roughnessMap",
    "metalnessMap",
    "emissiveMap",
    "alphaMap",
    "aoMap",
    "lightMap",
    "envMap",
    "displacementMap",
  ];
  for (let i = 0; i < standardSlots.length; i++) {
    const val = matRecord[standardSlots[i]];
    if (val instanceof THREE.Texture) {
      textures.add(val);
    }
  }

  if (material instanceof THREE.ShaderMaterial && material.uniforms) {
    const keys = Object.keys(material.uniforms);
    for (let i = 0; i < keys.length; i++) {
      const uniform = material.uniforms[keys[i]];
      if (!uniform) continue;
      if (uniform.value instanceof THREE.Texture) {
        textures.add(uniform.value);
      } else if (Array.isArray(uniform.value)) {
        for (let j = 0; j < uniform.value.length; j++) {
          const item = uniform.value[j];
          if (item instanceof THREE.Texture) {
            textures.add(item);
          }
        }
      }
    }
  }
}

/**
 * Deduplicated, complete Three.js scene resource disposal helper.
 * Safely skips shared internal Sprite BufferGeometry and disposes all unique
 * geometries, materials, standard & ShaderMaterial uniform textures, and lights once.
 */
export function disposeThreeSceneResources(
  scene: THREE.Scene,
  extraTextures?: Iterable<THREE.Texture>,
  extraMaterials?: Iterable<THREE.Material>,
  extraGeometries?: Iterable<THREE.BufferGeometry>
): { geometries: number; materials: number; textures: number; lights: number } {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const lights = new Set<THREE.Light>();

  if (extraGeometries) {
    for (const g of extraGeometries) geometries.add(g);
  }
  if (extraMaterials) {
    for (const m of extraMaterials) {
      materials.add(m);
      collectMaterialTextures(m, textures);
    }
  }
  if (extraTextures) {
    for (const t of extraTextures) textures.add(t);
  }

  scene.traverse((obj) => {
    if (obj instanceof THREE.Light) {
      lights.add(obj);
    }

    if (obj instanceof THREE.Sprite) {
      // Never dispose Three.js shared internal Sprite BufferGeometry
      if (obj.material) {
        materials.add(obj.material);
        collectMaterialTextures(obj.material, textures);
      }
      return;
    }

    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.Points
    ) {
      if (obj.geometry) {
        geometries.add(obj.geometry);
      }
      if (Array.isArray(obj.material)) {
        for (let i = 0; i < obj.material.length; i++) {
          const m = obj.material[i];
          if (m) {
            materials.add(m);
            collectMaterialTextures(m, textures);
          }
        }
      } else if (obj.material) {
        materials.add(obj.material);
        collectMaterialTextures(obj.material, textures);
      }
    }
  });

  textures.forEach((tex) => tex.dispose());
  materials.forEach((mat) => mat.dispose());
  geometries.forEach((geo) => geo.dispose());
  lights.forEach((light) => {
    if (typeof light.dispose === "function") {
      light.dispose();
    }
  });
  scene.clear();

  return {
    geometries: geometries.size,
    materials: materials.size,
    textures: textures.size,
    lights: lights.size,
  };
}
