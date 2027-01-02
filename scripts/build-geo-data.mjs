/**
 * Build-time offline script to compile static local vector assets from Natural Earth
 * (1:50m global + 1:10m Vietnam & Southeast Asia + rivers + bathymetry).
 * Zero runtime API or external tile dependencies.
 */
import fs from "node:fs";
import path from "node:path";
import * as topojsonClient from "topojson-client";
import * as topojsonSimplify from "topojson-simplify";

const root = process.cwd();
const cacheDir = path.join(root, ".cache-geo");

const NEW_BOUNDS = {
  minLon: 100.2,
  maxLon: 116.8,
  minLat: 6.4,
  maxLat: 24.8,
  width: 680,
  height: 820,
  padX: 24,
  padY: 44,
  cosLat: Math.cos((16.0 * Math.PI) / 180),
};

function makeProjector(bounds) {
  const { minLon, maxLon, minLat, maxLat, width, height, padX, padY, cosLat } = bounds;
  const lonSpan = (maxLon - minLon) * cosLat;
  const latSpan = maxLat - minLat;
  const usableW = width - 2 * padX;
  const usableH = height - 2 * padY;
  const scale = Math.min(usableW / lonSpan, usableH / latSpan);
  const actualW = lonSpan * scale;
  const actualH = latSpan * scale;
  const offX = (width - actualW) / 2;
  const offY = (height - actualH) / 2;

  return {
    project(lon, lat, decimals = 2) {
      return {
        x: Number((offX + (lon - minLon) * cosLat * scale).toFixed(decimals)),
        y: Number((offY + (maxLat - lat) * scale).toFixed(decimals)),
      };
    },
    inverse(x, y) {
      return {
        lon: minLon + (x - offX) / (cosLat * scale),
        lat: maxLat - (y - offY) / scale,
      };
    },
  };
}

/**
 * Ramer-Douglas-Peucker simplification for [lon, lat] arrays.
 */
function simplifyCoords(pts, tol) {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let idx = 0;
  const [x1, y1] = pts[0];
  const [x2, y2] = pts[pts.length - 1];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    let distSq;
    if (lenSq === 0) {
      distSq = (px - x1) ** 2 + (py - y1) ** 2;
    } else {
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      const projX = x1 + t * dx;
      const projY = y1 + t * dy;
      distSq = (px - projX) ** 2 + (py - projY) ** 2;
    }
    if (distSq > maxDist) {
      maxDist = distSq;
      idx = i;
    }
  }

  if (Math.sqrt(maxDist) > tol) {
    const left = simplifyCoords(pts.slice(0, idx + 1), tol);
    const right = simplifyCoords(pts.slice(idx), tol);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[pts.length - 1]];
}

/**
 * Splits any ring that crosses the antimeridian (|dlon| > 180) so no segment jumps across the map.
 */
function splitAntimeridianRing(ring) {
  if (ring.length < 3) return [];
  const segments = [];
  let current = [];

  for (let i = 0; i < ring.length; i++) {
    const pt = ring[i];
    if (current.length === 0) {
      current.push(pt);
      continue;
    }
    const prev = current[current.length - 1];
    const dLon = pt[0] - prev[0];
    if (Math.abs(dLon) > 180) {
      const sign = prev[0] >= 0 ? 1 : -1;
      const edgeLonPrev = sign * 180;
      const edgeLonNext = -sign * 180;
      const adjNextLon = pt[0] + (dLon > 0 ? -360 : 360);
      const denom = adjNextLon - prev[0];
      const t = Math.abs(denom) < 1e-9 ? 0.5 : (edgeLonPrev - prev[0]) / denom;
      const crossLat = Number((prev[1] + t * (pt[1] - prev[1])).toFixed(3));
      current.push([edgeLonPrev, crossLat]);
      if (current.length >= 3) segments.push(current);
      current = [[edgeLonNext, crossLat], pt];
    } else {
      current.push(pt);
    }
  }
  if (current.length >= 3) segments.push(current);
  return segments;
}

/**
 * Sutherland-Hodgman polygon clipping against [minX, minY, maxX, maxY] in lon/lat space.
 */
function clipRingToBBox(ring, [minX, minY, maxX, maxY]) {
  const clipEdge = (pts, inside, intersect) => {
    if (pts.length === 0) return [];
    const out = [];
    let prev = pts[pts.length - 1];
    let prevIn = inside(prev);
    for (const curr of pts) {
      const currIn = inside(curr);
      if (currIn) {
        if (!prevIn) out.push(intersect(prev, curr));
        out.push(curr);
      } else if (prevIn) {
        out.push(intersect(prev, curr));
      }
      prev = curr;
      prevIn = currIn;
    }
    return out;
  };

  let out = ring;
  out = clipEdge(out, (p) => p[0] >= minX, (a, b) => [minX, a[1] + ((b[1] - a[1]) * (minX - a[0])) / (b[0] - a[0])]);
  out = clipEdge(out, (p) => p[0] <= maxX, (a, b) => [maxX, a[1] + ((b[1] - a[1]) * (maxX - a[0])) / (b[0] - a[0])]);
  out = clipEdge(out, (p) => p[1] >= minY, (a, b) => [a[0] + ((b[0] - a[0]) * (minY - a[1])) / (b[1] - a[1]), minY]);
  out = clipEdge(out, (p) => p[1] <= maxY, (a, b) => [a[0] + ((b[0] - a[0]) * (maxY - a[1])) / (b[1] - a[1]), maxY]);
  return out;
}

/**
 * Clip polyline to [minX, minY, maxX, maxY] using Cohen-Sutherland style parametric clipping.
 */
function clipLineToBBox(coords, [minX, minY, maxX, maxY]) {
  const clipSeg = (p0, p1) => {
    let t0 = 0;
    let t1 = 1;
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const checks = [
      [-dx, p0[0] - minX],
      [dx, maxX - p0[0]],
      [-dy, p0[1] - minY],
      [dy, maxY - p0[1]],
    ];
    for (const [p, q] of checks) {
      if (p === 0) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return [
      [p0[0] + t0 * dx, p0[1] + t0 * dy],
      [p0[0] + t1 * dx, p0[1] + t1 * dy],
    ];
  };

  const lines = [];
  let current = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const seg = clipSeg(coords[i], coords[i + 1]);
    if (seg) {
      if (current.length === 0) {
        current.push(seg[0], seg[1]);
      } else {
        const last = current[current.length - 1];
        if (Math.abs(last[0] - seg[0][0]) < 1e-6 && Math.abs(last[1] - seg[0][1]) < 1e-6) {
          current.push(seg[1]);
        } else {
          lines.push(current);
          current = [seg[0], seg[1]];
        }
      }
    } else if (current.length > 0) {
      lines.push(current);
      current = [];
    }
  }
  if (current.length > 1) lines.push(current);
  return lines;
}

function ringToSvgSubpath(ring, project, closed = true) {
  if (ring.length < (closed ? 3 : 2)) return "";
  const pts = ring.map(([lon, lat]) => project(lon, lat, 2));
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x === pts[i - 1].x && pts[i].y === pts[i - 1].y) continue;
    d += `L${pts[i].x},${pts[i].y}`;
  }
  return closed ? `${d}Z` : d;
}

function roundCoord(v, decimals = 2) {
  return Number(v.toFixed(decimals));
}

function extractOuterRings(geometry) {
  if (!geometry) return [];
  if (geometry.type === "Polygon") {
    return geometry.coordinates[0] ? [geometry.coordinates[0]] : [];
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.map((poly) => poly[0]).filter(Boolean);
  }
  return [];
}

// ============================================================================
// 1. Re-project vietnam-map-paths.ts cleanly to NEW_BOUNDS
// ============================================================================
function rebuildVietnamProvinces() {
  const filePath = path.join(root, "src/data/vietnam-map-paths.ts");
  const src = fs.readFileSync(filePath, "utf8");

  const boundsMatch = src.match(/export const VIETNAM_MAP_BOUNDS = \{([\s\S]*?)\} as const;/);
  if (!boundsMatch) throw new Error("Cannot parse existing VIETNAM_MAP_BOUNDS");
  const extractNum = (key) => {
    const m = boundsMatch[1].match(new RegExp(`${key}:\\s*([\\d.]+)`));
    return m ? Number(m[1]) : null;
  };

  const oldBounds = {
    minLon: extractNum("minLon"),
    maxLon: extractNum("maxLon"),
    minLat: extractNum("minLat"),
    maxLat: extractNum("maxLat"),
    width: extractNum("width"),
    height: extractNum("height"),
    padX: extractNum("padX"),
    padY: extractNum("padY"),
    cosLat: Math.cos((16.0 * Math.PI) / 180),
  };

  const provMatch = src.match(/export const VIETNAM_PROVINCES: VietnamProvincePath\[\] = (\[[\s\S]*\]);/);
  if (!provMatch) throw new Error("Cannot parse VIETNAM_PROVINCES");
  const provinces = JSON.parse(provMatch[1]);

  const oldProj = makeProjector(oldBounds);
  const newProj = makeProjector(NEW_BOUNDS);

  const reprojected = provinces.map((p) => {
    const oldCenter = oldProj.inverse(p.cx, p.cy);
    const newCenter = newProj.project(oldCenter.lon, oldCenter.lat, 2);

    const subpaths = p.d
      .trim()
      .split(/\s+(?=M)/)
      .map((sp) => {
        const closed = sp.endsWith("Z");
        const tokens = sp.replace(/Z$/, "").slice(1).split("L");
        const pts = tokens.map((tok) => {
          const [xs, ys] = tok.split(",");
          const geo = oldProj.inverse(Number(xs), Number(ys));
          return newProj.project(geo.lon, geo.lat, 2);
        });
        let d = `M${pts[0].x},${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) {
          d += `L${pts[i].x},${pts[i].y}`;
        }
        return closed ? `${d}Z` : d;
      });

    return {
      ...p,
      cx: newCenter.x,
      cy: newCenter.y,
      d: subpaths.join(" "),
    };
  });

  const outTs = `// Auto-generated simplified vector map of all 63 provinces/cities of Vietnam
// Projection: cos(16°)-corrected equirectangular into ${NEW_BOUNDS.width}x${NEW_BOUNDS.height} viewBox (with regional safe zones & Hoang Sa / Truong Sa space)

export type VietnamRegion = "north" | "central" | "south";

export interface VietnamProvincePath {
  id: string;
  name: string;
  region: VietnamRegion;
  cx: number;
  cy: number;
  d: string;
}

export const VIETNAM_MAP_BOUNDS = {
  minLon: ${NEW_BOUNDS.minLon},
  maxLon: ${NEW_BOUNDS.maxLon},
  minLat: ${NEW_BOUNDS.minLat},
  maxLat: ${NEW_BOUNDS.maxLat},
  width: ${NEW_BOUNDS.width},
  height: ${NEW_BOUNDS.height},
  padX: ${NEW_BOUNDS.padX},
  padY: ${NEW_BOUNDS.padY},
  cosLat: Math.cos((16.0 * Math.PI) / 180),
} as const;

export function projectVietnamCoord(lon: number, lat: number): { x: number; y: number } {
  const { minLon, maxLon, minLat, maxLat, width, height, padX, padY, cosLat } = VIETNAM_MAP_BOUNDS;
  const lonSpan = (maxLon - minLon) * cosLat;
  const latSpan = maxLat - minLat;
  const usableW = width - 2 * padX;
  const usableH = height - 2 * padY;
  const scale = Math.min(usableW / lonSpan, usableH / latSpan);
  const actualW = lonSpan * scale;
  const actualH = latSpan * scale;
  const offX = (width - actualW) / 2;
  const offY = (height - actualH) / 2;
  return {
    x: Number((offX + (lon - minLon) * cosLat * scale).toFixed(2)),
    y: Number((offY + (maxLat - lat) * scale).toFixed(2)),
  };
}

export const VIETNAM_PROVINCES: VietnamProvincePath[] = ${JSON.stringify(reprojected)};
`;

  fs.writeFileSync(filePath, outTs, "utf8");
  console.log(`Updated vietnam-map-paths.ts (${reprojected.length} provinces, ${outTs.length} bytes)`);
}

// ============================================================================
// 2. Build world-globe-outlines.ts (1:50m global + 1:10m Vietnam + bathymetry)
// ============================================================================
function buildWorldGlobeOutlines(countries10m) {
  const topoRaw = JSON.parse(fs.readFileSync(path.join(root, "node_modules/world-atlas/countries-50m.json"), "utf8"));
  const presimplified = topojsonSimplify.presimplify(topoRaw);
  const minWeight = topojsonSimplify.quantile(presimplified, 0.16);
  const simplified = topojsonSimplify.simplify(presimplified, minWeight);
  const countries50m = topojsonClient.feature(simplified, simplified.objects.countries);

  const worldRings = [];
  for (const feat of countries50m.features) {
    if (String(feat.id) === "704") continue; // Vietnam handled at 1:10m separately
    for (const rawRing of extractOuterRings(feat.geometry)) {
      const splitRings = splitAntimeridianRing(rawRing);
      for (const r of splitRings) {
        const cleaned = r.map(([lon, lat]) => [roundCoord(lon, 2), roundCoord(lat, 2)]);
        if (cleaned.length >= 4) {
          worldRings.push(cleaned);
        }
      }
    }
  }

  // Vietnam 1:10m high-detail rings (mainland + Phu Quoc + Con Dao + Cat Ba)
  const vnmFeat = countries10m.features.find((f) => f.properties.ISO_A3 === "VNM" || f.properties.ADM0_A3 === "VNM");
  if (!vnmFeat) throw new Error("Vietnam (VNM) feature not found in ne_10m_admin_0_countries.geojson");

  const vietnamRings = [];
  for (const rawRing of extractOuterRings(vnmFeat.geometry)) {
    const simp = simplifyCoords(rawRing, 0.012);
    if (simp.length >= 5) {
      vietnamRings.push(simp.map(([lon, lat]) => [roundCoord(lon, 3), roundCoord(lat, 3)]));
    }
  }

  // Global Bathymetry -200m (simplified static shelves for 3D CanvasTexture)
  const bathyRaw = JSON.parse(fs.readFileSync(path.join(cacheDir, "ne_10m_bathymetry_K_200.geojson"), "utf8"));
  const bathyRings = [];
  for (const feat of bathyRaw.features) {
    for (const rawRing of extractOuterRings(feat.geometry)) {
      if (rawRing.length < 25) continue;
      const simp = simplifyCoords(rawRing, 0.8);
      if (simp.length < 5) continue;
      for (const sr of splitAntimeridianRing(simp)) {
        if (sr.length >= 4) {
          bathyRings.push(sr.map(([lon, lat]) => [roundCoord(lon, 1), roundCoord(lat, 1)]));
        }
      }
    }
  }

  const worldVerts = worldRings.reduce((acc, r) => acc + r.length, 0);
  const vnVerts = vietnamRings.reduce((acc, r) => acc + r.length, 0);

  const outTs = `// High-resolution static vector outlines for 3D Earth Globe (Natural Earth 1:50m global + 1:10m Vietnam)
// All rings are antimeridian-split (|dlon| <= 180) and bundled locally with zero runtime network requests.

export type LonLatRing = [number, number][];

export const WORLD_CONTINENT_RINGS: LonLatRing[] = ${JSON.stringify(worldRings)};

export const VIETNAM_GLOBE_RINGS: LonLatRing[] = ${JSON.stringify(vietnamRings)};

export const WORLD_BATHYMETRY_RINGS: LonLatRing[] = ${JSON.stringify(bathyRings)};
`;

  const outPath = path.join(root, "src/data/world-globe-outlines.ts");
  fs.writeFileSync(outPath, outTs, "utf8");
  console.log(
    `Updated world-globe-outlines.ts: world=${worldRings.length} rings (${worldVerts} verts), vn=${vietnamRings.length} rings (${vnVerts} verts), bathy=${bathyRings.length} rings, total=${outTs.length} bytes`
  );
  return vnmFeat;
}

// ============================================================================
// 3. Build sea-context-paths.ts (Neighboring countries, outer coastline, bathymetry, labels)
// ============================================================================
function buildSeaContextPaths(countries10m, vnmFeat) {
  const proj = makeProjector(NEW_BOUNDS);
  const clipBox = [99.2, 5.4, 117.6, 25.6];

  const neighborMeta = [
    { iso: "LAO", vi: "LÀO", en: "LAOS", labelLon: 102.6, labelLat: 19.3 },
    { iso: "KHM", vi: "CAMPUCHIA", en: "CAMBODIA", labelLon: 104.9, labelLat: 12.6 },
    { iso: "THA", vi: "THÁI LAN", en: "THAILAND", labelLon: 101.4, labelLat: 15.2 },
    { iso: "CHN", vi: "TRUNG QUỐC", en: "CHINA", labelLon: 108.4, labelLat: 23.9 },
    { iso: "MYS", vi: "MALAYSIA", en: "MALAYSIA", labelLon: 102.0, labelLat: 6.5 },
    { iso: "PHL", vi: "PHILIPPINES", en: "PHILIPPINES", labelLon: 116.2, labelLat: 14.5 },
    { iso: "MMR", vi: "MYANMAR", en: "MYANMAR", labelLon: 100.3, labelLat: 20.8 },
  ];

  const neighbors = [];
  for (const meta of neighborMeta) {
    const feat = countries10m.features.find(
      (f) => f.properties.ISO_A3 === meta.iso || f.properties.ADM0_A3 === meta.iso
    );
    if (!feat) continue;
    const subpaths = [];
    for (const ring of extractOuterRings(feat.geometry)) {
      const clipped = clipRingToBBox(ring, clipBox);
      if (clipped.length < 3) continue;
      const simp = simplifyCoords(clipped, 0.02);
      const d = ringToSvgSubpath(simp, proj.project, true);
      if (d) subpaths.push(d);
    }
    if (subpaths.length === 0) continue;
    const lp = proj.project(meta.labelLon, meta.labelLat, 2);
    neighbors.push({
      id: meta.iso.toLowerCase(),
      name: { vi: meta.vi, en: meta.en },
      d: subpaths.join(" "),
      labelPos: lp,
    });
  }

  // Vietnam 1:10m outer coastline + islands clipped to NEW_BOUNDS
  const coastlineSubpaths = [];
  for (const ring of extractOuterRings(vnmFeat.geometry)) {
    const clipped = clipRingToBBox(ring, clipBox);
    if (clipped.length < 3) continue;
    const simp = simplifyCoords(clipped, 0.01);
    const d = ringToSvgSubpath(simp, proj.project, true);
    if (d) coastlineSubpaths.push(d);
  }

  // Regional Bathymetry (-200m continental shelf)
  const bathyRaw = JSON.parse(fs.readFileSync(path.join(cacheDir, "ne_10m_bathymetry_K_200.geojson"), "utf8"));
  const bathyPaths = [];
  for (const feat of bathyRaw.features) {
    for (const ring of extractOuterRings(feat.geometry)) {
      const clipped = clipRingToBBox(ring, clipBox);
      if (clipped.length < 4) continue;
      const simp = simplifyCoords(clipped, 0.035);
      const d = ringToSvgSubpath(simp, proj.project, true);
      if (d) bathyPaths.push(d);
    }
  }

  // Marine Labels projected cleanly into safe sea zones
  const seaLabels = [
    {
      id: "east-sea",
      name: { vi: "BIỂN ĐÔNG", en: "EAST SEA" },
      pos: proj.project(111.5, 13.7, 2),
      size: 11.5,
      opacity: 0.34,
    },
    {
      id: "gulf-of-tonkin",
      name: { vi: "VỊNH BẮC BỘ", en: "GULF OF TONKIN" },
      pos: proj.project(107.6, 19.3, 2),
      size: 8.5,
      opacity: 0.28,
    },
    {
      id: "gulf-of-thailand",
      name: { vi: "VỊNH THÁI LAN", en: "GULF OF THAILAND" },
      pos: proj.project(102.2, 9.2, 2),
      size: 8.5,
      opacity: 0.28,
    },
  ];

  const outTs = `// Static local regional geographic context for the 2D Vietnam Atlas
// Includes Southeast Asian neighbors, outer Vietnam coastline, bathymetry shelf (-200m), and marine labels.

export interface NeighborCountryPath {
  id: string;
  name: { vi: string; en: string };
  d: string;
  labelPos: { x: number; y: number };
}

export interface SeaAreaLabel {
  id: string;
  name: { vi: string; en: string };
  pos: { x: number; y: number };
  size: number;
  opacity: number;
}

export const SEA_NEIGHBOR_COUNTRIES: NeighborCountryPath[] = ${JSON.stringify(neighbors)};

export const VIETNAM_OUTER_COASTLINE_D = ${JSON.stringify(coastlineSubpaths.join(" "))};

export const SEA_BATHYMETRY_BANDS: string[] = ${JSON.stringify(bathyPaths)};

export const SEA_AREA_LABELS: SeaAreaLabel[] = ${JSON.stringify(seaLabels)};
`;

  const outPath = path.join(root, "src/data/sea-context-paths.ts");
  fs.writeFileSync(outPath, outTs, "utf8");
  console.log(
    `Created sea-context-paths.ts: neighbors=${neighbors.length}, bathy=${bathyPaths.length}, total=${outTs.length} bytes`
  );
}

// ============================================================================
// 4. Build vietnam-rivers.ts (11 major rivers across North, Central, South)
// ============================================================================
function buildVietnamRivers() {
  const proj = makeProjector(NEW_BOUNDS);
  const riversRaw = JSON.parse(
    fs.readFileSync(path.join(cacheDir, "ne_10m_rivers_lake_centerlines.geojson"), "utf8")
  );
  const vnClipBox = [102.1, 8.5, 109.5, 23.4];

  const neRiverMap = new Map();
  for (const feat of riversRaw.features) {
    const name = feat.properties.name;
    if (!["Hong", "Da", "Ca", "Ba", "Mekong"].includes(name)) continue;
    const g = feat.geometry;
    if (!g) continue;
    const lines = g.type === "LineString" ? [g.coordinates] : g.coordinates;
    const segs = [];
    for (const line of lines) {
      for (const clipped of clipLineToBBox(line, vnClipBox)) {
        const simp = simplifyCoords(clipped, 0.015);
        if (simp.length >= 2) segs.push(simp);
      }
    }
    if (segs.length > 0) {
      if (!neRiverMap.has(name)) neRiverMap.set(name, []);
      neRiverMap.get(name).push(...segs);
    }
  }

  // Fallback/supplemental major Vietnamese rivers not named in Natural Earth lake_centerlines
  const supplementalRivers = [
    {
      id: "song-lo",
      name: { vi: "Sông Lô", en: "Lo River" },
      coords: [
        [104.88, 22.85],
        [104.98, 22.55],
        [105.08, 22.15],
        [105.21, 21.82],
        [105.26, 21.52],
        [105.41, 21.31],
      ],
      labelCoord: [105.12, 22.05],
    },
    {
      id: "song-ma",
      name: { vi: "Sông Mã", en: "Ma River" },
      coords: [
        [103.32, 21.08],
        [103.85, 20.82],
        [104.58, 20.62],
        [105.25, 20.22],
        [105.62, 19.95],
        [105.91, 19.78],
      ],
      labelCoord: [105.18, 20.32],
    },
    {
      id: "song-huong",
      name: { vi: "Sông Hương", en: "Perfume River" },
      coords: [
        [107.28, 16.22],
        [107.48, 16.38],
        [107.59, 16.47],
        [107.68, 16.56],
      ],
      labelCoord: [107.56, 16.42],
    },
    {
      id: "song-thu-bon",
      name: { vi: "Sông Thu Bồn", en: "Thu Bon River" },
      coords: [
        [107.72, 15.48],
        [107.98, 15.72],
        [108.18, 15.85],
        [108.35, 15.88],
      ],
      labelCoord: [108.05, 15.75],
    },
    {
      id: "song-dong-nai",
      name: { vi: "Sông Đồng Nai", en: "Dong Nai River" },
      coords: [
        [108.28, 12.15],
        [107.72, 11.75],
        [107.35, 11.42],
        [107.02, 11.12],
        [106.82, 10.94],
        [106.78, 10.65],
        [106.92, 10.42],
      ],
      labelCoord: [107.28, 11.32],
    },
    {
      id: "song-hau",
      name: { vi: "Sông Hậu", en: "Hau River" },
      coords: [
        [105.08, 10.94],
        [105.32, 10.58],
        [105.58, 10.22],
        [105.78, 10.04],
        [106.05, 9.75],
        [106.28, 9.48],
      ],
      labelCoord: [105.55, 10.18],
    },
  ];

  const neMeta = [
    { key: "Hong", id: "song-hong", vi: "Sông Hồng", en: "Red River", labelCoord: [105.32, 21.45] },
    { key: "Da", id: "song-da", vi: "Sông Đà", en: "Black River", labelCoord: [104.35, 21.25] },
    { key: "Ca", id: "song-ca", vi: "Sông Cả", en: "Ca River", labelCoord: [105.08, 18.88] },
    { key: "Ba", id: "song-ba", vi: "Sông Ba", en: "Ba River", labelCoord: [108.78, 13.15] },
    { key: "Mekong", id: "song-tien", vi: "Sông Tiền", en: "Tien River", labelCoord: [105.72, 10.42] },
  ];

  const rivers = [];

  for (const m of neMeta) {
    const segs = neRiverMap.get(m.key) || [];
    if (segs.length === 0) continue;
    const d = segs.map((s) => ringToSvgSubpath(s, proj.project, false)).filter(Boolean).join(" ");
    if (!d) continue;
    rivers.push({
      id: m.id,
      name: { vi: m.vi, en: m.en },
      d,
      labelPos: proj.project(m.labelCoord[0], m.labelCoord[1], 2),
    });
  }

  for (const s of supplementalRivers) {
    const d = ringToSvgSubpath(s.coords, proj.project, false);
    rivers.push({
      id: s.id,
      name: s.name,
      d,
      labelPos: proj.project(s.labelCoord[0], s.labelCoord[1], 2),
    });
  }

  const outTs = `// Static local vector centerlines of 11 major Vietnamese river systems (North, Central, South)

export interface VietnamRiverPath {
  id: string;
  name: { vi: string; en: string };
  d: string;
  labelPos: { x: number; y: number };
}

export const VIETNAM_RIVERS: VietnamRiverPath[] = ${JSON.stringify(rivers)};
`;

  const outPath = path.join(root, "src/data/vietnam-rivers.ts");
  fs.writeFileSync(outPath, outTs, "utf8");
  console.log(`Created vietnam-rivers.ts: ${rivers.length} rivers, total=${outTs.length} bytes`);
}

// Execute all steps
const countries10m = JSON.parse(fs.readFileSync(path.join(cacheDir, "ne_10m_admin_0_countries.geojson"), "utf8"));
rebuildVietnamProvinces();
const vnmFeat = buildWorldGlobeOutlines(countries10m);
buildSeaContextPaths(countries10m, vnmFeat);
buildVietnamRivers();
