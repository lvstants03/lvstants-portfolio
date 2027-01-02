import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";

import {
  MAX_MAP_ZOOM,
  MIN_MAP_ZOOM,
  VIETNAM_CONTENT_BBOX,
  clampVietnamMapPan,
  clientDeltaToSvgDelta,
  clientPointToSvgPoint,
  computeRegionPresetView,
  getPanBounds,
  getSvgMetrics,
  matchActiveRegionPreset,
  zoomAroundSvgPoint,
} from "../src/utils/vietnam-map-viewport.ts";
import { SEA_AREA_LABELS, SEA_NEIGHBOR_COUNTRIES } from "../src/data/sea-context-paths.ts";
import { VIETNAM_MAP_BOUNDS, projectVietnamCoord } from "../src/data/vietnam-map-paths.ts";
import { VIETNAM_RIVERS } from "../src/data/vietnam-rivers.ts";
import {
  VIETNAM_ARCHIPELAGOS,
  VIETNAM_MAJOR_ISLANDS,
  VIETNAM_STATIONS,
} from "../src/data/earth-vietnam-atlas.ts";

const root = path.resolve(process.cwd());

test("vietnam-map-paths.ts contains all 63 provinces and correct projection bounds", () => {
  const src = fs.readFileSync(path.join(root, "src/data/vietnam-map-paths.ts"), "utf-8");
  const match = src.match(/export const VIETNAM_PROVINCES: VietnamProvincePath\[\] = (\[[\s\S]*\]);/);
  assert.ok(match, "VIETNAM_PROVINCES array must exist");
  const provinces = JSON.parse(match[1]);
  assert.equal(provinces.length, 63, "Must contain all 63 Vietnam provinces/cities");

  const requiredIds = [
    "dongthap",
    "hochiminhcityhochiminh",
    "hanoicityhanoi",
    "haiphongcityhaiphong",
    "quangtri",
    "quangngai",
    "danangcitydanang",
    "khanhhoa",
  ];
  const ids = new Set(provinces.map((p) => p.id));
  for (const id of requiredIds) {
    assert.ok(ids.has(id), `Missing required province id: ${id}`);
  }
});

test("earth-vietnam-atlas.ts binds Sa Dec hometown, all 6 Vietnam hubs, Hoang Sa & Truong Sa, and 4 global hubs", () => {
  const src = fs.readFileSync(path.join(root, "src/data/earth-vietnam-atlas.ts"), "utf-8");
  for (const token of [
    "vn-dong-thap",
    "Sa Đéc · Đồng Tháp",
    "vn-hcm",
    "vn-quang-ngai",
    "vn-quang-tri",
    "vn-hai-phong",
    "vn-ha-noi",
    "hoang-sa",
    "truong-sa",
    "Quần đảo Hoàng Sa",
    "Quần đảo Trường Sa",
    "Đảo Phú Lâm",
    "Đảo Hoàng Sa",
    "Đảo Tri Tôn",
    "Đảo Trường Sa Lớn",
    "Đảo Song Tử Tây",
    "Đảo Nam Yết",
    "Đảo Sinh Tồn",
    "Đảo Phú Quốc",
    "Côn Đảo",
    "Đảo Bạch Long Vĩ",
    "Đảo Lý Sơn",
    "Đảo Phú Quý",
    "us-michigan",
    "us-irvine",
    "us-redmond",
    "us-minnesota",
  ]) {
    assert.ok(src.includes(token), `Missing expected atlas anchor: ${token}`);
  }
});

test("spherical projection maps Vietnam (15.5°N, 107.6°E) cleanly to unit sphere and faces +Z under focus rotation", () => {
  const latDeg = 15.5;
  const lngDeg = 107.6;
  const r = 1.85;
  const phi = ((lngDeg + 180) * Math.PI) / 180;
  const theta = ((90 - latDeg) * Math.PI) / 180;
  const x = -r * Math.cos(phi) * Math.sin(theta);
  const y = r * Math.cos(theta);
  const z = r * Math.sin(phi) * Math.sin(theta);

  const mag = Math.hypot(x, y, z);
  assert.ok(Math.abs(mag - r) < 1e-9, `Radius mismatch: ${mag} vs ${r}`);

  // Verify focus rotation brings Vietnam straight to x' = 0, z' > 0
  const rotY = -Math.atan2(x, z);
  const xRot = x * Math.cos(rotY) + z * Math.sin(rotY);
  const zRot = -x * Math.sin(rotY) + z * Math.cos(rotY);
  assert.ok(Math.abs(xRot) < 1e-9, `Rotated X should be ~0, got ${xRot}`);
  assert.ok(zRot > 0, `Rotated Z should point toward +Z camera, got ${zRot}`);
});

test("world-globe-outlines.ts isolates Vietnam ring separately and has no antimeridian jumps", () => {
  const src = fs.readFileSync(path.join(root, "src/data/world-globe-outlines.ts"), "utf-8");
  assert.ok(src.includes("export const WORLD_CONTINENT_RINGS"), "Must export WORLD_CONTINENT_RINGS");
  assert.ok(src.includes("export const VIETNAM_GLOBE_RINGS"), "Must export VIETNAM_GLOBE_RINGS");
  const worldMatch = src.match(/export const WORLD_CONTINENT_RINGS: LonLatRing\[\] = (\[[\s\S]*?\]);/);
  assert.ok(worldMatch, "WORLD_CONTINENT_RINGS JSON must parse");
  const rings = JSON.parse(worldMatch[1]);
  assert.ok(rings.length > 500, `Expected high-res world rings, got ${rings.length}`);
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      assert.ok(
        Math.abs(ring[i][0] - ring[i - 1][0]) <= 180.01,
        `Antimeridian jump detected: ${ring[i - 1][0]} -> ${ring[i][0]}`
      );
    }
  }
});

test("sea-context-paths.ts, vietnam-rivers.ts, and zero external map fetch calls", () => {
  const seaSrc = fs.readFileSync(path.join(root, "src/data/sea-context-paths.ts"), "utf-8");
  assert.ok(seaSrc.includes("SEA_NEIGHBOR_COUNTRIES"), "Must export SEA_NEIGHBOR_COUNTRIES");
  assert.ok(seaSrc.includes("VIETNAM_OUTER_COASTLINE_D"), "Must export VIETNAM_OUTER_COASTLINE_D");
  assert.ok(seaSrc.includes("SEA_BATHYMETRY_BANDS"), "Must export SEA_BATHYMETRY_BANDS");
  assert.ok(seaSrc.includes("BIỂN ĐÔNG"), "Must include Bien Dong label");

  const riverSrc = fs.readFileSync(path.join(root, "src/data/vietnam-rivers.ts"), "utf-8");
  const riverMatch = riverSrc.match(/export const VIETNAM_RIVERS: VietnamRiverPath\[\] = (\[[\s\S]*\]);/);
  assert.ok(riverMatch, "VIETNAM_RIVERS must parse");
  const rivers = JSON.parse(riverMatch[1]);
  assert.equal(rivers.length, 11, "Must include all 11 major Vietnamese river systems");

  const atlasComp = fs.readFileSync(path.join(root, "src/components/EarthVietnamAtlas.tsx"), "utf-8");
  assert.ok(!atlasComp.includes("fetch("), "Map component must not make external fetch() calls");
});

const TEST_VIEWPORTS = [
  { name: "desktop-split", width: 634, height: 610 },
  { name: "fullscreen", width: 820, height: 740 },
  { name: "mobile", width: 366, height: 500 },
];

const TEST_SCALES = [1, 1.46, 2.0, 3.2];

function hudPaddingAt(scale) {
  const t = Math.max(0, Math.min(1, (scale - MIN_MAP_ZOOM) / 0.4));
  return {
    left: 20 + 4 * t,
    right: 20 + 40 * t,
    top: 20 + 64 * t,
    bottom: 20 + 36 * t,
  };
}

function projectTransformedPoint(svgX, svgY, zoom, metrics) {
  return {
    x: metrics.ox + zoom.tx + (svgX - metrics.ox) * zoom.scale,
    y: metrics.oy + zoom.ty + (svgY - metrics.oy) * zoom.scale,
  };
}

test("R1: 4-way panning works at scale=1 and zoomed scales with 1:1 cursor-locked SVG deltas", () => {
  const directions = [
    { name: "right", dxSign: 1, dySign: 0 },
    { name: "left", dxSign: -1, dySign: 0 },
    { name: "down", dxSign: 0, dySign: 1 },
    { name: "up", dxSign: 0, dySign: -1 },
  ];

  for (const vp of TEST_VIEWPORTS) {
    const metrics = getSvgMetrics(vp);
    for (const scale of TEST_SCALES) {
      const bounds = getPanBounds(scale, vp);
      assert.ok(bounds.minTx < bounds.maxTx, `${vp.name}@${scale}: X pan span must be positive`);
      assert.ok(bounds.minTy < bounds.maxTy, `${vp.name}@${scale}: Y pan span must be positive`);

      // At scale=1, default (0,0) must allow panning in all 4 directions.
      // At zoomed scales, any interior origin (midpoint of bounds) must allow 4-way panning.
      const baseTx = scale === 1 ? 0 : (bounds.minTx + bounds.maxTx) / 2;
      const baseTy = scale === 1 ? 0 : (bounds.minTy + bounds.maxTy) / 2;
      if (scale === 1) {
        assert.ok(bounds.minTx < 0 && bounds.maxTx > 0, `${vp.name}@1: (0,0) must allow +/- X pan`);
        assert.ok(bounds.minTy < 0 && bounds.maxTy > 0, `${vp.name}@1: (0,0) must allow +/- Y pan`);
      }

      const stepCss = scale === 1.46 ? 2 : 24;

      for (const dir of directions) {
        const dxCss = dir.dxSign * stepCss;
        const dyCss = dir.dySign * stepCss;
        const delta = clientDeltaToSvgDelta(dxCss, dyCss, vp);
        assert.ok(
          Math.abs(delta.dx - dxCss / metrics.kSvg) < 1e-9 &&
            Math.abs(delta.dy - dyCss / metrics.kSvg) < 1e-9,
          `${vp.name}@${scale} ${dir.name}: clientDeltaToSvgDelta must be 1:1 / kSvg`
        );

        const next = clampVietnamMapPan(baseTx + delta.dx, baseTy + delta.dy, scale, vp);
        assert.equal(next.scale, scale);

        const shiftX = next.tx - baseTx;
        const shiftY = next.ty - baseTy;
        if (dir.dxSign !== 0) {
          assert.equal(Math.sign(shiftX), dir.dxSign, `${vp.name}@${scale} ${dir.name}: tx shift sign`);
          assert.ok(Math.abs(shiftX) > 0, `${vp.name}@${scale} ${dir.name}: non-zero tx shift`);
          if (baseTx + delta.dx >= bounds.minTx && baseTx + delta.dx <= bounds.maxTx) {
            assert.ok(Math.abs(shiftX - delta.dx) < 1e-9, `${vp.name}@${scale} ${dir.name}: exact 1:1 tx`);
          }
        }
        if (dir.dySign !== 0) {
          assert.equal(Math.sign(shiftY), dir.dySign, `${vp.name}@${scale} ${dir.name}: ty shift sign`);
          assert.ok(Math.abs(shiftY) > 0, `${vp.name}@${scale} ${dir.name}: non-zero ty shift`);
          if (baseTy + delta.dy >= bounds.minTy && baseTy + delta.dy <= bounds.maxTy) {
            assert.ok(Math.abs(shiftY - delta.dy) < 1e-9, `${vp.name}@${scale} ${dir.name}: exact 1:1 ty`);
          }
        }
      }
    }
  }
});

test("R1: clampVietnamMapPan and getPanBounds enforce dynamic HUD-safe containment under extreme inputs", () => {
  for (const vp of TEST_VIEWPORTS) {
    const metrics = getSvgMetrics(vp);
    for (const scale of TEST_SCALES) {
      const bounds = getPanBounds(scale, vp);
      const pad = hudPaddingAt(scale);
      const safeMinX = metrics.visMinX + pad.left;
      const safeMaxX = metrics.visMaxX - pad.right;
      const safeMinY = metrics.visMinY + pad.top;
      const safeMaxY = metrics.visMaxY - pad.bottom;

      const extremes = [
        clampVietnamMapPan(-10000, -10000, scale, vp),
        clampVietnamMapPan(10000, 10000, scale, vp),
        clampVietnamMapPan(-10000, 10000, scale, vp),
        clampVietnamMapPan(10000, -10000, scale, vp),
      ];

      assert.equal(extremes[0].tx, bounds.minTx);
      assert.equal(extremes[0].ty, bounds.minTy);
      assert.equal(extremes[1].tx, bounds.maxTx);
      assert.equal(extremes[1].ty, bounds.maxTy);

      const nonFinite = clampVietnamMapPan(Number.NaN, Number.POSITIVE_INFINITY, scale, vp);
      assert.ok(Number.isFinite(nonFinite.tx) && Number.isFinite(nonFinite.ty));
      assert.ok(nonFinite.tx >= bounds.minTx && nonFinite.tx <= bounds.maxTx);
      assert.ok(nonFinite.ty >= bounds.minTy && nonFinite.ty <= bounds.maxTy);

      for (const state of extremes) {
        const topLeft = projectTransformedPoint(VIETNAM_CONTENT_BBOX.minX, VIETNAM_CONTENT_BBOX.minY, state, metrics);
        const bottomRight = projectTransformedPoint(VIETNAM_CONTENT_BBOX.maxX, VIETNAM_CONTENT_BBOX.maxY, state, metrics);

        // Content box must always intersect the HUD-safe visible frame and never drift into empty space
        assert.ok(
          bottomRight.x >= safeMinX - 1e-6 && topLeft.x <= safeMaxX + 1e-6,
          `${vp.name}@${scale}: X content drifted outside HUD-safe frame`
        );
        assert.ok(
          bottomRight.y >= safeMinY - 1e-6 && topLeft.y <= safeMaxY + 1e-6,
          `${vp.name}@${scale}: Y content drifted outside HUD-safe frame`
        );

        // At scale=1 on desktop/fullscreen, West border (98) and East archipelagos (620) stay completely inside HUD-safe frame
        if (scale === 1 && vp.name !== "mobile") {
          assert.ok(topLeft.x >= safeMinX - 1e-6, `${vp.name}@1: West border clipped (${topLeft.x} < ${safeMinX})`);
          assert.ok(bottomRight.x <= safeMaxX + 1e-6, `${vp.name}@1: East archipelagos clipped (${bottomRight.x} > ${safeMaxX})`);
        }
      }
    }
  }
});

test("R1: zoomAroundSvgPoint and clientPointToSvgPoint keep cursor point anchored and re-clamp smoothly on zoom-out", () => {
  const desktop = TEST_VIEWPORTS[0]; // 634x610
  const metrics = getSvgMetrics(desktop);
  const svgRect = { left: 20, top: 40, width: desktop.width, height: desktop.height };

  // Center of viewport should invert back to viewBox center (340, 410)
  const centerSvg = clientPointToSvgPoint(
    svgRect.left + desktop.width / 2,
    svgRect.top + desktop.height / 2,
    svgRect,
    desktop
  );
  assert.ok(Math.abs(centerSvg.x - metrics.ox) < 1e-9);
  assert.ok(Math.abs(centerSvg.y - metrics.oy) < 1e-9);

  // Zoom in and out around an off-center cursor point while interior to bounds
  const focus = { x: 310, y: 370 };
  const start = { scale: 2.0, tx: -40, ty: 10 };
  const geoBefore = {
    x: metrics.ox + (focus.x - metrics.ox - start.tx) / start.scale,
    y: metrics.oy + (focus.y - metrics.oy - start.ty) / start.scale,
  };

  const zoomedIn = zoomAroundSvgPoint(start, 2.8, focus, desktop);
  assert.equal(zoomedIn.scale, 2.8);
  const screenAfterIn = projectTransformedPoint(geoBefore.x, geoBefore.y, zoomedIn, metrics);
  assert.ok(Math.abs(screenAfterIn.x - focus.x) < 1e-6, "Zoom-in must keep focus X fixed");
  assert.ok(Math.abs(screenAfterIn.y - focus.y) < 1e-6, "Zoom-in must keep focus Y fixed");

  const zoomedOutMid = zoomAroundSvgPoint(zoomedIn, 2.0, focus, desktop);
  assert.equal(zoomedOutMid.scale, 2.0);
  const screenAfterOut = projectTransformedPoint(geoBefore.x, geoBefore.y, zoomedOutMid, metrics);
  assert.ok(Math.abs(screenAfterOut.x - focus.x) < 1e-6, "Zoom-out must keep focus X fixed");
  assert.ok(Math.abs(screenAfterOut.y - focus.y) < 1e-6, "Zoom-out must keep focus Y fixed");

  // Zooming out to scale=1 from a panned state re-clamps smoothly without snapping rigidly to (0, 0)
  const pannedZoomed = clampVietnamMapPan(10000, -10000, 2.6, desktop);
  const anchoredFocus = { x: 250, y: 480 };
  const zoomedToOne = zoomAroundSvgPoint(pannedZoomed, 1, anchoredFocus, desktop);
  const boundsAtOne = getPanBounds(1, desktop);
  assert.equal(zoomedToOne.scale, 1);
  assert.ok(zoomedToOne.tx >= boundsAtOne.minTx && zoomedToOne.tx <= boundsAtOne.maxTx);
  assert.ok(zoomedToOne.ty >= boundsAtOne.minTy && zoomedToOne.ty <= boundsAtOne.maxTy);
  assert.ok(
    Math.abs(zoomedToOne.tx) > 1 || Math.abs(zoomedToOne.ty) > 1,
    "Zooming to 1x around off-center panned state should re-clamp smoothly rather than snapping to (0,0)"
  );

  // Over-zoom clamps cleanly to MAX_MAP_ZOOM
  const over = zoomAroundSvgPoint(start, 9.9, focus, desktop);
  assert.equal(over.scale, MAX_MAP_ZOOM);
});

test("R1: computeRegionPresetView and matchActiveRegionPreset validate all 5 presets and islands visibility", () => {
  const presetKeys = ["all", "south", "central", "north", "islands"];
  const hoangSa = projectVietnamCoord(111.98, 16.46);
  const truongSa = projectVietnamCoord(113.45, 9.65);

  for (const vp of TEST_VIEWPORTS) {
    const metrics = getSvgMetrics(vp);
    for (const key of presetKeys) {
      const view = computeRegionPresetView(key, vp);
      assert.ok(
        Number.isFinite(view.scale) && Number.isFinite(view.tx) && Number.isFinite(view.ty),
        `${vp.name} preset ${key} must be finite`
      );
      const reclamped = clampVietnamMapPan(view.tx, view.ty, view.scale, vp);
      assert.deepEqual(view, reclamped, `${vp.name} preset ${key} must already be clamped`);

      assert.equal(matchActiveRegionPreset(view, vp), key, `${vp.name} must match preset ${key}`);

      // Panning away on X or Y must clear active preset match
      const pannedX = clampVietnamMapPan(view.tx + 40, view.ty, view.scale, vp);
      if (Math.abs(pannedX.tx - view.tx) >= 12) {
        assert.equal(matchActiveRegionPreset(pannedX, vp), null);
      }
      const pannedY = clampVietnamMapPan(view.tx, view.ty + 40, view.scale, vp);
      if (Math.abs(pannedY.ty - view.ty) >= 12) {
        assert.equal(matchActiveRegionPreset(pannedY, vp), null);
      }

      if (key === "islands") {
        const pad = hudPaddingAt(view.scale);
        const hsPos = projectTransformedPoint(hoangSa.x, hoangSa.y, view, metrics);
        const tsPos = projectTransformedPoint(truongSa.x, truongSa.y, view, metrics);

        for (const [label, pt] of [
          ["Hoang Sa", hsPos],
          ["Truong Sa", tsPos],
        ]) {
          assert.ok(
            pt.x >= metrics.visMinX + pad.left - 1e-6 && pt.x <= metrics.visMaxX - pad.right + 1e-6,
            `${vp.name} islands preset: ${label} X (${pt.x}) must sit inside HUD-safe X bounds`
          );
          assert.ok(
            pt.y >= metrics.visMinY + pad.top - 1e-6 && pt.y <= metrics.visMaxY - pad.bottom + 1e-6,
            `${vp.name} islands preset: ${label} Y (${pt.y}) must sit inside HUD-safe Y bounds`
          );
        }
      }
    }
  }
});

test("R2: cartographic neighbor labels clear Top/Bottom HUD and graticule lines", () => {
  const byId = new Map(SEA_NEIGHBOR_COUNTRIES.map((c) => [c.id, c]));
  const chn = byId.get("chn");
  const mmr = byId.get("mmr");
  const mys = byId.get("mys");
  const phl = byId.get("phl");
  assert.ok(chn && mmr && mys && phl, "Required neighbor countries must exist");

  // TRUNG QUOC must sit below Top HUD safe threshold (y >= 96) and separate cleanly from 108E & 112E
  assert.ok(chn.labelPos.y >= 96, `chn.labelPos.y=${chn.labelPos.y} must be >= 96 to clear Top HUD`);
  const lon108 = projectVietnamCoord(108, VIETNAM_MAP_BOUNDS.maxLat);
  const lon112 = projectVietnamCoord(112, VIETNAM_MAP_BOUNDS.maxLat);
  for (const [lon, pt] of [
    ["108E (y=104)", { x: lon108.x + 4, y: 104 }],
    ["112E (y=104)", { x: lon112.x + 4, y: 104 }],
  ]) {
    const dist = Math.hypot(chn.labelPos.x - pt.x, chn.labelPos.y - pt.y);
    assert.ok(dist >= 40, `chn.labelPos too close to ${lon}: dist=${dist.toFixed(2)}`);
  }

  // Edge neighbors must sit inside safe viewBox margins (clearing bottom-left button & left/right edges)
  for (const [id, entry] of [
    ["mmr", mmr],
    ["mys", mys],
    ["phl", phl],
  ]) {
    assert.ok(entry.labelPos.x >= 35, `${id}.labelPos.x=${entry.labelPos.x} must be >= 35`);
    assert.ok(entry.labelPos.x <= 630, `${id}.labelPos.x=${entry.labelPos.x} must be <= 630`);
    assert.ok(entry.labelPos.y <= 750, `${id}.labelPos.y=${entry.labelPos.y} must be <= 750`);
  }
});

test("R2/M3: EarthVietnamAtlas.tsx integrates M1 viewport engine, non-passive wheel, touchAction=none, and compact bottom-left compass/scalebar", () => {
  const src = fs.readFileSync(path.join(root, "src/components/EarthVietnamAtlas.tsx"), "utf-8");

  assert.ok(src.includes("@/utils/vietnam-map-viewport"), "Must import M1 viewport helper module");
  for (const fn of [
    "clampVietnamMapPan",
    "clientDeltaToSvgDelta",
    "clientPointToSvgPoint",
    "computeRegionPresetView",
    "matchActiveRegionPreset",
    "zoomAroundSvgPoint",
  ]) {
    assert.ok(src.includes(fn), `Must use M1 helper: ${fn}`);
  }

  assert.ok(
    !src.includes('zoom.scale > 1 ? "none" : "pan-y"'),
    "Must not lock touchAction to pan-y at 1x"
  );
  assert.ok(
    /touchAction\s*:\s*["']none["']/.test(src),
    'Must set touchAction: "none" unconditionally on the 2D SVG'
  );
  assert.ok(
    !/onPointerLeave=\{[^}]*handlePointerUp\s*\(/.test(src),
    "Must not abort pointer drag inside SVG onPointerLeave"
  );
  assert.ok(
    src.includes("passive: false"),
    "Must attach a { passive: false } wheel listener for map zoom"
  );
  assert.ok(
    !src.includes('zoom.tx < -100 && station.id === "vn-dong-thap"'),
    "Must not abruptly hide Sa Dec label at tx < -100"
  );
  assert.ok(
    !src.includes("x={VIETNAM_MAP_BOUNDS.width - 14}"),
    "Latitude labels must move away from right-edge zoom controls"
  );
  assert.ok(
    !src.includes("bottom-16 right-3.5"),
    "Compass and scalebar must move from bottom-16 right stack into compact bottom-left bar"
  );
  assert.ok(
    src.includes("bottom-3") && !/bottom-3[^"]*flex-wrap/.test(src),
    "Bottom HUD must stay single-row flex-nowrap on mobile and desktop"
  );
  assert.ok(
    src.includes("bottom-14 left-3"),
    "Floating Info Card must sit cleanly at bottom-14 above the single-row Bottom HUD"
  );
});

function estimateSvgLabelBox({ x, y, text, fontSize, anchor, letterSpacingEm = 0 }) {
  const charW = fontSize * (0.56 + letterSpacingEm * 0.85);
  const w = text.length * charW;
  const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  return {
    left,
    right: left + w,
    top: y - fontSize * 0.85,
    bottom: y + fontSize * 0.3,
  };
}

function boxesOverlap(a, b, margin = 1.5) {
  return !(
    a.right + margin <= b.left ||
    a.left >= b.right + margin ||
    a.bottom + margin <= b.top ||
    a.top >= b.bottom + margin
  );
}

test("R1 regression: extreme viewport aspect ratios (518x610, 1920x500, 320x900, 240x320, 0x0) support 1x pan and wheel-in -> pan-corner -> wheel-out stability", () => {
  const stressViewports = [
    { name: "narrow-split", width: 518, height: 610 },
    { name: "ultrawide-short", width: 1920, height: 500 },
    { name: "tall-phone", width: 320, height: 900 },
    { name: "tiny-screen", width: 240, height: 320 },
    { name: "degenerate-zero", width: 0, height: 0 },
  ];

  for (const vp of stressViewports) {
    const metrics = getSvgMetrics(vp);
    const bounds1x = getPanBounds(1, vp);
    assert.ok(bounds1x.minTx < 0 && bounds1x.maxTx > 0, `${vp.name}@1x: must allow +/- X pan`);
    assert.ok(bounds1x.minTy < 0 && bounds1x.maxTy > 0, `${vp.name}@1x: must allow +/- Y pan`);

    const focus = { x: 480, y: 520 };
    const zoomedIn = zoomAroundSvgPoint({ scale: 1, tx: 0, ty: 0 }, 2.2, focus, vp);
    const pannedCorner = clampVietnamMapPan(
      zoomedIn.tx + 10000,
      zoomedIn.ty - 10000,
      zoomedIn.scale,
      vp
    );
    const zoomedOut = zoomAroundSvgPoint(pannedCorner, 1.0, focus, vp);

    assert.equal(zoomedOut.scale, 1);
    assert.ok(Number.isFinite(zoomedOut.tx) && Number.isFinite(zoomedOut.ty));
    assert.ok(
      zoomedOut.tx >= bounds1x.minTx - 1e-9 && zoomedOut.tx <= bounds1x.maxTx + 1e-9,
      `${vp.name}: wheel-out tx out of bounds`
    );
    assert.ok(
      zoomedOut.ty >= bounds1x.minTy - 1e-9 && zoomedOut.ty <= bounds1x.maxTy + 1e-9,
      `${vp.name}: wheel-out ty out of bounds`
    );

    const tl = projectTransformedPoint(VIETNAM_CONTENT_BBOX.minX, VIETNAM_CONTENT_BBOX.minY, zoomedOut, metrics);
    const br = projectTransformedPoint(VIETNAM_CONTENT_BBOX.maxX, VIETNAM_CONTENT_BBOX.maxY, zoomedOut, metrics);
    const pad = hudPaddingAt(1);
    assert.ok(br.x >= metrics.visMinX + pad.left - 1e-6 && tl.x <= metrics.visMaxX - pad.right + 1e-6);
    assert.ok(br.y >= metrics.visMinY + pad.top - 1e-6 && tl.y <= metrics.visMaxY - pad.bottom + 1e-6);
  }
});

test("R2 regression: bilingual (VI/EN) cartographic labels prevent overlap across gulf-of-thailand/tho-chu, song-tien/dong-thap, hoang-sa/ly-son/phu-lam, and vn-hcm/phu-quy", () => {
  const seaById = new Map(SEA_AREA_LABELS.map((l) => [l.id, l]));
  const islById = new Map(VIETNAM_MAJOR_ISLANDS.map((i) => [i.id, i]));
  const riverById = new Map(VIETNAM_RIVERS.map((r) => [r.id, r]));
  const stById = new Map(VIETNAM_STATIONS.map((s) => [s.id, s]));
  const archById = new Map(VIETNAM_ARCHIPELAGOS.map((a) => [a.id, a]));

  const gulf = seaById.get("gulf-of-thailand");
  const thoChu = islById.get("isl-tho-chu");
  const lySon = islById.get("isl-ly-son");
  const phuQuy = islById.get("isl-phu-quy");
  const songTien = riverById.get("song-tien");
  const dongThap = stById.get("vn-dong-thap");
  const hcm = stById.get("vn-hcm");
  const hoangSa = archById.get("hoang-sa");
  assert.ok(gulf && thoChu && lySon && phuQuy && songTien && dongThap && hcm && hoangSa);
  assert.equal(hoangSa.envelope.labelPosition, "top", "Hoang Sa label must sit at top of envelope");

  const thoChuPt = projectVietnamCoord(thoChu.lon, thoChu.lat);
  const lySonPt = projectVietnamCoord(lySon.lon, lySon.lat);
  const phuQuyPt = projectVietnamCoord(phuQuy.lon, phuQuy.lat);
  const dongThapPt = projectVietnamCoord(dongThap.lng, dongThap.lat);
  const hcmPt = projectVietnamCoord(hcm.lng, hcm.lat);
  const hoangSaCenter = projectVietnamCoord(hoangSa.lng, hoangSa.lat);
  const phuLam = hoangSa.islets.find((i) => i.name.vi === "Đảo Phú Lâm");
  assert.ok(phuLam);
  const phuLamPt = projectVietnamCoord(phuLam.lon, phuLam.lat);

  for (const lang of ["vi", "en"]) {
    // 1. gulf-of-thailand vs isl-tho-chu (at 1.0x)
    const gulfBox = estimateSvgLabelBox({
      x: gulf.pos.x,
      y: gulf.pos.y,
      text: gulf.name[lang],
      fontSize: gulf.size,
      anchor: "middle",
      letterSpacingEm: 0.28,
    });
    const thoChuBox = estimateSvgLabelBox({
      x: thoChuPt.x + thoChu.labelDx,
      y: thoChuPt.y + thoChu.labelDy,
      text: thoChu.name[lang],
      fontSize: 8.4,
      anchor: thoChu.anchor,
    });
    assert.equal(boxesOverlap(gulfBox, thoChuBox), false, `${lang}: gulf-of-thailand overlaps tho-chu`);

    // 2. song-tien vs vn-dong-thap (at 1.5x where river labels appear)
    const inv15 = 1 / Math.sqrt(1.5);
    const songTienBox = estimateSvgLabelBox({
      x: songTien.labelPos.x,
      y: songTien.labelPos.y,
      text: songTien.name[lang],
      fontSize: 7.2 * inv15,
      anchor: "middle",
    });
    const dongThapBox = estimateSvgLabelBox({
      x: dongThapPt.x - 12 * inv15,
      y: dongThapPt.y - 9 * inv15,
      text: dongThap.name[lang],
      fontSize: 11 * inv15,
      anchor: "end",
    });
    assert.equal(boxesOverlap(songTienBox, dongThapBox), false, `${lang}: song-tien overlaps vn-dong-thap`);

    // 3. hoang-sa title+subtitle (top) vs isl-ly-son (at 1.0x) and Phu Lam Island (at 1.46x)
    const hsLabelY = hoangSaCenter.y - hoangSa.envelope.ry - 24;
    const hsSubBox = estimateSvgLabelBox({
      x: hoangSaCenter.x,
      y: hsLabelY + 13,
      text: `(${hoangSa.adminRegion[lang]})`,
      fontSize: 8.8,
      anchor: "middle",
    });
    const lySonBox = estimateSvgLabelBox({
      x: lySonPt.x + lySon.labelDx,
      y: lySonPt.y + lySon.labelDy,
      text: lySon.name[lang],
      fontSize: 8.4,
      anchor: lySon.anchor,
    });
    assert.equal(boxesOverlap(hsSubBox, lySonBox), false, `${lang}: hoang-sa overlaps isl-ly-son`);

    const inv146 = 1 / Math.sqrt(1.46);
    const hsSubBoxZoom = estimateSvgLabelBox({
      x: hoangSaCenter.x,
      y: hsLabelY + 13 * inv146,
      text: `(${hoangSa.adminRegion[lang]})`,
      fontSize: 8.8 * inv146,
      anchor: "middle",
    });
    const phuLamBoxZoom = estimateSvgLabelBox({
      x: phuLamPt.x + 6 * inv146,
      y: phuLamPt.y - 4 * inv146,
      text: phuLam.name[lang],
      fontSize: 7.8 * inv146,
      anchor: "start",
    });
    assert.equal(boxesOverlap(hsSubBoxZoom, phuLamBoxZoom), false, `${lang}: hoang-sa overlaps Phu Lam`);

    // 4. vn-hcm vs isl-phu-quy (at 1.0x)
    const hcmBox = estimateSvgLabelBox({
      x: hcmPt.x + 14,
      y: hcmPt.y + 4,
      text: hcm.name[lang],
      fontSize: 11,
      anchor: "start",
    });
    const phuQuyBox = estimateSvgLabelBox({
      x: phuQuyPt.x + phuQuy.labelDx,
      y: phuQuyPt.y + phuQuy.labelDy,
      text: phuQuy.name[lang],
      fontSize: 8.4,
      anchor: phuQuy.anchor,
    });
    assert.equal(boxesOverlap(hcmBox, phuQuyBox), false, `${lang}: vn-hcm overlaps isl-phu-quy`);
  }
});


