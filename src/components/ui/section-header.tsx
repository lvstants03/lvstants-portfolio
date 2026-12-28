"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LunarPhase, LunarPhaseIcon } from "@/components/ui/lunar-phase-icon";

interface SectionHeaderProps {
  index: string;
  badge: string;
  title: ReactNode;
  accent?: ReactNode;
  description?: string;
  phase?: LunarPhase;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({
  index,
  badge,
  title,
  accent,
  description,
  phase,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "mb-14 md:mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6",
        className
      )}
    >
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-2.5 mb-4">
          {phase ? <LunarPhaseIcon phase={phase} className="text-accent" /> : null}
          <span className="text-xs font-mono font-medium text-accent tracking-[0.16em] tabular">
            {index}
          </span>
          <span className="h-px w-8 bg-white/[0.14]" aria-hidden="true" />
          <span className="text-[11px] text-ink-muted font-mono uppercase tracking-[0.2em]">
            {badge}
          </span>
        </div>

        <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-ink-primary tracking-[-0.03em] leading-[1.12]">
          {title}
          {accent ? (
            <>
              {" "}
              <span className="text-accent">{accent}</span>
            </>
          ) : null}
        </h2>

        {description ? (
          <p className="text-ink-secondary text-[15px] sm:text-base mt-4 leading-[1.65] font-normal">
            {description}
          </p>
        ) : null}
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
