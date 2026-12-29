"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ArrowRight, CalendarClock, Mail } from "lucide-react";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { PageHeader } from "@/components/ui/page-header";

export type LegalDocKey = "privacy" | "terms";

interface LegalSection {
  id: string;
  heading: string;
  body?: string[];
  bullets?: string[];
}

interface LegalDocumentProps {
  docKey: LegalDocKey;
}

export default function LegalDocument({ docKey }: LegalDocumentProps) {
  const { t, i18n } = useTranslation();

  const base = `legal.${docKey}` as const;
  const sections = useMemo<LegalSection[]>(() => {
    const raw = t(`${base}.sections`, { returnObjects: true }) as unknown;
    return Array.isArray(raw) ? (raw as LegalSection[]) : [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, t, i18n.language]);

  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections]);
  const activeId = useScrollSpy(sectionIds, 140);

  const handleTocClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 bg-transparent text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8 space-y-16">
        <PageHeader
          index={docKey === "privacy" ? "L1" : "L2"}
          phase="eclipse"
          eyebrow={t(`${base}.badge`)}
          title={t(`${base}.title_lead`)}
          accent={t(`${base}.title_highlight`)}
          description={t(`${base}.description`)}
          backHref="/"
          backLabel={t("legal.common.back_home")}
          meta={
            <span className="inline-flex items-center gap-2 text-xs font-mono text-ink-muted">
              <CalendarClock className="w-3.5 h-3.5 text-accent" />
              <span>
                {t("legal.common.updated_label")}:{" "}
                <span className="text-ink-primary">{t("legal.common.updated_date")}</span>
              </span>
            </span>
          }
        />

        {/* Body: Sticky Hairline TOC + Editorial Sections */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          <aside className="md:col-span-4 lg:col-span-3 md:sticky md:top-28">
            <nav aria-label={t("legal.common.toc")}>
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block mb-4">
                {t("legal.common.toc")}
              </span>
              <ol className="border-l border-white/[0.08] space-y-0.5">
                {sections.map((s, idx) => {
                  const isActive = activeId === s.id;
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        onClick={(e) => handleTocClick(e, s.id)}
                        className={`relative flex items-start gap-2.5 pl-4 py-2 text-xs transition-colors ${
                          isActive
                            ? "text-ink-primary font-medium"
                            : "text-ink-muted hover:text-ink-primary"
                        }`}
                      >
                        <span
                          className={`absolute left-[-1px] top-0 bottom-0 w-[2px] transition-colors ${
                            isActive ? "bg-accent" : "bg-transparent"
                          }`}
                        />
                        <span className="font-mono text-[10px] mt-0.5 tabular opacity-70">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span>{s.heading}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </aside>

          <div className="md:col-span-8 lg:col-span-9 divide-y divide-white/[0.08]">
            {sections.map((s, idx) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-28 py-9 first:pt-0 space-y-4"
              >
                <div className="flex items-baseline gap-3">
                  <span className="text-xs font-mono text-accent tabular">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-semibold text-ink-primary tracking-tight">
                    {s.heading}
                  </h2>
                </div>

                {s.body?.map((p, i) => (
                  <p key={`p-${i}`} className="text-ink-secondary text-sm sm:text-[15px] leading-[1.75]">
                    {p}
                  </p>
                ))}

                {s.bullets && s.bullets.length > 0 && (
                  <ul className="space-y-2.5 pt-1">
                    {s.bullets.map((b, i) => (
                      <li
                        key={`b-${i}`}
                        className="flex items-start gap-3 text-ink-secondary text-sm sm:text-[15px] leading-[1.7]"
                      >
                        <span
                          className="w-3 h-px bg-accent/70 mt-[12px] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* Footer CTA */}
            <div className="pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-ink-primary">
                  {t("legal.common.cta_title")}
                </h3>
                <p className="text-ink-secondary text-sm">{t("legal.common.cta_desc")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-xs transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>{t("legal.common.cta_button")}</span>
                </Link>
                <Link
                  href={t(`${base}.related_href`)}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.1] text-ink-primary text-xs transition-colors group"
                >
                  <span>
                    {t("legal.common.related")}: {t(`${base}.related_label`)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
