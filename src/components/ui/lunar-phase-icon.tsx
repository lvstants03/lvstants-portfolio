import { cn } from "@/lib/utils";

export type LunarPhase = "crescent" | "quarter" | "gibbous" | "full" | "eclipse";

interface LunarPhaseIconProps {
  phase?: LunarPhase;
  className?: string;
}

/**
 * Minimalist astronomical moon-phase glyph used as a progressive visual signature
 * across sections (01 Crescent -> 02 Quarter -> 03 Gibbous -> 04 Full -> 05 Eclipse).
 */
export function LunarPhaseIcon({ phase = "crescent", className }: LunarPhaseIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("w-3.5 h-3.5 shrink-0", className)}
    >
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />

      {phase === "crescent" && (
        <path
          d="M9.4 2.15A6 6 0 1 0 13.3 11.4A4.9 4.9 0 0 1 9.4 2.15Z"
          fill="currentColor"
        />
      )}

      {phase === "quarter" && (
        <path d="M8 1.75A6.25 6.25 0 0 0 8 14.25V1.75Z" fill="currentColor" />
      )}

      {phase === "gibbous" && (
        <path
          d="M8 1.75A6.25 6.25 0 1 0 8 14.25C10.4 13.4 11.8 10.9 11.8 8C11.8 5.1 10.4 2.6 8 1.75Z"
          fill="currentColor"
        />
      )}

      {phase === "full" && <circle cx="8" cy="8" r="5" fill="currentColor" />}

      {phase === "eclipse" && (
        <>
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.25" />
          <circle cx="8" cy="8" r="3.4" fill="#0A0A0B" />
        </>
      )}
    </svg>
  );
}
