"use client";

import Image from "next/image";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, ConfirmButton, Empty, PageHeader, Spinner, Toggle } from "@/components/dashboard/ui";
import { api, useApi, useToast } from "@/lib/dash";
import type { AdminCategory, AdminProduct, Paged } from "@/lib/dash-types";
import { money } from "@/lib/format";

export default function ProductsPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [cat, setCat] = useState("");
  const [stock, setStock] = useState("");
  const [active, setActive] = useState("");
  const [order, setOrder] = useState("-updated_at");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<number[]>([]);

  useEffect(() => {
    const t = setTimeout(() => { setDq(q); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const qs = new URLSearchParams({ page: String(page), ordering: order });
  if (dq) qs.set("search", dq);
  if (cat) qs.set("category", cat);
  if (stock) qs.set("stock", stock);
  if (active) qs.set("is_active", active);
  const { data, loading, reload } = useApi<Paged<AdminProduct>>(`/dashboard/products/?${qs}`);
  const cats = useApi<AdminCategory[]>("/dashboard/categories/");

  async function toggle(p: AdminProduct, v: boolean) {
    try {
      await api(`/dashboard/products/${p.id}/`, { method: "PATCH", json: { is_active: v } });
      toast(v ? `« ${p.name} » est visible sur le site` : `« ${p.name} » est masqué`);
      reload();
    } catch (e) { toast((e as Error).message, "err"); }
  }
  async function bulk(op: string) {
    try {
      await api("/dashboard/products/bulk/", { method: "POST", json: { ids: sel, op } });
      toast("Action effectuée");
      setSel([]);
      reload();
    } catch (e) { toast((e as Error).message, "err"); }
  }

  const all = data?.results ?? [];
  const allSel = all.length > 0 && all.every((p) => sel.includes(p.id));
  const pages = data ? Math.ceil(data.count / 24) : 1;

  return (
    <>
      <PageHeader title="Produits" sub={data ? `${data.count} produit${data.count > 1 ? "s" : ""}` : ""} actions={<Link href="/dashboard/products/new" className="d-btn-primary">+ Nouveau produit</Link>} />

      <div className="d-card !p-4">
        <div className="flex flex-wrap gap-3">
          <input className="d-input !w-full sm:!w-64" placeholder="Rechercher nom, SKU…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
          <Select ariaLabel="Catégorie" className="sm:!w-48" value={cat} onChange={(v) => { setCat(v); setPage(1); }}
            options={[{ value: "", label: "Toutes catégories" }, ...(cats.data ?? []).map((c) => ({ value: String(c.id), label: c.name, hint: `${c.product_count} produit${c.product_count > 1 ? "s" : ""}` }))]} />
          <Select ariaLabel="Stock" className="sm:!w-40" value={stock} onChange={(v) => { setStock(v); setPage(1); }}
            options={[{ value: "", label: "Tout le stock" }, { value: "ok", label: "En stock" }, { value: "low", label: "Stock bas" }, { value: "out", label: "Rupture" }]} />
          <Select ariaLabel="Visibilité" className="sm:!w-44" value={active} onChange={(v) => { setActive(v); setPage(1); }}
            options={[{ value: "", label: "Visibles & masqués" }, { value: "true", label: "Visibles" }, { value: "false", label: "Masqués" }]} />
          <Select ariaLabel="Trier" className="sm:!w-48" value={order} onChange={setOrder}
            options={[{ value: "-updated_at", label: "Récemment modifiés" }, { value: "name", label: "Nom A–Z" }, { value: "-price", label: "Prix décroissant" }, { value: "price", label: "Prix croissant" }, { value: "stock", label: "Stock croissant" }]} />
        </div>
        {sel.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-cream px-4 py-3 text-sm">
            <b>{sel.length}</b> sélectionné{sel.length > 1 ? "s" : ""}
            <button className="d-btn-soft !py-1.5" onClick={() => bulk("activate")}>Afficher</button>
            <button className="d-btn-soft !py-1.5" onClick={() => bulk("deactivate")}>Masquer</button>
            <ConfirmButton className="d-btn-danger !py-1.5" onConfirm={() => bulk("delete")} confirmLabel="Supprimer définitivement ?">Supprimer</ConfirmButton>
          </div>
        )}
      </div>

      <div className="d-card mt-5 !p-0">
        {loading && !data ? <Spinner /> : all.length === 0 ? (
          <Empty title="Aucun produit" sub="Ajoutez votre premier produit pour le voir apparaître sur le site." action={<Link href="/dashboard/products/new" className="d-btn-primary">+ Nouveau produit</Link>} />
        ) : (
          <>
          <ul className="divide-y divide-line md:hidden">
            {all.map((p) => (
              <li key={p.id} className={`flex items-center gap-3 p-3 ${sel.includes(p.id) ? "bg-cream/60" : ""}`}>
                <input type="checkbox" checked={sel.includes(p.id)} onChange={() => setSel((s) => s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id])} aria-label={`Sélectionner ${p.name}`} className="h-4 w-4 shrink-0 accent-[var(--color-wine)]" />
                <Link href={`/dashboard/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="relative h-16 w-13 shrink-0 overflow-hidden rounded-xl bg-cream" style={{ width: "3.25rem" }}>{p.images[0] && <Image src={p.images[0].image} alt="" fill sizes="52px" className="object-cover" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{p.name}</span>
                    <span className="block truncate text-xs text-muted">{p.size_label} · {p.category_name}</span>
                    <span className="mt-1 flex items-center gap-2 text-sm">
                      <b className="font-medium tabular-nums">{money(p.price)}</b>
                      {!p.track_stock ? <Badge>Non suivi</Badge> : p.stock === 0 ? <Badge tone="bad">Rupture</Badge> : p.is_low_stock ? <Badge tone="warn">{p.stock} · bas</Badge> : <Badge tone="ok">{p.stock}</Badge>}
                    </span>
                  </span>
                </Link>
                <Toggle checked={p.is_active} onChange={(v) => toggle(p, v)} label={`Afficher ${p.name} sur le site`} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="w-10 px-4 py-3"><input type="checkbox" checked={allSel} onChange={() => setSel(allSel ? [] : all.map((p) => p.id))} aria-label="Tout sélectionner" className="accent-[var(--color-wine)]" /></th>
                  <th className="px-2 py-3">Produit</th><th className="px-3 py-3">Catégorie</th><th className="px-3 py-3 text-right">Prix</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Visible</th><th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {all.map((p) => (
                  <tr key={p.id} className={`hover:bg-cream/40 ${sel.includes(p.id) ? "bg-cream/60" : ""}`}>
                    <td className="px-4 py-3"><input type="checkbox" checked={sel.includes(p.id)} onChange={() => setSel((s) => s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id])} aria-label={`Sélectionner ${p.name}`} className="accent-[var(--color-wine)]" /></td>
                    <td className="px-2 py-3">
                      <Link href={`/dashboard/products/${p.id}`} className="flex items-center gap-3">
                        <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">{p.images[0] && <Image src={p.images[0].image} alt="" fill sizes="48px" className="object-cover" />}</span>
                        <span><span className="block font-medium text-ink hover:text-wine">{p.name}</span><span className="block text-xs text-muted">{p.size_label} · {p.sku}</span></span>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-muted">{p.category_name}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{money(p.price)}{p.compare_at_price && <span className="block text-xs text-muted line-through">{money(p.compare_at_price)}</span>}</td>
                    <td className="px-3 py-3">
                      {!p.track_stock ? <Badge>Non suivi</Badge> : p.stock === 0 ? <Badge tone="bad">Rupture</Badge> : p.is_low_stock ? <Badge tone="warn">{p.stock} · bas</Badge> : <Badge tone="ok">{p.stock}</Badge>}
                    </td>
                    <td className="px-3 py-3"><Toggle checked={p.is_active} onChange={(v) => toggle(p, v)} label={`Afficher ${p.name} sur le site`} /></td>
                    <td className="px-4 py-3 text-right"><Link href={`/dashboard/products/${p.id}`} className="d-btn-soft !px-3 !py-1.5">Modifier</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3 text-sm">
          <button className="d-btn-soft" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Précédent</button>
          <span className="text-muted">Page {page} / {pages}</span>
          <button className="d-btn-soft" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Suivant →</button>
        </div>
      )}
    </>
  );
}
