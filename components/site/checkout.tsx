"use client";

import Link from "next/link";
import { useState } from "react";
import { CartLines, ShippingBar } from "./cart-drawer";
import { useCart, useSettings } from "./providers";
import { WhatsAppIcon } from "./whatsapp";
import { money, waLink } from "@/lib/format";
import { track } from "@/lib/track";

type Done = { reference: string; total: string; wa: string };

export function Checkout() {
  const cart = useCart();
  const s = useSettings();
  const [form, setForm] = useState({ customer_name: "", phone: "", city: "", address: "", note: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await fetch("/api/public/orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: cart.lines.map((l) => ({ product: l.id, quantity: l.qty })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.items ?? data?.phone?.[0] ?? data?.customer_name?.[0] ?? data?.detail ?? "Impossible d'enregistrer la commande. Réessayez ou écrivez-nous sur WhatsApp.";
        throw new Error(Array.isArray(msg) ? msg[0] : String(msg));
      }
      const lines = cart.lines.map((l) => `• ${l.qty} × ${l.name}${l.size ? ` (${l.size})` : ""} — ${money(l.price * l.qty, s.currency)}`);
      const text = [
        `Bonjour ${s.brand_name} 👋`,
        `Je souhaite passer la commande *${data.reference}* :`,
        "",
        ...lines,
        "",
        `Sous-total : ${money(data.subtotal, s.currency)}`,
        `Livraison : ${parseFloat(data.shipping_fee) ? money(data.shipping_fee, s.currency) : "Offerte"}`,
        `*Total : ${money(data.total, s.currency)}*`,
        "",
        `Nom : ${form.customer_name}`,
        `Tél : ${form.phone}`,
        form.city ? `Ville : ${form.city}` : null,
        form.address ? `Adresse : ${form.address}` : null,
        form.note ? `Note : ${form.note}` : null,
      ].filter((x): x is string => x !== null).join("\n");
      const wa = waLink(s.whatsapp_number, text);
      track("whatsapp_click");
      setDone({ reference: data.reference, total: data.total, wa });
      cart.clear();
      window.open(wa, "_blank", "noopener");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Erreur inattendue.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl rounded-[2rem] border border-line bg-white p-8 text-center sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ok/10 text-3xl text-ok">✓</div>
        <h1 className="h-display mt-6 text-4xl">Merci, commande enregistrée</h1>
        <p className="mt-3 text-muted">Référence <b className="text-ink">{done.reference}</b> · Total <b className="text-ink">{money(done.total, s.currency)}</b></p>
        <p className="mt-6 text-sm leading-relaxed text-muted">
          Dernière étape : envoyez votre commande sur WhatsApp pour que le chef la confirme avec vous. Si la fenêtre ne s&apos;est pas ouverte, utilisez le bouton ci-dessous.
        </p>
        <a href={done.wa} target="_blank" rel="noopener noreferrer" className="btn-wa mt-8"><WhatsAppIcon className="h-5 w-5" /> Envoyer sur WhatsApp</a>
        <div className="mt-6"><Link href="/boutique" className="link-u text-sm text-wine">Continuer mes achats</Link></div>
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="h-display text-5xl">Votre panier est vide</h1>
        <p className="mt-4 text-muted">Ajoutez quelques merveilles de vanille, nous nous occupons du reste.</p>
        <Link href="/boutique" className="btn-wine mt-8">Découvrir la boutique</Link>
      </div>
    );
  }

  const field = "w-full rounded-xl border border-line bg-white px-4 py-3.5 text-[0.95rem] outline-none transition focus:border-wine focus:ring-2 focus:ring-wine/15";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
      <form onSubmit={submit} className="space-y-5" aria-label="Informations de livraison">
        <h1 className="h-display text-5xl">Finaliser ma commande</h1>
        <p className="text-muted">Quelques informations, puis la commande part directement sur WhatsApp. Paiement à la livraison.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Nom complet *</span><input required minLength={2} autoComplete="name" className={field} value={form.customer_name} onChange={set("customer_name")} /></label>
          <label className="block"><span className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Téléphone *</span><input required type="tel" autoComplete="tel" inputMode="tel" placeholder="+212 6…" className={field} value={form.phone} onChange={set("phone")} /></label>
          <label className="block"><span className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Ville *</span><input required autoComplete="address-level2" className={field} value={form.city} onChange={set("city")} /></label>
          <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Adresse de livraison *</span><input required autoComplete="street-address" className={field} value={form.address} onChange={set("address")} /></label>
          <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs uppercase tracking-widest text-muted">Note (optionnel)</span><textarea rows={3} className={field} value={form.note} onChange={set("note")} placeholder="Cadeau, horaires de livraison…" /></label>
        </div>
        {err && <p role="alert" className="rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{err}</p>}
        <button disabled={busy} className="btn-wa w-full !py-4">
          <WhatsAppIcon className="h-5 w-5" /> {busy ? "Envoi en cours…" : `Commander · ${money(cart.total, s.currency)}`}
        </button>
        <p className="text-center text-xs text-muted">En commandant, vous serez redirigé vers WhatsApp pour confirmer avec le chef.</p>
      </form>

      <aside className="h-fit rounded-[1.8rem] border border-line bg-white p-6 sm:p-8 lg:sticky lg:top-28">
        <h2 className="font-display text-3xl text-wine-deep">Récapitulatif</h2>
        <CartLines />
        <div className="mt-2 space-y-4 border-t border-line pt-5">
          <ShippingBar />
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Sous-total</dt><dd>{money(cart.subtotal, s.currency)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Livraison</dt><dd>{cart.shipping ? money(cart.shipping, s.currency) : "Offerte"}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 font-display text-2xl text-wine-deep"><dt>Total</dt><dd>{money(cart.total, s.currency)}</dd></div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
