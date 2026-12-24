import { Plus_Jakarta_Sans, Cormorant_Garamond, JetBrains_Mono } from "next/font/google";
import Footer from "../view/Footer";
import { Metadata } from "next";
import Header from "@/view/Header";
import InteractiveWidgets from "@/components/InteractiveWidgets";
import "../styles/globals.css";
import I18nProvider from "@/config/i18/I18nProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "vietnamese"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

// Link mShots đã được mã hóa chuẩn
const shareImage =
  "https://s.wordpress.com/mshots/v1/https%3A%2F%2Flvstants-portfolio.vercel.app%2F?w=1200&h=630";

export const metadata: Metadata = {
  title: {
    default: "Lý Văn Mỹ | Full-stack Developer & Software Engineer",
    template: "%s | Lý Văn Mỹ",
  },
  description:
    "Lý Văn Mỹ (LVSTANTS) - Chuyên gia phát triển Full-stack với kinh nghiệm về MERN Stack, Next.js, NestJS và hệ thống .NET.",
  generator: "lvstants.dev",
  keywords: [
    "Lý Văn Mỹ",
    "LVSTANTS",
    "Fullstack Developer",
    "Software Engineer",
    "MERN Stack",
    "Next.js",
    "NestJs",
  ],
  authors: [{ name: "Lý Văn Mỹ", url: "https://lvstants-portfolio.vercel.app" }],
  metadataBase: new URL("https://lvstants-portfolio.vercel.app"),
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png?v=2", sizes: "16x16", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" }],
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
    title: "Lý Văn Mỹ | Portfolio - Full-stack Developer",
    description: "Khám phá các dự án công nghệ và kỹ năng lập trình Full-stack của Lý Văn Mỹ.",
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
    title: "Lý Văn Mỹ | Full-stack Developer",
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
      jobTitle: "Software Engineer & Full-stack Developer",
      url: "https://lvstants-portfolio.vercel.app",
      image: "https://lvstants-portfolio.vercel.app/avatar.jpg",
      sameAs: [
        "https://github.com/lvstants03",
        "https://www.linkedin.com/in/m%E1%BB%B9-l%C3%BD-v%C4%83n-1b5427242/",
        "https://www.facebook.com/Myx2406/",
      ],
      description:
        "Chuyên gia phát triển Full-stack với kinh nghiệm về MERN Stack, Next.js, NestJS và hệ thống .NET.",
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
      className={`${jakarta.variable} ${cormorant.variable} ${jetbrains.variable} scroll-smooth`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="font-sans bg-canvas text-ink-primary antialiased" suppressHydrationWarning>
        <div className="noise-overlay" aria-hidden="true" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <I18nProvider>
          <Header />
          <main className="min-h-screen">{children}</main>
          <InteractiveWidgets />
          <Footer />
        </I18nProvider>
      </body>
    </html>
  );
}