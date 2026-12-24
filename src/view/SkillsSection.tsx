"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { getTechnologyIcon, getTechnologyColor } from "../utils/technology";
import { SectionHeader } from "@/components/ui/section-header";
import { TechChip } from "@/components/ui/chip";

interface SkillPillarConfig {
  id: "frontend" | "backend" | "database" | "architecture";
  technologies: string[];
}

const skillPillars: SkillPillarConfig[] = [
  {
    id: "frontend",
    technologies: [
      "Next.js 15",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "TanStack Query",
      "Zustand",
      "Zod",
      "WCAG",
    ],
  },
  {
    id: "backend",
    technologies: [
      "Node.js",
      "Express.js",
      "NestJS",
      "Python (FastAPI)",
      "RESTful APIs",
      "Socket.IO",
      "WebSockets",
      "Redis Pub/Sub",
    ],
  },
  {
    id: "database",
    technologies: [
      "PostgreSQL",
      "MSSQL",
      "Knex.js",
      "MongoDB",
      "Redis",
      "Docker",
      "Docker Compose",
      "Nginx",
      "Git",
    ],
  },
  {
    id: "architecture",
    technologies: [
      "Web Serial API",
      "VT-200 Scale",
      "3-Cam Live View",
      "OCR Gate",
      "BKAV e-Invoice",
      "TCBS API",
    ],
  },
];

export default function SkillsSection() {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="py-24 md:py-32 bg-canvas text-ink-primary relative">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="02"
          badge={t("skills.badge", { defaultValue: "TECHNICAL EXPERTISE" })}
          title={t("skills.title", { defaultValue: "Skills &" })}
          accent={t("skills.subtitle", { defaultValue: "Tech Matrix" })}
          description={t("skills.description", {
            defaultValue:
              "Tập hợp các năng lực kỹ thuật cốt lõi, kiến trúc hệ thống phân tán và quy trình kỹ thuật chuẩn mực.",
          })}
        />

        {/* Unified 2x2 Hairline Architectural Matrix */}
        <div className="rounded-2xl border border-white/[0.08] bg-surface-1/70 overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-white/[0.08]">
          {skillPillars.map((pillar, idx) => {
            const title = t(`skills.pillars.${pillar.id}.title`);
            const desc = t(`skills.pillars.${pillar.id}.desc`);
            const exp = t(`skills.pillars.${pillar.id}.exp`);
            const rawCaps = t(`skills.pillars.${pillar.id}.capabilities`, { returnObjects: true });
            const capabilities = Array.isArray(rawCaps) ? (rawCaps as string[]) : [];

            const borderClasses = [
              idx >= 2 ? "md:border-t md:border-white/[0.08]" : "",
              idx % 2 === 1 ? "md:border-l md:border-white/[0.08]" : "",
            ].join(" ");

            return (
              <motion.div
                key={pillar.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : idx * 0.06 }}
                className={`p-7 sm:p-9 flex flex-col justify-between gap-7 hover:bg-white/[0.015] transition-colors duration-300 ${borderClasses}`}
              >
                <div className="space-y-5">
                  {/* Top Row: Index + Tenure */}
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-accent tabular">0{idx + 1}</span>
                    <span className="text-ink-muted uppercase tracking-[0.14em]">{exp}</span>
                  </div>

                  {/* Title & Subtitle */}
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold text-ink-primary tracking-[-0.02em]">
                      {title}
                    </h3>
                    <p className="text-sm text-ink-secondary leading-[1.65]">{desc}</p>
                  </div>

                  {/* Capabilities with Hairline Dashes */}
                  <ul className="space-y-2.5 pt-2">
                    {capabilities.map((cap, cIdx) => (
                      <li
                        key={cIdx}
                        className="flex items-start gap-3 text-sm text-ink-secondary leading-relaxed"
                      >
                        <span
                          className="w-3 h-px bg-accent/70 mt-[11px] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tech Stack Chips */}
                <div className="pt-5 border-t border-white/[0.07] flex flex-wrap gap-2">
                  {pillar.technologies.map((tech) => {
                    const TechIcon = getTechnologyIcon(tech);
                    return (
                      <TechChip
                        key={tech}
                        icon={<TechIcon className={`w-3.5 h-3.5 ${getTechnologyColor(tech)}`} />}
                        label={tech}
                      />
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}