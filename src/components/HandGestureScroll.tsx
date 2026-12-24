"use client";

import { useState, useRef, useEffect, useCallback, startTransition } from "react";
import { Camera, Hand, Eye, X, ArrowUp, ArrowDown, OctagonAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";

type GestureState = "IDLE" | "ONE_FINGER_UP" | "TWO_FINGERS_DOWN" | "FIST_BRAKE" | "NEUTRAL";

export default function HandGestureScroll() {
  const { i18n } = useTranslation();
  const isVi = i18n.language === "vi";
  const [isActive, setIsActive] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [gesture, setGesture] = useState<GestureState>("IDLE");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraInstanceRef = useRef<any>(null);
  const handsInstanceRef = useRef<any>(null);
  const scrollAnimRef = useRef<number | null>(null);

  // Virtual Float Accumulator & Physics Engine
  const currentVelocityRef = useRef<number>(0);
  const targetVelocityRef = useRef<number>(0);
  const isFistRef = useRef<boolean>(false);
  const lastDetectedTimeRef = useRef<number>(0);
  const scrollPosRef = useRef<number>(0);
  const gestureHistoryRef = useRef<GestureState[]>([]);

  // Vòng lặp cuộn Virtual Float mượt mà khi camera bật
  useEffect(() => {
    if (!isActive) {
      if (scrollAnimRef.current) {
        cancelAnimationFrame(scrollAnimRef.current);
        scrollAnimRef.current = null;
      }
      return;
    }

    const scrollLoop = () => {
      const now = Date.now();

      if (isFistRef.current) {
        // Phanh khan cap
        currentVelocityRef.current = 0;
        targetVelocityRef.current = 0;
        scrollPosRef.current = window.scrollY;
      } else {
        // Ham phanh mem mai khi khong co tin hieu tay
        if (now - lastDetectedTimeRef.current > 250) {
          targetVelocityRef.current *= 0.85;
          if (Math.abs(targetVelocityRef.current) < 0.2) targetVelocityRef.current = 0;
        }

        // Tang toc / giam toc mem mai (tang he so phan hoi giup phan xa tuc thi)
        currentVelocityRef.current += (targetVelocityRef.current - currentVelocityRef.current) * 0.25;

        if (Math.abs(currentVelocityRef.current) > 0.2) {
          scrollPosRef.current += currentVelocityRef.current;
          
          const maxScroll = Math.max(
            0,
            (document.documentElement?.scrollHeight || 0) - window.innerHeight
          );
          scrollPosRef.current = Math.max(0, Math.min(maxScroll, scrollPosRef.current));

          window.scrollTo({ top: scrollPosRef.current, behavior: "instant" });
        } else {
          scrollPosRef.current = window.scrollY;
        }
      }

      scrollAnimRef.current = requestAnimationFrame(scrollLoop);
    };

    scrollAnimRef.current = requestAnimationFrame(scrollLoop);

    return () => {
      if (scrollAnimRef.current) {
        cancelAnimationFrame(scrollAnimRef.current);
        scrollAnimRef.current = null;
      }
    };
  }, [isActive]);

  const getDistance = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  };

  // Kiem tra ngon tay duoi thang dua tren ty le hinh hoc cac khop MCP, PIP, TIP
  const isFingerExtended = (
    tip: { x: number; y: number },
    pip: { x: number; y: number },
    mcp: { x: number; y: number },
    wrist: { x: number; y: number }
  ) => {
    const tipToMcp = Math.hypot(tip.x - mcp.x, tip.y - mcp.y);
    const pipToMcp = Math.hypot(pip.x - mcp.x, pip.y - mcp.y);
    const tipToWrist = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
    const mcpToWrist = Math.hypot(mcp.x - wrist.x, mcp.y - wrist.y);

    // Dau ngon vuon ra xa khoi khop ban tay MCP va vuot xa co tay ro ret
    return tipToMcp > pipToMcp * 1.25 && tipToWrist > mcpToWrist * 1.1;
  };

  // Phan loai cu chi: 1 Ngon (Len), 2 Ngon (Xuong), Nam Tay (Dung)
  const classifyGesture = (landmarks: any[]): GestureState => {
    const wrist = landmarks[0];

    const isIndex = isFingerExtended(landmarks[8], landmarks[6], landmarks[5], wrist);
    const isMiddle = isFingerExtended(landmarks[12], landmarks[10], landmarks[9], wrist);
    const isRing = isFingerExtended(landmarks[16], landmarks[14], landmarks[13], wrist);
    const isPinky = isFingerExtended(landmarks[20], landmarks[18], landmarks[17], wrist);

    // 1. CU CHI 1 NGON TRO -> CUON LEN (SCROLL UP)
    if (isIndex && !isMiddle && !isRing && !isPinky) {
      return "ONE_FINGER_UP";
    }

    // 2. CU CHI 2 NGON TRO + GIUA -> CUON XUONG (SCROLL DOWN)
    if (isIndex && isMiddle && !isRing && !isPinky) {
      return "TWO_FINGERS_DOWN";
    }

    // 3. CU CHI NAM TAY (FIST) -> Khong co bat ky ngon nao duoi thang
    if (!isIndex && !isMiddle && !isRing && !isPinky) {
      return "FIST_BRAKE";
    }

    // 4. TRANG THAI KHAC (Xoe tay hoac tu the khac) -> NEUTRAL
    return "NEUTRAL";
  };

  // Xử lý kết quả nhận diện từ MediaPipe Hands
  const onResults = useCallback((results: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      lastDetectedTimeRef.current = Date.now();
      const landmarks = results.multiHandLandmarks[0];
      const rawGesture = classifyGesture(landmarks);

      // Bo loc tre 3-frame Hysteresis
      const history = gestureHistoryRef.current;
      history.push(rawGesture);
      if (history.length > 3) history.shift();

      const upVotes = history.filter((g) => g === "ONE_FINGER_UP").length;
      const downVotes = history.filter((g) => g === "TWO_FINGERS_DOWN").length;
      const fistVotes = history.filter((g) => g === "FIST_BRAKE").length;

      let stableGesture: GestureState = "NEUTRAL";
      if (fistVotes >= 2 && rawGesture === "FIST_BRAKE") {
        stableGesture = "FIST_BRAKE";
      } else if (upVotes >= 1 && rawGesture === "ONE_FINGER_UP") {
        stableGesture = "ONE_FINGER_UP";
      } else if (downVotes >= 2) {
        stableGesture = "TWO_FINGERS_DOWN";
      } else if (rawGesture === "NEUTRAL") {
        stableGesture = "NEUTRAL";
      }

      setGesture(stableGesture);

      if (stableGesture === "FIST_BRAKE") {
        isFistRef.current = true;
        targetVelocityRef.current = 0;
        currentVelocityRef.current = 0;

        const palmX = landmarks[9].x * canvas.width;
        const palmY = landmarks[9].y * canvas.height;
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(palmX, palmY, 18, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
        return;
      }

      isFistRef.current = false;

      // Vẽ chấm Laser màu vàng theo các đầu ngón tay hoạt động
      const indexTip = landmarks[8];
      const tip1X = indexTip.x * canvas.width;
      const tip1Y = indexTip.y * canvas.height;

      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.arc(tip1X, tip1Y, 6, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = "rgba(234, 179, 8, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tip1X, tip1Y, 12, 0, 2 * Math.PI);
      ctx.stroke();

      if (stableGesture === "TWO_FINGERS_DOWN") {
        const middleTip = landmarks[12];
        const tip2X = middleTip.x * canvas.width;
        const tip2Y = middleTip.y * canvas.height;

        ctx.fillStyle = "#eab308";
        ctx.beginPath();
        ctx.arc(tip2X, tip2Y, 6, 0, 2 * Math.PI);
        ctx.fill();

        ctx.strokeStyle = "rgba(234, 179, 8, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tip2X, tip2Y, 12, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Tốc độ ổn định đều đặn như băng chuyền (18px/frame)
      if (stableGesture === "ONE_FINGER_UP") {
        targetVelocityRef.current = -18;
      } else if (stableGesture === "TWO_FINGERS_DOWN") {
        targetVelocityRef.current = 18;
      } else {
        targetVelocityRef.current = 0;
      }
    } else {
      if (Date.now() - lastDetectedTimeRef.current > 300) {
        setGesture("IDLE");
        isFistRef.current = false;
        gestureHistoryRef.current = [];
      }
    }

    ctx.restore();
  }, []);

  // Khoi dong Camera va MediaPipe
  const startCamera = async () => {
    startTransition(() => {
      setIsActive(true);
      setIsLoaded(false);
    });
    scrollPosRef.current = window.scrollY;

    // Nhuong Main Thread 1 tick de trinh duyet render trang thai nut bam ngay lap tuc
    await new Promise((resolve) => setTimeout(resolve, 0));

    try {
      const loadScript = (src: string) =>
        new Promise<void>((resolve, reject) => {
          const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
          if (existing) {
            if (existing.dataset.loaded === "true") {
              resolve();
              return;
            }
            existing.addEventListener("load", () => resolve(), { once: true });
            existing.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
            return;
          }

          const script = document.createElement("script");
          script.src = src;
          script.crossOrigin = "anonymous";
          script.onload = () => {
            script.dataset.loaded = "true";
            resolve();
          };
          script.onerror = () => reject(new Error(`Failed to load ${src}`));
          document.body.appendChild(script);
        });

      if (typeof (window as any).Hands !== "function" || typeof (window as any).Camera !== "function") {
        await Promise.all([
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"),
          loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"),
        ]);
      }

      const Hands = (window as any).Hands;
      const CameraUtils = (window as any).Camera;

      if (typeof Hands !== "function" || typeof CameraUtils !== "function") {
        throw new Error("MediaPipe Hands or Camera constructor is unavailable");
      }

      const hands = new Hands({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      hands.onResults(onResults);
      handsInstanceRef.current = hands;

      if (videoRef.current) {
        const camera = new CameraUtils(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && handsInstanceRef.current) {
              await handsInstanceRef.current.send({ image: videoRef.current });
            }
          },
          width: 320,
          height: 240,
        });

        await camera.start();
        cameraInstanceRef.current = camera;
        startTransition(() => {
          setIsLoaded(true);
        });
      }
    } catch (err) {
      console.error("Loi khoi dong MediaPipe Camera:", err);
      startTransition(() => {
        setIsActive(false);
      });
    }
  };

  // Dung Camera
  const stopCamera = () => {
    currentVelocityRef.current = 0;
    targetVelocityRef.current = 0;
    isFistRef.current = false;
    gestureHistoryRef.current = [];
    startTransition(() => {
      setGesture("IDLE");
      setIsActive(false);
      setIsLoaded(false);
    });

    if (cameraInstanceRef.current) {
      try {
        cameraInstanceRef.current.stop();
      } catch (_) {}
    }

    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }
  };

  // Lắng nghe lệnh từ Voice AI ("Bật camera" / "Tắt camera")
  useEffect(() => {
    const handleVoiceCamera = (e: Event) => {
      const ce = e as CustomEvent<{ enable?: boolean }>;
      if (ce.detail?.enable === true) {
        if (!isActive) startCamera();
      } else if (ce.detail?.enable === false) {
        if (isActive) stopCamera();
      } else {
        if (isActive) stopCamera();
        else startCamera();
      }
    };

    window.addEventListener("portfolio:toggle-camera", handleVoiceCamera);
    return () => window.removeEventListener("portfolio:toggle-camera", handleVoiceCamera);
  }, [isActive]);

  return (
    <>
      <button
        type="button"
        onClick={isActive ? stopCamera : startCamera}
        title={isVi ? "Cuộn trang bằng cử chỉ tay (1 ngón lên, 2 ngón xuống, nắm tay dừng)" : "Touchless hand gesture scroll"}
        className={`hidden lg:inline-flex items-center gap-2 h-8 px-3 rounded-full text-[11px] font-mono transition-all duration-200 cursor-pointer ${
          isActive
            ? "bg-live/15 text-live"
            : "text-ink-secondary hover:text-ink-primary hover:bg-white/[0.06]"
        }`}
        aria-label="Toggle Hand Gesture Control"
        aria-pressed={isActive}
      >
        {isActive ? (
          <Camera className="w-3.5 h-3.5" />
        ) : (
          <Hand className="w-3.5 h-3.5" />
        )}
        <span className="tracking-wide">{isVi ? "Cử chỉ" : "Gesture"}</span>
      </button>

      {/* Mini HUD Picture-in-Picture (PiP) anchored above the dock */}
      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`fixed bottom-20 right-6 z-[92] pointer-events-auto p-3 rounded-2xl border shadow-2xl backdrop-blur-2xl space-y-2 text-ink-primary w-[204px] transition-colors ${
              gesture === "FIST_BRAKE"
                ? "bg-surface-1/95 border-danger/60"
                : gesture === "ONE_FINGER_UP" || gesture === "TWO_FINGERS_DOWN"
                ? "bg-surface-1/95 border-accent/60"
                : "bg-surface-1/95 border-white/[0.12]"
            }`}
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/[0.08]">
              <div className="flex items-center gap-1.5 text-ink-primary text-[10px] font-mono uppercase tracking-[0.14em]">
                <Eye className="w-3 h-3 text-live" />
                <span>Vision HUD</span>
              </div>
              <button
                type="button"
                onClick={stopCamera}
                aria-label="Close gesture camera"
                className="p-1 rounded-md hover:bg-white/[0.08] text-ink-muted hover:text-ink-primary transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="relative w-[178px] h-[132px] rounded-xl overflow-hidden bg-canvas border border-white/[0.08]">
              <video ref={videoRef} className="hidden" playsInline muted />
              <canvas
                ref={canvasRef}
                width={178}
                height={132}
                className="w-full h-full object-cover -scale-x-100"
              />

              {!isLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-canvas/90 text-[10px] font-mono text-ink-secondary gap-2">
                  <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                  <span>{isVi ? "Đang khởi động..." : "Initializing..."}</span>
                </div>
              )}
            </div>

            <div className="pt-0.5 text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono font-medium">
                {gesture === "FIST_BRAKE" ? (
                  <span className="text-danger flex items-center gap-1">
                    <OctagonAlert className="w-3.5 h-3.5" />
                    {isVi ? "Nắm tay · Dừng" : "Fist · Brake"}
                  </span>
                ) : gesture === "ONE_FINGER_UP" ? (
                  <span className="text-live flex items-center gap-1">
                    <ArrowUp className="w-3.5 h-3.5" />
                    {isVi ? "1 Ngón · Cuộn lên" : "1 Finger · Up"}
                  </span>
                ) : gesture === "TWO_FINGERS_DOWN" ? (
                  <span className="text-accent flex items-center gap-1">
                    <ArrowDown className="w-3.5 h-3.5" />
                    {isVi ? "2 Ngón · Cuộn xuống" : "2 Fingers · Down"}
                  </span>
                ) : gesture === "NEUTRAL" ? (
                  <span className="text-ink-secondary">{isVi ? "Trung lập" : "Neutral"}</span>
                ) : (
                  <span className="text-ink-muted">
                    {isVi ? "1 lên · 2 xuống · Nắm dừng" : "1 up · 2 down · Fist stop"}
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
