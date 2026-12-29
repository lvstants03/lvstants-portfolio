export type HeroLunarPhaseId = "new" | "crescent" | "quarter" | "gibbous" | "full" | "today";

export interface LunarPhasePreset {
  id: Exclude<HeroLunarPhaseId, "today">;
  index: string;
  angleDeg: number; // 0 = New Moon, 90 = First Quarter, 180 = Full Moon
  illuminationPct: number;
  name: { vi: string; en: string };
  shortName: { vi: string; en: string };
  astroCode: string;
}

export const HERO_LUNAR_PHASES: LunarPhasePreset[] = [
  {
    id: "new",
    index: "01",
    angleDeg: 0,
    illuminationPct: 0,
    name: { vi: "Trăng Mới (Sóc)", en: "New Moon" },
    shortName: { vi: "Sóc", en: "New" },
    astroCode: "000° · ECLIPSE",
  },
  {
    id: "crescent",
    index: "02",
    angleDeg: 52,
    illuminationPct: 20,
    name: { vi: "Trăng Lưỡi Liềm", en: "Waxing Crescent" },
    shortName: { vi: "Lưỡi liềm", en: "Crescent" },
    astroCode: "052° · WAXING",
  },
  {
    id: "quarter",
    index: "03",
    angleDeg: 90,
    illuminationPct: 50,
    name: { vi: "Bán Nguyệt Đầu Tháng", en: "First Quarter" },
    shortName: { vi: "Bán nguyệt", en: "Quarter" },
    astroCode: "090° · TERMINATOR",
  },
  {
    id: "gibbous",
    index: "04",
    angleDeg: 132,
    illuminationPct: 83,
    name: { vi: "Trăng Khuyết Đầu Tháng", en: "Waxing Gibbous" },
    shortName: { vi: "Trăng khuyết", en: "Gibbous" },
    astroCode: "132° · WAXING",
  },
  {
    id: "full",
    index: "05",
    angleDeg: 180,
    illuminationPct: 100,
    name: { vi: "Trăng Tròn (Vọng)", en: "Full Moon" },
    shortName: { vi: "Trăng tròn", en: "Full" },
    astroCode: "180° · FULL ORBIT",
  },
];

export type LunarTideType = "spring" | "moderate" | "neap";

export interface LunarTideInfo {
  type: LunarTideType;
  /** 0 (minimum Neap Tide at 90°/270°) -> 1 (maximum Spring Tide at 0°/180°) */
  strength: number;
  /** Simulated Vietnam coastal tidal range in meters (1.1m Neap -> 2.6m Spring) */
  rangeMeters: number;
  label: { vi: string; en: string };
  berthStatus: { vi: string; en: string };
}

/**
 * Computes astronomical ocean tide state driven by the Moon-Sun-Earth phase angle.
 * Syzygy (0° New Moon & 180° Full Moon) => Spring Tide (maximum tidal range).
 * Quadrature (90° & 270° Quarter Moons) => Neap Tide (minimum tidal range).
 */
export function getLunarTideFromAngle(angleDeg: number): LunarTideInfo {
  const rad = (angleDeg * Math.PI) / 180;
  // Semi-diurnal spring-neap envelope: 1.0 at 0°/180°, 0.0 at 90°/270°
  const strength = Number(((1 + Math.cos(2 * rad)) / 2).toFixed(3));
  const rangeMeters = Number((1.1 + strength * 1.5).toFixed(1));

  if (strength >= 0.72) {
    return {
      type: "spring",
      strength,
      rangeMeters,
      label: { vi: "Triều cường", en: "Spring Tide" },
      berthStatus: { vi: "Tối ưu tàu trọng tải lớn", en: "Deep-Draft Berth Optimal" },
    };
  }
  if (strength <= 0.28) {
    return {
      type: "neap",
      strength,
      rangeMeters,
      label: { vi: "Triều kém", en: "Neap Tide" },
      berthStatus: { vi: "Mặt biển êm · ổn định", en: "Calm Low-Range Window" },
    };
  }
  return {
    type: "moderate",
    strength,
    rangeMeters,
    label: { vi: "Triều trung bình", en: "Moderate Tide" },
    berthStatus: { vi: "Điều độ cầu bến tiêu chuẩn", en: "Standard Berth Window" },
  };
}

export interface RealTimeLunarInfo {
  ageDays: number;
  cycleFraction: number; // 0..1
  angleDeg: number; // 0..360 (0=New, 90=First Quarter, 180=Full, 270=Last Quarter)
  illuminationPct: number; // 0..100
  shadowPct: number; // 100 - illuminationPct
  isWaxing: boolean;
  name: { vi: string; en: string };
  nearestPresetId: Exclude<HeroLunarPhaseId, "today">;
  tide: LunarTideInfo;
  dateLabelVi: string;
  dateLabelEn: string;
}

// Reference New Moon epoch: Jan 6, 2000 18:14:00 UTC (Jean Meeus)
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const SYNODIC_MONTH_DAYS = 29.530588853;
const MS_PER_DAY = 86_400_000;

/**
 * Computes real-time astronomical lunar phase & ocean tide for the given date (defaults to now).
 */
export function getRealTimeLunarPhase(date: Date = new Date()): RealTimeLunarInfo {
  const daysSinceRef = (date.getTime() - REF_NEW_MOON_MS) / MS_PER_DAY;
  const ageDays =
    ((daysSinceRef % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;
  const cycleFraction = ageDays / SYNODIC_MONTH_DAYS;
  const angleDeg = Math.round(cycleFraction * 360) % 360;
  const illuminationPct = Math.round(
    ((1 - Math.cos(cycleFraction * Math.PI * 2)) / 2) * 100
  );
  const shadowPct = 100 - illuminationPct;
  const isWaxing = cycleFraction < 0.5;
  const tide = getLunarTideFromAngle(angleDeg);

  let name: { vi: string; en: string };
  let nearestPresetId: Exclude<HeroLunarPhaseId, "today">;

  if (cycleFraction < 0.035 || cycleFraction >= 0.965) {
    name = { vi: "Trăng Mới (Sóc)", en: "New Moon" };
    nearestPresetId = "new";
  } else if (cycleFraction < 0.215) {
    name = { vi: "Trăng Lưỡi Liềm Đầu Tháng", en: "Waxing Crescent" };
    nearestPresetId = "crescent";
  } else if (cycleFraction < 0.285) {
    name = { vi: "Bán Nguyệt Đầu Tháng", en: "First Quarter" };
    nearestPresetId = "quarter";
  } else if (cycleFraction < 0.465) {
    name = { vi: "Trăng Khuyết Đầu Tháng", en: "Waxing Gibbous" };
    nearestPresetId = "gibbous";
  } else if (cycleFraction < 0.535) {
    name = { vi: "Trăng Tròn (Vọng)", en: "Full Moon" };
    nearestPresetId = "full";
  } else if (cycleFraction < 0.715) {
    name = { vi: "Trăng Khuyết Cuối Tháng", en: "Waning Gibbous" };
    nearestPresetId = "gibbous";
  } else if (cycleFraction < 0.785) {
    name = { vi: "Bán Nguyệt Cuối Tháng", en: "Last Quarter" };
    nearestPresetId = "quarter";
  } else {
    name = { vi: "Trăng Lưỡi Liềm Cuối Tháng", en: "Waning Crescent" };
    nearestPresetId = "crescent";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return {
    ageDays: Number(ageDays.toFixed(1)),
    cycleFraction,
    angleDeg,
    illuminationPct,
    shadowPct,
    isWaxing,
    name,
    nearestPresetId,
    tide,
    dateLabelVi: `${day}/${month}/${year}`,
    dateLabelEn: `${year}-${month}-${day}`,
  };
}
