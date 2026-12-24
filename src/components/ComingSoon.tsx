"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ComingSoonProps {
  title?: string;
  description?: string;
  backUrl?: string;
}

export default function ComingSoon({ title, description, backUrl = "/" }: ComingSoonProps) {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const resolvedTitle = title ?? (isVi ? "Đang hoàn thiện." : "In progress.");
  const resolvedDesc =
    description ??
    (isVi
      ? "Chuyên mục này đang được xây dựng và sẽ sớm ra mắt với nội dung chuyên sâu."
      : "This space is currently being crafted and will launch soon.");
  const backLabel = isVi ? "Quay lại trang chủ" : "Back to Home";

  return (
    <div className="mx-auto max-w-6xl px-6 lg:px-8 py-24 md:py-32">
      <div className="surface-panel rounded-2xl px-8 py-20 sm:py-28 text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-3 text-xs font-mono text-ink-muted">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span className="uppercase tracking-[0.2em]">
            {isVi ? "Sắp ra mắt" : "Coming Soon"}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold text-ink-primary tracking-[-0.03em]">
          <span className="font-display italic font-medium text-accent text-[1.12em]">
            {resolvedTitle}
          </span>
        </h1>

        <p className="text-sm sm:text-base text-ink-secondary max-w-md mx-auto leading-[1.7]">
          {resolvedDesc}
        </p>

        <div className="pt-4">
          <Link
            href={backUrl}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] text-ink-primary font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-accent" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}