"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslation } from "react-i18next";
import { Mail, Github, Linkedin, ArrowUpRight } from "lucide-react";
import InteractiveTerminal from "@/components/InteractiveTerminal";
import aboutData from "@/data/about.json";
import homeData from "@/data/home.json";
import { enterpriseCaseStudies } from "@/data/case-studies";
import { PageHeader } from "@/components/ui/page-header";
import { TechChip } from "@/components/ui/chip";

export default function AboutUsPage() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";

  const disciplines = [
    {
      index: "01",
      title: isVi ? "Frontend & Kiến trúc" : "Frontend & Architecture",
      desc: isVi
        ? "Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, TanStack Query & Table, Zustand, Zod, Layered Architecture và tiêu chuẩn WCAG."
        : "Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, TanStack Query & Table, Zustand, Zod, Layered Architecture, and WCAG.",
    },
    {
      index: "02",
      title: isVi ? "Backend, Thời gian thực & DevOps" : "Backend, Real-Time & DevOps",
      desc: isVi
        ? "Node.js, Express.js, NestJS, Python (FastAPI), Socket.IO, WebSockets, PostgreSQL, MSSQL, Redis Pub/Sub, Docker Compose và Nginx."
        : "Node.js, Express.js, NestJS, Python (FastAPI), Socket.IO, WebSockets, PostgreSQL, MSSQL, Redis Pub/Sub, Docker Compose, and Nginx.",
    },
    {
      index: "03",
      title: isVi ? "Phần cứng & Tích hợp Hệ thống" : "Hardware & System Integrations",
      desc: isVi
        ? "Web Serial API (đầu cân VT-200), Multi-Camera Live View, OCR Gate Automation, Hóa đơn điện tử BKAV (CmdType 303) và TCBS API."
        : "Web Serial API (VT-200 Scale), Multi-Camera Live View, OCR Gate Automation, BKAV e-Invoice (CmdType 303), and TCBS API.",
    },
  ];

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 bg-transparent text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8 space-y-20">
        <PageHeader
          index="01"
          phase="crescent"
          eyebrow={isVi ? "Hồ sơ Kỹ sư" : "Engineering Dossier"}
          title={isVi ? "Kiến tạo phần mềm bền vững từ" : "Engineering resilient software with"}
          accent={isVi ? "Tư duy Hệ thống." : "Systems Thinking."}
          description={
            isVi
              ? "Tôi là Lý Văn Mỹ (LVSTANTS), Kỹ sư Phần mềm Full-Stack với hơn 1 năm kinh nghiệm thực chiến xây dựng hệ thống quản trị doanh nghiệp (ERP/Operations), ứng dụng web thời gian thực và tích hợp thanh toán/IoT bằng Next.js 15, TypeScript, Node.js, FastAPI, PostgreSQL và MSSQL."
              : "I am Ly Van My (LVSTANTS), a Full-Stack Software Engineer with over 1 year of production experience building enterprise operations platforms (ERP/SaaS), real-time web applications, and payment/IoT integrations with Next.js 15, TypeScript, Node.js, FastAPI, PostgreSQL, and MSSQL."
          }
          backHref="/"
          backLabel={isVi ? "Quay lại trang chủ" : "Back to Home"}
          actions={
            <>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-sm transition-colors"
              >
                <Mail className="w-4 h-4" />
                <span>{isVi ? "Liên hệ hợp tác" : "Get in Touch"}</span>
              </Link>
              <a
                href={homeData.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.1] text-ink-primary font-mono text-xs transition-colors"
              >
                <Github className="w-4 h-4" />
                <span>GitHub</span>
              </a>
              <a
                href={homeData.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.1] text-ink-primary font-mono text-xs transition-colors"
              >
                <Linkedin className="w-4 h-4" />
                <span>LinkedIn</span>
              </a>
            </>
          }
        />

        {/* Philosophy + Interactive Terminal */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-sans font-medium uppercase tracking-[0.14em] text-ink-muted block">
              {isVi ? "Triết lý Kỹ thuật" : "Engineering Philosophy"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-ink-primary tracking-[-0.025em] leading-[1.25]">
              {isVi
                ? "Kiến trúc mở rộng, mã nguồn sạch và độ tin cậy dài hạn."
                : "Scalable architecture, clean boundaries, and long-term reliability."}
            </h2>
            <p className="text-[15px] text-ink-secondary leading-[1.75]">
              {isVi
                ? "Mỗi phân hệ đều hướng tới kiến trúc phân lớp rõ ràng, an toàn kiểu dữ liệu với TypeScript & Zod, khả năng mở rộng dài hạn và hiệu năng ổn định trong môi trường vận hành doanh nghiệp thực tế."
                : "Every module is engineered with layered boundaries, strict TypeScript & Zod validation, and production reliability built for real-world enterprise operations."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-white/[0.08]">
              <div className="space-y-1">
                <span className="text-xs font-mono text-accent">01 / Layered</span>
                <h3 className="text-sm font-semibold text-ink-primary">
                  {isVi ? "Kiến trúc Phân lớp" : "Layered Architecture"}
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {isVi ? "Repository – Service – Hook – Store, dễ bảo trì và kiểm thử." : "Repository – Service – Hook – Store, maintainable and testable."}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-mono text-accent">02 / Production</span>
                <h3 className="text-sm font-semibold text-ink-primary">
                  {isVi ? "Độ tin cậy Thực chiến" : "Production Guardrails"}
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {isVi ? "Idempotency, RBAC, chuẩn hóa UTC+7 và kiểm duyệt chặt chẽ." : "Idempotency, RBAC, UTC+7 normalization, and strict audits."}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <InteractiveTerminal />
          </div>
        </section>

        {/* Enterprise & Personal Milestones */}
        <section className="space-y-6 pt-4 border-t border-white/[0.08]">
          <div className="flex items-center justify-between pt-8">
            <span className="text-xs font-sans font-medium uppercase tracking-[0.14em] text-ink-muted">
              {isVi ? "Dự án Thực chiến & Cá nhân" : "Production & Personal Systems"}
            </span>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-ink-secondary hover:text-accent transition-colors"
            >
              <span>{isVi ? "Tất cả dự án" : "All Projects"}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="border-y border-white/[0.08] divide-y divide-white/[0.08]">
            {enterpriseCaseStudies.map((study) => (
              <div
                key={study.id}
                className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                <div className="lg:col-span-3 space-y-1">
                  <span className="text-xs font-mono text-accent tabular">{study.index}</span>
                  <div className="text-xs font-sans font-medium text-ink-muted">
                    {isVi ? study.domain.vi : study.domain.en}
                  </div>
                </div>
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="text-lg font-semibold text-ink-primary tracking-tight">
                    {study.title}
                  </h3>
                  <p className="text-sm text-ink-secondary leading-[1.7]">
                    {isVi ? study.summary.vi : study.summary.en}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {study.techStack.map((tag) => (
                      <TechChip key={tag} label={tag} />
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-2 lg:text-right">
                  {study.liveUrl ? (
                    <a
                      href={study.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-live hover:underline"
                    >
                      <span>{isVi ? "Đường dẫn sản phẩm" : "Product Link"}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs font-sans text-ink-muted">
                      {study.scope === "personal" ? (isVi ? "Cá nhân" : "Personal") : "Internal"}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Education & 3 Disciplines */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 relative overflow-hidden surface-panel bg-surface-1/92 rounded-2xl p-6 sm:p-7">
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

            <svg
              aria-hidden="true"
              viewBox="0 0 240 240"
              className="pointer-events-none absolute -top-20 -right-20 w-52 h-52 text-accent/[0.1] motion-safe:animate-[spin_90s_linear_infinite]"
              fill="none"
            >
              <circle cx="120" cy="120" r="102" stroke="currentColor" strokeWidth="0.9" />
              <circle cx="120" cy="120" r="74" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 6" />
              <circle cx="120" cy="120" r="44" stroke="currentColor" strokeWidth="0.75" />
              <line x1="120" y1="10" x2="120" y2="230" stroke="currentColor" strokeWidth="0.6" />
              <line x1="10" y1="120" x2="230" y2="120" stroke="currentColor" strokeWidth="0.6" />
            </svg>

            <div className="relative z-10 flex items-center justify-between text-[11px] font-sans font-medium text-ink-muted pb-4 mb-5 border-b border-white/[0.07]">
              <span className="inline-flex items-center gap-2 uppercase tracking-[0.12em]">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>{isVi ? "Đào tạo Chính quy" : "Formal Education"}</span>
              </span>
              <span className="text-accent font-mono tabular">10.82°N · 106.63°E</span>
            </div>

            <div className="relative z-10 pb-5 border-b border-white/[0.08] space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative w-11 h-11 shrink-0 rounded-lg overflow-hidden bg-white p-1.5 border border-white/10">
                  <Image
                    src={aboutData.education.logo}
                    alt="FPT University"
                    fill
                    sizes="44px"
                    className="object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink-primary">
                    {isVi ? "Cử nhân Kỹ thuật Phần mềm" : "Bachelor of Software Engineering"}
                  </h3>
                  <p className="text-xs font-sans text-ink-muted mt-0.5">
                    {aboutData.education.university}
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] font-sans font-medium text-ink-muted mb-2">
                  <span className="font-mono tabular">11/2021</span>
                  <span className="text-accent tracking-[0.06em]">
                    {isVi ? "Quỹ đạo Đào tạo" : "Academic Orbit"}
                  </span>
                  <span className="font-mono tabular text-ink-primary">05/2026</span>
                </div>
                <div className="relative h-1.5 w-full rounded-full bg-white/[0.06] flex items-center">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-accent/35 via-accent/75 to-accent" />
                  <span aria-hidden="true" className="absolute left-0 w-2 h-2 rounded-full bg-accent/60 border border-canvas" />
                  <span aria-hidden="true" className="absolute right-0 w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_10px_rgba(229,184,92,0.8)] border border-canvas" />
                </div>
              </div>
            </div>

            <dl className="relative z-10 divide-y divide-white/[0.07] text-sm">
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-sans font-medium text-ink-muted">
                  {isVi ? "Tiếng Việt" : "Vietnamese"}
                </dt>
                <dd className="text-xs font-sans font-medium text-ink-primary">
                  {isVi ? "Bản ngữ / Thành thạo" : "Native / Fluent"}
                </dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-sans font-medium text-ink-muted">
                  {isVi ? "Tiếng Anh" : "English"}
                </dt>
                <dd className="text-xs font-sans font-medium text-accent">
                  {isVi ? "Trung cấp (Đọc hiểu tài liệu kỹ thuật)" : "Intermediate (Technical Docs)"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {disciplines.map((d) => (
              <div key={d.index} className="py-6 flex items-start gap-6">
                <span className="text-xs font-mono text-accent tabular pt-1">NODE {d.index}</span>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-ink-primary">{d.title}</h3>
                  <p className="text-sm text-ink-secondary leading-[1.7]">{d.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}