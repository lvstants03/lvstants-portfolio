/**
 * Pure mathematical viewport engine for the 2D Vietnam Atlas SVG map.
 *
 * Designed with zero runtime external or path-alias imports so it can be
 * imported directly by Next.js/React components and Node 24 native TypeScript
 * test runners (`node --test`).
 */

export interface VietnamMapBounds {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  width: number;
  height: number;
  padX: number;
  padY: number;
  cosLat: number;
}

export interface VietnamMapViewport {
  width: number;
  height: number;
}

export interface VietnamMapZoomState {
  scale: number;
  tx: number;
  ty: number;
}

export interface ContentBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export type VietnamRegionPresetKey = "all" | "south" | "central" | "north" | "islands";

export interface SvgViewportMetrics {
  kSvg: number;
  visW: number;
  visH: number;
  visMinX: number;
  visMaxX: number;
  visMinY: number;
  visMaxY: number;
  ox: number;
  oy: number;
}

export interface PanBounds {
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
}

export interface SvgClientRect {
  left: number;
  top: number;
  width?: number;
  height?: number;
}

export const MIN_MAP_ZOOM = 1;
export const MAX_MAP_ZOOM = 3.2;
export const ZOOM_STEP = 0.45;

export const DEFAULT_MAP_ZOOM: VietnamMapZoomState = {
  scale: MIN_MAP_ZOOM,
  tx: 0,
  ty: 0,
};

export const VIETNAM_CONTENT_BBOX: ContentBox = {
  minX: 98,
  maxX: 620,
  minY: 100,
  maxY: 730,
};

export const DEFAULT_VIETNAM_MAP_BOUNDS: VietnamMapBounds = {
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

interface HudSafePadding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface RegionFocusSpec {
  lon: number;
  lat: number;
  scale: number;
}

const REGION_PRESET_SPECS: Record<Exclude<VietnamRegionPresetKey, "all">, RegionFocusSpec> = {
  south: { lon: 105.9, lat: 10.1, scale: 2.05 },
  central: { lon: 108.1, lat: 15.2, scale: 1.9 },
  north: { lon: 105.6, lat: 21.1, scale: 2.0 },
  islands: { lon: 112.4, lat: 13.0, scale: 1.46 },
};

function clampValue(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function clampScale(scale: number): number {
  return clampValue(Number.isFinite(scale) ? scale : MIN_MAP_ZOOM, MIN_MAP_ZOOM, MAX_MAP_ZOOM);
}

function getHudSafePadding(scale: number): HudSafePadding {
  const s = clampScale(scale);
  const t = clampValue((s - MIN_MAP_ZOOM) / 0.4, 0, 1);
  return {
    left: 20 + 4 * t,
    right: 20 + 40 * t,
    top: 20 + 64 * t,
    bottom: 20 + 36 * t,
  };
}

function projectGeoToSvg(
  lon: number,
  lat: number,
  bounds: VietnamMapBounds
): { x: number; y: number } {
  const lonSpan = (bounds.maxLon - bounds.minLon) * bounds.cosLat;
  const latSpan = bounds.maxLat - bounds.minLat;
  const usableW = Math.max(1, bounds.width - 2 * bounds.padX);
  const usableH = Math.max(1, bounds.height - 2 * bounds.padY);
  const mapScale = Math.min(usableW / lonSpan, usableH / latSpan);
  const actualW = lonSpan * mapScale;
  const actualH = latSpan * mapScale;
  const offX = (bounds.width - actualW) / 2;
  const offY = (bounds.height - actualH) / 2;
  return {
    x: offX + (lon - bounds.minLon) * bounds.cosLat * mapScale,
    y: offY + (bounds.maxLat - lat) * mapScale,
  };
}

/**
 * Computes the visible SVG user-space metrics for an `<svg>` using
 * `preserveAspectRatio="xMidYMid meet"` inside a container of `viewport` CSS px.
 */
export function getSvgMetrics(
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS
): SvgViewportMetrics {
  const safeW = Math.max(1, Number.isFinite(viewport.width) ? viewport.width : bounds.width);
  const safeH = Math.max(1, Number.isFinite(viewport.height) ? viewport.height : bounds.height);
  const kSvg = Math.min(safeW / bounds.width, safeH / bounds.height);
  const visW = safeW / kSvg;
  const visH = safeH / kSvg;
  const ox = bounds.width / 2;
  const oy = bounds.height / 2;

  return {
    kSvg,
    visW,
    visH,
    visMinX: (bounds.width - visW) / 2,
    visMaxX: (bounds.width + visW) / 2,
    visMinY: (bounds.height - visH) / 2,
    visMaxY: (bounds.height + visH) / 2,
    ox,
    oy,
  };
}

/**
 * Converts a CSS pixel pointer delta `(dxCss, dyCss)` into an SVG user-space
 * translation delta `(dx, dy)` suitable for `translate(tx, ty) scale(scale)`.
 *
 * Because `translate(tx, ty)` precedes `scale(scale)` in the CSS transform chain,
 * `dx = dxCss / kSvg` keeps pointer dragging 1:1 pixel-locked at every zoom level.
 */
export function clientDeltaToSvgDelta(
  dxCss: number,
  dyCss: number,
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS
): { dx: number; dy: number } {
  const { kSvg } = getSvgMetrics(viewport, bounds);
  const safeDx = Number.isFinite(dxCss) ? dxCss : 0;
  const safeDy = Number.isFinite(dyCss) ? dyCss : 0;
  return {
    dx: safeDx / kSvg,
    dy: safeDy / kSvg,
  };
}

/**
 * Maps a client pointer position `(clientX, clientY)` into SVG user-space
 * coordinates `(x, y)` inside the `viewBox`.
 *
 * IMPORTANT: `svgRect` MUST be the **untransformed** viewport container bounding rect
 * (e.g., `svgElement.getBoundingClientRect()` when the CSS `transform: translate(...) scale(...)`
 * is applied to an inner `<g>` element, or the untransformed outer wrapper's
 * `getBoundingClientRect()` if a CSS transform were applied directly to `<svg>`).
 * Passing a CSS-transformed element's `getBoundingClientRect()` will shift `left`/`top`
 * and distort `xMidYMid meet` coordinate inversion.
 */
export function clientPointToSvgPoint(
  clientX: number,
  clientY: number,
  svgRect: SvgClientRect,
  viewport?: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS
): { x: number; y: number } {
  const resolvedViewport: VietnamMapViewport = viewport ?? {
    width:
      typeof svgRect.width === "number" && Number.isFinite(svgRect.width) && svgRect.width > 0
        ? svgRect.width
        : bounds.width,
    height:
      typeof svgRect.height === "number" && Number.isFinite(svgRect.height) && svgRect.height > 0
        ? svgRect.height
        : bounds.height,
  };
  const { kSvg, visMinX, visMinY } = getSvgMetrics(resolvedViewport, bounds);
  const safeX = Number.isFinite(clientX) ? clientX : svgRect.left;
  const safeY = Number.isFinite(clientY) ? clientY : svgRect.top;

  return {
    x: visMinX + (safeX - svgRect.left) / kSvg,
    y: visMinY + (safeY - svgRect.top) / kSvg,
  };
}

/**
 * Computes dynamic 4-directional pan bounds `(minTx, maxTx, minTy, maxTy)`
 * given `scale`, `viewport`, `bounds`, and `contentBox`.
 *
 * Unlocks smooth 4-way panning even at `scale === 1` while guaranteeing the
 * Vietnam mainland & Hoang Sa / Truong Sa content box never slips out of the
 * HUD-safe visible frame.
 */
export function getPanBounds(
  scale: number,
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS,
  contentBox: ContentBox = VIETNAM_CONTENT_BBOX
): PanBounds {
  const s = clampScale(scale);
  const { visMinX, visMaxX, visMinY, visMaxY, ox, oy } = getSvgMetrics(viewport, bounds);
  const pad = getHudSafePadding(s);

  const b1x = visMinX + pad.left - ox - (contentBox.minX - ox) * s;
  const b2x = visMaxX - pad.right - ox - (contentBox.maxX - ox) * s;
  const b1y = visMinY + pad.top - oy - (contentBox.minY - oy) * s;
  const b2y = visMaxY - pad.bottom - oy - (contentBox.maxY - oy) * s;

  return {
    minTx: Math.min(b1x, b2x),
    maxTx: Math.max(b1x, b2x),
    minTy: Math.min(b1y, b2y),
    maxTy: Math.max(b1y, b2y),
  };
}

/**
 * Clamps `(tx, ty)` and `scale` against dynamic 4-directional viewport bounds.
 */
export function clampVietnamMapPan(
  tx: number,
  ty: number,
  scale: number,
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS,
  contentBox: ContentBox = VIETNAM_CONTENT_BBOX
): VietnamMapZoomState {
  const s = clampScale(scale);
  const panBounds = getPanBounds(s, viewport, bounds, contentBox);
  const safeTx = Number.isFinite(tx) ? tx : 0;
  const safeTy = Number.isFinite(ty) ? ty : 0;

  return {
    scale: s,
    tx: clampValue(safeTx, panBounds.minTx, panBounds.maxTx),
    ty: clampValue(safeTy, panBounds.minTy, panBounds.maxTy),
  };
}

/**
 * Zooms from `prev` to `nextScale` while anchoring `focusSvgPoint` in place
 * (until clamped by viewport/HUD edge constraints).
 *
 * When zooming back down to `scale === 1`, translation is continuously re-clamped
 * rather than snapped to `(0, 0)` so zoom-out remains smooth and predictable.
 */
export function zoomAroundSvgPoint(
  prev: VietnamMapZoomState,
  nextScale: number,
  focusSvgPoint: { x: number; y: number },
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS,
  contentBox: ContentBox = VIETNAM_CONTENT_BBOX
): VietnamMapZoomState {
  const s0 = clampScale(prev.scale);
  const s1 = clampScale(nextScale);
  const { ox, oy } = getSvgMetrics(viewport, bounds);
  const prevTx = Number.isFinite(prev.tx) ? prev.tx : 0;
  const prevTy = Number.isFinite(prev.ty) ? prev.ty : 0;
  const fx = Number.isFinite(focusSvgPoint.x) ? focusSvgPoint.x : ox;
  const fy = Number.isFinite(focusSvgPoint.y) ? focusSvgPoint.y : oy;

  const ratio = s1 / s0;
  const txRaw = fx - ox - (fx - ox - prevTx) * ratio;
  const tyRaw = fy - oy - (fy - oy - prevTy) * ratio;

  return clampVietnamMapPan(txRaw, tyRaw, s1, viewport, bounds, contentBox);
}

/**
 * Computes the clamped zoom/pan state for a named regional preset, centering
 * its geographic focus coordinate inside the HUD-safe viewport area.
 */
export function computeRegionPresetView(
  preset: VietnamRegionPresetKey,
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS,
  contentBox: ContentBox = VIETNAM_CONTENT_BBOX
): VietnamMapZoomState {
  if (preset === "all") {
    return clampVietnamMapPan(0, 0, MIN_MAP_ZOOM, viewport, bounds, contentBox);
  }

  const spec = REGION_PRESET_SPECS[preset];
  const s = clampScale(spec.scale);
  const { ox, oy } = getSvgMetrics(viewport, bounds);
  const pad = getHudSafePadding(s);
  const safeCenterX = ox + (pad.left - pad.right) / 2;
  const safeCenterY = oy + (pad.top - pad.bottom) / 2;
  const focus = projectGeoToSvg(spec.lon, spec.lat, bounds);

  const txRaw = safeCenterX - ox - (focus.x - ox) * s;
  const tyRaw = safeCenterY - oy - (focus.y - oy) * s;

  return clampVietnamMapPan(txRaw, tyRaw, s, viewport, bounds, contentBox);
}

const PRESET_KEYS: VietnamRegionPresetKey[] = ["all", "south", "central", "north", "islands"];

/**
 * Matches the current zoom/pan state against dynamic region presets on all three
 * components (`scale`, `tx`, `ty`), returning `null` if the user has panned away.
 */
export function matchActiveRegionPreset(
  zoom: VietnamMapZoomState,
  viewport: VietnamMapViewport,
  bounds: VietnamMapBounds = DEFAULT_VIETNAM_MAP_BOUNDS,
  contentBox: ContentBox = VIETNAM_CONTENT_BBOX
): VietnamRegionPresetKey | null {
  for (const key of PRESET_KEYS) {
    const target = computeRegionPresetView(key, viewport, bounds, contentBox);
    if (
      Math.abs(zoom.scale - target.scale) < 0.08 &&
      Math.abs(zoom.tx - target.tx) < 12 &&
      Math.abs(zoom.ty - target.ty) < 12
    ) {
      return key;
    }
  }
  return null;
}
