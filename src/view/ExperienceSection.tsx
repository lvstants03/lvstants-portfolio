"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import experienceData from "@/data/experience.json";
import { SectionHeader } from "@/components/ui/section-header";
import { TechChip } from "@/components/ui/chip";

export default function ExperienceSection() {
  const { t, i18n } = useTranslation();
  const experiences = experienceData.workExperience;
  const [selectedId, setSelectedId] = useState(experiences[0]?.id || "");
  const expPrefix = "experience";

  const currentExp = experiences.find((e) => e.id === selectedId) || experiences[0];

  return (
    <div className="py-24 md:py-32 bg-transparent text-ink-primary relative">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="04"
          phase="full"
          badge={t(`${expPrefix}.badge`, { defaultValue: "CAREER TIMELINE" })}
          title={t(`${expPrefix}.title`, { defaultValue: "Work" })}
          accent={t(`${expPrefix}.subtitle`, { defaultValue: "Experience" })}
          description={t(`${expPrefix}.description`, {
            defaultValue:
              "Kinh nghiệm tích lũy qua các dự án doanh nghiệp thực tế và giải pháp phần mềm quy mô lớn.",
          })}
        />

        {/* Editorial Split Trajectory Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Sticky Trajectory Rail */}
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block mb-5">
              {t(`${expPrefix}.select_position`, { defaultValue: "Positions" })}
            </span>

            <div className="border-l border-white/[0.1] space-y-1 ml-1">
              {experiences.map((exp, idx) => {
                const isSelected = exp.id === currentExp.id;
                const roleName = t(`${expPrefix}.items.${exp.id}.role`, { defaultValue: exp.role });
                const companyShort = t(`${expPrefix}.items.${exp.id}.company_short`, {
                  defaultValue: exp.company,
                });
                const periodText = t(`${expPrefix}.items.${exp.id}.period`, {
                  defaultValue: exp.period,
                });

                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setSelectedId(exp.id)}
                    className={`relative w-full text-left pl-6 pr-4 py-4 rounded-r-xl transition-colors duration-200 cursor-pointer group ${
                      isSelected ? "bg-surface-1/80 backdrop-blur-sm" : "hover:bg-white/[0.02]"
                    }`}
                  >
                    {/* Celestial Node Marker on Trajectory Rail */}
                    <span
                      className={`absolute -left-[5px] top-6 w-2.5 h-2.5 rounded-full border transition-all ${
                        isSelected
                          ? "bg-accent border-accent shadow-[0_0_12px_rgba(229,184,92,0.75)]"
                          : "bg-canvas border-white/25 group-hover:border-accent/60"
                      }`}
                    />
                    <span
                      className={`absolute left-[-1px] top-0 bottom-0 w-[2px] transition-colors ${
                        isSelected ? "bg-accent/80" : "bg-transparent"
                      }`}
                    />

                    <div className="flex items-center gap-2.5 text-[11px] font-mono mb-1.5 tabular">
                      <span className={isSelected ? "text-accent" : "text-ink-muted"}>
                        0{idx + 1}
                      </span>
                      <span className="text-white/20">·</span>
                      <span className={isSelected ? "text-ink-primary" : "text-ink-muted"}>
                        {periodText}
                      </span>
                    </div>

                    <div
                      className={`text-base font-semibold tracking-tight transition-colors ${
                        isSelected
                          ? "text-ink-primary"
                          : "text-ink-secondary group-hover:text-ink-primary"
                      }`}
                    >
                      {roleName}
                    </div>

                    <div className="text-xs text-ink-muted mt-1 truncate">{companyShort}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Open Editorial Canvas */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentExp.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="space-y-9"
              >
                {/* Position Header */}
                <div className="pb-7 border-b border-white/[0.08] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                      <span className="text-accent uppercase tracking-[0.14em] font-medium">
                        {t(`${expPrefix}.items.${currentExp.id}.role`, {
                          defaultValue: currentExp.role,
                        })}
                      </span>
                      <span className="text-white/20">/</span>
                      <span className="text-ink-secondary tabular">
                        {t(`${expPrefix}.items.${currentExp.id}.period`, {
                          defaultValue: currentExp.period,
                        })}
                      </span>
                    </div>

                    {currentExp.website && (
                      <a
                        href={currentExp.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-secondary hover:text-accent transition-colors"
                      >
                        <span>
                          {t(`${expPrefix}.company_website`, { defaultValue: "Company Website" })}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  <div>
                    <h3 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-[-0.025em] leading-snug">
                      {t(`${expPrefix}.items.${currentExp.id}.company`, {
                        defaultValue: currentExp.company,
                      })}
                    </h3>
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted mt-2">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>
                        {t(`${expPrefix}.items.${currentExp.id}.location`, {
                          defaultValue: currentExp.location,
                        })}
                      </span>
                    </div>
                  </div>

                  <p className="text-[15px] sm:text-base text-ink-secondary leading-[1.7] border-l-2 border-accent/60 pl-4">
                    {t(`${expPrefix}.items.${currentExp.id}.summary`, {
                      defaultValue: currentExp.summary,
                    })}
                  </p>
                </div>

                {/* Deliverables — Clean Hairline Blocks */}
                <div className="space-y-8">
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block">
                    {t(`${expPrefix}.deliverables`, { defaultValue: "Key Projects & Deliverables" })}
                  </span>

                  <div className="divide-y divide-white/[0.08]">
                    {currentExp.projects.map((proj, pIdx) => {
                      const translatedProjName = t(
                        `${expPrefix}.items.${currentExp.id}.projects.${pIdx}.name`,
                        { defaultValue: proj.name }
                      );
                      const translatedResList = t(
                        `${expPrefix}.items.${currentExp.id}.projects.${pIdx}.responsibilities` as never,
                        { returnObjects: true, defaultValue: proj.responsibilities }
                      ) as unknown;
                      const resItems = Array.isArray(translatedResList)
                        ? translatedResList
                        : proj.responsibilities;
                      const projUrl = "url" in proj ? (proj as { url?: string }).url : undefined;

                      return (
                        <div key={pIdx} className="py-7 first:pt-0 last:pb-0 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <h4 className="text-lg font-semibold text-ink-primary tracking-tight">
                              {translatedProjName}
                            </h4>
                            {projUrl && (
                              <a
                                href={projUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-mono text-live hover:underline"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-live" />
                                <span>
                                  {i18n.language === "vi" ? "Đường dẫn sản phẩm" : "Product Link"}
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>

                          <ul className="space-y-2.5">
                            {resItems.map((res: string, rIdx: number) => (
                              <li
                                key={rIdx}
                                className="flex items-start gap-3 text-sm sm:text-[15px] text-ink-secondary leading-[1.7]"
                              >
                                <span
                                  className="w-3 h-px bg-accent/70 mt-[12px] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{res}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {proj.techStack.map((tech) => (
                              <TechChip key={tech} label={tech} />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Takeaways */}
                {(() => {
                  const translatedTakeaways = t(
                    `${expPrefix}.items.${currentExp.id}.takeaways` as never,
                    { returnObjects: true, defaultValue: currentExp.keyTakeaways || [] }
                  ) as unknown;
                  const takeawayItems = Array.isArray(translatedTakeaways)
                    ? translatedTakeaways
                    : currentExp.keyTakeaways || [];

                  return takeawayItems.length > 0 ? (
                    <div className="pt-7 border-t border-white/[0.08]">
                      <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block mb-3.5">
                        {t(`${expPrefix}.takeaways_label`, {
                          defaultValue: "Core Takeaways",
                        })}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {takeawayItems.map((item: string, tIdx: number) => (
                          <span
                            key={tIdx}
                            className="px-3 py-1.5 rounded-md bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-ink-secondary"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null;
                })()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}