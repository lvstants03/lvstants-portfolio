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
  "role": "Full-stack Software Engineer",
  "education": "FPT University HCM",
  "status": "Available for enterprise challenges",
  "location": "Ho Chi Minh City, VN"
}`,
    tech: `// Core Engineering Matrix
const TechStack = {
  frontend: ["Next.js 15", "React 19", "TypeScript", "Tailwind CSS"],
  backend: [".NET 9.0", "NestJS", "Node.js", "Microservices"],
  database: ["PostgreSQL", "SQL Server", "Redis", "MongoDB"],
  systems: ["Docker", "2D BA Map", "Web Serial IoT", "CI/CD"]
};`,
    contact: `curl -X POST https://lvstants-portfolio.vercel.app/api/contact \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "lyvanmy357@gmail.com",
    "github": "https://github.com/lvstants03",
    "note": "Let us build something enduring."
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
            lvstants@studio:~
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
