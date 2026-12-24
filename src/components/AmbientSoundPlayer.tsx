"use client";

import { useState, useRef, useEffect, useCallback, startTransition } from "react";
import { VolumeX } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

export default function AmbientSoundPlayer() {
  const { i18n } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasMountedIframe, setHasMountedIframe] = useState(false);
  const [origin, setOrigin] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const isVi = i18n.language === "vi";

  // Ham dieu chinh am luong Iframe qua postMessage
  const setVolumeLevel = useCallback((level: number) => {
    if (!iframeRef.current || !iframeRef.current.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "setVolume", args: [level] }),
      "*"
    );
  }, []);

  const startPlay = useCallback(() => {
    setHasMountedIframe(true);
    startTransition(() => {
      setIsPlaying(true);
    });
    if (!iframeRef.current || !iframeRef.current.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "playVideo", args: "" }),
      "*"
    );
    setVolumeLevel(50);
  }, [setVolumeLevel]);

  const stopPlay = useCallback(() => {
    startTransition(() => {
      setIsPlaying(false);
    });
    if (!iframeRef.current || !iframeRef.current.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
      "*"
    );
  }, []);

  const togglePlay = useCallback(() => {
    startTransition(() => {
      if (isPlaying) {
        stopPlay();
      } else {
        startPlay();
      }
    });
  }, [isPlaying, startPlay, stopPlay]);

  useEffect(() => {
    setIsReady(true);
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);

      // Lắng nghe lệnh từ Voice AI ("Bật nhạc" / "Tắt nhạc")
      const handleVoiceMusic = (e: Event) => {
        const ce = e as CustomEvent<{ play?: boolean }>;
        if (ce.detail?.play === true) {
          startPlay();
        } else if (ce.detail?.play === false) {
          stopPlay();
        } else {
          togglePlay();
        }
      };

      // Kỹ thuật Audio Ducking: Giảm âm lượng xuống 15% khi người dùng nói, khôi phục 50% khi xong
      const handleDuckMusic = (e: Event) => {
        const ce = e as CustomEvent<{ duck?: boolean }>;
        if (ce.detail?.duck) {
          setVolumeLevel(15);
        } else {
          setVolumeLevel(50);
        }
      };

      window.addEventListener("portfolio:toggle-music", handleVoiceMusic);
      window.addEventListener("portfolio:duck-music", handleDuckMusic);

      return () => {
        window.removeEventListener("portfolio:toggle-music", handleVoiceMusic);
        window.removeEventListener("portfolio:duck-music", handleDuckMusic);
      };
    }
  }, [setVolumeLevel, startPlay, stopPlay, togglePlay]);

  if (!isReady) return null;

  // URL YouTube embed với dynamic origin và enablejsapi
  const youtubeSrc = `https://www.youtube-nocookie.com/embed/XCRZQW3_Ur4?enablejsapi=1&loop=1&playlist=XCRZQW3_Ur4&playsinline=1${
    origin ? `&origin=${encodeURIComponent(origin)}` : ""
  }`;

  return (
    <>
      {hasMountedIframe && (
        <div
          className="fixed -top-[9999px] -left-[9999px] w-0 h-0 opacity-0 pointer-events-none overflow-hidden -z-10"
          aria-hidden="true"
        >
          <iframe
            ref={iframeRef}
            width="0"
            height="0"
            src={youtubeSrc}
            title="Ambient Music Player"
            allow="autoplay; encrypted-media; picture-in-picture"
            tabIndex={-1}
          />
        </div>
      )}

      <button
        type="button"
        onClick={togglePlay}
        title={isPlaying ? (isVi ? "Tắt nhạc nền" : "Mute ambient audio") : (isVi ? "Bật nhạc nền Lo-Fi" : "Play ambient Lo-Fi")}
        className={`inline-flex items-center gap-2 h-8 px-3 rounded-full text-[11px] font-mono transition-all duration-200 cursor-pointer ${
          isPlaying
            ? "bg-accent/15 text-accent"
            : "text-ink-secondary hover:text-ink-primary hover:bg-white/[0.06]"
        }`}
        aria-label="Toggle Ambient Music"
        aria-pressed={isPlaying}
      >
        {isPlaying ? (
          <div className="flex items-end gap-[2px] h-3 w-3 justify-center">
            <motion.div
              className="w-[2px] h-full bg-accent rounded-full origin-bottom"
              animate={{ scaleY: [0.3, 1, 0.4, 0.9, 0.3] }}
              transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
            />
            <motion.div
              className="w-[2px] h-full bg-accent rounded-full origin-bottom"
              animate={{ scaleY: [0.8, 0.3, 1, 0.5, 0.8] }}
              transition={{ repeat: Infinity, duration: 0.9, ease: "easeInOut", delay: 0.2 }}
            />
            <motion.div
              className="w-[2px] h-full bg-accent rounded-full origin-bottom"
              animate={{ scaleY: [0.4, 0.9, 0.3, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut", delay: 0.4 }}
            />
          </div>
        ) : (
          <VolumeX className="w-3.5 h-3.5" />
        )}
        <span className="hidden sm:inline tracking-wide">
          {isPlaying ? "Lo-Fi" : isVi ? "Nhạc" : "Audio"}
        </span>
      </button>
    </>
  );
}
