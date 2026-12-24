import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TechChipProps {
  icon?: ReactNode;
  label: string;
  className?: string;
}

export function TechChip({ icon, label, className }: TechChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.18] text-ink-secondary hover:text-ink-primary text-xs font-mono rounded-md transition-colors duration-200",
        className
      )}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
