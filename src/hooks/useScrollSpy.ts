"use client";

import { useEffect, useState, useRef } from "react";

interface ScrollSpyOptions {
  offset?: number;
  enabled?: boolean;
  key?: string;
}

export function useScrollSpy(
  ids: string[],
  offsetOrOptions: number | ScrollSpyOptions = 150
) {
  const offset =
    typeof offsetOrOptions === "number"
      ? offsetOrOptions
      : (offsetOrOptions.offset ?? 150);
  const enabled =
    typeof offsetOrOptions === "number"
      ? true
      : (offsetOrOptions.enabled ?? true);
  const key =
    typeof offsetOrOptions === "number" ? "" : (offsetOrOptions.key ?? "");

  const [activeId, setActiveId] = useState<string | null>(
    enabled ? (ids[0] ?? null) : null
  );
  const tickingRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      setActiveId(null);
      return;
    }

    const updateActiveSection = () => {
      const elements = ids
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => el !== null)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

      if (elements.length === 0) return;

      const scrolledToBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80;
      if (scrolledToBottom) {
        setActiveId(elements[elements.length - 1].id);
        return;
      }

      let currentId = elements[0].id;
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset) {
          currentId = el.id;
        }
      }

      setActiveId((prev) => (prev !== currentId ? currentId : prev));
    };

    const handleScroll = () => {
      if (!tickingRef.current) {
        window.requestAnimationFrame(() => {
          updateActiveSection();
          tickingRef.current = false;
        });
        tickingRef.current = true;
      }
    };

    updateActiveSection();
    const initTimer = window.setTimeout(updateActiveSection, 250);

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [ids, offset, enabled, key]);

  return activeId;
}
