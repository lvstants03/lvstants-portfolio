"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";

  return (
    <div className="min-h-[84vh] bg-canvas text-ink-primary flex items-center justify-center px-6 pt-24 pb-16">
      <div className="max-w-xl w-full text-center space-y-8">
        <div className="inline-flex items-center gap-3 text-xs font-mono text-ink-muted">
          <span className="text-accent">ERR</span>
          <span className="h-px w-8 bg-white/[0.14]" />
          <span className="uppercase tracking-[0.2em]">Status 404</span>
        </div>

        <div className="space-y-4">
          <h1 className="font-mono font-semibold text-7xl sm:text-8xl text-accent leading-none tracking-[-0.04em] tabular">
            404
          </h1>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-[-0.025em]">
            {isVi ? "Không tìm thấy trang này" : "Page not found"}
          </h2>
          <p className="text-sm sm:text-base text-ink-secondary leading-[1.7] max-w-md mx-auto">
            {isVi
              ? "Đường dẫn bạn tìm kiếm có thể đã được di chuyển, đổi tên hoặc không còn tồn tại."
              : "The page you are looking for may have been moved, renamed, or no longer exists."}
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isVi ? "Về trang chủ" : "Back to Home"}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}