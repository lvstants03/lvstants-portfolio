"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import homeData from "@/data/home.json";
import {
  CONTACT_LIMITS,
  CONTACT_SUBJECTS,
  ContactErrors,
  ContactPayload,
  normalizeContactPayload,
  validateContact,
} from "@/lib/contactValidation";

type Status = "idle" | "sending" | "success" | "error";
type ErrorCode = "generic" | "rate_limit" | "not_configured";

const INITIAL: ContactPayload = { name: "", email: "", subject: "", message: "", website: "" };

const inputBase =
  "w-full px-4 py-3 rounded-xl bg-canvas border text-sm text-ink-primary placeholder:text-ink-muted outline-none transition-colors";
const inputOk = "border-white/[0.1] hover:border-white/[0.2] focus:border-accent/70";
const inputErr = "border-danger/70 focus:border-danger";

export default function ContactForm() {
  const { t, i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const [values, setValues] = useState<ContactPayload>(INITIAL);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [errorCode, setErrorCode] = useState<ErrorCode>("generic");

  const f = "contact.form";

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    const next = { ...values, [name]: value };
    setValues(next);
    if (touched[name]) {
      setErrors(validateContact(normalizeContactPayload(next)));
    }
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
    setErrors(validateContact(normalizeContactPayload(values)));
  };

  const buildMailto = () => {
    const subjectLabel = values.subject ? t(`${f}.subjects.${values.subject}`) : "Portfolio";
    const subject = encodeURIComponent(`[Portfolio] ${subjectLabel} - ${values.name}`);
    const body = encodeURIComponent(`${values.message}\n\n${values.name} <${values.email}>`);
    return `mailto:${homeData.email}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload = normalizeContactPayload(values);
    const validation = validateContact(payload);
    setErrors(validation);
    setTouched({ name: true, email: true, subject: true, message: true });
    if (Object.keys(validation).length > 0) return;

    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));

      if (res.ok && json.success) {
        setStatus("success");
        setValues(INITIAL);
        setTouched({});
        setErrors({});
        return;
      }

      if (res.status === 422 && json.errors) {
        setErrors(json.errors as ContactErrors);
        setStatus("idle");
        return;
      }

      setErrorCode(
        res.status === 429 ? "rate_limit" : res.status === 503 ? "not_configured" : "generic"
      );
      setStatus("error");
    } catch {
      setErrorCode("generic");
      setStatus("error");
    }
  };

  const fieldError = (name: keyof ContactErrors) =>
    touched[name] && errors[name]
      ? t(`${f}.errors.${errors[name]}` as never, { defaultValue: String(errors[name]) })
      : null;

  const renderError = (name: keyof ContactErrors) => {
    const msg = fieldError(name);
    return msg ? (
      <p id={`${name}-error`} className="flex items-center gap-1.5 text-xs text-danger mt-1.5">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{String(msg)}</span>
      </p>
    ) : null;
  };

  return (
    <div className="relative surface-panel bg-surface-1/94 rounded-2xl p-6 sm:p-8 overflow-hidden">
      {/* Architectural Observatory Corner Brackets */}
      <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-2.5 h-2.5 border-t border-l border-accent/45" />
      <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-2.5 h-2.5 border-t border-r border-accent/45" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-2.5 h-2.5 border-b border-l border-accent/45" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-2.5 h-2.5 border-b border-r border-accent/45" />

      <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-white/[0.07] text-[11px] font-sans font-medium text-ink-muted">
        <span className="inline-flex items-center gap-2 uppercase tracking-[0.12em]">
          <span className="w-1.5 h-1.5 rounded-full bg-live shadow-[0_0_8px_rgba(52,211,153,0.75)]" />
          <span>{isVi ? "Trạm Truyền Tin · Phản hồi trong 24h" : "Transmission Console · Reply within 24h"}</span>
        </span>
        <span className="font-mono text-accent tabular hidden sm:inline">UTC+7</span>
      </div>

      <AnimatePresence mode="wait">
        {status === "success" ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex flex-col items-center justify-center text-center py-12 space-y-4"
          >
            <div className="w-12 h-12 rounded-xl bg-live/10 border border-live/25 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-live" />
            </div>
            <h3 className="text-xl font-semibold text-ink-primary">{t(`${f}.success_title`)}</h3>
            <p className="text-ink-secondary text-sm max-w-sm leading-relaxed">
              {t(`${f}.success_desc`)}
            </p>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="mt-2 h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-ink-primary text-xs font-medium transition-colors cursor-pointer"
            >
              {t(`${f}.send_another`)}
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6"
          >
            <div className="space-y-1 pb-4 border-b border-white/[0.08]">
              <h2 className="text-xl font-semibold text-ink-primary tracking-tight">
                {t(`${f}.heading`)}
              </h2>
              <p className="text-sm text-ink-secondary">{t(`${f}.subheading`)}</p>
            </div>

            {/* Honeypot */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={values.website}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="name"
                  className="block text-xs font-sans font-medium text-ink-secondary mb-2"
                >
                  {t(`${f}.name`)}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={CONTACT_LIMITS.nameMax}
                  placeholder={t(`${f}.name_placeholder`)}
                  value={values.name}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={!!fieldError("name")}
                  aria-describedby={fieldError("name") ? "name-error" : undefined}
                  className={`${inputBase} ${fieldError("name") ? inputErr : inputOk}`}
                />
                {renderError("name")}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-sans font-medium text-ink-secondary mb-2"
                >
                  {t(`${f}.email`)}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder={t(`${f}.email_placeholder`)}
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={!!fieldError("email")}
                  aria-describedby={fieldError("email") ? "email-error" : undefined}
                  className={`${inputBase} ${fieldError("email") ? inputErr : inputOk}`}
                />
                {renderError("email")}
              </div>
            </div>

            <div>
              <label
                htmlFor="subject"
                className="block text-xs font-sans font-medium text-ink-secondary mb-2"
              >
                {t(`${f}.subject`)}
              </label>
              <select
                id="subject"
                name="subject"
                value={values.subject}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!fieldError("subject")}
                aria-describedby={fieldError("subject") ? "subject-error" : undefined}
                className={`${inputBase} ${fieldError("subject") ? inputErr : inputOk} cursor-pointer ${
                  values.subject ? "" : "text-ink-muted"
                }`}
              >
                <option value="" disabled>
                  {t(`${f}.subject_placeholder`)}
                </option>
                {CONTACT_SUBJECTS.map((s) => (
                  <option key={s} value={s} className="bg-surface-1 text-ink-primary">
                    {t(`${f}.subjects.${s}`)}
                  </option>
                ))}
              </select>
              {renderError("subject")}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="message"
                  className="block text-xs font-sans font-medium text-ink-secondary"
                >
                  {t(`${f}.message`)}
                </label>
                <span
                  className={`text-[11px] font-mono tabular ${
                    values.message.length > CONTACT_LIMITS.messageMax
                      ? "text-danger"
                      : "text-ink-muted"
                  }`}
                >
                  {values.message.length}/{CONTACT_LIMITS.messageMax}
                </span>
              </div>
              <textarea
                id="message"
                name="message"
                rows={5}
                maxLength={CONTACT_LIMITS.messageMax}
                placeholder={t(`${f}.message_placeholder`)}
                value={values.message}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={!!fieldError("message")}
                aria-describedby={fieldError("message") ? "message-error" : undefined}
                className={`${inputBase} ${fieldError("message") ? inputErr : inputOk} resize-y min-h-[140px]`}
              />
              {renderError("message")}
            </div>

            {status === "error" && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-danger/10 border border-danger/30 text-xs text-danger">
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {t(
                    errorCode === "rate_limit"
                      ? `${f}.error_rate_limit`
                      : errorCode === "not_configured"
                      ? `${f}.error_not_configured`
                      : `${f}.error_generic`
                  )}
                </span>
                {errorCode !== "rate_limit" && (
                  <a
                    href={buildMailto()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-1 border border-white/[0.1] text-ink-primary whitespace-nowrap transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {t(`${f}.fallback_mailto`)}
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-xs text-ink-muted leading-relaxed">
                {t(`${f}.privacy_note`)}{" "}
                <Link href="/privacy-policy" className="text-accent hover:underline">
                  {t(`${f}.privacy_link`)}
                </Link>
                .
              </p>
              <button
                type="submit"
                disabled={status === "sending"}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 disabled:cursor-not-allowed text-canvas font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {status === "sending" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {t(`${f}.sending`)}
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    {t(`${f}.submit`)}
                  </>
                )}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
