import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/api";
import { ShopGrid } from "@/components/site/shop-grid";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Boutique — Extraits, pâtes, caviar et gousses de vanille",
  description: "Toute la gamme Vanilla Vanille : extrait de vanille Bourbon, pâtes de vanille, caviar, poudre, fève tonka, gousses et coffrets. Livraison au Maroc, commande par WhatsApp.",
  alternates: { canonical: "/boutique" },
};

export default async function Boutique({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <div className="container-x pb-24 pt-14">
      <header className="mb-10 max-w-2xl">
        <p className="eyebrow">La boutique</p>
        <h1 className="h-display mt-3 text-5xl sm:text-6xl">Toute la vanille du chef</h1>
        <p className="mt-4 text-lg text-muted">Extraits, pâtes, caviar, gousses et coffrets : 100 % naturels, sans alcool ni colorants.</p>
      </header>
      <ShopGrid products={products} categories={categories} initialQuery={q ?? ""} />
    </div>
  );
}
