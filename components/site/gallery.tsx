"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Reveal } from "./ui";

export type GalleryItem = { src: string; alt: string; span?: string };

/** Inspiration grid; tapping a photo opens it full screen (arrows, swipe, Esc). */
export function Gallery({ items }: { items: GalleryItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [touchX, setTouchX] = useState<number | null>(null);
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  return (
    <>
      <div className="mt-14 grid auto-rows-[200px] grid-cols-2 gap-3 sm:auto-rows-[260px] sm:gap-5 md:grid-cols-3 lg:auto-rows-[280px]">
        {items.map((g, i) => (
          <Reveal key={g.src} delay={(i % 3) * 0.08} className={`relative overflow-hidden rounded-[1.3rem] ${g.span ?? ""}`}>
            <button type="button" onClick={() => setOpen(i)} className="group absolute inset-0 cursor-zoom-in" aria-label={`Agrandir : ${g.alt}`}>
              <Image src={g.src} alt={g.alt} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />
              <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-ivory/85 text-wine opacity-0 backdrop-blur transition group-hover:opacity-100" aria-hidden>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" /></svg>
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      {open !== null && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-cocoa/95 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={items[open].alt}
          onClick={() => setOpen(null)}
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            setTouchX(null);
          }}
        >
          <div className="relative h-[80vh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <Image key={items[open].src} src={items[open].src} alt={items[open].alt} fill sizes="100vw" quality={85} className="vv-select-panel object-contain" />
          </div>
          <p className="absolute bottom-6 left-1/2 w-[90%] -translate-x-1/2 text-center text-sm text-ivory/75">{items[open].alt} · {open + 1}/{items.length}</p>
          <button onClick={() => setOpen(null)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-ivory/10 text-2xl text-ivory hover:bg-ivory/20" aria-label="Fermer">×</button>
          <button onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/10 text-2xl text-ivory hover:bg-ivory/20 sm:flex" aria-label="Photo précédente">‹</button>
          <button onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/10 text-2xl text-ivory hover:bg-ivory/20 sm:flex" aria-label="Photo suivante">›</button>
        </div>
      )}
    </>
  );
}
