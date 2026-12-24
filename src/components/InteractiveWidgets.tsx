"use client";

import dynamic from "next/dynamic";

const AmbientSoundPlayer = dynamic(() => import("@/components/AmbientSoundPlayer"), {
  ssr: false,
});

const VoiceAIAssistant = dynamic(() => import("@/components/VoiceAIAssistant"), {
  ssr: false,
});

const HandGestureScroll = dynamic(() => import("@/components/HandGestureScroll"), {
  ssr: false,
});

export default function InteractiveWidgets() {
  return (
    <aside
      aria-label="Sensory Controls"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[90] flex flex-col items-end gap-2.5 pointer-events-none"
    >
      <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-surface-1/90 backdrop-blur-2xl border border-white/[0.1] shadow-[0_20px_48px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]">
        <AmbientSoundPlayer />
        <span className="hidden lg:block w-px h-4 bg-white/[0.09]" aria-hidden="true" />
        <HandGestureScroll />
        <span className="w-px h-4 bg-white/[0.09]" aria-hidden="true" />
        <VoiceAIAssistant />
      </div>
    </aside>
  );
}
