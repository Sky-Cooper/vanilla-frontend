"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ProductDetail, Review } from "@/lib/types";
import { discountPct, money, waLink } from "@/lib/format";
import { track } from "@/lib/track";
import { QtyStepper } from "./cart-drawer";
import { useCart, useSettings } from "./providers";
import { ReviewCard, Stars } from "./reviews";
import { WhatsAppIcon } from "./whatsapp";

const BellIcon = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.9 1.9 0 0 0 3.4 0" />
  </svg>
);

export function ProductView({ p, reviews = [] }: { p: ProductDetail; reviews?: Review[] }) {
  const cart = useCart();
  const s = useSettings();
  const [idx, setIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"description" | "ingredients" | "usage" | "livraison">("description");
  const [showBar, setShowBar] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const off = discountPct(p.price, p.compare_at_price);
  const images = p.images.length ? p.images : p.image ? [{ id: 0, image: p.image, alt: p.name, order: 0 }] : [];
  const focus = p.image_focus || "50% 50%";

  useEffect(() => {
    track("product_view", p.id);
  }, [p.id]);

  // mobile sticky buy bar: shown once the main buttons have scrolled out of view
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const label = `${p.name}${p.size_label ? ` (${p.size_label})` : ""}`;
  const wa = waLink(s.whatsapp_number, `Bonjour ${s.brand_name} 👋\nJe souhaite commander :\n• ${qty} × ${label} — ${money(parseFloat(p.price) * qty, s.currency)}\n\nPouvez-vous me confirmer la disponibilité et la livraison ?`);
  const notify = waLink(s.whatsapp_number, `Bonjour 👋, pouvez-vous me prévenir quand « ${label} » sera de nouveau disponible ?`);
  const addToCart = () => cart.add({ id: p.id, slug: p.slug, name: p.name, size_label: p.size_label, price: p.price, image: p.image }, qty);

  const tabs: [typeof tab, string, string][] = [
    ["description", "Description", p.description],
    ["ingredients", "Ingrédients", p.ingredients],
    ["usage", "Utilisation", p.usage],
    ["livraison", "Livraison", `Livraison partout au Maroc. Frais : ${money(s.shipping_fee, s.currency)}, offerts dès ${money(s.free_shipping_threshold, s.currency)} d'achat. Paiement à la livraison après confirmation sur WhatsApp.`],
  ];
  const active = tabs.find((t) => t[0] === tab)!;
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-20">
        {/* gallery */}
        <div className="md:sticky md:top-28 md:self-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.8rem] bg-cream">
            {images[idx] && (
              <Image key={images[idx].image} src={images[idx].image} alt={images[idx].alt || p.name} fill priority sizes="(min-width:1024px) 50vw, 100vw" quality={85} className="object-cover" style={{ objectPosition: idx === 0 ? focus : "50% 50%" }} />
            )}
            {!p.in_stock && <span className="absolute left-4 top-4 rounded-full bg-cocoa px-4 py-2 text-xs uppercase tracking-[0.2em] text-ivory">Épuisé</span>}
            {images.length > 1 && (
              <>
                <button aria-label="Photo précédente" onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/85 text-xl text-wine backdrop-blur hover:bg-ivory">‹</button>
                <button aria-label="Photo suivante" onClick={() => setIdx((i) => (i + 1) % images.length)} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/85 text-xl text-wine backdrop-blur hover:bg-ivory">›</button>
                <span className="absolute bottom-3 right-3 rounded-full bg-cocoa/70 px-2.5 py-1 text-[0.7rem] tabular-nums text-ivory backdrop-blur md:hidden">{idx + 1} / {images.length}</span>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
              {images.map((im, i) => (
                <button key={im.id + im.image} onClick={() => setIdx(i)} aria-label={`Voir la photo ${i + 1}`} aria-current={i === idx} className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-20 ${i === idx ? "border-wine" : "border-transparent opacity-70 hover:opacity-100"}`}>
                  <Image src={im.image} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* info */}
        <div>
          <p className="eyebrow">{p.category.name}</p>
          <h1 className="h-display mt-3 text-[2.6rem] sm:text-6xl md:text-5xl lg:text-6xl">{p.name}</h1>
          {p.subtitle && <p className="mt-3 font-display text-2xl italic text-gold-deep">{p.subtitle}</p>}
          {reviews.length > 0 && (
            <a href="#avis" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-wine">
              <Stars n={Math.round(avg)} /> {avg.toFixed(1)} · {reviews.length} avis
            </a>
          )}

          <div className="mt-7 flex flex-wrap items-baseline gap-4">
            <span className="font-display text-5xl text-wine">{money(p.price, s.currency)}</span>
            {p.compare_at_price && <span className="text-xl text-muted line-through">{money(p.compare_at_price, s.currency)}</span>}
            {off > 0 && <span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold tracking-wider text-cocoa">-{off}%</span>}
          </div>
          <p className="mt-2 text-sm text-muted">{p.size_label}{p.origin ? ` · ${p.origin}` : ""} · TTC</p>

          {/* formats of the same product */}
          {p.variants.length > 1 && (
            <div className="mt-7">
              <p className="d-label !text-ink/60">Format</p>
              <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Choisir le format">
                {p.variants.map((v) => {
                  const on = v.slug === p.slug;
                  return (
                    <Link
                      key={v.slug}
                      href={`/produit/${v.slug}`}
                      scroll={false}
                      role="radio"
                      aria-checked={on}
                      className={`flex min-w-[6.5rem] flex-col rounded-2xl border px-4 py-2.5 transition ${on ? "border-wine bg-wine text-ivory" : "border-line bg-white text-ink hover:border-wine/50"} ${v.in_stock ? "" : "opacity-60"}`}
                    >
                      <span className="text-sm font-medium">{v.size_label}</span>
                      <span className={`text-xs ${on ? "text-ivory/75" : "text-muted"}`}>{v.in_stock ? money(v.price, s.currency) : "Épuisé"}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mt-6 text-lg leading-relaxed text-ink/80">{p.short_description}</p>

          <p className={`mt-6 flex items-center gap-2 text-sm font-medium ${p.in_stock ? (p.is_low_stock ? "text-warn" : "text-ok") : "text-bad"}`}>
            <span className={`h-2 w-2 rounded-full ${p.in_stock ? (p.is_low_stock ? "bg-warn" : "bg-ok") : "bg-bad"}`} />
            {p.in_stock ? (p.is_low_stock ? "Dernières pièces disponibles" : "En stock") : "Momentanément épuisé"}
          </p>

          <div ref={buyRef} className="mt-8 space-y-3">
            {p.in_stock ? (
              <>
                <div className="flex gap-3">
                  <QtyStepper qty={qty} onChange={(n) => setQty(Math.max(1, n))} />
                  <button onClick={addToCart} className="btn-wine flex-1">Ajouter au panier</button>
                </div>
                <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", p.id)} className="btn-wa w-full">
                  <WhatsAppIcon className="h-5 w-5" /> Commander sur WhatsApp
                </a>
              </>
            ) : (
              <a href={notify} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", p.id)} className="btn-wa w-full">
                <BellIcon /> Me prévenir sur WhatsApp
              </a>
            )}
          </div>

          <ul className="mt-8 grid grid-cols-3 gap-3 border-y border-line py-6 text-center text-[0.68rem] uppercase tracking-[0.12em] text-muted">
            <li>100 % naturel</li><li>Sans alcool</li><li>Sans colorants</li>
          </ul>

          <div className="mt-8">
            <div role="tablist" className="no-scrollbar flex gap-6 overflow-x-auto border-b border-line">
              {tabs.filter((t) => t[2]).map(([k, lbl]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-[0.78rem] font-medium uppercase tracking-[0.18em] transition ${tab === k ? "border-wine text-wine" : "border-transparent text-muted hover:text-ink"}`}>
                  {lbl}
                </button>
              ))}
            </div>
            <p role="tabpanel" className="whitespace-pre-line pt-6 leading-relaxed text-ink/80">{active[2]}</p>
          </div>
        </div>
      </div>

      {reviews.length > 0 && (
        <section id="avis" className="mt-24 scroll-mt-28" aria-labelledby="avis-t">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="avis-t" className="h-display text-4xl sm:text-5xl">Ils l&apos;ont adopté</h2>
            <p className="flex items-center gap-2 text-sm text-muted"><Stars n={Math.round(avg)} /> {avg.toFixed(1)} sur 5 · {reviews.length} avis</p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.slice(0, 6).map((r) => <ReviewCard key={r.id} r={r} showProduct={false} />)}
          </div>
        </section>
      )}

      {/* mobile sticky buy bar */}
      <div
        aria-hidden={!showBar}
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_-12px_rgba(42,28,23,0.25)] backdrop-blur transition-transform duration-500 md:hidden ${showBar ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="flex items-center gap-3">
          <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-cream">
            {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-cover" style={{ objectPosition: focus }} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
            <span className="block text-sm text-wine">{money(p.price, s.currency)}{p.size_label ? <span className="text-muted"> · {p.size_label}</span> : null}</span>
          </span>
          {p.in_stock ? (
            <>
              <a href={wa} target="_blank" rel="noopener noreferrer" tabIndex={showBar ? 0 : -1} onClick={() => track("whatsapp_click", p.id)} aria-label="Commander sur WhatsApp" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1faa59] text-white">
                <WhatsAppIcon className="h-5 w-5" />
              </a>
              <button onClick={addToCart} tabIndex={showBar ? 0 : -1} className="h-11 shrink-0 rounded-full bg-wine px-5 text-[0.72rem] font-medium uppercase tracking-[0.14em] text-ivory">Ajouter</button>
            </>
          ) : (
            <a href={notify} target="_blank" rel="noopener noreferrer" tabIndex={showBar ? 0 : -1} className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#1faa59] px-4 text-[0.72rem] font-medium uppercase tracking-[0.1em] text-white">
              <BellIcon className="h-4 w-4" /> Me prévenir
            </a>
          )}
        </div>
      </div>
    </>
  );
}
