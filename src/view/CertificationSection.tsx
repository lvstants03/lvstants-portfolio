"use client";

import { ArrowUpRight } from "lucide-react";
import certData from "@/data/certificates.json";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SectionHeader } from "@/components/ui/section-header";

interface Certificate {
  id: string | number;
  name: string;
  organization: string;
  image?: string;
  url?: string;
  category: string;
  description?: string;
  issueDate: {
    month: string | number;
    year: string | number;
  };
}

export default function CertificatesSection() {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const allCertificates = certData.certificates as Certificate[];

  return (
    <div className="py-24 md:py-32 bg-transparent relative text-ink-primary">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <SectionHeader
          index="05"
          phase="eclipse"
          badge={t("certificates.badge", { defaultValue: "ACCREDITATIONS & CREDENTIALS" })}
          title={t("certificates.title", { defaultValue: "Certificates" })}
          accent={`& ${t("certificates.subtitle", { defaultValue: "Recognitions" })}`}
          description={t("certificates.description", {
            defaultValue:
              "Chứng chỉ quốc tế từ các tổ chức và trường đại học hàng đầu về kỹ thuật phần mềm, UI/UX và quản lý dự án.",
          })}
        />

        {/* Indexed Credentials Ledger (Editorial List) */}
        <div className="border-y border-white/[0.08] divide-y divide-white/[0.08]">
          {allCertificates.map((cert, index) => (
            <motion.div
              key={cert.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : index * 0.04 }}
              className="py-6 sm:py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start md:items-center group hover:bg-white/[0.018] -mx-4 px-4 rounded-xl transition-colors duration-200"
            >
              {/* Index */}
              <div className="md:col-span-1 text-xs font-mono text-ink-muted tabular">
                0{index + 1}
              </div>

              {/* Certificate Name & Description */}
              <div className="md:col-span-6 space-y-1">
                <h3 className="text-base sm:text-lg font-semibold text-ink-primary tracking-tight group-hover:text-accent transition-colors leading-snug">
                  {cert.name}
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {t(`certificates.items.${cert.id}`, {
                    defaultValue: cert.description || "Chứng chỉ chuyên môn quốc tế.",
                  })}
                </p>
              </div>

              {/* Organization */}
              <div className="md:col-span-3 text-xs font-mono text-ink-secondary">
                {cert.organization}
              </div>

              {/* Date & Verify Link */}
              <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-4">
                <span className="text-xs font-mono text-ink-muted tabular">
                  {cert.issueDate.month}/{cert.issueDate.year}
                </span>

                {cert.url ? (
                  <a
                    href={cert.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono text-ink-secondary hover:text-accent transition-colors shrink-0"
                  >
                    <span>{t("certificates.verify_btn", { defaultValue: "Verify" })}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ) : (
                  <span className="text-xs font-mono text-ink-muted">
                    {t("certificates.updating", { defaultValue: "Documented" })}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}