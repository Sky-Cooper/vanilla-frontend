"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Badge, ConfirmButton, Empty, Field, PageHeader, Spinner, Toggle } from "@/components/dashboard/ui";
import { api, ApiError, useApi, useToast } from "@/lib/dash";
import type { AdminCategory, AdminProduct, Paged } from "@/lib/dash-types";
import { money } from "@/lib/format";

type Kind = "category" | "product" | "all" | "products";
type Offer = {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  image: string | null;
  button_label: string;
  link: string;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  order: number;
  status: "live" | "scheduled" | "expired" | "off";
  discount_percent: number;
  applies_to: Kind;
  category: number | null;
  product: number | null;
};
type Draft = {
  id?: number; kind: "category" | "product"; category: string; product: string; discount: number;
  title: string; subtitle: string; badge: string; button_label: string; image: string | null;
  is_active: boolean; starts: string; ends: string;
};

const STATUS: Record<Offer["status"], { label: string; tone: "ok" | "info" | "neutral" | "bad" }> = {
  live: { label: "En ligne", tone: "ok" },
  scheduled: { label: "Programmée", tone: "info" },
  expired: { label: "Terminée", tone: "neutral" },
  off: { label: "Désactivée", tone: "bad" },
};
const PRESETS = [10, 15, 20, 25, 30, 40, 50];
const blank: Draft = { kind: "category", category: "", product: "", discount: 0, title: "", subtitle: "", badge: "", button_label: "", image: null, is_active: true, starts: "", ends: "" };
/** Same rounding as the server: whole dirham. */
const discounted = (price: number, pct: number) => Math.round((price * (100 - pct)) / 100);
/** Regular price before any reduction: offers are taken from it and never stack on an existing "ancien prix". */
const regular = (p: { price: string; compare_at_price: string | null }) => Math.max(parseFloat(p.price), p.compare_at_price ? parseFloat(p.compare_at_price) : 0);
const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : "");
const fmt = (iso: string | null) => (iso ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : null);

export default function OffersPage() {
  const toast = useToast();
  const { data, loading, reload } = useApi<Offer[]>("/dashboard/offers/");
  const cats = useApi<AdminCategory[]>("/dashboard/categories/");
  const prods = useApi<Paged<AdminProduct>>("/dashboard/products/?page_size=200");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pq, setPq] = useState("");
  const products = prods.data?.results ?? [];
  const categories = cats.data ?? [];

  const targetOf = (d: Draft) => {
    if (d.kind === "category") {
      const c = categories.find((x) => String(x.id) === d.category);
      return c ? { name: c.name, image: c.image, items: products.filter((p) => p.category === c.id && p.is_active) } : null;
    }
    const p = products.find((x) => String(x.id) === d.product);
    return p ? { name: p.name + (p.size_label ? ` · ${p.size_label}` : ""), image: p.images[0]?.image ?? null, items: [p] } : null;
  };

  function open(o?: Offer) {
    setErrs({}); setFile(null); setPreview(null); setPq("");
    window.scrollTo({ top: 0 });
    setDraft(o ? {
      id: o.id, kind: o.applies_to === "product" ? "product" : "category",
      category: o.category ? String(o.category) : "", product: o.product ? String(o.product) : "", discount: o.discount_percent,
      title: o.title, subtitle: o.subtitle, badge: o.badge, button_label: o.button_label === "J'en profite" ? "" : o.button_label, image: o.image,
      is_active: o.is_active, starts: toLocal(o.starts_at), ends: toLocal(o.ends_at),
    } : { ...blank });
  }

  /** Choosing a % also fills the badge (unless the chef typed a custom one). */
  function setPercent(d: Draft, pct: number): Draft {
    const auto = !d.badge || /^-\d+\s?%$/.test(d.badge.trim());
    return { ...d, discount: pct, badge: auto ? (pct ? `-${pct} %` : "") : d.badge };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const tg = targetOf(draft);
    if (!tg) return toast(draft.kind === "category" ? "Choisissez la catégorie en offre" : "Choisissez le produit en offre", "err");
    setBusy(true); setErrs({});
    const fd = new FormData();
    fd.set("applies_to", draft.kind);
    fd.set("category", draft.kind === "category" ? draft.category : "");
    fd.set("product", draft.kind === "product" ? draft.product : "");
    fd.set("discount_percent", String(draft.discount || 0));
    fd.set("title", draft.title.trim() || tg.name);
    fd.set("subtitle", draft.subtitle);
    fd.set("badge", draft.badge);
    fd.set("button_label", draft.button_label.trim() || (draft.kind === "product" ? "Voir le produit" : "Découvrir la sélection"));
    fd.set("is_active", String(draft.is_active));
    fd.set("starts_at", toIso(draft.starts));
    fd.set("ends_at", toIso(draft.ends));
    if (file) fd.set("image", file);
    try {
      await api(draft.id ? `/dashboard/offers/${draft.id}/` : "/dashboard/offers/", { method: draft.id ? "PATCH" : "POST", body: fd });
      toast(draft.discount ? "Offre publiée — prix réduits sur le site" : "Offre publiée");
      setDraft(null); reload();
    } catch (ex) {
      if (ex instanceof ApiError) { setErrs(ex.fields); toast(ex.message, "err"); }
    } finally { setBusy(false); }
  }

  async function toggle(o: Offer, v: boolean) {
    try { await api(`/dashboard/offers/${o.id}/`, { method: "PATCH", json: { is_active: v } }); toast(v ? `« ${o.title} » activée` : `« ${o.title} » désactivée`); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  }
  async function removePhoto() {
    if (!draft) return;
    if (preview) { setFile(null); setPreview(null); return; } // not uploaded yet
    if (!draft.id || !draft.image) return;
    try {
      await api(`/dashboard/offers/${draft.id}/`, { method: "PATCH", json: { image: null } });
      setDraft({ ...draft, image: null });
      toast("Photo supprimée");
      reload();
    } catch (e) { toast((e as Error).message, "err"); }
  }

  async function remove(id: number) {
    try { await api(`/dashboard/offers/${id}/`, { method: "DELETE" }); toast("Offre supprimée"); setDraft(null); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  }

  const describe = (o: Offer) => {
    if (o.applies_to === "category") return `Catégorie · ${categories.find((c) => c.id === o.category)?.name ?? "?"}`;
    if (o.applies_to === "product") return `Produit · ${products.find((p) => p.id === o.product)?.name ?? "?"}`;
    return "À compléter : choisissez une catégorie ou un produit";
  };

  const tg = draft ? targetOf(draft) : null;
  const img = preview ?? draft?.image ?? tg?.image ?? null;
  const single = draft?.kind === "product" ? tg?.items[0] : undefined;

  // ───────── full-page editor ─────────
  if (draft) {
    const pickItems = draft.kind === "category"
      ? categories.map((c) => ({ id: String(c.id), name: c.name, sub: `${c.product_count} produit${c.product_count > 1 ? "s" : ""}`, img: c.image }))
      : products
          .filter((p) => `${p.name} ${p.size_label}`.toLowerCase().includes(pq.toLowerCase()))
          .map((p) => ({ id: String(p.id), name: p.name, sub: `${p.size_label ? `${p.size_label} · ` : ""}${money(p.price)}${p.is_active ? "" : " · masqué"}`, img: p.images[0]?.image ?? null }));
    const chosen = draft.kind === "category" ? draft.category : draft.product;

    return (
      <form onSubmit={save} className="pb-28">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <button type="button" onClick={() => setDraft(null)} className="mb-3 text-sm text-muted hover:text-wine">← Retour aux offres</button>
            <h1 className="font-display text-4xl font-semibold text-wine-deep sm:text-[2.6rem]">{draft.id ? "Modifier l'offre" : "Nouvelle offre"}</h1>
            <p className="mt-1 text-sm text-muted">Une catégorie ou un produit mis en avant sur l&apos;accueil, avec réduction automatique.</p>
          </div>
          {draft.id && <ConfirmButton className="d-btn-danger" confirmLabel="Supprimer définitivement ?" onConfirm={() => remove(draft.id!)}>Supprimer l&apos;offre</ConfirmButton>}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            {/* 1 — what is on offer */}
            <section className="d-card space-y-4">
              <h2 className="font-display text-2xl font-semibold text-wine-deep">1 · L&apos;offre porte sur</h2>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="L'offre porte sur">
                {([["category", "Une catégorie", "Toute la catégorie est réduite ; le bouton ouvre la page de la catégorie"], ["product", "Un produit", "Seul ce produit est mis en avant et réduit ; le bouton ouvre sa fiche"]] as const).map(([k, label, hint]) => (
                  <button key={k} type="button" role="radio" aria-checked={draft.kind === k} onClick={() => { setDraft({ ...draft, kind: k }); setPq(""); }} className={`rounded-2xl border p-4 text-left transition ${draft.kind === k ? "border-wine bg-wine/5 ring-2 ring-wine/15" : "border-line bg-white hover:border-wine/40"}`}>
                    <b className={`block ${draft.kind === k ? "text-wine" : "text-ink"}`}>{label}</b>
                    <span className="mt-1 block text-sm leading-snug text-muted">{hint}</span>
                  </button>
                ))}
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-medium text-ink">
                    {draft.kind === "category" ? "Choisissez la catégorie" : "Choisissez le produit"}
                    {tg && <span className="ml-2 font-normal text-ok">✓ {tg.name}</span>}
                  </p>
                  {draft.kind === "product" && (
                    <input className="d-input !w-full sm:!w-64" placeholder="Rechercher un produit…" value={pq} onChange={(e) => setPq(e.target.value)} aria-label="Rechercher un produit" />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" role="radiogroup" aria-label={draft.kind === "category" ? "Catégorie en offre" : "Produit en offre"}>
                  {pickItems.map((it) => {
                    const on = chosen === it.id;
                    return (
                      <button key={it.id} type="button" role="radio" aria-checked={on}
                        onClick={() => setDraft(draft.kind === "category" ? { ...draft, category: it.id } : { ...draft, product: it.id })}
                        className={`relative overflow-hidden rounded-2xl border-2 bg-white text-left transition ${on ? "border-wine shadow-lg" : "border-line hover:border-wine/40"}`}>
                        <span className="relative block aspect-[4/3] bg-cream">
                          {it.img && <Image src={it.img} alt="" fill sizes="220px" className="object-cover" />}
                          {on && <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-wine text-sm text-ivory shadow" aria-hidden>✓</span>}
                        </span>
                        <span className="block px-3 py-2">
                          <span className={`block truncate text-sm font-medium ${on ? "text-wine" : "text-ink"}`}>{it.name}</span>
                          <span className="block truncate text-xs text-muted">{it.sub}</span>
                        </span>
                      </button>
                    );
                  })}
                  {pickItems.length === 0 && <p className="col-span-full py-6 text-center text-sm text-muted">Aucun résultat.</p>}
                </div>
                {(errs.category || errs.product) && <span className="mt-2 block text-sm text-bad">{errs.category || errs.product}</span>}
              </div>
            </section>

            {/* 2 — discount */}
            <section className="d-card space-y-4">
              <h2 className="font-display text-2xl font-semibold text-wine-deep">2 · Réduction</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setDraft(setPercent(draft, 0))} aria-pressed={draft.discount === 0} className={`rounded-full border px-4 py-2 text-sm transition ${draft.discount === 0 ? "border-ink bg-ink text-ivory" : "border-line hover:border-ink/40"}`}>Aucune</button>
                {PRESETS.map((pct) => (
                  <button key={pct} type="button" onClick={() => setDraft(setPercent(draft, pct))} aria-pressed={draft.discount === pct} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${draft.discount === pct ? "border-wine bg-wine text-ivory" : "border-line text-wine hover:border-wine/50"}`}>-{pct} %</button>
                ))}
                <label className="flex items-center gap-1.5 text-sm text-muted">
                  autre
                  <input type="number" min={0} max={90} inputMode="numeric" aria-label="Réduction personnalisée en %" className="d-input !w-20 !py-2 text-right" value={draft.discount || ""} placeholder="0" onChange={(e) => setDraft(setPercent(draft, Math.max(0, Math.min(90, parseInt(e.target.value || "0", 10)))))} />
                  %
                </label>
              </div>
              {draft.discount > 0 && <p className="text-xs text-muted">La réduction est calculée sur le prix normal et ne s&apos;ajoute pas à une réduction déjà en place : elle la remplace pendant l&apos;offre.</p>}
              {tg && draft.discount > 0 && (
                <div>
                  <p className="mb-2 text-sm text-muted">{draft.kind === "category" ? `Nouveaux prix des ${tg.items.length} produits de « ${tg.name} »` : "Nouveau prix"}</p>
                  <ul className="divide-y divide-line rounded-2xl border border-line bg-cream/30">
                    {tg.items.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                        <span className="min-w-0 flex-1 truncate">
                          {p.name}{p.size_label ? ` · ${p.size_label}` : ""}
                          {p.compare_at_price && <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 text-[0.68rem] text-gold-deep">remplace sa réduction actuelle ({money(p.price)})</span>}
                        </span>
                        <span className="tabular-nums text-muted line-through">{money(regular(p))}</span>
                        <span className="w-24 text-right font-display text-lg tabular-nums text-wine">{money(discounted(regular(p), draft.discount))}</span>
                      </li>
                    ))}
                    {tg.items.length === 0 && <li className="px-4 py-3 text-sm text-muted">Cette catégorie n&apos;a pas encore de produit visible.</li>}
                  </ul>
                </div>
              )}
              {!tg && draft.discount > 0 && <p className="text-sm text-muted">Choisissez {draft.kind === "category" ? "la catégorie" : "le produit"} ci-dessus pour voir les nouveaux prix.</p>}
            </section>

            {/* 3 — texts & dates */}
            <section className="d-card space-y-4">
              <h2 className="font-display text-2xl font-semibold text-wine-deep">3 · Textes & dates</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Titre" hint="Vide = nom de la catégorie ou du produit"><input maxLength={120} className="d-input" placeholder={tg?.name ?? "Offre Ramadan"} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></Field>
                <Field label="Texte (optionnel)"><input maxLength={220} className="d-input" placeholder={draft.kind === "category" ? "Toute la sélection à prix doux" : "Le favori du chef, à prix réduit"} value={draft.subtitle} onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} /></Field>
                <Field label="Badge"><input maxLength={30} className="d-input" placeholder="-20 %" value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value })} /></Field>
                <Field label="Texte du bouton"><input maxLength={40} className="d-input" placeholder={draft.kind === "product" ? "Voir le produit" : "Découvrir la sélection"} value={draft.button_label} onChange={(e) => setDraft({ ...draft, button_label: e.target.value })} /></Field>
                <Field label="Début (optionnel)"><input type="datetime-local" className="d-input" value={draft.starts} onChange={(e) => setDraft({ ...draft, starts: e.target.value })} /></Field>
                <Field label="Fin (optionnel)" error={errs.ends_at}><input type="datetime-local" className="d-input" value={draft.ends} onChange={(e) => setDraft({ ...draft, ends: e.target.value })} /></Field>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl bg-cream px-4 py-3">
                <span><b className="block text-sm">Offre active</b><span className="text-xs text-muted">Visible et appliquée pendant ses dates.</span></span>
                <Toggle checked={draft.is_active} onChange={(v) => setDraft({ ...draft, is_active: v })} label="Offre active" />
              </div>
            </section>
          </div>

          {/* live banner preview */}
          <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
            <span className="d-label">Aperçu de la bannière</span>
            <button type="button" onClick={() => fileRef.current?.click()} className="group relative block aspect-[4/5] w-full overflow-hidden rounded-3xl bg-wine-deep text-left shadow-[0_30px_60px_-30px_rgba(74,21,34,0.6)] sm:aspect-[16/10] lg:aspect-[4/5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-wine-deep via-wine-deep/50 to-transparent" />
              <span className="absolute left-4 top-4 rounded-full bg-gold px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-cocoa">Offre du moment</span>
              <div className="absolute inset-x-5 bottom-5 text-ivory">
                <div className="flex items-end gap-3">
                  {draft.badge && <span className="font-display text-6xl font-semibold leading-[0.85] text-gold">{draft.badge.replace(/\s/g, "")}</span>}
                  <p className="font-display text-3xl leading-tight">{draft.title || tg?.name || "Titre de l'offre"}</p>
                </div>
                {draft.subtitle && <p className="mt-2 text-sm text-ivory/80">{draft.subtitle}</p>}
                {single && draft.discount > 0 && (
                  <p className="mt-3 flex items-baseline gap-2"><span className="font-display text-3xl text-gold-soft">{money(discounted(regular(single), draft.discount))}</span><span className="text-sm text-ivory/60 line-through">{money(regular(single))}</span></p>
                )}
                {draft.kind === "category" && tg && <p className="mt-2 text-sm text-ivory/80">{tg.items.length} produit{tg.items.length > 1 ? "s" : ""}{draft.discount ? ` à -${draft.discount} %` : ""}</p>}
                <span className="mt-4 inline-block rounded-full bg-gold px-5 py-2 text-[0.7rem] font-medium uppercase tracking-widest text-cocoa">{draft.button_label || (draft.kind === "product" ? "Voir le produit" : "Découvrir la sélection")} →</span>
              </div>
            </button>
            <input ref={fileRef} hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="d-btn-soft" onClick={() => fileRef.current?.click()}>{preview || draft.image ? "Changer la photo" : "Ajouter une photo"}</button>
              {(preview || draft.image) && <ConfirmButton className="d-btn-danger" confirmLabel="Supprimer la photo ?" onConfirm={removePhoto}>Retirer la photo</ConfirmButton>}
            </div>
            <p className="text-xs text-muted">Sans photo, celle du {draft.kind === "product" ? "produit" : "rayon"} est utilisée. Le bouton mène automatiquement {draft.kind === "product" ? "à la fiche du produit" : "à la page de la catégorie"}.</p>
          </aside>
        </div>

        {/* sticky save bar (above the phone tab bar) */}
        <div className="fixed inset-x-3 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-30 lg:bottom-6 lg:left-[calc(16rem+2.5rem)] lg:right-10">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-2xl border border-line bg-ivory/95 px-4 py-3 shadow-[0_18px_40px_-18px_rgba(42,28,23,0.45)] backdrop-blur">
            <span className="min-w-0 truncate text-sm text-muted">
              {tg ? <><b className="text-ink">{tg.name}</b>{draft.discount ? ` · -${draft.discount} %` : " · sans réduction"}</> : `Choisissez ${draft.kind === "category" ? "une catégorie" : "un produit"}`}
            </span>
            <span className="flex shrink-0 gap-2">
              <button type="button" className="d-btn-soft" onClick={() => setDraft(null)}>Annuler</button>
              <button disabled={busy} className="d-btn-primary !px-6">{busy ? "Enregistrement…" : "Publier l'offre"}</button>
            </span>
          </div>
        </div>
      </form>
    );
  }

  return (
    <>
      <PageHeader title="Offres" sub="Mettez en avant une catégorie ou un produit, avec une réduction appliquée automatiquement." actions={<button className="d-btn-primary" onClick={() => open()}>+ Nouvelle offre</button>} />

      {loading && !data ? <Spinner /> : !data?.length ? (
        <div className="d-card"><Empty title="Aucune offre" sub="Exemple : « Coffrets -20 % » sur la catégorie Coffrets, ou « Caviar -15 % » sur un seul produit." action={<button className="d-btn-primary" onClick={() => open()}>+ Nouvelle offre</button>} /></div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.map((o) => (
            <div key={o.id} className="d-card !p-0 overflow-hidden">
              <button onClick={() => open(o)} className="group relative block aspect-[16/9] w-full bg-wine-deep text-left">
                {o.image && <Image src={o.image} alt="" fill sizes="400px" className="object-cover opacity-80 transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-wine-deep/90 to-transparent" />
                {o.badge && <span className="absolute right-3 top-3 rounded-full bg-gold px-3 py-1 font-display text-lg font-semibold text-cocoa">{o.badge}</span>}
                <p className="absolute bottom-3 left-4 right-4 font-display text-2xl text-ivory">{o.title}</p>
              </button>
              <div className="space-y-2.5 p-4">
                <div className="flex items-center justify-between gap-3">
                  <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge>
                  <Toggle checked={o.is_active} onChange={(v) => toggle(o, v)} label={`Activer ${o.title}`} />
                </div>
                <p className={`text-sm ${o.applies_to === "category" || o.applies_to === "product" ? "text-ink" : "font-medium text-warn"}`}>{describe(o)}</p>
                <p className="text-sm font-medium text-wine">{o.discount_percent ? `-${o.discount_percent} % appliqué automatiquement` : "Sans réduction (mise en avant seule)"}</p>
                <p className="text-xs text-muted">{o.starts_at || o.ends_at ? <>{fmt(o.starts_at) ? `Du ${fmt(o.starts_at)} ` : ""}{fmt(o.ends_at) ? `jusqu'au ${fmt(o.ends_at)}` : "· sans date de fin"}</> : "Toujours affichée (pas de dates)"}</p>
                <div className="flex justify-end gap-2 border-t border-line pt-3">
                  <button type="button" className="d-btn-soft !px-3 !py-1.5" onClick={() => open(o)}>Modifier</button>
                  <ConfirmButton className="d-btn-danger !px-3 !py-1.5" confirmLabel="Supprimer définitivement ?" onConfirm={() => remove(o.id)}>Supprimer</ConfirmButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
