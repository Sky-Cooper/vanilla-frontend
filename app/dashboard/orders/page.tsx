"use client";

import { useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/select";
import { Suspense, useEffect, useState } from "react";
import { Badge, Empty, Field, Modal, PageHeader, Spinner } from "@/components/dashboard/ui";
import { api, useApi, useToast } from "@/lib/dash";
import type { AdminOrder, AdminProduct, Paged } from "@/lib/dash-types";
import { dateFr, money, waLink } from "@/lib/format";
import { STATUS } from "@/lib/order-status";

const TABS = [["", "Toutes"], ["new", "Nouvelles"], ["confirmed", "Confirmées"], ["shipped", "Expédiées"], ["delivered", "Livrées"], ["cancelled", "Annulées"]];
const FLOW: Record<string, string[]> = { new: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"], shipped: ["delivered", "cancelled"], delivered: [], cancelled: ["new"] };
const ACTION: Record<string, string> = { confirmed: "Confirmer", shipped: "Marquer expédiée", delivered: "Marquer livrée", cancelled: "Annuler", new: "Rouvrir" };

function Inner() {
  const sp = useSearchParams();
  const toast = useToast();
  const [status, setStatus] = useState(sp.get("status") ?? "");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(sp.get("open") ? Number(sp.get("open")) : null);
  const [creating, setCreating] = useState(false);

  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const qs = new URLSearchParams({ page: String(page) });
  if (status) qs.set("status", status);
  if (dq) qs.set("search", dq);
  const { data, loading, reload } = useApi<Paged<AdminOrder>>(`/dashboard/orders/?${qs}`);
  const detail = useApi<AdminOrder>(openId ? `/dashboard/orders/${openId}/` : null);
  const pages = data ? Math.ceil(data.count / 24) : 1;

  async function setSt(o: AdminOrder, s: string) {
    try {
      await api(`/dashboard/orders/${o.id}/`, { method: "PATCH", json: { status: s } });
      toast(`Commande ${o.reference} : ${STATUS[s].label.toLowerCase()}`);
      reload(); detail.reload();
    } catch (e) { toast((e as Error).message, "err"); }
  }

  const o = detail.data;
  return (
    <>
      <PageHeader title="Commandes" sub={data ? `${data.count} commande${data.count > 1 ? "s" : ""}` : ""} actions={<button className="d-btn-primary" onClick={() => setCreating(true)}>+ Commande manuelle</button>} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={status === k} onClick={() => { setStatus(k); setPage(1); }} className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition ${status === k ? "border-wine bg-wine text-ivory" : "border-line bg-white text-muted hover:border-wine/40"}`}>{l}</button>
          ))}
        </div>
        <input className="d-input !w-full sm:!w-64" placeholder="Réf., nom, téléphone, ville…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
      </div>

      <div className="d-card !p-0">
        {loading && !data ? <Spinner /> : !data?.results.length ? <Empty title="Aucune commande" sub="Les commandes passées depuis le site apparaissent ici." /> : (
          <>
          <ul className="divide-y divide-line md:hidden">
            {data.results.map((r) => (
              <li key={r.id}>
                <button onClick={() => setOpenId(r.id)} className="flex w-full items-start justify-between gap-3 p-4 text-left active:bg-cream/60">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2"><b className="font-medium text-wine">{r.reference}</b><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></span>
                    <span className="mt-1 block truncate text-sm text-ink">{r.customer_name}{r.city ? ` · ${r.city}` : ""}</span>
                    <span className="block text-xs text-muted">{dateFr(r.created_at)} · {r.items.reduce((s, i) => s + i.quantity, 0)} article{r.items.reduce((s, i) => s + i.quantity, 0) > 1 ? "s" : ""}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <b className="block font-display text-xl tabular-nums text-ink">{money(r.total)}</b>
                    <span className="text-xs text-muted">Détails ›</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-3">Commande</th><th className="px-3 py-3">Client</th><th className="px-3 py-3">Articles</th><th className="px-3 py-3">Statut</th><th className="px-5 py-3 text-right">Total</th></tr></thead>
              <tbody className="divide-y divide-line">
                {data.results.map((r) => (
                  <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer hover:bg-cream/50">
                    <td className="px-5 py-3"><span className="font-medium text-wine">{r.reference}</span><span className="block text-xs text-muted">{dateFr(r.created_at)}</span></td>
                    <td className="px-3 py-3">{r.customer_name}<span className="block text-xs text-muted">{r.city} · {r.phone}</span></td>
                    <td className="px-3 py-3 text-muted">{r.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="px-3 py-3"><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums">{money(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
      {pages > 1 && <div className="mt-5 flex items-center justify-center gap-3 text-sm"><button className="d-btn-soft" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button><span className="text-muted">{page} / {pages}</span><button className="d-btn-soft" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</button></div>}

      <Modal open={!!openId} onClose={() => setOpenId(null)} title={o ? `Commande ${o.reference}` : "Commande"} wide>
        {!o ? <Spinner /> : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3"><Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge><span className="text-sm text-muted">{dateFr(o.created_at, { dateStyle: "long", timeStyle: "short" })} · {o.source === "website" ? "Site web" : o.source === "manual" ? "Saisie manuelle" : o.source}</span></div>
              <div className="flex flex-wrap gap-2">
                {FLOW[o.status].map((s) => <button key={s} onClick={() => setSt(o, s)} className={s === "cancelled" ? "d-btn-danger" : "d-btn-primary"}>{ACTION[s]}</button>)}
              </div>
            </div>
            {o.status === "new" && <p className="rounded-xl bg-wine/5 px-4 py-3 text-sm text-wine">Le stock sera déduit automatiquement à la confirmation.</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-white p-4 text-sm"><p className="d-label">Client</p><p className="font-medium">{o.customer_name}</p><p className="text-muted">{o.phone}</p><p className="mt-2 text-muted">{o.address}{o.city ? `, ${o.city}` : ""}</p>{o.note && <p className="mt-2 italic text-muted">« {o.note} »</p>}</div>
              <div className="flex flex-col justify-center gap-2">
                <a className="btn-wa !rounded-xl !py-3 !text-sm !normal-case !tracking-normal" target="_blank" rel="noopener noreferrer" href={waLink(o.phone.replace(/^0/, "212").replace(/[^\d]/g, ""), `Bonjour ${o.customer_name}, c'est Vanilla Vanille au sujet de votre commande ${o.reference}.`)}>Écrire au client sur WhatsApp</a>
                <div className="grid grid-cols-2 gap-2">
                  <a className="d-btn-soft" href={`tel:${o.phone}`}>Appeler</a>
                  <a className="d-btn-soft" href={`/dashboard/orders/${o.id}/print`} target="_blank" rel="noopener noreferrer">Imprimer le bon</a>
                </div>
              </div>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr><th className="py-2">Article</th><th className="py-2 text-right">PU</th><th className="py-2 text-right">Qté</th><th className="py-2 text-right">Total</th></tr></thead>
              <tbody className="divide-y divide-line">{o.items.map((i) => <tr key={i.id}><td className="py-2.5">{i.name}</td><td className="py-2.5 text-right tabular-nums">{money(i.unit_price)}</td><td className="py-2.5 text-right">{i.quantity}</td><td className="py-2.5 text-right tabular-nums">{money(i.line_total)}</td></tr>)}</tbody>
              <tfoot className="text-sm"><tr><td colSpan={3} className="pt-3 text-right text-muted">Livraison</td><td className="pt-3 text-right tabular-nums">{parseFloat(o.shipping_fee) ? money(o.shipping_fee) : "Offerte"}</td></tr><tr><td colSpan={3} className="pt-1 text-right font-medium">Total</td><td className="pt-1 text-right font-display text-2xl text-wine tabular-nums">{money(o.total)}</td></tr></tfoot>
            </table>
          </div>
        )}
      </Modal>

      <NewOrder open={creating} onClose={() => setCreating(false)} onDone={() => { setCreating(false); reload(); }} />
    </>
  );
}

function NewOrder({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const prods = useApi<Paged<AdminProduct>>(open ? "/dashboard/products/?page_size=200&is_active=true" : null);
  const [f, setF] = useState({ customer_name: "", phone: "", city: "", address: "", status: "confirmed", shipping_fee: "0" });
  const [lines, setLines] = useState<{ product: string; quantity: string }[]>([{ product: "", quantity: "1" }]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const new_items = lines.filter((l) => l.product).map((l) => ({ product: Number(l.product), quantity: Number(l.quantity) || 1 }));
    if (!new_items.length) return toast("Ajoutez au moins un produit", "err");
    setBusy(true);
    try {
      await api("/dashboard/orders/", { method: "POST", json: { ...f, new_items } });
      toast("Commande créée"); setLines([{ product: "", quantity: "1" }]); onDone();
    } catch (ex) { toast((ex as Error).message, "err"); } finally { setBusy(false); }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <Modal open={open} onClose={onClose} title="Commande manuelle" wide>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-muted">Pour une vente conclue par WhatsApp, téléphone ou en boutique. Les prix sont ceux du catalogue.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom du client *"><input required className="d-input" value={f.customer_name} onChange={set("customer_name")} /></Field>
          <Field label="Téléphone *"><input required className="d-input" value={f.phone} onChange={set("phone")} /></Field>
          <Field label="Ville"><input className="d-input" value={f.city} onChange={set("city")} /></Field>
          <Field label="Adresse"><input className="d-input" value={f.address} onChange={set("address")} /></Field>
          <div><span className="d-label">Statut initial</span><Select ariaLabel="Statut initial" value={f.status} onChange={(v) => setF({ ...f, status: v })}
            options={[{ value: "new", label: "Nouvelle", hint: "Le stock n'est pas encore déduit" }, { value: "confirmed", label: "Confirmée", hint: "Déduit le stock" }, { value: "delivered", label: "Livrée", hint: "Déduit le stock" }]} /></div>
          <Field label="Frais de livraison (DH)"><input type="number" min="0" className="d-input" value={f.shipping_fee} onChange={set("shipping_fee")} /></Field>
        </div>
        <div className="space-y-2">
          <span className="d-label">Produits</span>
          {lines.map((l, i) => (
            <div key={i} className="flex gap-2">
              <Select ariaLabel={`Produit ligne ${i + 1}`} placeholder="Choisir un produit…" className="min-w-0 flex-1" value={l.product}
                onChange={(v) => setLines(lines.map((x, k) => (k === i ? { ...x, product: v } : x)))}
                options={(prods.data?.results ?? []).map((p) => ({
                  value: String(p.id),
                  label: `${p.name}${p.size_label ? ` · ${p.size_label}` : ""}`,
                  hint: `${money(p.price)}${p.track_stock ? (p.stock === 0 ? " · rupture" : ` · stock ${p.stock}`) : ""}`,
                  disabled: p.track_stock && p.stock === 0,
                }))} />
              <input type="number" min={1} className="d-input !w-20" value={l.quantity} onChange={(e) => setLines(lines.map((x, k) => k === i ? { ...x, quantity: e.target.value } : x))} aria-label="Quantité" />
              {lines.length > 1 && <button type="button" className="d-btn-soft" onClick={() => setLines(lines.filter((_, k) => k !== i))} aria-label="Retirer">×</button>}
            </div>
          ))}
          <button type="button" className="d-btn-soft" onClick={() => setLines([...lines, { product: "", quantity: "1" }])}>+ Ajouter une ligne</button>
        </div>
        <button disabled={busy} className="d-btn-primary w-full">{busy ? "…" : "Créer la commande"}</button>
      </form>
    </Modal>
  );
}

export default function OrdersPage() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}
