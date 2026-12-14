"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { FilmGrain } from "@/components/FilmGrain";
import { GlassHand } from "@/components/GlassHand";
import { GlassTubes } from "@/components/GlassTubes";
import { HeroBackdrop } from "@/components/HeroBackdrop";
import { HeroReveal } from "@/components/HeroReveal";
import { LiquidControls } from "@/components/LiquidControls";
import { LiquidField } from "@/components/LiquidField";
import { LiquidGlass } from "@/components/LiquidGlass";
import { PlasterWall } from "@/components/PlasterWall";
import { CONTACT, copy, work, type Locale, type WorkItem } from "@/lib/content";

const STORAGE_KEY = "gama-locale";
const listeners = new Set<() => void>();

function readLocale(): Locale {
  return window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "es";
}

function subscribe(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function setStoredLocale(locale: Locale) {
  window.localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale;
  listeners.forEach((listener) => listener());
}

function CardVideo({
  src,
  poster,
  className,
}: {
  src: string;
  poster?: string;
  className: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;

    const play = () => {
      if (reduce || document.hidden || !visible) return;
      video.muted = true;
      video.defaultMuted = true;
      void video.play().catch(() => undefined);
    };

    const onEnded = () => {
      video.currentTime = 0;
      play();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) play();
        else video.pause();
      },
      { threshold: 0.2 },
    );

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.addEventListener("ended", onEnded);
    video.addEventListener("canplay", play);
    observer.observe(video);

    const onVisibility = () => {
      if (document.hidden) video.pause();
      else play();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("canplay", play);
      document.removeEventListener("visibilitychange", onVisibility);
      video.pause();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
    />
  );
}

function LanguageToggle({
  locale,
  label,
  switchLabel,
}: {
  locale: Locale;
  label: string;
  switchLabel: string;
}) {
  const nextLocale = locale === "es" ? "en" : "es";

  return (
    <button
      type="button"
      onClick={() => setStoredLocale(nextLocale)}
      aria-label={switchLabel}
      title={label}
      className="flex shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/40 px-3 py-1.5 text-[12px] font-medium uppercase tracking-[0.04em] text-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)] backdrop-blur-[6px] md:px-3.5 md:py-2 md:text-[13px]"
    >
      {locale}
    </button>
  );
}

export function HomePage({
  experiment = false,
  wall = false,
  backdrop = false,
  liquid = false,
  glass = false,
  tubes = false,
  hand = false,
  pair = false,
  cardGlass = false,
  grain = true,
  invert = false,
  liquidLook = "color",
  colorCards = false,
  fitViewport = false,
  controls = false,
}: {
  experiment?: boolean;
  wall?: boolean;
  backdrop?: boolean;
  liquid?: boolean;
  glass?: boolean;
  tubes?: boolean;
  hand?: boolean;
  pair?: boolean;
  cardGlass?: boolean;
  grain?: boolean;
  invert?: boolean;
  liquidLook?: "color" | "mono" | "sample";
  colorCards?: boolean;
  fitViewport?: boolean;
  controls?: boolean;
}) {
  const monoLook = liquidLook !== "color";
  const grayCards = monoLook && !colorCards;
  const grayMedia = grayCards ? "grayscale group-hover:grayscale-0" : "";
  const chrome = backdrop || tubes || hand || monoLook;
  const locale = useSyncExternalStore(subscribe, readLocale, () => "es" as const);
  const t = copy[locale];
  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) return;
    document.querySelectorAll("video").forEach((video) => {
      video.pause();
      video.removeAttribute("autoplay");
    });
  }, []);

  return (
    <div
      className={`relative overflow-x-hidden bg-mist text-canopy ${
        fitViewport ? "min-h-[100dvh] min-h-[100lvh] md:h-dvh md:overflow-hidden" : "min-h-[100dvh] min-h-[100lvh]"
      }`}
    >
      {hand ? (
        <GlassHand item={selectedWork} pair={pair} />
      ) : tubes ? (
        <GlassTubes item={selectedWork} />
      ) : wall ? (
        <PlasterWall />
      ) : liquid ? (
        <div className="pointer-events-none fixed top-0 left-0 isolate h-[100dvh] min-h-[100lvh] w-full overflow-hidden">
          <LiquidField
            invert={invert}
            look={liquidLook}
            media={liquidLook === "sample" ? selectedWork : null}
          />
          <FilmGrain />
        </div>
      ) : (
        <Atmosphere intense={backdrop} />
      )}
      {experiment ? <HeroReveal item={selectedWork} /> : null}
      {backdrop && !tubes && !hand ? <HeroBackdrop item={selectedWork} /> : null}
      {backdrop && selectedWork && !invert ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[2] h-56 bg-gradient-to-b from-mist via-mist/75 to-transparent md:h-72"
        />
      ) : null}
      {controls && liquid ? <LiquidControls /> : null}
      <main
        className={`relative z-10 mx-auto flex w-full max-w-[1440px] flex-col px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] md:px-16 md:pt-14 ${
          fitViewport
            ? "min-h-[100dvh] min-h-[100lvh] md:h-full md:min-h-0 md:overflow-hidden md:pb-8"
            : "min-h-[100dvh] min-h-[100lvh] md:pb-10"
        }`}
      >
        <header className={`flex items-start justify-between gap-4 md:gap-6 ${fitViewport ? "shrink-0" : ""}`}>
          <div
            className={
              glass
                ? "flex w-fit min-w-0 max-w-full flex-col gap-2.5 px-0 py-0 md:gap-3.5 md:px-0 md:py-0"
                : backdrop
                  ? "flex w-fit min-w-0 max-w-full flex-col gap-2.5 rounded-[28px] border border-white/45 bg-white/10 px-5 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_28px_rgba(10,22,18,0.08)] backdrop-blur-[28px] backdrop-saturate-150 md:gap-3.5 md:px-6 md:py-7"
                  : "flex min-w-0 flex-1 flex-col gap-2.5 py-1 md:gap-3.5 md:py-7"
            }
          >
            <div className="flex items-center gap-3">
              <h1 className={`whitespace-nowrap font-sans text-[30px] font-bold leading-none tracking-[0em] md:text-[48px] md:leading-[50px] ${invert ? "text-white" : "text-canopy"}`}>
                {t.title}
              </h1>
              <LanguageToggle locale={locale} label={t.lang} switchLabel={t.langSwitch} />
            </div>
            <p className={`max-w-4xl text-[17px] font-medium leading-6 tracking-[-0.01em] md:max-w-3xl md:text-[26px] md:leading-8 ${invert ? "text-white" : "text-canopy"}`}>
              {t.headline[0]} {t.headline[1]}
            </p>
            <p className={`text-[13px] leading-4 md:text-[15px] md:leading-5 ${invert ? "text-white" : "text-[#3d3d3d]"}`}>
              {chrome ? (
                <>
                  {t.support}{" "}
                  <a
                    href={CONTACT.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className={`font-bold underline underline-offset-2 ${invert ? "decoration-white/70 hover:text-white/80" : "text-[#3d3d3d] decoration-[#3d3d3d]/40 hover:text-[#1f1f1f]"}`}
                  >
                    {t.contactCta}
                  </a>{" "}
                  {t.contactRest}
                </>
              ) : (
                t.support
              )}
            </p>
          </div>

          {chrome ? null : (
            <nav className="hidden shrink-0 flex-col gap-3 pt-4 md:flex" aria-label="Contact">
              <a
                href={CONTACT.whatsapp}
                target="_blank"
                rel="noreferrer"
                aria-label={t.whatsapp}
                className="flex size-11 items-center justify-center rounded-full border border-white bg-[#f2efe8]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/whatsapp.svg" alt="" width={20} height={20} />
              </a>
              <a
                href={CONTACT.deckMailto}
                aria-label={t.deck}
                className="flex size-11 items-center justify-center rounded-full border border-white bg-[#f2efe8]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/icons/deck.svg" alt="" width={20} height={20} />
              </a>
            </nav>
          )}

        </header>

        <section className={`mt-8 md:mt-10 ${fitViewport ? "shrink-0" : ""}`} aria-label="Capabilities">
          <div className="caps-track flex w-max">
            {[...t.capabilities, ...t.capabilities].map((label, index) => (
              <span
                key={`${label}-${index}`}
                className="mr-2.5 rounded-full border border-white/60 bg-white/30 px-3.5 py-2 text-[13px] font-medium tracking-[0.04em] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-[16px] backdrop-saturate-150"
              >
                {label}
              </span>
            ))}
          </div>
        </section>

        <section
          className={`mt-8 md:mt-10 ${fitViewport ? "md:flex md:min-h-0 md:flex-1 md:flex-col" : ""}`}
          aria-label="Selected work"
        >
          <div className={`work-track flex w-max ${fitViewport ? "md:h-full md:min-h-0" : ""}`}>
            {[...work, ...work].map((item, index) => (
              <article
                key={`${item.id}-${index}`}
                data-work-card=""
                data-work-id={item.id}
                onMouseEnter={() => {
                  if (experiment || backdrop || tubes || hand || monoLook) setSelectedWork(item);
                }}
                onMouseLeave={(event) => {
                  if ((!backdrop && !monoLook) || tubes || hand) return;
                  const next = event.relatedTarget;
                  if (next instanceof Element && next.closest("[data-work-card]")) return;
                  setSelectedWork(null);
                }}
                className={
                  `${grayCards ? "group " : ""}${
                    cardGlass
                      ? `relative mr-[22px] flex h-[min(390px,52vh)] max-h-[420px] min-h-[280px] w-[min(338px,72vw)] shrink-0 flex-col gap-1.5 overflow-hidden rounded-[31px] border border-white/70 p-3 shadow-[0_12px_31px_rgba(0,0,0,0.1)] [&>*:not(canvas)]:relative [&>*:not(canvas)]:z-10 md:max-h-none md:min-h-0 md:gap-2 md:p-[18px] ${
                          fitViewport ? "md:h-full" : "md:h-[min(470px,62vh)]"
                        }`
                      : `mr-[22px] flex h-[min(390px,52vh)] max-h-[420px] min-h-[280px] w-[min(338px,72vw)] shrink-0 flex-col gap-1.5 rounded-[31px] border border-white/70 bg-bone/60 p-3 shadow-[0_12px_31px_rgba(0,0,0,0.1)] backdrop-blur-[22px] md:max-h-none md:min-h-0 md:gap-2 md:p-[18px] ${
                          fitViewport ? "md:h-full" : "md:h-[min(470px,62vh)]"
                        }`
                  }`
                }
              >
                {cardGlass ? <LiquidGlass radius={31} grain={grain} dark={invert} /> : null}
                <div className="relative min-h-0 flex-1 overflow-hidden rounded-[22px] bg-canopy/10">
                  {item.kind === "video" ? (
                    <CardVideo
                      className={`h-full w-full object-cover ${grayMedia}`}
                      src={item.src}
                      poster={item.poster}
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.src}
                      alt=""
                      className={`h-full w-full object-cover ${grayMedia}`}
                    />
                  )}
                </div>
                <h2 className={`font-display text-[20px] font-medium leading-6 tracking-[-0.01em] md:text-2xl md:leading-8 ${invert ? "text-white" : "text-canopy"}`}>
                  {item.name}
                </h2>
                <p className={`text-[14px] font-medium leading-4 tracking-[0.06em] md:text-[17px] md:leading-5 ${invert ? "text-white" : "text-[#3d3d3d]"}`}>
                  {t.kinds[item.id]}
                </p>
                <p className={`text-[13px] font-medium leading-4 tracking-[0.02em] md:text-[15px] md:leading-5 ${invert ? "text-white" : "text-[#3d3d3d]"}`}>
                  {t.work[item.id]}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
