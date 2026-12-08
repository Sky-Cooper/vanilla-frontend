"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Offer } from "@/lib/types";
import { money } from "@/lib/format";

const ROTATE_MS = 6000;

function timeLeft(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const d = Math.floor(ms / 864e5);
  const h = Math.floor((ms % 864e5) / 36e5);
  const m = Math.floor((ms % 36e5) / 6e4);
  return d > 0 ? `${d} j ${h} h` : h > 0 ? `${h} h ${m} min` : `${m} min`;
}

/**
 * Full-width promo banner(s) from Dashboard → Offres.
 * Several offers cross-fade automatically (progress bar, arrows, dots, swipe; pauses on hover).
 */
export function OfferBanner({ offers }: { offers: Offer[] }) {
  const n = offers.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null); // client-only clock (no hydration mismatch)
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setTimeout(() => go(1), ROTATE_MS);
    return () => clearTimeout(t);
  }, [i, n, paused, go]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  if (!n) return null;
  const cur = i % n;

  return (
    <section
      className="relative isolate overflow-hidden bg-cocoa text-ivory"
      aria-roledescription="carrousel"
      aria-label="Offres du moment"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX === null || n < 2) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        setTouchX(null);
      }}
    >
      <div className="relative h-[min(86svh,640px)] min-h-[520px] sm:min-h-[560px]">
        {offers.map((o, k) => {
          const on = k === cur;
          const left = o.ends_at && now ? timeLeft(o.ends_at, now) : null;
          return (
            <div
              key={o.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-out ${on ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"}`}
              role="group"
              aria-roledescription="diapositive"
              aria-label={`${k + 1} sur ${n} : ${o.title}`}
              aria-hidden={!on}
            >
              <Image
                src={o.image || "/brand/beans-dark.jpg"}
                alt=""
                fill
                priority={k === 0}
                sizes="100vw"
                className={`object-cover transition-transform duration-[7000ms] ease-out ${on ? "scale-105" : "scale-100"}`}
              />
              {/* legibility: dark wash from the left on desktop, from the bottom on phones */}
              <div className="absolute inset-0 bg-gradient-to-t from-wine-deep via-wine-deep/70 to-wine-deep/10 md:bg-gradient-to-r md:from-wine-deep md:via-wine-deep/75 md:to-transparent" />

              <div className="container-x relative flex h-full flex-col justify-end pb-24 pt-16 md:justify-center md:pb-16">
                <div className={`max-w-2xl transition-all ease-out ${on ? "translate-y-0 opacity-100 delay-300 duration-700" : "translate-y-3 opacity-0 duration-200"}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-gold px-3.5 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-cocoa">Offre du moment</span>
                    {left && (
                      <span className="flex items-center gap-1.5 rounded-full border border-gold-soft/40 bg-cocoa/30 px-3.5 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-gold-soft backdrop-blur">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" strokeLinecap="round" /></svg>
                        Plus que {left}
                      </span>
                    )}
                  </div>

                  <div className="mt-6 flex items-end gap-5 sm:gap-7">
                    {o.badge && (
                      <span className="shrink-0 font-display text-[4.5rem] font-semibold leading-[0.8] text-gold sm:text-[7rem] lg:text-[8.5rem]">{o.badge.replace(/\s/g, "")}</span>
                    )}
                    <h2 className="pb-1 font-display text-4xl font-medium leading-[1.02] sm:text-5xl lg:text-6xl">{o.title}</h2>
                  </div>
                  {o.subtitle && <p className="mt-5 max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg">{o.subtitle}</p>}

                  {/* what the offer is about */}
                  {o.target?.kind === "product" && (
                    <div className="mt-6 inline-flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl border border-ivory/15 bg-cocoa/30 px-5 py-3 backdrop-blur">
                      <span className="text-sm text-ivory/80">{o.title.startsWith(o.target.name) ? (o.discount_percent > 0 ? "Prix de l'offre" : "Prix") : `${o.target.name}${o.target.size_label ? ` · ${o.target.size_label}` : ""}`}</span>
                      <span className="font-display text-4xl text-gold-soft">{money(o.target.new_price)}</span>
                      {o.discount_percent > 0 && <span className="text-lg text-ivory/55 line-through">{money(o.target.price)}</span>}
                    </div>
                  )}
                  {o.target?.kind === "category" && (
                    <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-ivory/15 bg-cocoa/30 px-4 py-2 text-sm text-ivory/90 backdrop-blur">
                      <b className="font-medium">{o.target.name}</b> · {o.target.product_count} produit{o.target.product_count > 1 ? "s" : ""}
                      {o.discount_percent > 0 && <span className="text-gold-soft">· -{o.discount_percent} % sur toute la sélection</span>}
                    </p>
                  )}

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link href={o.link || "/boutique"} tabIndex={on ? 0 : -1} className="btn-gold !px-8 !py-4">
                      {o.button_label && o.button_label !== "J'en profite" ? o.button_label : o.target?.kind === "product" ? "Voir le produit" : o.target?.kind === "category" ? "Découvrir la sélection" : "J'en profite"} <span aria-hidden>→</span>
                    </Link>
                    {o.discount_percent > 0 && <span className="text-sm text-ivory/70">Réduction appliquée automatiquement</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {n > 1 && (
          <>
            {/* progress + dots */}
            <div className="container-x absolute inset-x-0 bottom-7 z-20 flex items-center gap-3" role="tablist" aria-label="Choisir une offre">
              {offers.map((o, k) => (
                <button
                  key={o.id}
                  role="tab"
                  aria-selected={k === cur}
                  aria-label={`Offre ${k + 1} : ${o.title}`}
                  onClick={() => setI(k)}
                  className="group relative h-1.5 w-12 overflow-hidden rounded-full bg-ivory/25 sm:w-16"
                >
                  {k === cur ? (
                    <span
                      key={`${cur}-${paused}`}
                      className="absolute inset-y-0 left-0 rounded-full bg-gold"
                      style={{ animation: paused ? "none" : `vv-progress ${ROTATE_MS}ms linear forwards`, width: paused ? "100%" : undefined }}
                    />
                  ) : (
                    <span className="absolute inset-0 rounded-full bg-ivory/0 transition group-hover:bg-ivory/40" />
                  )}
                </button>
              ))}
              <span className="ml-1 text-xs tabular-nums text-ivory/70">{cur + 1} / {n}</span>
            </div>
            {/* arrows (desktop) */}
            <div className="absolute bottom-5 right-5 z-20 hidden gap-2 sm:flex lg:right-12">
              <button onClick={() => go(-1)} aria-label="Offre précédente" className="flex h-12 w-12 items-center justify-center rounded-full border border-ivory/30 bg-cocoa/30 text-xl backdrop-blur transition hover:bg-ivory hover:text-wine-deep">‹</button>
              <button onClick={() => go(1)} aria-label="Offre suivante" className="flex h-12 w-12 items-center justify-center rounded-full border border-ivory/30 bg-cocoa/30 text-xl backdrop-blur transition hover:bg-ivory hover:text-wine-deep">›</button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
