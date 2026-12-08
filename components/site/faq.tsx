import { jsonLd } from "@/lib/format";

export const FAQS = [
  { q: "Comment commander ?", a: "Ajoutez vos produits au panier, renseignez votre adresse : votre commande est enregistrée puis envoyée directement sur WhatsApp au chef, qui la confirme avec vous. Vous pouvez aussi nous écrire directement sur WhatsApp." },
  { q: "Comment se passe le paiement ?", a: "Le paiement se fait à la livraison, une fois la commande confirmée par WhatsApp. Pour les commandes professionnelles ou volumineuses, contactez-nous pour convenir des modalités." },
  { q: "Livrez-vous partout au Maroc ?", a: "Oui, nous livrons dans tout le Maroc. La livraison est offerte au-delà d'un certain montant de commande, indiqué dans votre panier." },
  { q: "Vos produits sont-ils 100 % naturels ?", a: "Oui. Nos extraits, pâtes, caviar et poudres de vanille sont composés sans colorants, sans alcool et sans chimie, à partir de vanille Bourbon." },
  { q: "Quelle est la différence entre extrait, pâte, caviar et gousse ?", a: "La gousse est la vanille brute, l'extrait est liquide et très pratique, la pâte mêle sirop et grains pour des desserts bien parfumés, et le caviar de vanille est un concentré de grains purs pour finir une pâtisserie." },
  { q: "Comment conserver mes produits à la vanille ?", a: "À l'abri de la lumière, de la chaleur et de l'humidité, dans leur emballage d'origine bien fermé. Une fois ouverts, refermez soigneusement le pot ou le flacon." },
  { q: "Faites-vous des offres pour les professionnels ?", a: "Oui, pâtissiers, chefs, hôtels et cafés peuvent nous contacter sur WhatsApp pour des tarifs et formats adaptés." },
];

export function Faq() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <div className="divide-y divide-line border-y border-line">
        {FAQS.map((f) => (
          <details key={f.q} className="group py-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-2xl text-wine-deep marker:hidden [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-xl text-gold-deep transition-transform duration-300 group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="max-w-3xl pb-6 text-[1.02rem] leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </>
  );
}
