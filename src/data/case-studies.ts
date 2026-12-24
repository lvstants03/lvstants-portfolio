export interface EnterpriseCaseStudy {
  id: string;
  index: string;
  domain: { vi: string; en: string };
  title: string;
  metric: { value: string; label: { vi: string; en: string } };
  summary: { vi: string; en: string };
  techStack: string[];
  liveUrl?: string;
}

export const enterpriseCaseStudies: EnterpriseCaseStudy[] = [
  {
    id: "gtos-mtip",
    index: "01",
    domain: { vi: "Điều hành Cảng biển", en: "Terminal Operating System" },
    title: "GTOS · My Thuy International Port (MTIP)",
    metric: {
      value: "1,200m+",
      label: { vi: "Điều độ cầu bến 2D", en: "2D Berth Mapped" },
    },
    summary: {
      vi: "Hệ thống điều hành cảng biển vận hành Production: bản đồ điều độ cầu bến 2D (BA Map) & đa cẩu, quy trình hợp đồng – tính cước đa tầng OPS/PTC, vòng đời hóa đơn điện tử BKAV (CmdType 303), Idempotency và vận hành cổng.",
      en: "Production Terminal Operating System featuring a 2D Berth Allocation Map with multi-crane tracking, OPS/PTC multi-tier tariff billing, BKAV e-Invoice lifecycle (CmdType 303), transaction idempotency, and gate operations.",
    },
    techStack: ["Node.js", "Express.js", "MSSQL", "Knex.js", "Redis", "BKAV e-Invoice"],
    liveUrl: "https://gtos-mtip.hethongdulieu.com",
  },
  {
    id: "gtos-dungquat",
    index: "02",
    domain: { vi: "Hybrid SSR · IoT Công nghiệp", en: "Hybrid SSR · Industrial IoT" },
    title: "GTOS · Gemadept Dung Quat Port",
    metric: {
      value: "VT-200",
      label: { vi: "Web Serial & 3-Cam Live", en: "Web Serial & 3-Cam Live" },
    },
    summary: {
      vi: "Tái kiến trúc sang Hybrid Next.js 15 SSR (Layered Architecture) + Custom Server: tích hợp IoT đầu cân điện tử VT-200 (Web Serial) & 3-camera live view đối soát, bản đồ BA Map 2D, thiết kế block bãi, Gate Tracking và đặt lệnh.",
      en: "Modernized Hybrid Next.js 15 SSR (Layered Architecture) + Custom Server: Web Serial VT-200 weighbridge IoT with 3-camera live verification, 2D BA Map, yard block design, gate tracking, booking, and BKAV integration.",
    },
    techStack: ["Next.js 15", "TypeScript", "TanStack Query", "Web Serial", "Node.js", "PostgreSQL"],
    liveUrl: "https://gtos-dungquat.cehcloud.net/",
  },
  {
    id: "smartgate-bidv",
    index: "03",
    domain: { vi: "OCR Cảng biển & FinTech", en: "Port OCR & FinTech" },
    title: "SmartGate Hai Phong & BIDV Banking",
    metric: {
      value: "OCR",
      label: { vi: "Tự động hóa cổng & Giao dịch", en: "Gate Automation & Banking" },
    },
    summary: {
      vi: "Tự động hóa kiểm soát container ra/vào cổng cảng Hải Phòng bằng camera OCR tốc độ cao và xây dựng giao diện Dashboard giao dịch chuẩn bảo mật cho ngân hàng BIDV.",
      en: "Automated container gate-in/gate-out control at Hai Phong Seaport using high-speed OCR cameras alongside secure, high-precision banking transaction dashboards for BIDV.",
    },
    techStack: ["Next.js", "TypeScript", "Node.js", "PostgreSQL", "Docker"],
  },
];
