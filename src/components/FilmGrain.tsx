"use client";

import { useEffect, useRef } from "react";
import { getLiquidSettings } from "@/lib/liquidSettings";

export function FilmGrain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let width = 0;
    let height = 0;
    let appliedSize = 0;
    let lastPaint = 0;

    const resize = () => {
      const settings = getLiquidSettings();
      const size = Math.max(settings.grainSize, 0.5);
      appliedSize = size;
      const box = canvas.parentElement ?? canvas;
      width = Math.max(1, box.clientWidth);
      height = Math.max(1, box.clientHeight);
      canvas.width = Math.max(1, Math.round(width / size));
      canvas.height = Math.max(1, Math.round(height / size));
      lastPaint = 0;
    };

    const paintNoise = () => {
      const image = ctx.createImageData(canvas.width, canvas.height);
      const data = image.data;
      for (let i = 0; i < data.length; i += 4) {
        const shade = Math.random() * 255;
        data[i] = shade;
        data[i + 1] = shade;
        data[i + 2] = shade;
        data[i + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    };

    const paint = (now = performance.now()) => {
      const settings = getLiquidSettings();
      if (settings.grainSize !== appliedSize) resize();
      const amount = Math.max(0, Math.min(settings.grain, 1));
      canvas.style.opacity = String(amount);

      const speed = Math.max(1, settings.grainSpeed);
      if (amount > 0.001 && (lastPaint === 0 || now - lastPaint >= 1000 / speed)) {
        paintNoise();
        lastPaint = now;
      }

      if (document.hidden || reduce) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(paint);
    };

    const onVisible = () => {
      if (!document.hidden && !frame) frame = requestAnimationFrame(paint);
    };

    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas.parentElement ?? canvas);

    resize();
    paint();
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("scroll", resize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-film-grain=""
      className="pointer-events-none absolute inset-0 h-full w-full mix-blend-overlay"
      aria-hidden="true"
    />
  );
}
