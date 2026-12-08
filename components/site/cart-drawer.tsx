"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { money } from "@/lib/format";
import { useCart, useSettings } from "./providers";

export function QtyStepper({ qty, onChange, small = false }: { qty: number; onChange: (n: number) => void; small?: boolean }) {
  const b = `flex ${small ? "h-8 w-8" : "h-10 w-10"} items-center justify-center text-lg text-wine hover:bg-cream disabled:opacity-30`;
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-white" role="group" aria-label="Quantité">
      <button className={`${b} rounded-l-full`} onClick={() => onChange(qty - 1)} aria-label="Diminuer">−</button>
      <span className="min-w-8 text-center text-sm font-medium tabular-nums" aria-live="polite">{qty}</span>
      <button className={`${b} rounded-r-full`} onClick={() => onChange(qty + 1)} aria-label="Augmenter" disabled={qty >= 50}>+</button>
    </div>
  );
}

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { lines, setQty, remove } = useCart();
  const { currency } = useSettings();
  return (
    <ul className="divide-y divide-line">
      {lines.map((l) => (
        <li key={l.id} className="flex gap-4 py-5">
          <Link href={`/produit/${l.slug}`} className={`relative shrink-0 overflow-hidden rounded-xl bg-cream ${compact ? "h-20 w-16" : "h-28 w-24"}`}>
            {l.image && <Image src={l.image} alt="" fill sizes="96px" className="object-cover" />}
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-display text-xl leading-tight text-wine-deep">{l.name}</p>
                <p className="text-xs text-muted">{l.size}</p>
              </div>
              <p className="whitespace-nowrap text-sm font-medium">{money(l.price * l.qty, currency)}</p>
            </div>
            <div className="mt-auto flex items-center justify-between pt-3">
              <QtyStepper qty={l.qty} onChange={(n) => setQty(l.id, n)} small />
              <button onClick={() => remove(l.id)} className="text-xs uppercase tracking-widest text-muted underline-offset-4 hover:text-bad hover:underline">Retirer</button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ShippingBar() {
  const { subtotal } = useCart();
  const s = useSettings();
  const th = parseFloat(s.free_shipping_threshold);
  if (!th) return null;
  const left = Math.max(0, th - subtotal);
  const pct = Math.min(100, (subtotal / th) * 100);
  return (
    <div>
      <p className="text-xs text-muted">
        {left > 0 ? <>Plus que <b className="text-wine">{money(left, s.currency)}</b> pour la livraison offerte</> : <b className="text-ok">Livraison offerte ✓</b>}
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-gold transition-all duration-700" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function CartDrawer() {
  const cart = useCart();
  const { currency } = useSettings();

  useEffect(() => {
    if (!cart.open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && cart.setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [cart.open, cart]);

  if (!cart.open) return null;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Panier">
      <div className="absolute inset-0 bg-cocoa/55 backdrop-blur-[2px]" onClick={() => cart.setOpen(false)} />
      <aside className="slide-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-display text-3xl text-wine-deep">Mon panier</h2>
          <button onClick={() => cart.setOpen(false)} className="h-10 w-10 text-3xl leading-none text-muted hover:text-wine" aria-label="Fermer le panier">×</button>
        </div>

        {cart.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="font-display text-3xl italic text-wine-deep">Votre panier est vide</p>
            <p className="text-sm text-muted">Découvrez nos extraits, pâtes et gousses de vanille Bourbon.</p>
            <Link href="/boutique" onClick={() => cart.setOpen(false)} className="btn-wine">Voir la boutique</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6"><CartLines compact /></div>
            <div className="space-y-4 border-t border-line bg-white px-6 py-5">
              <ShippingBar />
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Sous-total</dt><dd>{money(cart.subtotal, currency)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Livraison</dt><dd>{cart.shipping ? money(cart.shipping, currency) : "Offerte"}</dd></div>
                <div className="flex justify-between border-t border-line pt-3 text-base font-medium"><dt>Total</dt><dd className="text-wine">{money(cart.total, currency)}</dd></div>
              </dl>
              <Link href="/panier" onClick={() => cart.setOpen(false)} className="btn-wine w-full">Commander</Link>
              <p className="text-center text-[0.7rem] text-muted">Paiement à la livraison · Confirmation par WhatsApp</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
