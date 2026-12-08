"use client";

import Link from "next/link";
import { useState } from "react";
import { AreaChart, BarList, Donut, fmt, Funnel, Kpi, SERIES } from "@/components/dashboard/charts";
import { Badge, PageHeader, Spinner } from "@/components/dashboard/ui";
import { useApi } from "@/lib/dash";
import { dateFr, money } from "@/lib/format";
import { STATUS } from "@/lib/order-status";

type Analytics = {
  days: number;
  kpis: Record<"revenue" | "orders" | "avg_order" | "visitors" | "whatsapp" | "product_views" | "conversion", { value: number; change: number | null }> & { pending_orders: number };
  series: { date: string; revenue: number; orders: number; visitors: number; whatsapp: number }[];
  top_products: { id: number; name: string; units: number; revenue: number }[];
  most_viewed: { id: number; name: string; views: number }[];
  by_category: { name: string; revenue: number }[];
  funnel: { visitors: number; product_views: number; add_to_cart: number; orders: number };
  inventory: { value: number; units: number; out_of_stock: number; low_stock_count: number; low_stock: { id: number; name: string; stock: number; threshold: number; sku: string }[] };
  recent_orders: { id: number; reference: string; customer_name: string; city: string; total: string; status: string; created_at: string }[];
  todo: { new_orders: number; out_of_stock: { id: number; name: string }[]; low_stock: number; offers_ending: { id: number; title: string; ends_at: string }[] };
};

const METRICS = [
  { key: "revenue", label: "Chiffre d'affaires", unit: "DH", color: SERIES[0] },
  { key: "orders", label: "Commandes", unit: "", color: SERIES[1] },
  { key: "visitors", label: "Visiteurs", unit: "", color: SERIES[2] },
  { key: "whatsapp", label: "Clics WhatsApp", unit: "", color: SERIES[3] },
] as const;

export default function Overview() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>("revenue");
  const { data, loading, error } = useApi<Analytics>(`/dashboard/analytics/?days=${days}`);
  const m = METRICS.find((x) => x.key === metric)!;

  return (
    <>
      <PageHeader
        title="Vue d'ensemble"
        sub="Ventes, trafic et stock de votre boutique."
        actions={
          <div className="inline-flex rounded-xl border border-line bg-white p-1" role="group" aria-label="Période">
            {[7, 30, 90].map((d) => (
              <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${days === d ? "bg-wine text-ivory" : "text-muted hover:text-ink"}`}>{d} j</button>
            ))}
          </div>
        }
      />
      {error && <p className="d-card text-bad">{error}</p>}
      {loading && !data && <Spinner />}
      {data && (
        <div className="space-y-6">
          <section className="d-card" aria-labelledby="todo-t">
            <h2 id="todo-t" className="font-display text-2xl font-semibold text-wine-deep">À faire aujourd&apos;hui</h2>
            {data.todo.new_orders === 0 && data.todo.out_of_stock.length === 0 && data.todo.low_stock === 0 && data.todo.offers_ending.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-ok"><span aria-hidden>✓</span> Rien d&apos;urgent : tout est à jour.</p>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {data.todo.new_orders > 0 && (
                  <li><Link href="/dashboard/orders?status=new" className="flex h-full items-center gap-3 rounded-xl border border-wine/20 bg-wine/5 p-4 text-sm text-wine hover:bg-wine/10"><b className="font-display text-3xl">{data.todo.new_orders}</b><span>nouvelle{data.todo.new_orders > 1 ? "s" : ""} commande{data.todo.new_orders > 1 ? "s" : ""} à confirmer →</span></Link></li>
                )}
                {data.todo.out_of_stock.length > 0 && (
                  <li><Link href="/dashboard/stock" className="flex h-full flex-col justify-center rounded-xl border border-bad/20 bg-bad/5 p-4 text-sm text-bad hover:bg-bad/10"><span><b className="font-display text-3xl">{data.todo.out_of_stock.length}</b> en rupture →</span><span className="mt-1 truncate text-xs opacity-80">{data.todo.out_of_stock.map((p) => p.name).join(", ")}</span></Link></li>
                )}
                {data.todo.low_stock > 0 && (
                  <li><Link href="/dashboard/stock" className="flex h-full items-center gap-3 rounded-xl border border-warn/25 bg-warn/5 p-4 text-sm text-warn hover:bg-warn/10"><b className="font-display text-3xl">{data.todo.low_stock}</b><span>stock{data.todo.low_stock > 1 ? "s" : ""} bas à réapprovisionner →</span></Link></li>
                )}
                {data.todo.offers_ending.map((o) => (
                  <li key={o.id}><Link href="/dashboard/offers" className="flex h-full flex-col justify-center rounded-xl border border-line bg-cream/60 p-4 text-sm text-ink hover:bg-cream"><span className="text-xs uppercase tracking-wider text-muted">Offre bientôt finie</span><b className="truncate font-medium">{o.title}</b><span className="text-xs text-muted">fin {dateFr(o.ends_at)}</span></Link></li>
                ))}
              </ul>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Indicateurs clés">
            <Kpi accent label="Chiffre d'affaires" value={fmt(data.kpis.revenue.value)} suffix="DH" change={data.kpis.revenue.change} />
            <Kpi label="Commandes" value={fmt(data.kpis.orders.value)} change={data.kpis.orders.change} />
            <Kpi label="Panier moyen" value={fmt(data.kpis.avg_order.value)} suffix="DH" hint="par commande validée" />
            <Kpi label="Visiteurs uniques" value={fmt(data.kpis.visitors.value)} change={data.kpis.visitors.change} />
            <Kpi label="Clics WhatsApp" value={fmt(data.kpis.whatsapp.value)} change={data.kpis.whatsapp.change} />
            <Kpi label="Taux de conversion" value={String(data.kpis.conversion.value)} suffix="%" hint="commandes / visiteurs" />
          </section>

          <section className="d-card">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-wine-deep">Évolution · {days} derniers jours</h2>
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Indicateur">
                {METRICS.map((x) => (
                  <button key={x.key} role="tab" aria-selected={metric === x.key} onClick={() => setMetric(x.key)} className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${metric === x.key ? "border-ink bg-ink text-ivory" : "border-line text-muted hover:border-ink/40"}`}>
                    <span className="h-2 w-2 rounded-full" style={{ background: x.color }} />{x.label}
                  </button>
                ))}
              </div>
            </div>
            <AreaChart data={data.series.map((s) => ({ date: s.date, value: s[metric] }))} color={m.color} unit={m.unit} />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="d-card"><h2 className="mb-5 font-display text-2xl font-semibold text-wine-deep">Meilleures ventes</h2>
              <BarList rows={data.top_products.map((p) => ({ id: p.id, label: p.name, value: p.revenue, sub: `${p.units} unité${p.units > 1 ? "s" : ""} vendue${p.units > 1 ? "s" : ""}` }))} unit="DH" />
            </section>
            <section className="d-card"><h2 className="mb-5 font-display text-2xl font-semibold text-wine-deep">Ventes par catégorie</h2>
              <Donut rows={data.by_category.map((c) => ({ label: c.name, value: c.revenue }))} />
            </section>
            <section className="d-card"><h2 className="mb-5 font-display text-2xl font-semibold text-wine-deep">Parcours client</h2>
              <Funnel steps={[{ label: "Visiteurs", value: data.funnel.visitors }, { label: "Fiches produit vues", value: data.funnel.product_views }, { label: "Ajouts au panier", value: data.funnel.add_to_cart }, { label: "Commandes envoyées", value: data.funnel.orders }]} />
            </section>
            <section className="d-card"><h2 className="mb-5 font-display text-2xl font-semibold text-wine-deep">Produits les plus consultés</h2>
              <BarList color={SERIES[2]} rows={data.most_viewed.map((p) => ({ id: p.id, label: p.name, value: p.views }))} unit="vues" />
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <section className="d-card !p-0">
              <div className="flex items-center justify-between p-5 pb-3"><h2 className="font-display text-2xl font-semibold text-wine-deep">Dernières commandes</h2><Link href="/dashboard/orders" className="text-sm text-wine hover:underline">Tout voir →</Link></div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr><th className="px-5 py-2">Réf.</th><th className="px-3 py-2">Client</th><th className="px-3 py-2">Statut</th><th className="px-5 py-2 text-right">Total</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {data.recent_orders.map((o) => (
                      <tr key={o.id} className="hover:bg-cream/50">
                        <td className="px-5 py-3"><Link href={`/dashboard/orders?open=${o.id}`} className="font-medium text-wine hover:underline">{o.reference}</Link><p className="text-xs text-muted">{dateFr(o.created_at)}</p></td>
                        <td className="px-3 py-3">{o.customer_name}<p className="text-xs text-muted">{o.city}</p></td>
                        <td className="px-3 py-3"><Badge tone={STATUS[o.status]?.tone}>{STATUS[o.status]?.label}</Badge></td>
                        <td className="px-5 py-3 text-right font-medium tabular-nums">{money(o.total)}</td>
                      </tr>
                    ))}
                    {data.recent_orders.length === 0 && <tr><td colSpan={4} className="px-5 py-10 text-center text-muted">Aucune commande pour le moment.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="d-card">
              <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-2xl font-semibold text-wine-deep">Alertes de stock</h2><Link href="/dashboard/stock" className="text-sm text-wine hover:underline">Gérer →</Link></div>
              <ul className="divide-y divide-line">
                {data.inventory.low_stock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0"><p className="truncate">{p.name}</p><p className="text-xs text-muted">{p.sku}</p></div>
                    <Badge tone={p.stock === 0 ? "bad" : "warn"}>{p.stock === 0 ? "Rupture" : `${p.stock} restant${p.stock > 1 ? "s" : ""}`}</Badge>
                  </li>
                ))}
                {data.inventory.low_stock.length === 0 && <li className="py-8 text-center text-sm text-muted">Tout est bien approvisionné ✓</li>}
              </ul>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                <div><dt className="text-xs uppercase tracking-wider text-muted">Valeur du stock</dt><dd className="mt-1 font-display text-2xl">{fmt(data.inventory.value)} <span className="text-xs text-muted">DH</span></dd></div>
                <div><dt className="text-xs uppercase tracking-wider text-muted">Unités en stock</dt><dd className="mt-1 font-display text-2xl">{fmt(data.inventory.units)}</dd></div>
              </dl>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
