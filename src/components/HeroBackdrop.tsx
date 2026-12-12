"use client";

import type { WorkItem } from "@/lib/content";

export function HeroBackdrop({ item }: { item: WorkItem | null }) {
  if (!item) return null;

  return (
    <div data-hero-backdrop="" className="pointer-events-none fixed inset-0 z-[1]" aria-hidden="true">
      {item.kind === "video" ? (
        <video
          key={item.id}
          className="h-full w-full object-cover"
          src={item.src}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={item.id} src={item.src} alt="" className="h-full w-full object-cover" />
      )}
      <div className="absolute inset-0 bg-mist/0" />
    </div>
  );
}
