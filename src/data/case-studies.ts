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
      vi: "Chuyển đổi từ Express/EJS legacy sang Hybrid Next.js 15 SSR + Express Custom Server (:8888) theo Layered Architecture (Repository – Service – Hook – Store) với Zod; tích hợp Web Serial API đọc đầu cân VT-200 & 3-camera live view, bản đồ cầu bến 2D (Socket.IO), thiết kế block bãi, đặt lệnh hàng rời, Gate Tracking và BKAV e-Invoice.",
      en: "Migrated legacy Express/EJS views to a hybrid Next.js 15 SSR & Express custom server (:8888) using Layered Architecture with Zod; integrated Web Serial API for live VT-200 weighbridge readings with 3-camera live view, real-time 2D Berth Allocation Map (Socket.IO), yard block design, bulk order booking, gate tracking, and BKAV e-Invoice.",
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
      vi: "Xây dựng bản đồ điều độ cầu bến 2D không gian – thời gian (kéo-thả mét thập phân, phát hiện va chạm, xuất PDF, theo dõi đa cẩu), quy trình hợp đồng & tính cước đa tầng OPS/PTC (GT, HP, MT, TEU, VAT, VND/USD), vận hành Production hóa đơn điện tử BKAV (CmdType 303, UTC+7), Idempotency QR và RBAC.",
      en: "Built the interactive 2D spatial-temporal BA Map (decimal-meter vessel drag-and-drop, collision checks, PDF export, multi-crane tracking), cross-department OPS to PTC approval/rollback & multi-tier tariffs (GT, HP, MT, TEU, VAT, VND/USD), production BKAV e-Invoice lifecycle (CmdType 303, UTC+7), QR idempotency, and RBAC.",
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
      vi: "Phát triển giao diện Dashboard ngân hàng chuẩn responsive và tiếp cận WCAG tích hợp hệ thống BIDV; đồng thời bảo trì hệ thống tự động hóa kiểm soát container ra/vào cổng Cảng Hải Phòng dùng camera OCR và tối ưu truy vấn PostgreSQL.",
      en: "Developed responsive, WCAG-compliant banking dashboard interfaces integrated with BIDV systems, and maintained OCR camera-driven container gate-in/gate-out automation with optimized PostgreSQL queries for Hai Phong Port.",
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
      vi: "Hệ thống giao dịch định lượng & quản lý danh mục tích hợp TCBS API theo dõi rủi ro margin và tỷ lệ an toàn theo thời gian thực; phân tích dòng tiền thông minh (BSA) phát hiện lệnh khối bất thường, tự động đặt lệnh cơ sở/phái sinh trên Docker, PostgreSQL và Redis.",
      en: "Quantitative trading and portfolio management engine integrated with TCBS API for real-time margin risk and safety ratio monitoring, featuring Big Smart Money (BSA) block-trade detection and automated stock/derivatives execution containerized with Docker, PostgreSQL, and Redis.",
    },
    techStack: ["Python (FastAPI)", "TCBS API", "PostgreSQL", "Redis", "Docker"],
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
      vi: "Hệ thống tổng hợp tin tức OSINT thời gian thực thu thập các nguồn RSS lớn tại Việt Nam theo chu kỳ 60 giây; thiết kế lược đồ tìm kiếm PostgreSQL kết hợp Redis Pub/Sub và WebSocket broadcasting phía sau Nginx Gateway.",
      en: "Real-time OSINT news aggregator crawling major Vietnamese RSS feeds on a 60-second schedule, engineered with PostgreSQL search schemas, Redis Pub/Sub, and WebSocket broadcasting behind an Nginx Gateway.",
    },
    techStack: ["Python (FastAPI)", "WebSockets", "PostgreSQL", "Redis Pub/Sub", "Docker Compose", "Nginx"],
  },
];
