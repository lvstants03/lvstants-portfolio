"use client";

import { useEffect } from "react";
import HomeView from "./HomeSection";
import AboutSection from "./AboutSection";
import SkillsSection from "./SkillsSection";
import ProjectSections from "./ProjectsSections";
import CertificatesSection from "./CertificationSection";
import ExperienceSection from "./ExperienceSection";
import SpotlightEffect from "@/components/SpotlightEffect";
import ScrollProgressBar from "@/components/ScrollProgressBar";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { VerticalNav } from "@/components/VerticalNav";

const sectionIds = ["home", "introduce", "skills", "projects", "certificates", "experience"];

export default function Portfolio() {
  const activeSection = useScrollSpy(sectionIds);

  useEffect(() => {
    const hash = window.location.hash?.replace("#", "");
    if (!hash) return;

    const scrollToHash = () => {
      const el = document.getElementById(hash);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      }
    };

    const timer = window.setTimeout(scrollToHash, 80);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="Body-content bg-[#09090b] text-zinc-100 min-h-screen relative selection:bg-yellow-500/20 selection:text-yellow-400">
      
      {/* Top Subtle Scroll Indicator */}
      <ScrollProgressBar />

      {/* Ambient Grid & Subtle Spotlight */}
      <SpotlightEffect />

      {/* Vertical Navigation Indicator */}
      <VerticalNav activeSection={activeSection ?? undefined} sectionIds={sectionIds} />

      <div className="relative z-10">
        <section id="home" className="scroll-mt-28">
          <HomeView />
        </section>

        <section id="introduce" className="border-t border-zinc-900 scroll-mt-28">
          <AboutSection />
        </section>

        <section id="skills" className="border-t border-zinc-900 scroll-mt-28">
          <SkillsSection />
        </section>

        <section id="projects" className="border-t border-zinc-900 scroll-mt-28">
          <ProjectSections />
        </section>

        <section id="certificates" className="border-t border-zinc-900 scroll-mt-28">
          <CertificatesSection />
        </section>

        <section id="experience" className="border-t border-zinc-900/80 scroll-mt-28">
          <ExperienceSection />
        </section>
      </div>
    </div>
  );
}