import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/api";
import { Reveal } from "@/components/site/ui";

export const metadata: Metadata = {
  title: "Le chef — L'histoire de Vanilla Vanille",
  description: "Rencontrez le chef pâtissier derrière Vanilla Vanille, la 1ère marque de vanille BIO au Maroc : extraits, pâtes et caviar de vanille Bourbon sans chimie ni alcool.",
  alternates: { canonical: "/le-chef" },
};

export default async function LeChef() {
  const s = await getSettings();
  return (
    <>
      <section className="bg-cream">
        <div className="container-x grid items-center gap-12 py-16 md:grid-cols-2 md:gap-10 lg:gap-12 lg:py-24">
          <div>
            <p className="eyebrow">Le chef & la marque</p>
            <h1 className="h-display mt-4 text-6xl sm:text-7xl md:text-6xl lg:text-7xl">La vanille, <em className="italic text-wine">autrement</em></h1>
            <p className="mt-8 text-lg leading-relaxed text-muted">
              Vanilla Vanille est la première marque de vanille BIO du Maroc. Derrière chaque pot, chaque flacon, il y a un chef pâtissier qui refuse les compromis : pas de chimie, pas de colorants, pas d&apos;alcool. Seulement de la vanille Bourbon, travaillée avec exigence.
            </p>
            <Link href="/boutique" className="btn-wine mt-10">Découvrir la gamme</Link>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-t-[999px] rounded-b-[2rem]">
            <Image src="/brand/chef-door.jpg" alt="Portrait du chef Vanilla Vanille" fill priority sizes="(min-width:1024px) 40vw, 90vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="container-x py-24">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            { src: "/brand/chef-bw.jpg", alt: "Le chef assis, portrait noir et blanc" },
            { src: "/brand/chef-atelier.jpg", alt: "Le chef dans son atelier, en veste noire" },
            { src: "/brand/chef-garden.jpg", alt: "Le chef dans un jardin, bras croisés" },
          ].map((p, i) => (
            <Reveal key={p.src} delay={i * 0.1} className="relative aspect-[3/4] overflow-hidden rounded-[1.4rem]">
              <Image src={p.src} alt={p.alt} fill sizes="(min-width:768px) 33vw, 90vw" className="object-cover" />
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-wine-deep py-24 text-ivory">
        <div className="container-x grid gap-12 md:grid-cols-3">
          {[
            ["01", "Exigence", "Une vanille choisie pour son parfum, sa constance, sa richesse en grains."],
            ["02", "Pureté", "Aucun additif, aucun colorant, aucun alcool. Ce que vous lisez est ce que vous goûtez."],
            ["03", "Partage", "Pour les gourmands, les pâtissiers, les chefs : une même vanille, pour tous."],
          ].map(([n, t, d]) => (
            <Reveal key={n}>
              <p className="font-display text-6xl text-gold/60">{n}</p>
              <h2 className="mt-3 font-display text-4xl text-gold-soft">{t}</h2>
              <p className="mt-3 leading-relaxed text-ivory/70">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x py-24 text-center">
        <h2 className="h-display text-5xl">Suivez les créations du chef</h2>
        <p className="mx-auto mt-4 max-w-lg text-muted">Recettes, coulisses, nouveautés et coffrets : tout se passe sur Instagram.</p>
        <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-8">@vanilla_vanille01</a>
      </section>
    </>
  );
}
