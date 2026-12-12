"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Atmosphere } from "@/components/Atmosphere";
import { GlassHand } from "@/components/GlassHand";
import { GlassTubes } from "@/components/GlassTubes";
import { HeroBackdrop } from "@/components/HeroBackdrop";
import { HeroReveal } from "@/components/HeroReveal";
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

function LanguageToggle({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  return (
    <div
      className="flex w-fit items-center rounded-full border border-white/90 bg-white/40 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.18)] backdrop-blur-[6px]"
      role="group"
      aria-label={label}
    >
      {(["es", "en"] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setStoredLocale(code)}
            aria-pressed={active}
            className={`rounded-full px-3 py-2 text-[13px] font-medium uppercase tracking-[0.04em] ${
              active ? "bg-sea text-ink" : "text-ink"
            }`}
          >
            {code}
          </button>
        );
      })}
    </div>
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
}) {
  const monoLook = liquidLook !== "color";
  const grayCards = monoLook && !colorCards;
  const grayMedia = grayCards ? "grayscale group-hover:grayscale-0" : "";
  const chrome = backdrop || tubes || hand || monoLook;
  const locale = useSyncExternalStore(subscribe, readLocale, () => "es" as const);
  const t = copy[locale];
  const [menuOpen, setMenuOpen] = useState(false);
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

  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <div
      className={`relative overflow-x-hidden bg-mist text-canopy ${
        fitViewport ? "min-h-dvh md:h-dvh md:overflow-hidden" : "min-h-dvh"
      }`}
    >
      {hand ? (
        <GlassHand item={selectedWork} pair={pair} />
      ) : tubes ? (
        <GlassTubes item={selectedWork} />
      ) : wall ? (
        <PlasterWall />
      ) : liquid ? (
        <LiquidField
          invert={invert}
          look={liquidLook}
          media={liquidLook === "sample" ? selectedWork : null}
        />
      ) : (
        <Atmosphere intense={backdrop} />
      )}
      {experiment ? <HeroReveal item={selectedWork} /> : null}
      {backdrop && !tubes && !hand ? <HeroBackdrop item={selectedWork} /> : null}
      <main
        className={`relative z-10 mx-auto flex w-full max-w-[1440px] flex-col px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] md:px-16 md:pt-14 ${
          fitViewport
            ? "min-h-dvh md:h-full md:min-h-0 md:overflow-hidden md:pb-8"
            : "min-h-dvh md:pb-10"
        }`}
      >
        <header className={`flex items-start justify-between gap-4 md:gap-6 ${fitViewport ? "shrink-0" : ""}`}>
          <div
            className={
              glass
                ? "relative flex w-fit min-w-0 max-w-full flex-col gap-2.5 overflow-hidden rounded-[28px] px-5 py-5 [&>*:not(canvas)]:relative [&>*:not(canvas)]:z-10 md:gap-3.5 md:px-6 md:py-7"
                : backdrop
                  ? "flex w-fit min-w-0 max-w-full flex-col gap-2.5 rounded-[28px] border border-white/45 bg-white/10 px-5 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_28px_rgba(10,22,18,0.08)] backdrop-blur-[28px] backdrop-saturate-150 md:gap-3.5 md:px-6 md:py-7"
                  : "flex min-w-0 flex-1 flex-col gap-2.5 py-1 md:gap-3.5 md:py-7"
            }
          >
            {glass ? <LiquidGlass grain={grain} dark={invert} /> : null}
            <div className="flex items-center gap-3">
              <h1 className={`whitespace-nowrap font-sans text-[30px] font-bold leading-none tracking-[0em] md:text-[56px] md:leading-[59px] ${invert ? "text-white" : "text-canopy"}`}>
                {t.title}
              </h1>
              <div className="hidden md:block">
                <LanguageToggle locale={locale} label={t.lang} />
              </div>
            </div>
            <p className={`max-w-4xl text-[17px] font-medium leading-6 tracking-[-0.01em] md:max-w-3xl md:text-[26px] md:leading-8 ${invert ? "text-white" : "text-canopy"}`}>
              {t.headline[0]} {t.headline[1]}
            </p>
            <p className={`text-[13px] leading-4 md:text-[15px] md:leading-5 ${invert ? "text-white" : "text-deep"}`}>
              {chrome ? (
                <>
                  {t.support}{" "}
                  <a
                    href={CONTACT.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className={`font-bold underline underline-offset-2 ${invert ? "decoration-white/70 hover:text-white/80" : "decoration-deep/40 hover:text-canopy"}`}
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

          <div className="relative z-30 shrink-0 md:hidden">
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t.close : t.menu}
              onClick={() => setMenuOpen((open) => !open)}
              className="relative z-30 flex size-11 items-center justify-center rounded-full border border-white bg-[#f2efe8]"
            >
              <span className="flex w-4 flex-col gap-1" aria-hidden="true">
                <span className="h-px w-full bg-canopy" />
                <span className="h-px w-full bg-canopy" />
                <span className="h-px w-full bg-canopy" />
              </span>
            </button>

            {menuOpen ? (
              <>
                <button
                  type="button"
                  aria-label={t.close}
                  className="fixed inset-0 z-20 cursor-default bg-transparent"
                  onClick={() => setMenuOpen(false)}
                />
              <div
                id="mobile-menu"
                className="absolute right-0 top-[calc(100%+0.5rem)] z-30 flex w-max flex-col gap-3 rounded-[22px] border border-white/70 bg-bone/90 p-3 shadow-[0_12px_31px_rgba(0,0,0,0.12)] backdrop-blur-[22px]"
              >
                <LanguageToggle locale={locale} label={t.lang} />
                {chrome ? null : (
                  <>
                    <a
                      href={CONTACT.whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full border border-white bg-[#f2efe8] px-3 py-2 text-[13px] font-medium text-ink"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/icons/whatsapp.svg" alt="" width={18} height={18} />
                      {t.whatsapp}
                    </a>
                    <a
                      href={CONTACT.deckMailto}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-full border border-white bg-[#f2efe8] px-3 py-2 text-[13px] font-medium text-ink"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/icons/deck.svg" alt="" width={18} height={18} />
                      {t.deck}
                    </a>
                  </>
                )}
              </div>
              </>
            ) : null}
          </div>
        </header>

        <section className={`mt-8 md:mt-10 ${fitViewport ? "shrink-0" : ""}`} aria-label="Capabilities">
          <div className="caps-track flex w-max">
            {[...t.capabilities, ...t.capabilities].map((label, index) => (
              <span
                key={`${label}-${index}`}
                className="mr-2.5 rounded-full border border-sea bg-white/80 px-3.5 py-2 text-[13px] font-medium tracking-[0.04em] text-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)] backdrop-blur-[6px]"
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
                    <video
                      className={`h-full w-full object-cover ${grayMedia}`}
                      src={item.src}
                      muted
                      loop
                      playsInline
                      autoPlay
                      preload="metadata"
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
                <p className={`text-[14px] font-medium leading-4 tracking-[0.06em] md:text-[17px] md:leading-5 ${invert ? "text-white" : "text-deep"}`}>
                  {t.roles[item.id]}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
