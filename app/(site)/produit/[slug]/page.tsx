import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, getProducts, getReviews, getSettings, SITE_URL } from "@/lib/api";
import { isoDateIn, jsonLd } from "@/lib/format";
import { ProductCard } from "@/components/site/product-card";
import { ProductView } from "@/components/site/product-view";
import { Reveal } from "@/components/site/ui";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const all = await getProducts();
  return all.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Produit introuvable", robots: { index: false } };
  const title = p.seo_title || `${p.name} ${p.size_label} — ${p.category.name}`;
  const description = p.seo_description || p.short_description || p.description.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/produit/${p.slug}` },
    openGraph: { type: "website", title, description, url: `/produit/${p.slug}`, images: p.image ? [{ url: p.image, alt: p.image_alt }] : undefined },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [p, settings, reviews] = await Promise.all([getProduct(slug), getSettings(), getReviews(`?product=${encodeURIComponent(slug)}`)]);
  if (!p) notFound();
  const related = (await getProducts(`?category=${p.category.slug}&exclude=${p.slug}&limit=4`));
  const more = related.length < 4 ? (await getProducts(`?featured=1&exclude=${p.slug}&limit=8`)).filter((x) => !related.some((r) => r.id === x.id)).slice(0, 4 - related.length) : [];

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${SITE_URL}/produit/${p.slug}#product`,
        name: `${p.name}${p.size_label ? ` ${p.size_label}` : ""}`,
        description: p.short_description || p.description,
        sku: p.sku,
        category: p.category.name,
        image: p.images.map((i) => `${SITE_URL}${i.image}`),
        brand: { "@type": "Brand", name: settings.brand_name },
        countryOfOrigin: "MA",
        offers: {
          "@type": "Offer",
          url: `${SITE_URL}/produit/${p.slug}`,
          priceCurrency: "MAD", // ISO 4217 for Google; the site displays "DH"
          price: p.price,
          priceValidUntil: isoDateIn(90),
          itemCondition: "https://schema.org/NewCondition",
          availability: p.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          seller: { "@id": `${SITE_URL}/#org` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "MA" },
            shippingRate: { "@type": "MonetaryAmount", value: settings.shipping_fee, currency: "MAD" },
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: p.category.name, item: `${SITE_URL}/categorie/${p.category.slug}` },
          { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}/produit/${p.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <div className="container-x pb-24 pt-8">
        <nav aria-label="Fil d'Ariane" className="mb-8 text-xs uppercase tracking-[0.2em] text-muted">
          <Link href="/" className="hover:text-wine">Accueil</Link> / <Link href={`/categorie/${p.category.slug}`} className="hover:text-wine">{p.category.name}</Link> / <span className="text-wine">{p.name}</span>
        </nav>
        <ProductView p={p} reviews={reviews} />

        {(related.length > 0 || more.length > 0) && (
          <section className="mt-28" aria-labelledby="rel">
            <h2 id="rel" className="h-display text-4xl sm:text-5xl">Vous aimerez aussi</h2>
            <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {[...related, ...more].map((r, i) => <Reveal key={r.id} delay={i * 0.08}><ProductCard p={r} /></Reveal>)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
