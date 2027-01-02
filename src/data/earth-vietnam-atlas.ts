// Location-bound Atlas data for the 3D Earth Globe -> Detailed Vietnam Map.
// Every milestone, project, company, university, hometown, and international certification
// from Lý Văn Mỹ's official CV is bound to its real geographic coordinate (lat, lng).
// Adding any new project with a provinceId + (lat, lng) automatically renders it on both maps.

export type AtlasScope = "vietnam" | "global";
export type AtlasCategory =
  | "hometown"
  | "hub"
  | "production"
  | "fintech"
  | "personal"
  | "credential";

export interface AtlasEntryItem {
  id: string;
  category: AtlasCategory;
  title: { vi: string; en: string };
  period?: { vi: string; en: string };
  role?: { vi: string; en: string };
  summary: { vi: string; en: string };
  jumpTarget?: {
    sectionId: "projects" | "experience" | "certificates";
    studyId?: string;
    label: { vi: string; en: string };
  };
  url?: string;
  urlLabel?: { vi: string; en: string };
}

export interface AtlasStation {
  id: string;
  code: string;
  scope: AtlasScope;
  /** Matches `id` in `VIETNAM_PROVINCES` when `scope === "vietnam"` */
  provinceId?: string;
  name: { vi: string; en: string };
  subtitle: { vi: string; en: string };
  lat: number;
  lng: number;
  /** Primary category used for badge tint and quick filtering */
  primaryCategory: AtlasCategory;
  /** Coastal stations display live lunar ocean tide telemetry from `src/lib/lunar.ts` */
  coastalTide?: boolean;
  /** Optional anchor that this station connects to via an orbital arc (defaults to VN-HCM) */
  connectToId?: string;
  items: AtlasEntryItem[];
}

export interface NamedIsland {
  name: { vi: string; en: string };
  lon: number;
  lat: number;
  major?: boolean;
}

export interface SovereigntyArchipelago {
  id: "hoang-sa" | "truong-sa";
  name: { vi: string; en: string };
  adminRegion: { vi: string; en: string };
  /** Mainland administrative province coordinate for subtle sovereignty connector */
  mainlandAnchor: { lon: number; lat: number };
  lat: number;
  lng: number;
  /** Ellipse envelope around all islets in Vietnam SVG space */
  envelope: { rx: number; ry: number; rotateDeg: number; labelPosition: "bottom" | "top" };
  /** Named islands & islets (lon, lat) */
  islets: NamedIsland[];
}

export interface OffshoreIsland {
  id: string;
  name: { vi: string; en: string };
  province: { vi: string; en: string };
  lon: number;
  lat: number;
  labelDx: number;
  labelDy: number;
  anchor: "start" | "end";
}

/**
 * Sovereign Vietnamese archipelagos rendered prominently on both the 3D Earth Globe
 * and the expanded Vietnam Vector Map with named principal islands.
 */
export const VIETNAM_ARCHIPELAGOS: SovereigntyArchipelago[] = [
  {
    id: "hoang-sa",
    name: { vi: "Quần đảo Hoàng Sa", en: "Hoang Sa Archipelago" },
    adminRegion: { vi: "TP. Đà Nẵng · Việt Nam", en: "Da Nang City · Vietnam" },
    mainlandAnchor: { lon: 108.21, lat: 16.05 },
    lat: 16.46,
    lng: 111.98,
    envelope: { rx: 48, ry: 38, rotateDeg: -10, labelPosition: "bottom" },
    islets: [
      { name: { vi: "Đảo Phú Lâm", en: "Phu Lam Island" }, lon: 112.34, lat: 16.84, major: true },
      { name: { vi: "Đảo Hoàng Sa", en: "Hoang Sa Island" }, lon: 111.61, lat: 16.53, major: true },
      { name: { vi: "Đảo Linh Côn", en: "Linh Con Island" }, lon: 112.73, lat: 16.67, major: true },
      { name: { vi: "Đảo Tri Tôn", en: "Tri Ton Island" }, lon: 111.2, lat: 15.78, major: true },
      { name: { vi: "Đảo Cây", en: "Cay Island" }, lon: 112.27, lat: 16.98 },
      { name: { vi: "Đảo Hữu Nhật", en: "Huu Nhat Island" }, lon: 111.58, lat: 16.5 },
      { name: { vi: "Đảo Quang Hòa", en: "Quang Hoa Island" }, lon: 111.71, lat: 16.45 },
      { name: { vi: "Đảo Duy Mộng", en: "Duy Mong Island" }, lon: 111.74, lat: 16.46 },
      { name: { vi: "Đảo Quang Ảnh", en: "Quang Anh Island" }, lon: 111.51, lat: 16.45 },
    ],
  },
  {
    id: "truong-sa",
    name: { vi: "Quần đảo Trường Sa", en: "Truong Sa Archipelago" },
    adminRegion: { vi: "Tỉnh Khánh Hòa · Việt Nam", en: "Khanh Hoa Province · Vietnam" },
    mainlandAnchor: { lon: 109.19, lat: 12.24 },
    lat: 9.65,
    lng: 113.45,
    envelope: { rx: 76, ry: 88, rotateDeg: 22, labelPosition: "top" },
    islets: [
      { name: { vi: "Đảo Trường Sa Lớn", en: "Truong Sa Lon Island" }, lon: 111.92, lat: 8.64, major: true },
      { name: { vi: "Đảo Song Tử Tây", en: "Song Tu Tay Island" }, lon: 114.33, lat: 11.43, major: true },
      { name: { vi: "Đảo Nam Yết", en: "Nam Yet Island" }, lon: 114.36, lat: 10.18, major: true },
      { name: { vi: "Đảo Sinh Tồn", en: "Sinh Ton Island" }, lon: 114.33, lat: 9.88, major: true },
      { name: { vi: "Đảo Sơn Ca", en: "Son Ca Island" }, lon: 114.48, lat: 10.38 },
      { name: { vi: "Đảo Phan Vinh", en: "Phan Vinh Island" }, lon: 113.7, lat: 8.97, major: true },
      { name: { vi: "Đảo An Bang", en: "An Bang Island" }, lon: 112.9, lat: 7.89 },
      { name: { vi: "Đảo Trường Sa Đông", en: "Truong Sa Dong Island" }, lon: 112.35, lat: 8.93 },
      { name: { vi: "Đảo Tiên Nữ", en: "Tien Nu Island" }, lon: 114.66, lat: 8.85 },
      { name: { vi: "Đảo Thuyền Chài", en: "Thuyen Chai Reef" }, lon: 113.3, lat: 8.17 },
    ],
  },
];

/**
 * Major offshore islands along Vietnam's coastline rendered clearly on the Vietnam Atlas.
 */
export const VIETNAM_MAJOR_ISLANDS: OffshoreIsland[] = [
  {
    id: "isl-bach-long-vi",
    name: { vi: "Đảo Bạch Long Vĩ", en: "Bach Long Vi Island" },
    province: { vi: "TP. Hải Phòng", en: "Hai Phong" },
    lon: 107.73,
    lat: 20.13,
    labelDx: 9,
    labelDy: 3,
    anchor: "start",
  },
  {
    id: "isl-con-co",
    name: { vi: "Đảo Cồn Cỏ", en: "Con Co Island" },
    province: { vi: "Quảng Trị", en: "Quang Tri" },
    lon: 107.34,
    lat: 17.16,
    labelDx: 9,
    labelDy: -3,
    anchor: "start",
  },
  {
    id: "isl-ly-son",
    name: { vi: "Đảo Lý Sơn", en: "Ly Son Island" },
    province: { vi: "Quảng Ngãi", en: "Quang Ngai" },
    lon: 109.12,
    lat: 15.38,
    labelDx: 9,
    labelDy: 3,
    anchor: "start",
  },
  {
    id: "isl-phu-quy",
    name: { vi: "Đảo Phú Quý", en: "Phu Quy Island" },
    province: { vi: "Bình Thuận", en: "Binh Thuan" },
    lon: 108.95,
    lat: 10.52,
    labelDx: 9,
    labelDy: 3,
    anchor: "start",
  },
  {
    id: "isl-con-dao",
    name: { vi: "Côn Đảo", en: "Con Dao Islands" },
    province: { vi: "Bà Rịa - Vũng Tàu", en: "Ba Ria - Vung Tau" },
    lon: 106.61,
    lat: 8.69,
    labelDx: 10,
    labelDy: 3,
    anchor: "start",
  },
  {
    id: "isl-phu-quoc",
    name: { vi: "Đảo Phú Quốc", en: "Phu Quoc Island" },
    province: { vi: "Kiên Giang", en: "Kien Giang" },
    lon: 103.98,
    lat: 10.22,
    labelDx: -10,
    labelDy: 4,
    anchor: "end",
  },
  {
    id: "isl-tho-chu",
    name: { vi: "Thổ Chu", en: "Tho Chu Islands" },
    province: { vi: "Kiên Giang", en: "Kien Giang" },
    lon: 103.47,
    lat: 9.29,
    labelDx: -9,
    labelDy: 4,
    anchor: "end",
  },
];

/**
 * Complete location-bound dataset across Vietnam (6 stations) & Global certification anchors (4 stations).
 */
export const ATLAS_STATIONS: AtlasStation[] = [
  // =========================================================================
  // VIETNAM STATIONS (6 PROVINCES — 100% CV + HOMETOWN COVERAGE)
  // =========================================================================
  {
    id: "vn-dong-thap",
    code: "VN-DTH",
    scope: "vietnam",
    provinceId: "dongthap",
    name: { vi: "Sa Đéc · Đồng Tháp", en: "Sa Dec · Dong Thap" },
    subtitle: { vi: "Quê hương · Điểm khởi nguồn", en: "Hometown · Origin Beacon" },
    lat: 10.2908,
    lng: 105.7564,
    primaryCategory: "hometown",
    connectToId: "vn-hcm",
    items: [
      {
        id: "origin-sadec",
        category: "hometown",
        title: { vi: "Quê hương — TP. Sa Đéc, Đồng Tháp", en: "Hometown — Sa Dec, Dong Thap" },
        period: { vi: "24/06/2003", en: "24/06/2003" },
        role: { vi: "Điểm xuất phát · Miền Tây Nam Bộ", en: "Origin · Mekong Delta" },
        summary: {
          vi: "Lớn lên tại Sa Đéc, Đồng Tháp trước khi lên TP. Hồ Chí Minh theo học Kỹ thuật Phần mềm tại Đại học FPT và phát triển sự nghiệp Kỹ sư Full-Stack.",
          en: "Born and raised in Sa Dec, Dong Thap before relocating to Ho Chi Minh City to study Software Engineering at FPT University and pursue Full-Stack engineering.",
        },
      },
    ],
  },
  {
    id: "vn-hcm",
    code: "VN-HCM",
    scope: "vietnam",
    provinceId: "hochiminhcityhochiminh",
    name: { vi: "TP. Hồ Chí Minh", en: "Ho Chi Minh City" },
    subtitle: { vi: "Trạm Điều Hành Chính · Học vấn & Công việc", en: "Primary Hub · Base & Career" },
    lat: 10.8231,
    lng: 106.6297,
    primaryCategory: "hub",
    items: [
      {
        id: "hcm-ceh",
        category: "hub",
        title: { vi: "CEH Technology Platform JSC", en: "CEH Technology Platform JSC" },
        period: { vi: "02/2025 – Hiện tại", en: "02/2025 – Present" },
        role: { vi: "Full-Stack Developer → Software Engineer", en: "Full-Stack Developer → Software Engineer" },
        summary: {
          vi: "Trụ sở làm việc chính tại TP. Hồ Chí Minh — trực tiếp thiết kế & vận hành các hệ thống doanh nghiệp triển khai toàn quốc.",
          en: "Primary engineering base in Ho Chi Minh City—architecting and operating nationwide enterprise systems.",
        },
        jumpTarget: {
          sectionId: "experience",
          label: { vi: "Xem lộ trình tại Kinh nghiệm", en: "View Career Timeline" },
        },
        url: "https://cehsoft.com/",
        urlLabel: { vi: "Trang công ty", en: "Company Website" },
      },
      {
        id: "hcm-fpt",
        category: "hub",
        title: { vi: "Đại học FPT · TP. Hồ Chí Minh", en: "FPT University · Ho Chi Minh City" },
        period: { vi: "11/2021 – 05/2026", en: "11/2021 – 05/2026" },
        role: { vi: "Cử nhân Kỹ thuật Phần mềm", en: "Bachelor of Software Engineering" },
        summary: {
          vi: "Nền tảng học thuật chính quy cùng các đồ án thực tế (Bike Trade Platform & PRM Electric Vehicle).",
          en: "Formal Software Engineering degree and backend capstone systems (Bike Trade Platform & PRM Electric Vehicle).",
        },
      },
      {
        id: "hcm-labs",
        category: "personal",
        title: { vi: "Phòng Lab R&D Cá nhân", en: "Personal R&D Labs" },
        period: { vi: "2025 – 2026", en: "2025 – 2026" },
        role: { vi: "Domious Investor VN · Global OSINT Core", en: "Domious Investor VN · Global OSINT Core" },
        summary: {
          vi: "Nghiên cứu và tự triển khai 2 nền tảng thời gian thực về định lượng tài chính & tổng hợp tin tức OSINT Việt Nam.",
          en: "Independent R&D lab behind two real-time Python/FastAPI platforms for Vietnam equities and OSINT feeds.",
        },
        jumpTarget: {
          sectionId: "projects",
          studyId: "domious-investor",
          label: { vi: "Xem kiến trúc M-04 & M-05", en: "Inspect M-04 & M-05" },
        },
      },
    ],
  },
  {
    id: "vn-quang-ngai",
    code: "VN-QNG",
    scope: "vietnam",
    provinceId: "quangngai",
    name: { vi: "Quảng Ngãi · Dung Quất", en: "Quang Ngai · Dung Quat" },
    subtitle: { vi: "Cảng Quốc tế Gemadept Dung Quất", en: "Gemadept Dung Quat International Port" },
    lat: 15.4021,
    lng: 108.7712,
    primaryCategory: "production",
    coastalTide: true,
    connectToId: "vn-hcm",
    items: [
      {
        id: "qng-gtos",
        category: "production",
        title: {
          vi: "GTOS · Cảng Quốc tế Gemadept Dung Quất",
          en: "GTOS · Gemadept Dung Quat International Port",
        },
        period: { vi: "05/2026 – Hiện tại", en: "05/2026 – Present" },
        role: { vi: "Hệ thống vận hành trực tiếp tại Quảng Ngãi", en: "Live deployment in Quang Ngai" },
        summary: {
          vi: "Triển khai thực tế tại khu kinh tế Dung Quất, kết nối trực tiếp trạm cân điện tử, camera cổng và điều độ cầu bến ngoài hiện trường.",
          en: "Live port deployment at Dung Quat Economic Zone connecting on-site weighbridges, gate cameras, and berth scheduling.",
        },
        jumpTarget: {
          sectionId: "projects",
          studyId: "gtos-dungquat",
          label: { vi: "Xem kiến trúc M-01", en: "View M-01 Architecture" },
        },
        url: "https://gtos-dungquat.cehcloud.net/",
        urlLabel: { vi: "Đường dẫn sản phẩm", en: "Product Link" },
      },
    ],
  },
  {
    id: "vn-quang-tri",
    code: "VN-QTR",
    scope: "vietnam",
    provinceId: "quangtri",
    name: { vi: "Quảng Trị · Mỹ Thủy", en: "Quang Tri · My Thuy" },
    subtitle: { vi: "Cảng Quốc tế Mỹ Thủy (MTIP)", en: "My Thuy International Port (MTIP)" },
    lat: 16.7745,
    lng: 107.2842,
    primaryCategory: "production",
    coastalTide: true,
    connectToId: "vn-hcm",
    items: [
      {
        id: "qtr-mtip",
        category: "production",
        title: {
          vi: "GTOS · Cảng Quốc tế Mỹ Thủy (MTIP)",
          en: "GTOS · My Thuy International Port (MTIP)",
        },
        period: { vi: "05/2026 – Hiện tại", en: "05/2026 – Present" },
        role: { vi: "Hệ thống điều độ & tài chính tại Quảng Trị", en: "Live operations & billing in Quang Tri" },
        summary: {
          vi: "Vận hành tại cảng biển nước sâu Mỹ Thủy — quản lý điều độ tàu cập cầu bến 2D và toàn bộ chu trình tính cước, hóa đơn điện tử.",
          en: "Deployed for My Thuy deep-water port—managing 2D vessel berthing, multi-tier billing, and production e-Invoices.",
        },
        jumpTarget: {
          sectionId: "projects",
          studyId: "gtos-mtip",
          label: { vi: "Xem kiến trúc M-02", en: "View M-02 Architecture" },
        },
        url: "https://gtos-mtip.hethongdulieu.com",
        urlLabel: { vi: "Đường dẫn sản phẩm", en: "Product Link" },
      },
    ],
  },
  {
    id: "vn-hai-phong",
    code: "VN-HPG",
    scope: "vietnam",
    provinceId: "haiphongcityhaiphong",
    name: { vi: "Hải Phòng", en: "Hai Phong" },
    subtitle: { vi: "Cảng Hải Phòng · Tự động hóa OCR", en: "Hai Phong Port · Gate OCR" },
    lat: 20.8648,
    lng: 106.6838,
    primaryCategory: "production",
    coastalTide: true,
    connectToId: "vn-hcm",
    items: [
      {
        id: "hpg-smartgate",
        category: "production",
        title: {
          vi: "SmartGate · Tự động hóa Cảng Hải Phòng",
          en: "SmartGate · Hai Phong Seaport Automation",
        },
        period: { vi: "02/2025 – 05/2025", en: "02/2025 – 05/2025" },
        role: { vi: "Cửa ngõ hàng hải miền Bắc", en: "Northern Maritime Gateway" },
        summary: {
          vi: "Bảo trì luồng tự động hóa nhận diện container ra/vào cổng bằng camera OCR tại cụm Cảng Hải Phòng.",
          en: "Maintained OCR camera container gate-in/gate-out automation pipelines at Hai Phong Port.",
        },
        jumpTarget: {
          sectionId: "projects",
          studyId: "smartgate-bidv",
          label: { vi: "Xem chi tiết M-03", en: "View M-03 Details" },
        },
      },
    ],
  },
  {
    id: "vn-ha-noi",
    code: "VN-HAN",
    scope: "vietnam",
    provinceId: "hanoicityhanoi",
    name: { vi: "Hà Nội", en: "Hanoi" },
    subtitle: { vi: "FinTech BIDV & Hạ tầng BKAV e-Invoice", en: "BIDV FinTech & BKAV e-Invoice" },
    lat: 21.0285,
    lng: 105.8542,
    primaryCategory: "fintech",
    connectToId: "vn-hcm",
    items: [
      {
        id: "han-bidv",
        category: "fintech",
        title: {
          vi: "Tích hợp Giao diện Ngân hàng BIDV",
          en: "BIDV Banking Interface Integration",
        },
        period: { vi: "02/2025 – 05/2025", en: "02/2025 – 05/2025" },
        role: { vi: "Hội sở Ngân hàng · Chuẩn WCAG", en: "Banking HQ · WCAG FinTech UI" },
        summary: {
          vi: "Phát triển giao diện Dashboard tài chính chuẩn tiếp cận WCAG kết nối hệ thống ngân hàng BIDV.",
          en: "Built accessible WCAG banking dashboard interfaces integrated with BIDV systems (Hanoi HQ).",
        },
        jumpTarget: {
          sectionId: "projects",
          studyId: "smartgate-bidv",
          label: { vi: "Xem chi tiết M-03", en: "View M-03 Details" },
        },
      },
      {
        id: "han-bkav",
        category: "fintech",
        title: {
          vi: "Hạ tầng BKAV e-Invoice & Nguồn tin Quốc gia",
          en: "BKAV e-Invoice & National RSS Gateways",
        },
        period: { vi: "2025 – 2026", en: "2025 – 2026" },
        role: { vi: "Cổng dịch vụ Trung ương · UTC+7", en: "National Production Gateways · UTC+7" },
        summary: {
          vi: "Tích hợp cổng Hóa đơn điện tử BKAV trên Production và nguồn tin RSS trung ương cho hệ thống OSINT.",
          en: "Connected production BKAV e-Invoice gateway and national RSS news streams for OSINT aggregation.",
        },
        jumpTarget: {
          sectionId: "experience",
          label: { vi: "Xem chi tiết tại Kinh nghiệm", en: "View in Experience" },
        },
      },
    ],
  },

  // =========================================================================
  // GLOBAL CERTIFICATION ANCHORS ON 3D EARTH GLOBE (4 US HUBS · 5 CREDENTIALS)
  // =========================================================================
  {
    id: "us-michigan",
    code: "US-MI",
    scope: "global",
    name: { vi: "Ann Arbor · Michigan, Hoa Kỳ", en: "Ann Arbor · Michigan, USA" },
    subtitle: { vi: "University of Michigan · 2 Chứng chỉ", en: "University of Michigan · 2 Credentials" },
    lat: 42.2808,
    lng: -83.743,
    primaryCategory: "credential",
    connectToId: "vn-hcm",
    items: [
      {
        id: "cert-uiux-01",
        category: "credential",
        title: {
          vi: "User Experience Research and Design",
          en: "User Experience Research and Design",
        },
        period: { vi: "09/2025", en: "09/2025" },
        role: { vi: "University of Michigan", en: "University of Michigan" },
        summary: {
          vi: "Chuyên sâu về nghiên cứu người dùng và thiết kế trải nghiệm sản phẩm (UX).",
          en: "Specialization in user experience research, prototyping, and interaction design.",
        },
        url: "https://coursera.org/share/091b8452edc5ec24989578f64405b45a",
        urlLabel: { vi: "Xác thực Coursera", en: "Verify Credential" },
      },
      {
        id: "cert-frontend-01",
        category: "credential",
        title: {
          vi: "Web Design for Everybody: Basics of Web Development",
          en: "Web Design for Everybody: Basics of Web Development",
        },
        period: { vi: "09/2023", en: "09/2023" },
        role: { vi: "University of Michigan", en: "University of Michigan" },
        summary: {
          vi: "Nền tảng chuẩn mực về phát triển web responsive và lập trình giao diện.",
          en: "Foundational web standards, responsive styling, and frontend engineering.",
        },
        url: "https://coursera.org/share/cd5e8e33abcb924bae665f4b49d3d079",
        urlLabel: { vi: "Xác thực Coursera", en: "Verify Credential" },
      },
    ],
  },
  {
    id: "us-irvine",
    code: "US-CA",
    scope: "global",
    name: { vi: "Irvine · California, Hoa Kỳ", en: "Irvine · California, USA" },
    subtitle: { vi: "University of California, Irvine", en: "University of California, Irvine" },
    lat: 33.6405,
    lng: -117.8443,
    primaryCategory: "credential",
    connectToId: "vn-hcm",
    items: [
      {
        id: "cert-backend-02",
        category: "credential",
        title: {
          vi: "Project Management Principles and Practices",
          en: "Project Management Principles and Practices",
        },
        period: { vi: "06/2025", en: "06/2025" },
        role: { vi: "University of California, Irvine", en: "University of California, Irvine" },
        summary: {
          vi: "Nguyên tắc và thực hành quản lý tiến độ, phạm vi và rủi ro dự án phần mềm.",
          en: "Principles and practices of software project scheduling, budgeting, and risk control.",
        },
        url: "https://coursera.org/share/a77d0e4a8b25681be7b4eb87acd81639",
        urlLabel: { vi: "Xác thực Coursera", en: "Verify Credential" },
      },
    ],
  },
  {
    id: "us-redmond",
    code: "US-WA",
    scope: "global",
    name: { vi: "Redmond · Washington, Hoa Kỳ", en: "Redmond · Washington, USA" },
    subtitle: { vi: "Microsoft", en: "Microsoft" },
    lat: 47.6423,
    lng: -122.1369,
    primaryCategory: "credential",
    connectToId: "vn-hcm",
    items: [
      {
        id: "cert-uiux-02",
        category: "credential",
        title: {
          vi: "Fundamentals of UI/UX Design",
          en: "Fundamentals of UI/UX Design",
        },
        period: { vi: "03/2025", en: "03/2025" },
        role: { vi: "Microsoft", en: "Microsoft" },
        summary: {
          vi: "Kiến thức cốt lõi về hệ thống thiết kế giao diện (UI) và trải nghiệm người dùng (UX).",
          en: "Core UI/UX design systems, accessibility, and interactive interface fundamentals.",
        },
        url: "https://coursera.org/share/657251ea37fe13868b2f195113ce210f",
        urlLabel: { vi: "Xác thực Coursera", en: "Verify Credential" },
      },
    ],
  },
  {
    id: "us-minnesota",
    code: "US-MN",
    scope: "global",
    name: { vi: "Minneapolis · Minnesota, Hoa Kỳ", en: "Minneapolis · Minnesota, USA" },
    subtitle: { vi: "University of Minnesota", en: "University of Minnesota" },
    lat: 44.974,
    lng: -93.2277,
    primaryCategory: "credential",
    connectToId: "vn-hcm",
    items: [
      {
        id: "cert-backend-01",
        category: "credential",
        title: {
          vi: "Software Development Lifecycle",
          en: "Software Development Lifecycle",
        },
        period: { vi: "01/2024", en: "01/2024" },
        role: { vi: "University of Minnesota", en: "University of Minnesota" },
        summary: {
          vi: "Vòng đời phát triển phần mềm (SDLC), quy trình Agile/Lean và kiểm soát chất lượng.",
          en: "Software development lifecycle methodologies, Agile/Lean practices, and QA engineering.",
        },
        url: "https://coursera.org/share/2fce878f3ef4e53b1b667da122440eb8",
        urlLabel: { vi: "Xác thực Coursera", en: "Verify Credential" },
      },
    ],
  },
];

export const VIETNAM_STATIONS = ATLAS_STATIONS.filter((s) => s.scope === "vietnam");
export const GLOBAL_STATIONS = ATLAS_STATIONS.filter((s) => s.scope === "global");

export function getStationByProvinceId(provinceId: string): AtlasStation | undefined {
  return VIETNAM_STATIONS.find((s) => s.provinceId === provinceId);
}

/**
 * Converts geographic (lat, lng) in degrees to 3D Cartesian coordinates matching
 * Three.js `SphereGeometry` equirectangular UV mapping (u = (lng + 180) / 360, v = (lat + 90) / 180).
 */
export function latLngToSphereVector(
  latDeg: number,
  lngDeg: number,
  radius: number
): { x: number; y: number; z: number } {
  const phi = ((lngDeg + 180) * Math.PI) / 180;
  const theta = ((90 - latDeg) * Math.PI) / 180;
  return {
    x: -radius * Math.cos(phi) * Math.sin(theta),
    y: radius * Math.cos(theta),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * Computes the globe Y/X Euler rotation angles that face a target (lat, lng) directly toward +Z camera.
 */
export function getGlobeFocusRotation(latDeg: number, lngDeg: number): {
  rotX: number;
  rotY: number;
} {
  const v = latLngToSphereVector(latDeg, lngDeg, 1);
  const rotY = -Math.atan2(v.x, v.z);
  const rotX = ((latDeg * Math.PI) / 180) * 0.72;
  return { rotX, rotY };
}

/**
 * Formats a latitude/longitude pair into observatory degree notation (e.g., "10.29°N · 105.76°E").
 */
export function formatGeoCoords(lat: number, lng: number): string {
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
  const lngStr = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? "E" : "W"}`;
  return `${latStr} · ${lngStr}`;
}
