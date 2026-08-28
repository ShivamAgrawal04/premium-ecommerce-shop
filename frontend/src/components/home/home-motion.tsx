"use client";

import dynamic from "next/dynamic";

export const ScrollProgress = dynamic(
  () =>
    import("@/components/shared/scroll-progress").then((mod) => mod.ScrollProgress),
  { ssr: false },
);

export const InteractiveHero = dynamic(
  () =>
    import("@/components/shared/interactive-hero").then((mod) => mod.InteractiveHero),
  { loading: () => <div className="min-h-[100svh] bg-hero-veil" aria-hidden /> },
);

export const ParallaxMedia = dynamic(
  () =>
    import("@/components/shared/parallax-media").then((mod) => mod.ParallaxMedia),
  { loading: () => <div className="aspect-[4/3] bg-secondary animate-pulse" aria-hidden /> },
);

export const FadeIn = dynamic(
  () => import("@/components/shared/fade-in").then((mod) => mod.FadeIn),
);
