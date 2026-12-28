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
import EclipseHorizonDivider from "@/components/EclipseHorizonDivider";
import LunarTransitRail from "@/components/LunarTransitRail";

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
      <LunarTransitRail />

      <div className="relative z-10">
        <section id="home" className="scroll-mt-24">
          <HomeView />
        </section>

        <EclipseHorizonDivider nextIndex="01" angleLabel="052°" />

        <section id="introduce" className="scroll-mt-24">
          <AboutSection />
        </section>

        <EclipseHorizonDivider nextIndex="02" angleLabel="090°" />

        <section id="skills" className="scroll-mt-24">
          <SkillsSection />
        </section>

        <EclipseHorizonDivider nextIndex="03" angleLabel="132°" />

        <section id="projects" className="scroll-mt-24">
          <ProjectSections />
        </section>

        <EclipseHorizonDivider nextIndex="04" angleLabel="180°" />

        <section id="experience" className="scroll-mt-24">
          <ExperienceSection />
        </section>

        <EclipseHorizonDivider nextIndex="05" angleLabel="270°" />

        <section id="certificates" className="scroll-mt-24">
          <CertificatesSection />
        </section>
      </div>
    </div>
  );
}