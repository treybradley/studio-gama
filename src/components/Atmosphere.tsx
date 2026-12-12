"use client";

import { useEffect, useRef } from "react";

type Field = {
  restX: number;
  restY: number;
  x: number;
  y: number;
  pull: number;
  follow: number;
  radius: number;
  amp: number;
  phase: number;
  wake: number;
  color: string;
};

const FIELDS: Omit<Field, "x" | "y">[] = [
  {
    restX: 0.22,
    restY: 0.28,
    pull: 0.34,
    follow: 0.045,
    radius: 0.72,
    amp: 46,
    phase: 0.2,
    wake: 18,
    color: "200, 230, 222",
  },
  {
    restX: 0.74,
    restY: 0.58,
    pull: 0.22,
    follow: 0.03,
    radius: 0.64,
    amp: 58,
    phase: 1.7,
    wake: 28,
    color: "58, 175, 169",
  },
  {
    restX: 0.52,
    restY: 0.18,
    pull: 0.4,
    follow: 0.055,
    radius: 0.48,
    amp: 36,
    phase: 2.8,
    wake: 12,
    color: "184, 242, 110",
  },
  {
    restX: 0.4,
    restY: 0.78,
    pull: 0.18,
    follow: 0.025,
    radius: 0.7,
    amp: 52,
    phase: 4.1,
    wake: 34,
    color: "122, 212, 192",
  },
];

export function Atmosphere({ intense = false }: { intense?: boolean }) {
  const spotlightRef = useRef<HTMLImageElement>(null);
  const blobsRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const blobs = blobsRef.current;
    if (!blobs) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42 };
    const current = { ...target };
    const velocity = { x: 0, y: 0 };
    let frame = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const fields: Field[] = FIELDS.map((field) => ({
      ...field,
      x: field.restX * width,
      y: field.restY * height,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext("2d");
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paintLiquid = (time: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;

      ctx.clearRect(0, 0, width, height);

      const nx = current.x / width;
      const ny = current.y / height;
      const wash = ctx.createLinearGradient(
        width * (0.08 + nx * 0.18),
        height * (0.05 + ny * 0.12),
        width * (0.92 - nx * 0.1),
        height * (0.95 - ny * 0.08),
      );
      wash.addColorStop(0, `rgba(231, 240, 236, ${0.15 + ny * 0.08})`);
      wash.addColorStop(0.45, `rgba(200, 230, 222, ${0.22 + (1 - nx) * 0.1})`);
      wash.addColorStop(1, `rgba(58, 175, 169, ${0.08 + nx * 0.1})`);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      ctx.filter = "blur(42px)";
      for (const field of fields) {
        const swayX = Math.sin(time * 0.00055 + field.phase) * field.amp;
        const swayY = Math.cos(time * 0.00042 + field.phase * 1.35) * field.amp * 0.72;
        const restX = field.restX * width;
        const restY = field.restY * height;
        const desiredX = restX + (current.x - restX) * field.pull + swayX + velocity.x * field.wake;
        const desiredY = restY + (current.y - restY) * field.pull + swayY + velocity.y * field.wake;
        field.x += (desiredX - field.x) * field.follow;
        field.y += (desiredY - field.y) * field.follow;

        const speed = Math.min(Math.hypot(velocity.x, velocity.y) / 28, 1);
        const radius = Math.max(width, height) * field.radius;
        const gradient = ctx.createRadialGradient(field.x, field.y, 0, field.x, field.y, radius);
        gradient.addColorStop(0, `rgba(${field.color}, ${0.42 + speed * 0.12})`);
        gradient.addColorStop(0.38, `rgba(${field.color}, ${0.18 + speed * 0.06})`);
        gradient.addColorStop(0.72, `rgba(${field.color}, 0.05)`);
        gradient.addColorStop(1, `rgba(${field.color}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.filter = "none";
    };

    const paint = (time = 0) => {
      const prevX = current.x;
      const prevY = current.y;
      current.x += (target.x - current.x) * (intense ? 0.08 : 0.12);
      current.y += (target.y - current.y) * (intense ? 0.08 : 0.12);
      velocity.x += (current.x - prevX - velocity.x) * 0.12;
      velocity.y += (current.y - prevY - velocity.y) * 0.12;

      if (intense) {
        paintLiquid(time);
      } else {
        const spotlight = spotlightRef.current;
        if (spotlight) {
          spotlight.style.transform = `translate3d(${current.x - 408}px, ${current.y - 308}px, 0)`;
        }
      }

      const blobX = intense ? 36 : 28;
      const blobY = intense ? 28 : 20;
      const dx = (current.x / width - 0.5) * blobX;
      const dy = (current.y / height - 0.5) * blobY;
      blobs.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      if (!reduce) frame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;
    };

    resize();
    paint();
    window.addEventListener("resize", resize);
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [intense]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={blobsRef}
        src="/atmosphere/blobs.svg"
        alt=""
        className="absolute left-0 top-0 h-full w-full max-w-none"
      />
      {intense ? (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={spotlightRef}
          src="/atmosphere/spotlight.svg"
          alt=""
          width={816}
          height={616}
          className="absolute left-0 top-0 max-w-none"
        />
      )}
    </div>
  );
}
