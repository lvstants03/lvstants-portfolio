"use client";

import { useState, useEffect, startTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useScrollSpy } from "@/hooks/useScrollSpy";

interface HeaderProps {
  activeSection?: string;
  onNavigate?: (sectionId: string) => void;
}

const defaultSectionIds = ["home", "introduce", "skills", "projects", "certificates", "experience"];

const handleSmoothScroll = (elementId: string) => {
  const element = document.getElementById(elementId);
  if (element) {
    const offset = 84;
    const bodyRect = document.body.getBoundingClientRect().top;
    const elementRect = element.getBoundingClientRect().top;
    const offsetPosition = elementRect - bodyRect - offset;

    window.scrollTo({
      top: Math.max(0, offsetPosition),
      behavior: "smooth",
    });
  }
};

export default function Header({ activeSection, onNavigate }: HeaderProps) {
  const { t, i18n } = useTranslation();
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const isVi = i18n.language === "vi";
  const spyActiveSection = useScrollSpy(defaultSectionIds, { enabled: isHomePage, key: pathname });
  const currentActiveSection = activeSection || spyActiveSection || "home";

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
    document.body.style.overflow = "";
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 16;
      setScrolled((prev) => (prev !== isScrolled ? isScrolled : prev));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const navigationItems = [
    { id: "home", name: t("nav.home", { defaultValue: "Home" }) },
    { id: "introduce", name: t("nav.about", { defaultValue: "About" }) },
    { id: "skills", name: t("nav.skills", { defaultValue: "Skills" }) },
    { id: "projects", name: t("nav.projects", { defaultValue: "Projects" }) },
    { id: "experience", name: t("nav.experience", { defaultValue: "Experience" }) },
    { id: "certificates", name: t("nav.certificates", { defaultValue: "Credentials" }) },
  ];

  const toggleLanguage = (lang: "vi" | "en") => {
    i18n.changeLanguage(lang);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-[100] transition-all duration-300 ${
        scrolled
          ? "bg-canvas/85 backdrop-blur-xl border-b border-white/[0.08]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        {/* Brand Monogram */}
        <Link
          href="/"
          className="relative z-[110] inline-flex items-center gap-3 group"
          onClick={() => {
            if (isHomePage) handleSmoothScroll("home");
            setMobileMenuOpen(false);
          }}
        >
          <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/[0.12] bg-surface-1 flex items-center justify-center transition-colors group-hover:border-accent/50">
            <Image
              src="/logo.png"
              alt="LVSTANTS Logo"
              width={32}
              height={32}
              unoptimized
              className="w-full h-full object-cover"
              priority
            />
          </div>
          <span className="text-sm font-bold tracking-[-0.02em] text-ink-primary">
            LVSTANTS<span className="text-accent">.</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
          {navigationItems.map((item) => {
            const isActive = isHomePage && currentActiveSection === item.id;

            if (isHomePage) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    startTransition(() => {
                      onNavigate?.(item.id);
                    });
                    requestAnimationFrame(() => {
                      handleSmoothScroll(item.id);
                    });
                  }}
                  className={`relative px-3.5 py-2 text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
                    isActive ? "text-ink-primary" : "text-ink-muted hover:text-ink-primary"
                  }`}
                >
                  <span>{item.name}</span>
                  {isActive && (
                    <motion.span
                      layoutId="activeNavUnderline"
                      className="absolute left-3.5 right-3.5 bottom-0.5 h-[1.5px] bg-accent rounded-full"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                </button>
              );
            }

            const targetHref = item.id === "home" ? "/" : `/#${item.id}`;
            return (
              <Link
                key={item.id}
                href={targetHref}
                className="px-3.5 py-2 text-[13px] font-medium text-ink-muted hover:text-ink-primary transition-colors duration-200"
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Typographic Language Toggle + Contact CTA */}
        <div className="flex items-center gap-3 relative z-[110]">
          {/* Clean Typographic VI / EN Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center font-mono text-[11px] tracking-[0.12em] bg-white/[0.03] border border-white/[0.08] rounded-lg p-0.5"
          >
            <button
              type="button"
              onClick={() => toggleLanguage("vi")}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                isVi
                  ? "bg-white/[0.1] text-ink-primary font-semibold"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => toggleLanguage("en")}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                !isVi
                  ? "bg-white/[0.1] text-ink-primary font-semibold"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              EN
            </button>
          </div>

          {/* Primary Header Contact Link */}
          <Link
            href="/contact"
            className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
              pathname === "/contact"
                ? "bg-accent text-canvas"
                : "bg-white/[0.05] hover:bg-accent text-ink-primary hover:text-canvas border border-white/[0.1] hover:border-accent"
            }`}
          >
            <span>{isVi ? "Liên hệ" : "Contact"}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.08] text-ink-secondary hover:text-ink-primary transition-colors cursor-pointer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-4 h-4 text-accent" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="lg:hidden border-b border-white/[0.08] bg-canvas/98 backdrop-blur-2xl px-6 py-6 shadow-2xl"
          >
            <div className="flex flex-col divide-y divide-white/[0.06]">
              {navigationItems.map((item, idx) => {
                const isActive = isHomePage && currentActiveSection === item.id;
                const indexLabel = `0${idx}`;

                if (isHomePage) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        handleSmoothScroll(item.id);
                        onNavigate?.(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className="py-3.5 flex items-center justify-between text-left cursor-pointer group"
                    >
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-ink-muted tabular">
                          {indexLabel}
                        </span>
                        <span
                          className={`text-base font-medium transition-colors ${
                            isActive ? "text-accent" : "text-ink-primary group-hover:text-accent"
                          }`}
                        >
                          {item.name}
                        </span>
                      </span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
                    </button>
                  );
                }

                const targetHref = item.id === "home" ? "/" : `/#${item.id}`;
                return (
                  <Link
                    key={item.id}
                    href={targetHref}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3.5 flex items-center gap-3 text-base font-medium text-ink-primary hover:text-accent transition-colors"
                  >
                    <span className="font-mono text-[11px] text-ink-muted tabular">
                      {indexLabel}
                    </span>
                    <span>{item.name}</span>
                  </Link>
                );
              })}

              <div className="pt-5">
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-accent hover:bg-accent-hover text-canvas font-semibold text-sm transition-colors"
                >
                  <span>{isVi ? "Liên hệ hợp tác" : "Get in Touch"}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}