"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function InteractiveTerminal() {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "tech" | "contact">("profile");

  const terminalTabs = {
    profile: `{
  "name": "Ly Van My",
  "alias": "LVSTANTS",
  "role": "Full-Stack Software Engineer",
  "company": "CEH Technology Platform JSC",
  "education": "FPT University (11/2021 - 05/2026)",
  "hometown": "Sa Dec, Dong Thap, Vietnam",
  "location": "Ho Chi Minh City, Vietnam",
  "languages": ["Vietnamese (Native)", "English (Intermediate)"]
}`,
    tech: `// Core Technical Matrix (CV)
const TechStack = {
  frontend: ["Next.js 15", "React 19", "TypeScript", "TanStack Query", "Zustand", "Zod"],
  backend: ["Node.js", "Express.js", "NestJS", "Python (FastAPI)", "Socket.IO", "Redis Pub/Sub"],
  databases: ["PostgreSQL", "MSSQL", "Knex.js", "MongoDB", "Docker Compose", "Nginx"],
  integrations: ["Web Serial API", "Multi-Cam Live", "OCR Automation", "BKAV e-Invoice", "TCBS API"]
};`,
    contact: `curl -X POST https://lvstants-portfolio.vercel.app/api/contact \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "lyvanmy357@gmail.com",
    "phone": "0915 461 265",
    "github": "https://github.com/lvstants03"
  }'`,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(terminalTabs[activeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="surface-panel rounded-2xl overflow-hidden font-mono text-xs text-ink-secondary">
      {/* Minimal Terminal Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-white/[0.02] border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          <span className="text-[11px] text-ink-muted ml-1.5 select-none hidden sm:inline">
            lvstants@observatory:~
          </span>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-0.5 bg-canvas/80 p-0.5 rounded-lg border border-white/[0.08]">
          {(["profile", "tech", "contact"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1 rounded-md text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                activeTab === tab
                  ? "bg-white/[0.1] text-ink-primary font-medium"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Copy Button */}
        <button
          type="button"
          onClick={handleCopy}
          className="p-1.5 rounded-md hover:bg-white/[0.06] text-ink-muted hover:text-ink-primary transition-colors cursor-pointer"
          title="Copy to clipboard"
          aria-label="Copy snippet"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-live" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Terminal Body */}
      <div className="p-5 overflow-x-auto text-xs leading-[1.7] bg-canvas/60">
        <div className="flex items-center gap-2 text-ink-muted mb-3 select-none">
          <span className="text-accent">$</span>
          <span>cat {activeTab}.json</span>
        </div>
        <pre className="text-ink-primary/90 font-mono whitespace-pre-wrap">
          <code>{terminalTabs[activeTab]}</code>
        </pre>
      </div>
    </div>
  );
}
