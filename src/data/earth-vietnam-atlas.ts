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
  techStack?: string[];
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
          vi: "Trung tâm phát triển các hệ thống vận hành doanh nghiệp (ERP/Operations), kiến trúc Hybrid Next.js 15, bản đồ 2D thời gian thực, tích hợp IoT và tài chính ngân hàng.",
          en: "Engineering hub delivering enterprise operations systems (ERP/Operations), Hybrid Next.js 15 architectures, real-time 2D maps, hardware IoT, and banking interfaces.",
        },
        techStack: ["Next.js 15", "TypeScript", "Node.js", "PostgreSQL", "MSSQL", "Socket.IO"],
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
          vi: "Đào tạo chính quy Kỹ thuật Phần mềm; thực hiện các đồ án thực tế gồm Bike Trade Platform (NestJS/Prisma) và PRM-APP-Electric-Vehicle (.NET 9 / MongoDB).",
          en: "Formal Software Engineering degree; built production-grade capstone backends including Bike Trade Platform (NestJS/Prisma) and PRM-APP-Electric-Vehicle (.NET 9 / MongoDB).",
        },
        techStack: ["NestJS", "Prisma", ".NET 9.0", "MongoDB", "Docker"],
      },
      {
        id: "hcm-domious",
        category: "personal",
        title: { vi: "Domious Investor VN", en: "Domious Investor VN" },
        period: { vi: "06/2026 – Hiện tại", en: "06/2026 – Present" },
        role: { vi: "Dự án Cá nhân · Quant Trading", en: "Personal · Quant Trading" },
        summary: {
          vi: "Hệ thống giao dịch định lượng cho thị trường chứng khoán Việt Nam tích hợp TCBS API giám sát rủi ro margin thời gian thực và phân tích dòng tiền thông minh (BSA).",
          en: "Quantitative trading engine for Vietnam equities integrated with TCBS API for live margin risk tracking and Big Smart Money (BSA) institutional block-trade detection.",
        },
        techStack: ["Python (FastAPI)", "TCBS API", "PostgreSQL", "Redis", "Docker"],
      },
      {
        id: "hcm-osint",
        category: "personal",
        title: { vi: "Global OSINT Core", en: "Global OSINT Core" },
        period: { vi: "05/2026 – Hiện tại", en: "05/2026 – Present" },
        role: { vi: "Dự án Cá nhân · Real-Time OSINT", en: "Personal · Real-Time OSINT" },
        summary: {
          vi: "Nền tảng tổng hợp tin tức OSINT thời gian thực thu thập các nguồn RSS lớn tại Việt Nam theo chu kỳ 60 giây qua PostgreSQL, Redis Pub/Sub và WebSocket.",
          en: "Real-time OSINT news aggregator crawling major Vietnamese RSS feeds every 60 seconds with PostgreSQL search, Redis Pub/Sub, and WebSocket broadcasting.",
        },
        techStack: ["Python (FastAPI)", "WebSockets", "PostgreSQL", "Redis Pub/Sub", "Nginx"],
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
        role: { vi: "Software Engineer · Hybrid SSR & IoT", en: "Software Engineer · Hybrid SSR & IoT" },
        summary: {
          vi: "Hiện đại hóa sang Hybrid Next.js 15 SSR + Layered Architecture (Zod); tích hợp Web Serial API đọc đầu cân VT-200 & 3-camera live view, bản đồ cầu bến 2D (Socket.IO) và BKAV e-Invoice.",
          en: "Migrated to Hybrid Next.js 15 SSR with Layered Architecture & Zod; integrated Web Serial VT-200 scales with 3-camera live view, real-time 2D Berth Map, and BKAV e-Invoice.",
        },
        techStack: ["Next.js 15", "React 19", "TypeScript", "Zod", "Web Serial API", "PostgreSQL", "Socket.IO"],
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
        role: { vi: "Software Engineer · 2D Map & Billing", en: "Software Engineer · 2D Map & Billing" },
        summary: {
          vi: "Xây dựng bản đồ cầu bến 2D không gian–thời gian (BA Map), quy trình phê duyệt OPS → PTC đa tầng (VND/USD), vận hành BKAV e-Invoice (CmdType 303, UTC+7), QR Idempotency và RBAC.",
          en: "Built the 2D spatial-temporal BA Map, multi-tier OPS → PTC billing workflows (VND/USD), production BKAV e-Invoice (CmdType 303, UTC+7), QR idempotency, and RBAC.",
        },
        techStack: ["Node.js", "Express.js", "MSSQL", "Knex.js", "Redis", "Socket.IO", "BKAV e-Invoice"],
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
        role: { vi: "Full-Stack Developer · OCR & PostgreSQL", en: "Full-Stack Developer · OCR & PostgreSQL" },
        summary: {
          vi: "Bảo trì hệ thống tự động hóa kiểm soát container ra/vào cổng bằng nhận diện camera OCR và tối ưu hóa truy vấn PostgreSQL cho Cảng Hải Phòng.",
          en: "Maintained container gate-in/gate-out automation powered by OCR camera recognition and optimized PostgreSQL queries for Hai Phong Port.",
        },
        techStack: ["Node.js", "PostgreSQL", "OCR"],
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
        role: { vi: "Full-Stack Developer · WCAG FinTech UI", en: "Full-Stack Developer · WCAG FinTech UI" },
        summary: {
          vi: "Phát triển giao diện Dashboard ngân hàng chuẩn responsive và tiếp cận WCAG tích hợp hệ thống BIDV (Hội sở chính Hà Nội) theo đặc tả tài chính.",
          en: "Developed responsive, WCAG-compliant banking dashboard interfaces integrated with BIDV systems (headquartered in Hanoi) based on financial specifications.",
        },
        techStack: ["Next.js", "TypeScript", "Tailwind CSS", "Shadcn UI"],
      },
      {
        id: "han-bkav",
        category: "fintech",
        title: {
          vi: "Hạ tầng Hóa đơn Điện tử BKAV & Nguồn RSS Quốc gia",
          en: "BKAV e-Invoice Production & National RSS Feeds",
        },
        period: { vi: "2025 – 2026", en: "2025 – 2026" },
        role: { vi: "Tích hợp Production · UTC+7", en: "Production Integration · UTC+7" },
        summary: {
          vi: "Kết nối cổng Hóa đơn điện tử BKAV (CmdType 303, tách dòng tự động, chống xung đột dải số) cho các hệ thống vận hành và thu thập luồng tin tức trung ương trong Global OSINT Core.",
          en: "Integrated BKAV e-Invoice production gateway (CmdType 303, auto line-item splitting, sequence guardrails) and national RSS pipelines in Global OSINT Core.",
        },
        techStack: ["BKAV e-Invoice", "Node.js", "FastAPI", "UTC+7"],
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
