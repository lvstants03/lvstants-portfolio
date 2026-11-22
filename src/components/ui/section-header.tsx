"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  index: string;
  badge: string;
  title: ReactNode;
  accent?: ReactNode;
  description?: string;
  className?: string;
}

export function SectionHeader({
  index,
  badge,
  title,
  accent,
  description,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("mb-12 md:mb-14", className)}>
      <div className="inline-flex items-center gap-2.5 mb-3">
        <span className="text-xs font-mono font-bold text-accent tracking-widest">
          {index}
        </span>
        <span className="h-px w-6 bg-zinc-700" aria-hidden="true" />
        <span className="text-xs text-zinc-400 font-mono font-semibold uppercase tracking-[0.18em]">
          {badge}
        </span>
      </div>
      <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black text-white tracking-tight leading-[1.12]">
        {title}
        {accent ? (
          <>
            {" "}
            <span className="text-accent font-display italic font-semibold tracking-normal">
              {accent}
            </span>
          </>
        ) : null}
      </h2>
      {description ? (
        <p className="text-zinc-400 text-sm sm:text-base mt-3 max-w-2xl leading-relaxed">
          {description}
        </p>
      ) : null}
    </div>
  );
}
