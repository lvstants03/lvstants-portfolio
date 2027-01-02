export interface EnterpriseCaseStudy {
  id: string;
  index: string;
  scope: "enterprise" | "personal";
  period?: { vi: string; en: string };
  domain: { vi: string; en: string };
  title: string;
  metric: { value: string; label: { vi: string; en: string } };
  summary: { vi: string; en: string };
  techStack: string[];
  liveUrl?: string;
  /** Optional GitHub repository name for 2-way linkage to the 3D Solar System below */
  githubRepoName?: string;
}

export const enterpriseCaseStudies: EnterpriseCaseStudy[] = [
  {
    id: "gtos-dungquat",
    index: "01",
    scope: "enterprise",
    domain: { vi: "Hybrid SSR · IoT Cảng biển", en: "Hybrid SSR · Port IoT" },
    title: "GTOS · Gemadept Dung Quat International Port",
    metric: {
      value: "VT-200",
      label: { vi: "Web Serial & 3-Cam Live", en: "Web Serial & 3-Cam Live" },
    },
    summary: {
      vi: "Hiện đại hóa Express/EJS sang Hybrid Next.js 15 SSR + Layered Architecture (Zod); tích hợp Web Serial đọc đầu cân VT-200 & 3-camera live, bản đồ cầu bến 2D (Socket.IO), Gate Tracking và BKAV e-Invoice.",
      en: "Migrated Express/EJS to Hybrid Next.js 15 SSR with Layered Architecture & Zod; integrated Web Serial VT-200 scales with 3-camera live view, real-time 2D Berth Map (Socket.IO), gate tracking, and BKAV e-Invoice.",
    },
    techStack: ["Next.js 15", "React 19", "TypeScript", "TanStack Query", "Zustand", "Zod", "Web Serial API", "PostgreSQL", "Socket.IO"],
    liveUrl: "https://gtos-dungquat.cehcloud.net/",
  },
  {
    id: "gtos-mtip",
    index: "02",
    scope: "enterprise",
    domain: { vi: "Điều hành Cảng biển (GTOS)", en: "Terminal Operating System" },
    title: "GTOS · My Thuy International Port (MTIP)",
    metric: {
      value: "2D Map",
      label: { vi: "Cầu bến · OPS/PTC · BKAV", en: "Berth · OPS/PTC · BKAV" },
    },
    summary: {
      vi: "Bản đồ điều độ cầu bến 2D không gian–thời gian (kéo-thả tàu, kiểm tra va chạm, xuất PDF), quy trình OPS/PTC đa tầng (VND/USD), vận hành BKAV e-Invoice (CmdType 303, UTC+7), QR Idempotency và RBAC.",
      en: "Built the 2D spatial-temporal BA Map (vessel drag-and-drop, collision checks, PDF export), multi-tier OPS/PTC approval & billing (VND/USD), production BKAV e-Invoice (CmdType 303, UTC+7), QR idempotency, and RBAC.",
    },
    techStack: ["Node.js", "Express.js", "MSSQL", "Knex.js", "Redis", "Socket.IO", "BKAV e-Invoice"],
    liveUrl: "https://gtos-mtip.hethongdulieu.com",
  },
  {
    id: "smartgate-bidv",
    index: "03",
    scope: "enterprise",
    domain: { vi: "FinTech & Tự động hóa OCR", en: "FinTech & OCR Automation" },
    title: "BIDV Banking Interface & SmartGate Hai Phong",
    metric: {
      value: "WCAG · OCR",
      label: { vi: "Ngân hàng & Cổng cảng", en: "Banking UI & Gate OCR" },
    },
    summary: {
      vi: "Phát triển Dashboard ngân hàng responsive chuẩn WCAG tích hợp BIDV; đồng thời bảo trì hệ thống tự động hóa cổng container bằng camera OCR và tối ưu PostgreSQL tại Cảng Hải Phòng.",
      en: "Delivered responsive, WCAG-compliant banking dashboards for BIDV and maintained OCR camera container gate automation with optimized PostgreSQL queries for Hai Phong Port.",
    },
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "Shadcn UI", "Node.js", "PostgreSQL", "OCR"],
  },
  {
    id: "domious-investor",
    index: "04",
    scope: "personal",
    period: { vi: "06/2026 – Hiện tại", en: "06/2026 – Present" },
    domain: { vi: "Dự án Cá nhân · Quant Trading", en: "Personal · Quant Trading" },
    title: "Domious Investor VN",
    metric: {
      value: "BSA",
      label: { vi: "Dòng tiền thông minh & TCBS", en: "Smart Money & TCBS API" },
    },
    summary: {
      vi: "Hệ thống giao dịch định lượng tích hợp TCBS API giám sát rủi ro margin thời gian thực, phân tích dòng tiền thông minh (BSA) và tự động đặt lệnh trên Docker, PostgreSQL, Redis.",
      en: "Quantitative trading engine integrated with TCBS API for live margin risk monitoring, Big Smart Money (BSA) block-trade detection, and automated execution on Docker, PostgreSQL, and Redis.",
    },
    techStack: ["Python (FastAPI)", "TCBS API", "PostgreSQL", "Redis", "Docker"],
    githubRepoName: "Domious-investor-vn",
  },
  {
    id: "global-osint-core",
    index: "05",
    scope: "personal",
    period: { vi: "05/2026 – Hiện tại", en: "05/2026 – Present" },
    domain: { vi: "Dự án Cá nhân · Real-Time OSINT", en: "Personal · Real-Time OSINT" },
    title: "Global OSINT Core",
    metric: {
      value: "60s",
      label: { vi: "Thu thập RSS & Pub/Sub", en: "RSS Crawl & Pub/Sub" },
    },
    summary: {
      vi: "Nền tảng tổng hợp tin tức OSINT thời gian thực thu thập RSS lớn tại Việt Nam mỗi 60 giây, dùng lược đồ tìm kiếm PostgreSQL, Redis Pub/Sub và WebSocket sau Nginx Gateway.",
      en: "Real-time OSINT aggregator crawling major Vietnamese RSS feeds every 60 seconds, powered by PostgreSQL search schemas, Redis Pub/Sub, and WebSocket broadcasting behind Nginx Gateway.",
    },
    techStack: ["Python (FastAPI)", "WebSockets", "PostgreSQL", "Redis Pub/Sub", "Docker Compose", "Nginx"],
    githubRepoName: "global-osint-core",
  },
];
