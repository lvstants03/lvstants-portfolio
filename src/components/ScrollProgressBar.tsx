"use client";

import { motion, useScroll, useSpring } from "framer-motion";

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div className="fixed top-0 left-0 right-0 z-[150] h-[1.5px] bg-transparent pointer-events-none">
      <motion.div className="h-full bg-accent origin-left" style={{ scaleX }} />
    </div>
  );
}
