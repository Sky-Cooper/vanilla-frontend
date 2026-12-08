"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Logo } from "@/components/site/logo";
import { Spinner } from "@/components/dashboard/ui";
import { useApi } from "@/lib/dash";
import type { AdminOrder } from "@/lib/dash-types";
import { dateFr, money, phoneDisplay } from "@/lib/format";
import type { SiteSettings } from "@/lib/types";
import { STATUS } from "@/lib/order-status";

/** Printable delivery slip (A4 / A5) for the courier and the parcel. */
export default function PrintOrder() {
  const { id } = useParams<{ id: string }>();
  const { data: o, error } = useApi<AdminOrder>(`/dashboard/orders/${id}/`);
  const { data: settings } = useApi<SiteSettings>("/dashboard/settings/");

  useEffect(() => {
    if (!o) return;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [o]);

  if (error) return <p className="d-card text-bad">{error}</p>;
  if (!o) return <Spinner />;
  const units = o.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-muted">La fenêtre d&apos;impression s&apos;ouvre automatiquement.</p>
        <button onClick={() => window.print()} className="d-btn-primary">Imprimer</button>
      </div>

      <article className="rounded-2xl border border-line bg-white p-8 text-ink print:rounded-none print:border-0 print:p-0">
        <header className="flex items-start justify-between gap-6 border-b border-line pb-6">
          <Logo />
          <div className="text-right text-sm">
            <p className="font-display text-2xl text-wine-deep">Bon de livraison</p>
            <p className="font-medium">{o.reference}</p>
            <p className="text-muted">{dateFr(o.created_at, { dateStyle: "long" })}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-muted">{STATUS[o.status].label}</p>
          </div>
        </header>

        <section className="grid gap-6 border-b border-line py-6 sm:grid-cols-2">
          <div>
            <p className="d-label">Destinataire</p>
            <p className="text-lg font-medium">{o.customer_name}</p>
            <p className="text-lg">{o.phone}</p>
            <p className="mt-1">{o.address}</p>
            <p className="font-medium">{o.city}</p>
          </div>
          <div>
            <p className="d-label">Paiement</p>
            <p className="font-display text-3xl text-wine">{money(o.total)}</p>
            <p className="text-sm text-muted">À encaisser à la livraison</p>
            {o.note && <p className="mt-3 rounded-lg bg-cream p-3 text-sm italic">« {o.note} »</p>}
          </div>
        </section>

        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="py-2">Article</th><th className="py-2 text-right">Qté</th><th className="py-2 text-right">PU</th><th className="py-2 text-right">Total</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {o.items.map((i) => (
              <tr key={i.id}><td className="py-2.5">{i.name}</td><td className="py-2.5 text-right">{i.quantity}</td><td className="py-2.5 text-right tabular-nums">{money(i.unit_price)}</td><td className="py-2.5 text-right tabular-nums">{money(i.line_total)}</td></tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td colSpan={3} className="pt-4 text-right text-muted">Sous-total ({units} article{units > 1 ? "s" : ""})</td><td className="pt-4 text-right tabular-nums">{money(o.subtotal)}</td></tr>
            <tr><td colSpan={3} className="text-right text-muted">Livraison</td><td className="text-right tabular-nums">{parseFloat(o.shipping_fee) ? money(o.shipping_fee) : "Offerte"}</td></tr>
            <tr><td colSpan={3} className="pt-2 text-right font-medium">Total</td><td className="pt-2 text-right font-display text-2xl text-wine tabular-nums">{money(o.total)}</td></tr>
          </tfoot>
        </table>

        <footer className="mt-10 grid grid-cols-2 gap-8 border-t border-line pt-6 text-xs text-muted">
          <div><p>Signature du client</p><div className="mt-10 border-b border-dashed border-line" /></div>
          <div className="text-right"><p>Vanilla Vanille{settings ? ` · WhatsApp ${phoneDisplay(settings.whatsapp_number)}` : ""}</p><p>Merci pour votre confiance !</p></div>
        </footer>
      </article>
    </div>
  );
}
