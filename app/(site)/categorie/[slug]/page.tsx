import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getOffers, getProducts, SITE_URL } from "@/lib/api";
import { jsonLd } from "@/lib/format";
import { ShopGrid } from "@/components/site/shop-grid";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (!cat) return { title: "Catégorie introuvable", robots: { index: false } };
  const title = cat.seo_title || `${cat.name} — Vanilla Vanille`;
  const description = cat.seo_description || cat.description.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/categorie/${cat.slug}` },
    openGraph: { title, description, images: cat.image ? [{ url: cat.image }] : undefined },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();
  const [products, offers] = await Promise.all([getProducts(), getOffers()]);
  const offer = offers.find((o) => o.target?.kind === "category" && o.target.slug === cat.slug && o.discount_percent > 0);

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Boutique", item: `${SITE_URL}/boutique` },
          { "@type": "ListItem", position: 3, name: cat.name, item: `${SITE_URL}/categorie/${cat.slug}` },
        ],
      },
      {
        "@type": "CollectionPage",
        name: cat.name,
        description: cat.description,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: products.filter((p) => p.category.slug === cat.slug).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/produit/${p.slug}`, name: p.name })),
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <section className="relative overflow-hidden bg-cocoa text-ivory">
        {cat.image && <Image src={cat.image} alt="" fill priority sizes="100vw" className="object-cover opacity-35" />}
        <div className="absolute inset-0 bg-gradient-to-r from-cocoa via-cocoa/70 to-transparent" />
        <div className="container-x relative py-20 sm:py-28">
          <nav aria-label="Fil d'Ariane" className="text-xs uppercase tracking-[0.22em] text-ivory/60">
            <Link href="/" className="hover:text-gold-soft">Accueil</Link> / <Link href="/boutique" className="hover:text-gold-soft">Boutique</Link> / <span className="text-gold-soft">{cat.name}</span>
          </nav>
          <h1 className="mt-5 font-display text-6xl font-medium leading-none sm:text-7xl">{cat.name}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/75">{cat.description}</p>
          {offer && (
            <p className="mt-8 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-gold px-5 py-3 text-cocoa shadow-xl">
              <span className="font-display text-3xl font-semibold leading-none">-{offer.discount_percent} %</span>
              <span className="text-sm font-medium">sur toute la catégorie{offer.ends_at ? ` · jusqu'au ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" }).format(new Date(offer.ends_at))}` : ""}</span>
            </p>
          )}
        </div>
      </section>
      <div className="container-x pb-24 pt-10">
        <ShopGrid products={products} categories={categories} activeSlug={cat.slug} />
      </div>
    </>
  );
}
