"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  Facebook,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";
import { PageHeader } from "@/components/ui/page-header";
import homeData from "@/data/home.json";

interface FaqItem {
  q: string;
  a: string;
}

export default function ContactPage() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const [copied, setCopied] = useState<string | null>(null);

  const c = "contact";
  const faqRaw = t(`${c}.faq.items`, { returnObjects: true }) as unknown;
  const faqItems: FaqItem[] = Array.isArray(faqRaw) ? (faqRaw as FaqItem[]) : [];

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const infoItems = [
    {
      key: "email",
      icon: Mail,
      label: t(`${c}.info.email`),
      value: homeData.email,
      href: `mailto:${homeData.email}`,
      copyable: true,
    },
    {
      key: "phone",
      icon: Phone,
      label: t(`${c}.info.phone`),
      value: homeData.phone,
      href: `tel:${homeData.phone}`,
      copyable: true,
    },
    {
      key: "location",
      icon: MapPin,
      label: t(`${c}.info.location`),
      value: homeData.location,
      href: undefined,
      copyable: false,
    },
    {
      key: "response",
      icon: Clock,
      label: t(`${c}.info.response`),
      value: t(`${c}.info.response_value`),
      href: undefined,
      copyable: false,
    },
  ];

  const socials = [
    { key: "github", icon: Github, href: homeData.github, label: "GitHub" },
    { key: "linkedin", icon: Linkedin, href: homeData.linkedin, label: "LinkedIn" },
    { key: "facebook", icon: Facebook, href: homeData.facebook, label: "Facebook" },
  ];

  return (
    <div className="min-h-screen pt-28 md:pt-36 pb-24 bg-transparent text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8 space-y-20">
        <PageHeader
          index="06"
          phase="full"
          eyebrow={t(`${c}.badge`, { defaultValue: "OBSERVATORY COMMS" })}
          title={t(`${c}.title_lead`, { defaultValue: "Let's" })}
          accent={t(`${c}.title_highlight`, { defaultValue: "Connect." })}
          description={t(`${c}.description`)}
          backHref="/"
          backLabel={isVi ? "Quay lại trang chủ" : "Back to Home"}
          meta={
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-1/90 border border-white/[0.08] text-[10px] font-mono uppercase tracking-[0.16em]">
              <span className="w-1.5 h-1.5 rounded-full bg-live shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
              <span className="text-live">SIGNAL OPEN</span>
              <span className="text-white/20">·</span>
              <span className="text-accent tabular">10.82°N · 106.63°E</span>
            </span>
          }
        />

        {/* Info Column + Form Column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Direct Channels — Observatory Comms Panel */}
          <div className="lg:col-span-5 relative surface-panel bg-surface-1/92 rounded-2xl p-6 sm:p-7 space-y-7">
            <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-ink-muted pb-3.5 border-b border-white/[0.07]">
              <span className="inline-flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>{t(`${c}.info.heading`)}</span>
              </span>
              <span className="text-accent tabular">UTC+7</span>
            </div>

            <dl className="divide-y divide-white/[0.08]">
              {infoItems.map(({ key, icon: Icon, label, value, href, copyable }) => (
                <div key={key} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Icon className="w-4 h-4 text-accent/80 shrink-0" />
                    <div className="min-w-0">
                      <dt className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-muted">
                        {label}
                      </dt>
                      <dd className="text-sm text-ink-primary mt-0.5 truncate">
                        {href ? (
                          <a href={href} className="hover:text-accent transition-colors">
                            {value}
                          </a>
                        ) : (
                          <span>{value}</span>
                        )}
                      </dd>
                    </div>
                  </div>

                  {copyable && (
                    <button
                      type="button"
                      onClick={() => handleCopy(key, value)}
                      aria-label={copied === key ? t(`${c}.info.copied`) : t(`${c}.info.copy`)}
                      title={copied === key ? t(`${c}.info.copied`) : t(`${c}.info.copy`)}
                      className="w-8 h-8 rounded-lg border border-white/[0.08] bg-canvas/70 hover:border-accent/50 flex items-center justify-center text-ink-muted hover:text-ink-primary transition-colors cursor-pointer shrink-0"
                    >
                      {copied === key ? (
                        <Check className="w-3.5 h-3.5 text-live" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              ))}
            </dl>

            <div className="pt-5 border-t border-white/[0.07] space-y-3">
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block">
                {t(`${c}.info.socials`)}
              </span>
              <div className="flex items-center gap-2">
                {socials.map(({ key, icon: Icon, href, label }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="w-10 h-10 rounded-xl border border-white/[0.08] bg-canvas/70 hover:bg-white/[0.07] hover:border-accent/45 flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>

        {/* FAQ — Clean Hairline Accordion */}
        {faqItems.length > 0 && (
          <section className="pt-12 border-t border-white/[0.08] space-y-6">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted block">
              {t(`${c}.faq.heading`)}
            </span>
            <div className="border-y border-white/[0.08] divide-y divide-white/[0.08]">
              {faqItems.map((item, idx) => (
                <details key={idx} className="group py-5">
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-base font-medium text-ink-primary [&::-webkit-details-marker]:hidden">
                    <span className="flex items-baseline gap-4">
                      <span className="text-xs font-mono text-ink-muted tabular">0{idx + 1}</span>
                      <span className="group-hover:text-accent transition-colors">{item.q}</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-ink-muted shrink-0 transition-transform group-open:rotate-180 group-open:text-accent" />
                  </summary>
                  <p className="mt-3 pl-9 text-sm text-ink-secondary leading-[1.7] max-w-3xl">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
