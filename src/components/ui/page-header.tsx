"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LunarPhase, LunarPhaseIcon } from "@/components/ui/lunar-phase-icon";

interface PageHeaderProps {
  index: string;
  eyebrow: string;
  title: ReactNode;
  accent?: ReactNode;
  description?: string;
  phase?: LunarPhase;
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
  phase = "crescent",
  backHref,
  backLabel,
  meta,
  actions,
  className,
}: PageHeaderProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.header
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("pb-12 md:pb-16 border-b border-white/[0.08]", className)}
    >
      {backHref && backLabel ? (
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-accent transition-colors mb-8 group"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>{backLabel}</span>
        </Link>
      ) : null}

      <div className="flex flex-wrap items-center gap-2.5 mb-5">
        <LunarPhaseIcon phase={phase} className="text-accent" />
        <span className="text-xs font-mono font-medium text-accent tracking-[0.14em] tabular">
          {index}
        </span>
        <span
          className="h-px w-8 bg-gradient-to-r from-accent/70 to-white/[0.14]"
          aria-hidden="true"
        />
        <span className="text-[11px] font-sans font-medium uppercase tracking-[0.14em] text-ink-muted">
          {eyebrow.replace(/^\d+\s*\/\/\s*/, "")}
        </span>
        {meta ? <div className="ml-auto">{meta}</div> : null}
      </div>

      <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-semibold text-ink-primary tracking-[-0.035em] leading-[1.1] max-w-4xl">
        {title}
        {accent ? (
          <>
            {" "}
            <span className="text-accent">{accent}</span>
          </>
        ) : null}
      </h1>

      {description ? (
        <p className="mt-5 text-[15px] sm:text-base text-ink-secondary max-w-2xl leading-[1.7]">
          {description}
        </p>
      ) : null}

      {actions ? <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div> : null}
    </motion.header>
  );
}
