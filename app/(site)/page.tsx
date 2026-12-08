import Image from "next/image";
import Link from "next/link";
import { getCategories, getOffers, getProducts, getReviews, getSettings } from "@/lib/api";
import { Gallery } from "@/components/site/gallery";
import { SocialProof } from "@/components/site/social-proof";
import { OfferBanner } from "@/components/site/offer-banner";
import { money, waLink } from "@/lib/format";
import { ProductCard } from "@/components/site/product-card";
import { Reveal, SectionTitle } from "@/components/site/ui";
import { Faq } from "@/components/site/faq";
import { WhatsAppIcon } from "@/components/site/whatsapp";

export const revalidate = 60;

const MARQUEE = ["Vanille Bourbon", "100 % naturel", "Sans alcool", "Sans colorants", "Créé par un chef pâtissier", "Fabriqué au Maroc", "BIO"];

const GALLERY = [
  { src: "/brand/flat-pastries.jpg", alt: "Pâtisseries à la vanille et fève tonka, pots Vanilla Vanille", span: "row-span-2" },
  { src: "/brand/flan-burgundy.jpg", alt: "Flan pâtissier à la vanille sur fond bordeaux" },
  { src: "/brand/flat-lemon.jpg", alt: "Entremets citron et gousses de vanille" },
  { src: "/brand/caramel-mustard.jpg", alt: "Dessert caramel et pâte de vanille" },
  { src: "/brand/flat-flan.jpg", alt: "Flans et viennoiseries à la vanille", span: "row-span-2" },
  { src: "/brand/caviar-spoon.jpg", alt: "Caviar de vanille sur une cuillère ancienne" },
];

export default async function Home() {
  const [settings, categories, featured, offers, reviews] = await Promise.all([getSettings(), getCategories(), getProducts("?featured=1&limit=8"), getOffers(), getReviews()]);

  return (
    <>
      {/* ───────── HERO ───────── */}
      <section className="relative overflow-hidden bg-cream">
        <div className="container-x grid min-h-[min(88vh,820px)] items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:gap-8 md:py-16 lg:gap-10 lg:py-20">
          <div className="relative z-10 order-2 md:order-1">
            <Reveal>
              <p className="eyebrow flex items-center gap-3 md:!tracking-[0.2em] lg:!tracking-[0.32em]"><span className="h-px w-10 shrink-0 bg-gold" /> Vanille Bourbon · Signée par un chef</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h1 className="h-display mt-6 text-[3.3rem] sm:text-7xl md:text-[3.6rem] lg:text-[5.6rem]">
                L&apos;art de la <em className="font-medium italic text-wine">vanille</em>, du Maroc à votre table
              </h1>
            </Reveal>
            <Reveal delay={0.22}>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted md:text-base lg:text-lg">{settings.hero_subtitle}</p>
            </Reveal>
            <Reveal delay={0.34}>
              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/boutique" className="btn-wine">Découvrir la boutique</Link>
                <a href={waLink(settings.whatsapp_number, "Bonjour 👋, j'aimerais commander des produits Vanilla Vanille.")} target="_blank" rel="noopener noreferrer" className="btn-wa">
                  <WhatsAppIcon className="h-5 w-5" /> Commander sur WhatsApp
                </a>
              </div>
            </Reveal>
            <Reveal delay={0.46}>
              <ul className="mt-10 flex max-w-lg flex-wrap gap-x-7 gap-y-3 border-t border-gold/30 pb-2 pt-6" aria-label="Nos engagements">
                {["100 % naturel", "Sans alcool", "Sans colorants"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-sm font-medium text-ink/80">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-wine text-ivory" aria-hidden>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <div className="relative order-1 mx-auto w-full max-w-[520px] md:order-2 md:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2rem] shadow-[0_40px_80px_-30px_rgba(74,21,34,0.55)] lg:ml-auto lg:w-[88%]">
              <Image src="/brand/hero-chef.jpg" alt="Le chef Vanilla Vanille présente une création pâtissière à la vanille" fill priority sizes="(min-width:1024px) 40vw, 90vw" className="object-cover object-top" />
            </div>
            <div className="absolute -left-2 bottom-10 hidden w-44 overflow-hidden rounded-2xl border-4 border-cream shadow-2xl sm:block lg:-left-10">
              <div className="relative aspect-square"><Image src="/brand/jars-wood.jpg" alt="Pots de pâte de vanille Vanilla Vanille sur un plateau en bois" fill sizes="180px" className="object-cover" /></div>
            </div>
            <div className="absolute right-0 top-8 flex h-28 w-28 rotate-12 items-center justify-center rounded-full bg-wine p-3 text-center text-[0.56rem] font-medium uppercase leading-snug tracking-[0.16em] text-gold-soft shadow-xl lg:-right-4">
              Première<br />marque de<br />vanille BIO<br />au Maroc
            </div>
          </div>
        </div>
      </section>

      {/* ───────── MARQUEE ───────── */}
      <div className="overflow-hidden border-y border-gold/30 bg-wine-deep py-4" aria-hidden>
        <div className="marquee flex w-max gap-12 whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((m, i) => (
            <span key={i} className="flex items-center gap-12 font-display text-2xl italic text-gold-soft">{m}<span className="text-gold">✦</span></span>
          ))}
        </div>
      </div>

      {/* ───────── OFFERS (Dashboard → Offres) ───────── */}
      <OfferBanner offers={offers} />

      {/* ───────── CATEGORIES ───────── */}
      <section className="container-x py-24 lg:py-32" aria-labelledby="cat-title">
        <Reveal><SectionTitle eyebrow="Nos collections" title={<span id="cat-title">Une vanille, mille façons</span>} intro="De la gousse brute au caviar le plus fin : chaque format a sa magie." /></Reveal>
        <div className="no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-16 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 md:grid-cols-3">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={(i % 3) * 0.1} className="w-[72%] shrink-0 snap-start sm:w-auto">
              <Link href={`/categorie/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[1.6rem] bg-cocoa md:aspect-[3/4]">
                {c.image && <Image src={c.image} alt={c.name} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover opacity-90 transition-transform duration-[1200ms] ease-out group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-cocoa/85 via-cocoa/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                  <p className="text-[0.68rem] uppercase tracking-[0.24em] text-gold-soft">{c.min_price ? `À partir de ${money(c.min_price, settings.currency)}` : `${c.product_count} produit${c.product_count > 1 ? "s" : ""}`}</p>
                  <h3 className="mt-2 font-display text-3xl text-ivory sm:text-4xl md:text-[2rem] lg:text-4xl">{c.name}</h3>
                  <p className="mt-2 flex items-center gap-2 text-sm text-ivory/0 transition-all duration-500 group-hover:text-ivory/90"><span>Explorer</span><span aria-hidden>→</span></p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───────── FEATURED ───────── */}
      <section className="bg-cream py-24 lg:py-32" aria-labelledby="best-title">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Reveal><SectionTitle align="left" eyebrow="Coups de cœur du chef" title={<span id="best-title">Les incontournables</span>} /></Reveal>
            <Link href="/boutique" className="link-u text-sm font-medium uppercase tracking-[0.2em] text-wine">Tout voir →</Link>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 0.08} className={i >= 6 ? "md:max-lg:hidden" : ""}><ProductCard p={p} /></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── CHEF ───────── */}
      <section className="relative overflow-hidden bg-cocoa py-24 text-ivory lg:py-32">
        <div className="container-x grid items-center gap-14 md:grid-cols-2 md:gap-12 lg:gap-24">
          <Reveal>
            <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
              <div className="absolute -inset-3 rounded-[2rem] border border-gold/40" />
              <Image src="/brand/chef-vanilla.jpg" alt="Le chef tient un bouquet de gousses de vanille" fill sizes="(min-width:1024px) 40vw, 90vw" className="rounded-[1.6rem] object-cover" />
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="eyebrow !text-gold">Le chef</p>
            <h2 className="mt-4 font-display text-5xl font-medium leading-[1.02] sm:text-6xl md:text-5xl lg:text-6xl">
              Une obsession : <em className="text-gold-soft">la vraie vanille</em>
            </h2>
            <p className="mt-8 text-lg leading-relaxed text-ivory/75">
              Vanilla Vanille est née dans un laboratoire de pâtisserie, d&apos;une frustration de chef : trouver une vanille naturelle, intense et constante. Alors le chef l&apos;a créée lui-même, sans colorants, sans alcool, sans artifice.
            </p>
            <p className="mt-5 text-lg leading-relaxed text-ivory/75">
              Aujourd&apos;hui, ses extraits, pâtes et caviars de vanille Bourbon parfument les tables des gourmands comme les cuisines des professionnels.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/le-chef" className="btn-gold">Rencontrer le chef</Link>
              <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="btn-ghost-light">Suivre sur Instagram</a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── SOCIAL PROOF (Dashboard → Avis + Réglages) ───────── */}
      <SocialProof reviews={reviews} settings={settings} />

      {/* ───────── PROMISES ───────── */}
      <section className="container-x pb-24 lg:pb-28" aria-label="Nos engagements">
        <ul className="grid gap-px overflow-hidden rounded-[1.6rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {([
            ["M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7", "Sans chimie", "Aucun additif artificiel, jamais."],
            ["M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM4 4l16 16", "Sans alcool", "Des extraits infusés, idéaux pour tous."],
            ["M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1-.8-1.4-.8-2.3 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3zM7.5 11h.01M10.5 7.5h.01M15 7.5h.01", "Sans colorants", "La couleur, c'est celle de la vanille."],
            ["M7 21h10M7 17h10v4M6 13.5A4 4 0 0 1 7.6 6a4.5 4.5 0 0 1 8.8 0A4 4 0 0 1 18 13.5V17H6z", "Signé chef", "Conçu et testé en laboratoire pâtissier."],
          ] as const).map(([d, t, desc]) => (
            <li key={t} className="bg-ivory p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 text-gold-deep" aria-hidden>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
              </span>
              <h3 className="mt-5 font-display text-3xl text-wine-deep">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ───────── GALLERY ───────── */}
      <section className="bg-cream py-24 lg:py-32" aria-labelledby="gal-title">
        <div className="container-x">
          <Reveal><SectionTitle eyebrow="Inspirations" title={<span id="gal-title">Sublimez vos desserts</span>} intro="Crèmes, flans, entremets, viennoiseries… la vanille Vanilla Vanille fait la différence." /></Reveal>
          <Gallery items={GALLERY} />
          <div className="mt-10 text-center">
            <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="btn-ghost">Plus de créations sur Instagram</a>
          </div>
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section className="container-x py-24 lg:py-32" aria-labelledby="faq-title">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.4fr] lg:gap-20">
          <Reveal><SectionTitle align="left" eyebrow="Questions fréquentes" title={<span id="faq-title">Tout savoir avant de commander</span>} /></Reveal>
          <Reveal delay={0.1}><Faq /></Reveal>
        </div>
      </section>

      {/* ───────── WHATSAPP CTA ───────── */}
      <section className="container-x pb-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-wine px-8 py-16 text-center text-ivory sm:px-16 sm:py-20">
          <Image src="/brand/beans-dark.jpg" alt="" fill sizes="100vw" className="object-cover opacity-20 mix-blend-luminosity" />
          <div className="relative">
            <p className="eyebrow !text-gold-soft">Une question ? Une commande spéciale ?</p>
            <h2 className="mx-auto mt-4 max-w-3xl font-display text-5xl font-medium leading-tight sm:text-6xl">Parlons vanille, directement avec le chef</h2>
            <p className="mx-auto mt-5 max-w-xl text-ivory/75">Conseils d&apos;utilisation, commandes professionnelles, coffrets personnalisés : écrivez-nous sur WhatsApp.</p>
            <a href={waLink(settings.whatsapp_number, "Bonjour 👋, j'ai une question sur vos produits.")} target="_blank" rel="noopener noreferrer" className="btn-wa mt-9 !px-9 !py-4">
              <WhatsAppIcon className="h-5 w-5" /> Écrire sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
