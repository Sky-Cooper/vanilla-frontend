"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { discountPct, money, waLink } from "@/lib/format";
import { track } from "@/lib/track";
import { useCart, useSettings } from "./providers";

export function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const cart = useCart();
  const { currency, whatsapp_number } = useSettings();
  const off = discountPct(p.price, p.compare_at_price);

  return (
    <article className="group relative flex flex-col">
      <Link href={`/produit/${p.slug}`} className="relative block aspect-[4/5] overflow-hidden rounded-[1.4rem] bg-cream" aria-label={`${p.name}, ${p.size_label}`}>
        {p.image && (
          <Image
            src={p.image}
            alt={p.image_alt}
            fill
            priority={priority}
            sizes="(min-width:1024px) 25vw, (min-width:640px) 45vw, 90vw"
            style={{ objectPosition: p.image_focus || "50% 50%" }}
            className={`object-cover transition-all duration-[900ms] ease-out ${p.hover_image ? "group-hover:opacity-0" : "group-hover:scale-105"}`}
          />
        )}
        {p.hover_image && (
          <Image src={p.hover_image} alt="" fill sizes="(min-width:1024px) 25vw, 45vw" className="object-cover opacity-0 transition-opacity duration-[900ms] group-hover:opacity-100" />
        )}
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {p.is_new && <span className="rounded-full bg-wine px-3 py-1 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-ivory">Nouveau</span>}
          {off > 0 && <span className="rounded-full bg-gold px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-cocoa">-{off}%</span>}
        </div>
        {!p.in_stock && (
          <div className="absolute inset-0 flex items-center justify-center bg-ivory/70 backdrop-blur-[2px]">
            <span className="rounded-full bg-cocoa px-4 py-2 text-xs uppercase tracking-[0.2em] text-ivory">Épuisé</span>
          </div>
        )}
        {p.is_low_stock && p.in_stock && (
          <span className="absolute bottom-3 left-3 rounded-full bg-ivory/90 px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-wine">Dernières pièces</span>
        )}
      </Link>

      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[0.68rem] uppercase tracking-[0.24em] text-gold-deep">{p.category.name}</p>
        <h3 className="mt-1.5 font-display text-[1.55rem] leading-tight text-wine-deep">
          <Link href={`/produit/${p.slug}`} className="hover:text-wine">{p.name}</Link>
        </h3>
        <p className="mt-1 text-sm text-muted">{p.subtitle || p.size_label}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 whitespace-nowrap">
            <span className="text-lg font-medium text-ink">{money(p.price, currency)}</span>
            {p.compare_at_price && <span className="text-sm text-muted line-through">{money(p.compare_at_price, currency)}</span>}
          </p>
          {!p.in_stock ? (
            <a
              href={waLink(whatsapp_number, `Bonjour 👋, pouvez-vous me prévenir quand « ${p.name}${p.size_label ? ` ${p.size_label}` : ""} » sera de nouveau disponible ?`)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", p.id)}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-[#1faa59]/40 px-3.5 text-[0.7rem] font-medium uppercase tracking-[0.1em] text-[#178a48] transition hover:bg-[#1faa59] hover:text-white"
              aria-label={`Me prévenir quand ${p.name} est de retour`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.9 1.9 0 0 0 3.4 0" /></svg>
              Me prévenir
            </a>
          ) : (
          <button
            onClick={() => cart.add({ id: p.id, slug: p.slug, name: p.name, size_label: p.size_label, price: p.price, image: p.image })}
            className="group/btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-wine/25 text-wine transition-all duration-300 hover:border-wine hover:bg-wine hover:text-ivory disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-wine"
            aria-label={`Ajouter ${p.name} au panier`}
            title="Ajouter au panier"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /><path d="M12 11.5v5M9.5 14h5" />
            </svg>
          </button>
          )}
        </div>
      </div>
    </article>
  );
}
