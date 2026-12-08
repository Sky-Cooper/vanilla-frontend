import type { Metadata } from "next";
import Image from "next/image";
import { getSettings } from "@/lib/api";
import { money, phoneDisplay, waLink } from "@/lib/format";
import { WhatsAppIcon } from "@/components/site/whatsapp";
import { Faq } from "@/components/site/faq";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: "Contact & livraison — Vanilla Vanille",
    description: `Contactez Vanilla Vanille sur WhatsApp au ${phoneDisplay(s.whatsapp_number)} pour commander, demander conseil ou passer une commande professionnelle. Livraison partout au Maroc.`,
    alternates: { canonical: "/contact" },
  };
}

export default async function Contact() {
  const s = await getSettings();
  const phone = phoneDisplay(s.whatsapp_number);
  return (
    <div className="container-x pb-24 pt-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Contact</p>
        <h1 className="h-display mt-3 text-6xl">Une question ? Parlons vanille.</h1>
        <p className="mt-4 text-lg text-muted">Le moyen le plus rapide : WhatsApp. Le chef et son équipe vous répondent directement.</p>
      </header>

      <div className="mt-14 grid gap-8 md:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          <a href={waLink(s.whatsapp_number, "Bonjour 👋, j'ai une question.")} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-6 rounded-[1.6rem] bg-[#1faa59] p-8 text-white transition hover:bg-[#188a49]">
            <WhatsAppIcon className="h-14 w-14 shrink-0" />
            <div><p className="text-xs uppercase tracking-[0.25em] text-white/80">WhatsApp</p><p className="mt-1 font-display text-3xl lg:text-4xl">{phone}</p><p className="mt-1 text-sm text-white/85">Cliquez pour ouvrir la discussion →</p></div>
          </a>
          <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-6 rounded-[1.6rem] border border-line bg-white p-8 transition hover:border-wine/40">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-wine to-gold text-ivory" aria-hidden><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg></span>
            <div><p className="eyebrow">Instagram</p><p className="mt-1 font-display text-3xl text-wine-deep">@vanilla_vanille01</p></div>
          </a>
          <div className="rounded-[1.6rem] border border-line bg-cream p-8">
            <h2 className="font-display text-3xl text-wine-deep">Livraison</h2>
            <ul className="mt-4 space-y-2 text-muted">
              <li>• Partout au Maroc</li>
              <li>• Frais : {money(s.shipping_fee, s.currency)}, offerts dès {money(s.free_shipping_threshold, s.currency)}</li>
              <li>• Paiement à la livraison après confirmation WhatsApp</li>
              <li>• Commandes professionnelles : contactez-nous</li>
            </ul>
          </div>
        </div>
        <div className="relative min-h-[420px] overflow-hidden rounded-[1.8rem]">
          <Image src="/brand/flatlay-range.jpg" alt="La gamme Vanilla Vanille : extraits, pâtes, caviar et gousses de vanille" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
        </div>
      </div>

      <section className="mt-28">
        <h2 className="h-display mb-10 text-5xl">Questions fréquentes</h2>
        <Faq />
      </section>
    </div>
  );
}
