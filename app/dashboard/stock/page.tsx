"use client";

import Image from "next/image";
import { Select } from "@/components/ui/select";
import { useState } from "react";
import { Badge, Empty, Field, Modal, PageHeader, Spinner } from "@/components/dashboard/ui";
import { fmt } from "@/components/dashboard/charts";
import { api, useApi, useToast } from "@/lib/dash";
import type { AdminProduct, Movement, Paged } from "@/lib/dash-types";
import { dateFr, money } from "@/lib/format";

const KINDS = [
  { v: "restock", l: "Réapprovisionnement (+)" },
  { v: "adjustment", l: "Ajustement / inventaire (+/−)" },
  { v: "loss", l: "Perte ou casse (−)" },
  { v: "return", l: "Retour client (+)" },
];

export default function StockPage() {
  const toast = useToast();
  const [tab, setTab] = useState<"levels" | "history">("levels");
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const prods = useApi<Paged<AdminProduct>>(`/dashboard/products/?page_size=200&ordering=stock${filter ? `&stock=${filter}` : ""}${q ? `&search=${encodeURIComponent(q)}` : ""}`);
  const all = useApi<Paged<AdminProduct>>("/dashboard/products/?ordering=stock&page_size=200");
  const moves = useApi<Paged<Movement>>(tab === "history" ? `/dashboard/stock/?page=${page}` : null, [tab, page]);
  const [target, setTarget] = useState<AdminProduct | null>(null);
  const [kind, setKind] = useState("restock");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(false);
  const [rq, setRq] = useState<Record<number, string>>({});
  const [rnote, setRnote] = useState("");
  const [rfilter, setRfilter] = useState("");

  const list = prods.data?.results ?? [];
  const summary = all.data?.results ?? [];
  const out = summary.filter((p) => p.track_stock && p.stock === 0).length;
  const low = summary.filter((p) => p.is_low_stock).length;
  const units = summary.reduce((s, p) => s + (p.track_stock ? p.stock : 0), 0);
  const value = summary.reduce((s, p) => s + (p.track_stock ? p.stock * parseFloat(p.price) : 0), 0);

  async function adjust(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    const n = parseInt(qty, 10);
    if (!n) return;
    const delta = kind === "loss" ? -Math.abs(n) : kind === "restock" || kind === "return" ? Math.abs(n) : n;
    setBusy(true);
    try {
      await api("/dashboard/stock/adjust/", { method: "POST", json: { product: target.id, delta, kind, note } });
      toast(`Stock de « ${target.name} » mis à jour`);
      setTarget(null); setQty(""); setNote(""); setKind("restock");
      prods.reload(); all.reload(); moves.reload();
    } catch (ex) { toast((ex as Error).message, "err"); } finally { setBusy(false); }
  }

  const pages = moves.data ? Math.ceil(moves.data.count / 24) : 1;
  const rItems = Object.entries(rq).map(([product, q]) => ({ product: Number(product), quantity: parseInt(q, 10) || 0 })).filter((x) => x.quantity > 0);

  async function submitReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!rItems.length) return toast("Indiquez au moins une quantité", "err");
    setBusy(true);
    try {
      const r = await api<{ count: number; units: number }>("/dashboard/stock/bulk/", { method: "POST", json: { items: rItems, note: rnote } });
      toast(`Réception enregistrée : ${r.units} unités sur ${r.count} produit${r.count > 1 ? "s" : ""}`);
      setReceipt(false); setRq({}); setRnote("");
      prods.reload(); all.reload(); moves.reload();
    } catch (ex) { toast((ex as Error).message, "err"); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Gestion du stock" sub="Niveaux, réapprovisionnements et historique des mouvements." actions={<button className="d-btn-primary" onClick={() => setReceipt(true)}>+ Réception de marchandise</button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Unités en stock", fmt(units), ""], ["Valeur (prix de vente)", fmt(value), "DH"], ["Stock bas", String(low), ""], ["En rupture", String(out), ""],
        ].map(([l, v, s], i) => (
          <div key={l} className={`d-card ${i === 3 && out > 0 ? "!border-bad/30" : i === 2 && low > 0 ? "!border-warn/40" : ""}`}>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">{l}</p>
            <p className="mt-2 font-display text-4xl font-semibold tabular-nums">{v} <span className="text-sm font-normal text-muted">{s}</span></p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-line bg-white p-1" role="tablist">
          {([["levels", "Niveaux de stock"], ["history", "Historique"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === k ? "bg-wine text-ivory" : "text-muted"}`}>{l}</button>
          ))}
        </div>
        {tab === "levels" && (
          <div className="flex flex-wrap gap-2">
            <input className="d-input !w-52" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
            <Select ariaLabel="Filtrer" className="!w-40" value={filter} onChange={setFilter}
              options={[{ value: "", label: "Tous" }, { value: "low", label: "Stock bas" }, { value: "out", label: "Rupture" }, { value: "ok", label: "Stock OK" }]} />
          </div>
        )}
      </div>

      {tab === "levels" ? (
        <div className="d-card !p-0">
          {prods.loading && !prods.data ? <Spinner /> : list.length === 0 ? <Empty title="Aucun produit" /> : (
            <>
            <ul className="divide-y divide-line md:hidden">
              {list.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-3">
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-cream">{p.images[0] && <Image src={p.images[0].image} alt="" fill sizes="44px" className="object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="mt-1 flex items-center gap-2">
                      {!p.track_stock ? <Badge>Non suivi</Badge> : p.stock === 0 ? <Badge tone="bad">Rupture</Badge> : p.is_low_stock ? <Badge tone="warn">{p.stock} · bas</Badge> : <Badge tone="ok">{p.stock} en stock</Badge>}
                      <span className="truncate text-xs text-muted">{p.size_label}</span>
                    </span>
                  </span>
                  {p.track_stock && <button className="d-btn-soft shrink-0 !px-3 !py-2" onClick={() => setTarget(p)}>± Ajuster</button>}
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-3">Produit</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Seuil</th><th className="px-3 py-3 text-right">Valeur</th><th className="px-5 py-3" /></tr></thead>
                <tbody className="divide-y divide-line">
                  {list.map((p) => (
                    <tr key={p.id} className="hover:bg-cream/40">
                      <td className="px-5 py-3"><div className="flex items-center gap-3"><span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-cream">{p.images[0] && <Image src={p.images[0].image} alt="" fill sizes="40px" className="object-cover" />}</span><span><span className="block font-medium">{p.name}</span><span className="text-xs text-muted">{p.size_label} · {p.sku}</span></span></div></td>
                      <td className="px-3 py-3">{!p.track_stock ? <Badge>Non suivi</Badge> : p.stock === 0 ? <Badge tone="bad">Rupture</Badge> : p.is_low_stock ? <Badge tone="warn">{p.stock} · bas</Badge> : <Badge tone="ok">{p.stock}</Badge>}</td>
                      <td className="px-3 py-3 text-muted">{p.track_stock ? p.low_stock_threshold : "—"}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-muted">{p.track_stock ? money(p.stock * parseFloat(p.price)) : "—"}</td>
                      <td className="px-5 py-3 text-right">{p.track_stock && <button className="d-btn-soft !px-3 !py-1.5" onClick={() => setTarget(p)}>± Ajuster</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      ) : (
        <div className="d-card !p-0">
          {moves.loading && !moves.data ? <Spinner /> : !moves.data?.results.length ? <Empty title="Aucun mouvement" /> : (
            <>
            <ul className="divide-y divide-line md:hidden">
              {moves.data.results.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{m.product_name}</span>
                    <span className="block truncate text-xs text-muted">{m.kind_label} · {dateFr(m.created_at)}{m.note ? ` · ${m.note}` : ""}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <b className={`block tabular-nums ${m.delta > 0 ? "text-ok" : "text-bad"}`}>{m.delta > 0 ? "+" : ""}{m.delta}</b>
                    <span className="text-xs text-muted">→ {m.stock_after}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[700px] text-sm">
                <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-3">Date</th><th className="px-3 py-3">Produit</th><th className="px-3 py-3">Type</th><th className="px-3 py-3 text-right">Variation</th><th className="px-3 py-3 text-right">Stock après</th><th className="px-5 py-3">Note</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {moves.data.results.map((m) => (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap px-5 py-3 text-muted">{dateFr(m.created_at)}</td>
                      <td className="px-3 py-3">{m.product_name}</td>
                      <td className="px-3 py-3"><Badge tone={m.delta > 0 ? "ok" : "warn"}>{m.kind_label}</Badge></td>
                      <td className={`px-3 py-3 text-right font-medium tabular-nums ${m.delta > 0 ? "text-ok" : "text-bad"}`}>{m.delta > 0 ? "+" : ""}{m.delta}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{m.stock_after}</td>
                      <td className="px-5 py-3 text-muted">{m.note}{m.user ? ` · ${m.user}` : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
          {pages > 1 && <div className="flex items-center justify-center gap-3 border-t border-line p-4 text-sm"><button className="d-btn-soft" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</button><span className="text-muted">{page} / {pages}</span><button className="d-btn-soft" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</button></div>}
        </div>
      )}

      <Modal open={receipt} onClose={() => setReceipt(false)} title="Réception de marchandise" wide>
        <form onSubmit={submitReceipt} className="space-y-4">
          <p className="text-sm text-muted">Saisissez les quantités reçues pour chaque produit, puis validez en une fois.</p>
          <input className="d-input" placeholder="Filtrer les produits…" value={rfilter} onChange={(e) => setRfilter(e.target.value)} aria-label="Filtrer les produits" />
          <ul className="max-h-[45vh] divide-y divide-line overflow-y-auto rounded-xl border border-line bg-white">
            {summary.filter((p) => p.track_stock && p.name.toLowerCase().includes(rfilter.toLowerCase())).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1"><b className="block truncate font-medium">{p.name}</b><span className="text-xs text-muted">{p.size_label} · en stock : {p.stock}</span></span>
                <input type="number" min={0} inputMode="numeric" placeholder="0" aria-label={`Quantité reçue pour ${p.name}`} className="d-input !w-24 text-right" value={rq[p.id] ?? ""} onChange={(e) => setRq({ ...rq, [p.id]: e.target.value })} />
              </li>
            ))}
          </ul>
          <Field label="Note (fournisseur, n° de lot…)"><input className="d-input" value={rnote} onChange={(e) => setRnote(e.target.value)} /></Field>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted">{rItems.length} produit{rItems.length > 1 ? "s" : ""} · {rItems.reduce((a, x) => a + x.quantity, 0)} unités</span>
            <button disabled={busy || !rItems.length} className="d-btn-primary">{busy ? "…" : "Valider la réception"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!target} onClose={() => setTarget(null)} title={`Ajuster le stock`}>
        {target && (
          <form onSubmit={adjust} className="space-y-4">
            <p className="text-sm"><b>{target.name}</b> · stock actuel <b>{target.stock}</b></p>
            <div><span className="d-label">Type de mouvement</span><Select ariaLabel="Type de mouvement" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k.v, label: k.l }))} /></div>
            <Field label={kind === "adjustment" ? "Variation (ex : -3 ou +10)" : "Quantité"}><input required type="number" className="d-input" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus /></Field>
            <Field label="Note (optionnel)"><input className="d-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fournisseur, numéro de lot…" /></Field>
            {qty && <p className="rounded-xl bg-cream px-4 py-3 text-sm">Nouveau stock : <b>{target.stock + (kind === "loss" ? -Math.abs(+qty) : kind === "restock" || kind === "return" ? Math.abs(+qty) : +qty)}</b></p>}
            <button disabled={busy} className="d-btn-primary w-full">{busy ? "…" : "Valider le mouvement"}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
