"use client";

import { motion, useScroll } from "motion/react";

/** Thin scroll progress — transform only, no spring (keeps scroll light). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-brand [transform:translateZ(0)]"
      style={{ scaleX: scrollYProgress }}
    />
  );
}
