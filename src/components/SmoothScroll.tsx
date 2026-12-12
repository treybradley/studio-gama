"use client";

import { useEffect } from "react";
import gsap from "gsap";
import Lenis from "lenis";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 767px)");
    let lenis: Lenis | null = null;
    let onTick: ((time: number) => void) | null = null;

    const stop = () => {
      if (onTick) gsap.ticker.remove(onTick);
      lenis?.destroy();
      lenis = null;
      onTick = null;
    };

    const start = () => {
      stop();
      if (reduce.matches || mobile.matches) return;

      lenis = new Lenis({
        autoRaf: false,
        lerp: 0.08,
      });

      onTick = (time: number) => {
        lenis?.raf(time * 1000);
      };

      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);
    };

    start();
    reduce.addEventListener("change", start);
    mobile.addEventListener("change", start);

    return () => {
      reduce.removeEventListener("change", start);
      mobile.removeEventListener("change", start);
      stop();
    };
  }, []);

  return children;
}
