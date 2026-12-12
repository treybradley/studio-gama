"use client";

import { useEffect, useRef } from "react";
import type { WorkItem } from "@/lib/content";

const DESKTOP_QUERY = "(min-width: 768px) and (hover: hover) and (pointer: fine)";

function drawCover(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
  sourceWidth: number,
  sourceHeight: number,
) {
  if (!sourceWidth || !sourceHeight) return;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  context.drawImage(
    source,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}

export function HeroReveal({ item }: { item: WorkItem | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef(item);
  itemRef.current = item;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const desktop = window.matchMedia(DESKTOP_QUERY);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const context = canvas.getContext("2d");
    if (!context) return;

    const mask = document.createElement("canvas");
    const maskContext = mask.getContext("2d");
    if (!maskContext) return;

    const image = new Image();
    const video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";

    let frame = 0;
    let width = 0;
    let height = 0;
    let lastPoint: { x: number; y: number } | null = null;
    let loadedId: string | null = null;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      mask.width = canvas.width;
      mask.height = canvas.height;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      maskContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const loadItem = (next: WorkItem | null) => {
      if (!next || loadedId === next.id) return;
      loadedId = next.id;
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (next.kind === "video") {
        video.src = next.src;
        void video.play().catch(() => undefined);
      } else {
        image.src = next.src;
      }
    };

    const stamp = (x: number, y: number) => {
      const radius = Math.max(120, Math.min(width, height) * 0.16);
      const gradient = maskContext.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, "rgba(255,255,255,0.95)");
      gradient.addColorStop(0.55, "rgba(255,255,255,0.45)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      maskContext.globalCompositeOperation = "source-over";
      maskContext.fillStyle = gradient;
      maskContext.beginPath();
      maskContext.arc(x, y, radius, 0, Math.PI * 2);
      maskContext.fill();
    };

    const paint = () => {
      const current = itemRef.current;
      loadItem(current);

      maskContext.globalCompositeOperation = "destination-out";
      maskContext.fillStyle = "rgba(0,0,0,0.045)";
      maskContext.fillRect(0, 0, width, height);

      context.clearRect(0, 0, width, height);
      if (current) {
        if (current.kind === "video" && video.readyState >= 2) {
          drawCover(context, video, width, height, video.videoWidth, video.videoHeight);
        } else if (current.kind === "image" && image.complete) {
          drawCover(context, image, width, height, image.naturalWidth, image.naturalHeight);
        }
        context.fillStyle = "rgba(231, 240, 236, 0.28)";
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "destination-in";
        context.drawImage(mask, 0, 0, width, height);
        context.globalCompositeOperation = "source-over";
      }

      frame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      if (!desktop.matches || reduce.matches || !itemRef.current) return;
      const target = event.target;
      if (target instanceof Element && target.closest("[data-work-card]")) {
        lastPoint = null;
        return;
      }

      const point = { x: event.clientX, y: event.clientY };
      if (lastPoint) {
        const dx = point.x - lastPoint.x;
        const dy = point.y - lastPoint.y;
        const distance = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.ceil(distance / 18));
        for (let step = 1; step <= steps; step += 1) {
          stamp(lastPoint.x + (dx * step) / steps, lastPoint.y + (dy * step) / steps);
        }
      } else {
        stamp(point.x, point.y);
      }
      lastPoint = point;
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (!desktop.matches || reduce.matches) {
        context.clearRect(0, 0, width, height);
        return;
      }
      resize();
      frame = requestAnimationFrame(paint);
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    desktop.addEventListener("change", start);
    reduce.addEventListener("change", start);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      desktop.removeEventListener("change", start);
      reduce.removeEventListener("change", start);
      video.pause();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[1] hidden md:block"
      aria-hidden="true"
    />
  );
}
