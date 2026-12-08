import Link from "next/link";
import { BrandLogo } from "./logo";
import type { Category, SiteSettings } from "@/lib/types";
import { phoneDisplay, waLink } from "@/lib/format";
import { AdminAccess } from "./admin-access";

export function Footer({ settings, categories }: { settings: SiteSettings; categories: Category[] }) {
  const phone = phoneDisplay(settings.whatsapp_number);
  return (
    <footer className="relative overflow-hidden bg-cocoa text-ivory/80">
      <div className="container-x grid gap-12 py-20 md:grid-cols-12">
        <div className="md:col-span-4">
          <BrandLogo src={settings.logo} tone="light" />
          <p className="mt-6 max-w-xs font-display text-2xl italic leading-snug text-gold-soft">{settings.tagline}.</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ivory/60">
            Sans chimie, sans colorants, sans alcool. Créé par un chef pâtissier, pour les gourmands et les professionnels.
          </p>
        </div>

        <nav aria-label="Catégories" className="md:col-span-3 md:col-start-6">
          <h2 className="eyebrow !text-gold">Boutique</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {categories.map((c) => (
              <li key={c.id}><Link className="link-u" href={`/categorie/${c.slug}`}>{c.name}</Link></li>
            ))}
            <li><Link className="link-u" href="/boutique">Toute la boutique</Link></li>
          </ul>
        </nav>

        <nav aria-label="Maison" className="md:col-span-2">
          <h2 className="eyebrow !text-gold">La maison</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link className="link-u" href="/le-chef">Le Chef</Link></li>
            <li><Link className="link-u" href="/contact">Contact & livraison</Link></li>
            <li><Link className="link-u" href="/panier">Mon panier</Link></li>
          </ul>
        </nav>

        <div className="md:col-span-3 lg:col-span-2">
          <h2 className="eyebrow !text-gold">Nous joindre</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><a className="link-u" href={waLink(settings.whatsapp_number, "Bonjour Vanilla Vanille, ")} target="_blank" rel="noopener noreferrer">WhatsApp<br /><span className="whitespace-nowrap">{phone}</span></a></li>
            <li><a className="link-u" href={settings.instagram_url} target="_blank" rel="noopener noreferrer">Instagram</a></li>
            {settings.email && <li><a className="link-u" href={`mailto:${settings.email}`}>{settings.email}</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        {/* bottom padding keeps this row clear of the floating WhatsApp button */}
        <div className="container-x flex flex-col items-center justify-between gap-3 pb-24 pt-6 text-xs text-ivory/45 sm:flex-row sm:pb-6">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <p>© {new Date().getFullYear()} {settings.brand_name}. Tous droits réservés.</p>
            <AdminAccess />
          </div>
          <p className="sm:mr-56">Fabriqué au Maroc avec amour & vanille.</p>
        </div>
      </div>
    </footer>
  );
}
