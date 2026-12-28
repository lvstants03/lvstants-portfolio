"use client";

import { useEffect } from "react";
import HomeView from "./HomeSection";
import AboutSection from "./AboutSection";
import SkillsSection from "./SkillsSection";
import ProjectSections from "./ProjectsSections";
import CertificatesSection from "./CertificationSection";
import ExperienceSection from "./ExperienceSection";
import ScrollProgressBar from "@/components/ScrollProgressBar";
import CosmicBackdrop from "@/components/CosmicBackdrop";

export default function Portfolio() {
  useEffect(() => {
    const hash = window.location.hash?.replace("#", "");
    if (!hash) return;

    const scrollToHash = () => {
      const el = document.getElementById(hash);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 84;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    };

    const timer = window.setTimeout(scrollToHash, 80);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="bg-canvas text-ink-primary min-h-screen relative">
      <CosmicBackdrop />
      <ScrollProgressBar />

      <div className="relative z-10">
        <section id="home" className="scroll-mt-24">
          <HomeView />
        </section>

        <section id="introduce" className="border-t border-white/[0.07] scroll-mt-24">
          <AboutSection />
        </section>

        <section id="skills" className="border-t border-white/[0.07] scroll-mt-24">
          <SkillsSection />
        </section>

        <section id="projects" className="border-t border-white/[0.07] scroll-mt-24">
          <ProjectSections />
        </section>

        <section id="experience" className="border-t border-white/[0.07] scroll-mt-24">
          <ExperienceSection />
        </section>

        <section id="certificates" className="border-t border-white/[0.07] scroll-mt-24">
          <CertificatesSection />
        </section>
      </div>
    </div>
  );
}