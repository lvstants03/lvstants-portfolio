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
        "inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950/90 border border-zinc-800 hover:border-yellow-500/35 text-zinc-300 hover:text-white text-xs font-mono font-medium rounded-lg transition-colors",
        className
      )}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
