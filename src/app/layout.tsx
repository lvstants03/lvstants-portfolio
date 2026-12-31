import { Be_Vietnam_Pro, IBM_Plex_Mono } from "next/font/google";
import Footer from "../view/Footer";
import { Metadata } from "next";
import Header from "@/view/Header";
import CosmicBackdrop from "@/components/CosmicBackdrop";
import InteractiveWidgets from "@/components/InteractiveWidgets";
import "../styles/globals.css";
import I18nProvider from "@/config/i18/I18nProvider";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-mono",
  display: "swap",
});

// Link mShots đã được mã hóa chuẩn
const shareImage =
  "https://s.wordpress.com/mshots/v1/https%3A%2F%2Flvstants-portfolio.vercel.app%2F?w=1200&h=630";

export const metadata: Metadata = {
  title: {
    default: "Lý Văn Mỹ | Full-Stack Software Engineer",
    template: "%s | Lý Văn Mỹ",
  },
  description:
    "Lý Văn Mỹ (LVSTANTS) — Full-Stack Software Engineer chuyên xây dựng hệ thống quản trị doanh nghiệp (ERP/Operations), ứng dụng web thời gian thực và tích hợp thanh toán/IoT với Next.js 15, TypeScript, Node.js, FastAPI, PostgreSQL và MSSQL.",
  generator: "lvstants.dev",
  keywords: [
    "Lý Văn Mỹ",
    "LVSTANTS",
    "Full-Stack Software Engineer",
    "Software Engineer",
    "Next.js 15",
    "TypeScript",
    "Node.js",
    "NestJS",
    "FastAPI",
    "PostgreSQL",
    "MSSQL",
    "GTOS",
  ],
  authors: [{ name: "Lý Văn Mỹ", url: "https://lvstants-portfolio.vercel.app" }],
  metadataBase: new URL("https://lvstants-portfolio.vercel.app"),
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/logo.svg?v=3", type: "image/svg+xml" },
      { url: "/favicon-32x32.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png?v=3", sizes: "16x16", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=3",
    apple: [{ url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    title: "Lý Văn Mỹ | Full-Stack Software Engineer",
    description:
      "Khám phá các hệ thống doanh nghiệp (ERP/Operations), ứng dụng web thời gian thực và dự án Full-Stack của Lý Văn Mỹ.",
    url: "https://lvstants-portfolio.vercel.app",
    siteName: "Lý Văn Mỹ Portfolio",
    locale: "vi_VN",
    type: "website",
    images: [
      {
        url: shareImage,
        width: 1200,
        height: 630,
        alt: "Lý Văn Mỹ Portfolio Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lý Văn Mỹ | Full-Stack Software Engineer",
    images: [shareImage],
  },
  other: {
    "og:image:secure_url": shareImage,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://lvstants-portfolio.vercel.app/#person",
      name: "Lý Văn Mỹ",
      alternateName: "LVSTANTS",
      jobTitle: "Full-Stack Software Engineer",
      url: "https://lvstants-portfolio.vercel.app",
      image: "https://lvstants-portfolio.vercel.app/avatar.jpg",
      sameAs: [
        "https://github.com/lvstants03",
        "https://www.linkedin.com/in/m%E1%BB%B9-l%C3%BD-v%C4%83n-1b5427242/",
        "https://www.facebook.com/Myx2406/",
      ],
      description:
        "Full-Stack Software Engineer với kinh nghiệm thực chiến xây dựng hệ thống quản trị doanh nghiệp (ERP/Operations), ứng dụng web thời gian thực và tích hợp thanh toán/IoT với Next.js 15, TypeScript, Node.js, FastAPI, PostgreSQL và MSSQL.",
    },
    {
      "@type": "WebSite",
      "@id": "https://lvstants-portfolio.vercel.app/#website",
      url: "https://lvstants-portfolio.vercel.app",
      name: "Lý Văn Mỹ Portfolio",
      publisher: {
        "@id": "https://lvstants-portfolio.vercel.app/#person",
      },
      inLanguage: ["vi", "en"],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnam.variable} ${ibmMono.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="font-sans bg-canvas text-ink-primary antialiased" suppressHydrationWarning>
        <CosmicBackdrop />
        <div className="noise-overlay" aria-hidden="true" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <I18nProvider>
          <Header />
          <main className="min-h-screen relative z-10">{children}</main>
          <InteractiveWidgets />
          <Footer />
        </I18nProvider>
      </body>
    </html>
  );
}