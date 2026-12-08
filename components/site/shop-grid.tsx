"use client";

import Link from "next/link";
import { Select } from "@/components/ui/select";
import { useMemo, useState } from "react";
import type { Category, Product } from "@/lib/types";
import { ProductCard } from "./product-card";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

export function ShopGrid({
  products,
  categories,
  activeSlug,
  initialQuery = "",
}: {
  products: Product[];
  categories: Category[];
  activeSlug?: string;
  initialQuery?: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState<string>(activeSlug ?? "all");
  const [sort, setSort] = useState<Sort>("featured");
  const [inStock, setInStock] = useState(false);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let r = products.filter(
      (p) =>
        (cat === "all" || p.category.slug === cat) &&
        (!inStock || p.in_stock) &&
        (!needle || `${p.name} ${p.subtitle} ${p.short_description} ${p.category.name}`.toLowerCase().includes(needle)),
    );
    r = [...r];
    if (sort === "price-asc") r.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    if (sort === "price-desc") r.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    if (sort === "featured") r.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    return r;
  }, [products, q, cat, sort, inStock]);

  return (
    <div>
      {/* category tabs: text only, gold underline on the active one */}
      <div className="sticky top-[76px] z-30 border-b border-line bg-ivory/95 backdrop-blur">
        <div className="no-scrollbar -mx-5 flex gap-8 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Catégories">
          {[{ id: 0, slug: "all", name: "Tout" }, ...categories].map((c) => {
            const on = cat === c.slug;
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={on}
                onClick={() => setCat(c.slug)}
                className={`relative shrink-0 whitespace-nowrap py-5 text-[0.76rem] font-medium uppercase tracking-[0.2em] transition-colors ${on ? "text-wine" : "text-ink/55 hover:text-ink"}`}
              >
                {c.name}
                <span className={`absolute inset-x-0 -bottom-px h-[2px] origin-left bg-gold transition-transform duration-500 ${on ? "scale-x-100" : "scale-x-0"}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* tools row: count left, controls right; controls never wrap into a broken layout */}
      <div className="mt-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <p className="font-display text-[1.7rem] italic leading-none text-wine-deep" aria-live="polite">
          {list.length} création{list.length > 1 ? "s" : ""}
        </p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-9">
          <label className="relative block w-full sm:w-60">
            <span className="sr-only">Rechercher un produit</span>
            <svg className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Rechercher un produit" className="h-10 w-full border-0 border-b border-ink/20 bg-transparent pl-7 pr-1 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-wine" />
          </label>
          <div className="flex items-center justify-between gap-9 sm:justify-start">
            <button type="button" role="switch" aria-checked={inStock} onClick={() => setInStock((v) => !v)} className="flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap text-sm text-ink/70 transition-colors hover:text-ink">
              <span className={`relative h-[18px] w-8 rounded-full transition-colors ${inStock ? "bg-wine" : "bg-sand"}`}>
                <span className={`absolute top-[3px] h-3 w-3 rounded-full bg-white shadow-sm transition-all ${inStock ? "left-[17px]" : "left-[3px]"}`} />
              </span>
              Disponibles
            </button>
            <Select
              variant="line"
              ariaLabel="Trier par"
              className="w-[11.5rem] shrink-0"
              value={sort}
              onChange={(v) => setSort(v as Sort)}
              options={[
                { value: "featured", label: "Sélection du chef" },
                { value: "price-asc", label: "Prix croissant" },
                { value: "price-desc", label: "Prix décroissant" },
                { value: "name", label: "Nom A–Z" },
              ]}
            />
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-display text-4xl italic text-wine-deep">Aucun produit trouvé</p>
          <button className="btn-ghost mt-6" onClick={() => { setQ(""); setCat("all"); setInStock(false); }}>Réinitialiser les filtres</button>
          <p className="mt-6 text-sm text-muted">Un produit en tête ? <Link href="/contact" className="link-u text-wine">Demandez-le au chef</Link>.</p>
        </div>
      ) : (
        <div className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}
        </div>
      )}
    </div>
  );
}
