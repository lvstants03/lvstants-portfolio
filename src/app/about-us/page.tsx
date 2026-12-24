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
      title: isVi ? "Kỹ thuật Frontend" : "Frontend Engineering",
      desc: isVi
        ? "Next.js 15, React 19, TypeScript, Tailwind CSS, tiêu chuẩn tiếp cận WCAG và tối ưu chỉ số LCP dưới 1 giây."
        : "Next.js 15, React 19, TypeScript, Tailwind CSS, WCAG accessibility, and sub-second LCP performance.",
    },
    {
      index: "02",
      title: isVi ? "Backend & Hệ thống Phân tán" : "Backend & Distributed Systems",
      desc: isVi
        ? "NestJS, .NET 9.0, Node.js, kiến trúc Microservices, Redis Caching, PostgreSQL & SQL Server."
        : "NestJS, .NET 9.0, Node.js, microservices architectures, Redis caching, PostgreSQL, and SQL Server.",
    },
    {
      index: "03",
      title: isVi ? "Thiết kế Sản phẩm & Trải nghiệm" : "Product & Interface Systems",
      desc: isVi
        ? "Nghiên cứu người dùng, wireframing, tạo mẫu tương tác độ chân thực cao và hệ thống Design System Tokens."
        : "User research, wireframing, high-fidelity prototyping, and scalable Design System token architecture.",
    },
  ];

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 bg-canvas text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8 space-y-20">
        <PageHeader
          index="01"
          eyebrow={isVi ? "Hồ sơ Kỹ sư" : "Engineering Dossier"}
          title={isVi ? "Kiến tạo phần mềm bền vững từ" : "Engineering resilient software with"}
          accent={isVi ? "Tư duy Hệ thống." : "Systems Thinking."}
          description={
            isVi
              ? "Tôi là Lý Văn Mỹ (LVSTANTS), Kỹ sư phần mềm Full-stack với định hướng Kiến trúc sư phần mềm (Software Architect). Chuyên sâu về hệ thống doanh nghiệp, kiến trúc microservices và trải nghiệm web hiệu năng cao."
              : "I am Ly Van My (LVSTANTS), a Full-stack Software Engineer aspiring toward Software Architecture—specializing in enterprise operations, distributed systems, and performance-first web interfaces."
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
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block">
              {isVi ? "Triết lý Kỹ thuật" : "Engineering Philosophy"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-ink-primary tracking-[-0.025em] leading-[1.25]">
              {isVi
                ? "Kiến trúc mở rộng, mã nguồn sạch và độ tin cậy dài hạn."
                : "Scalable architecture, clean boundaries, and long-term reliability."}
            </h2>
            <p className="text-[15px] text-ink-secondary leading-[1.75]">
              {isVi
                ? "Mỗi dòng mã đều hướng tới tính bền vững, khả năng module hóa cao và kiểm thử chặt chẽ. Tôi ưu tiên Core Web Vitals, loại bỏ hiện tượng giật giao diện và đảm bảo tính mở rộng dài hạn cho hệ thống backend."
                : "Every module is engineered for clarity, maintainability, and strict type safety. I prioritize Core Web Vitals, zero layout shifts, and resilient backend contracts designed to scale under real enterprise load."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-white/[0.08]">
              <div className="space-y-1">
                <span className="text-xs font-mono text-accent">01 / Modular</span>
                <h3 className="text-sm font-semibold text-ink-primary">
                  {isVi ? "Kiến trúc Sạch" : "Clean Architecture"}
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {isVi ? "Dễ bảo trì, tách lớp rõ ràng, dễ kiểm thử." : "Maintainable, layered, and testable."}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-mono text-accent">02 / Strict</span>
                <h3 className="text-sm font-semibold text-ink-primary">
                  {isVi ? "Không Hồi quy" : "Zero Regression"}
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {isVi ? "An toàn kiểu dữ liệu và kiểm duyệt nghiêm ngặt." : "Strict type-safety and disciplined audits."}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <InteractiveTerminal />
          </div>
        </section>

        {/* Enterprise Milestones */}
        <section className="space-y-6 pt-4 border-t border-white/[0.08]">
          <div className="flex items-center justify-between pt-8">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
              {isVi ? "Dấu ấn Thực chiến Doanh nghiệp" : "Enterprise Case Studies"}
            </span>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-secondary hover:text-accent transition-colors"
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
                  <div className="text-xs font-mono text-ink-muted">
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
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-live hover:underline"
                    >
                      <span>Live Prod</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs font-mono text-ink-muted">Internal</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Education & 3 Disciplines */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 surface-panel rounded-2xl p-6 sm:p-7">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block mb-5">
              {isVi ? "Đào tạo Chính quy" : "Formal Education"}
            </span>
            <div className="flex items-center gap-4 pb-6 border-b border-white/[0.08]">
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
                  {isVi ? "Cử nhân Kỹ thuật Phần mềm" : "B.Sc. Software Engineering"}
                </h3>
                <p className="text-xs font-mono text-ink-muted mt-0.5">
                  {aboutData.education.university} · 2021 – 2025
                </p>
              </div>
            </div>
            <dl className="divide-y divide-white/[0.07] text-sm">
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-mono text-ink-muted">
                  {isVi ? "Trạng thái" : "Status"}
                </dt>
                <dd className="text-xs font-mono text-live">
                  {isVi ? "Đã tốt nghiệp" : "Graduated"}
                </dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs font-mono text-ink-muted">
                  {isVi ? "Định hướng" : "Trajectory"}
                </dt>
                <dd className="text-xs font-mono text-accent">Software Architect</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {disciplines.map((d) => (
              <div key={d.index} className="py-6 flex items-start gap-6">
                <span className="text-xs font-mono text-accent tabular pt-1">{d.index}</span>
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