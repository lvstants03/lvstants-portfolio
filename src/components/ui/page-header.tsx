"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  index: string;
  eyebrow: string;
  title: ReactNode;
  accent?: ReactNode;
  description?: string;
  backHref?: string;
  backLabel?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  index,
  eyebrow,
  title,
  accent,
  description,
  backHref,
  backLabel,
  meta,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("pb-12 md:pb-16 border-b border-white/[0.08]", className)}>
      {backHref && backLabel ? (
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-xs font-mono text-ink-muted hover:text-ink-primary transition-colors mb-8 group"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>{backLabel}</span>
        </Link>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <span className="text-xs font-mono font-medium text-accent tracking-[0.16em] tabular">
          {index}
        </span>
        <span className="h-px w-8 bg-white/[0.14]" aria-hidden="true" />
        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
          {eyebrow.replace(/^\d+\s*\/\/\s*/, "")}
        </span>
        {meta ? <div className="ml-auto">{meta}</div> : null}
      </div>

      <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-ink-primary tracking-[-0.035em] leading-[1.06] max-w-4xl">
        {title}
        {accent ? (
          <>
            {" "}
            <span className="font-display italic font-medium text-accent tracking-normal text-[1.12em]">
              {accent}
            </span>
          </>
        ) : null}
      </h1>

      {description ? (
        <p className="mt-5 text-[15px] sm:text-base text-ink-secondary max-w-2xl leading-[1.7]">
          {description}
        </p>
      ) : null}

      {actions ? <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div> : null}
    </header>
  );
}
