import { useId } from "react";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
}

/**
 * LVSTANTS Orbital Crescent brand mark (Option 02).
 * Pure geometric vector calibrated for crisp rendering from 16px to 512px.
 */
export function BrandMark({ className }: BrandMarkProps) {
  const uid = useId().replace(/:/g, "");
  const goldId = `lvstants-gold-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("w-full h-full", className)}
    >
      <defs>
        <linearGradient id={goldId} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#F7DFA4" />
          <stop offset="48%" stopColor="#E5B85C" />
          <stop offset="100%" stopColor="#B98732" />
        </linearGradient>
      </defs>

      <ellipse
        cx="32"
        cy="33"
        rx="23"
        ry="8.2"
        transform="rotate(-24 32 33)"
        stroke={`url(#${goldId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="62 14"
      />
      <path
        fill={`url(#${goldId})`}
        d="M38.5 13.5C27.8 13.5 19.2 21.8 19.2 32C19.2 42.2 27.8 50.5 38.5 50.5C43.2 50.5 47.5 48.9 50.8 46.2C48.1 47.1 45.2 47.5 42.2 47.2C32.7 46.3 25.8 38.1 26.7 28.8C27.4 21.6 32.5 15.8 39.2 13.6C39.0 13.5 38.7 13.5 38.5 13.5Z"
      />
      <circle cx="46.5" cy="24.5" r="3" fill={`url(#${goldId})`} />
    </svg>
  );
}
