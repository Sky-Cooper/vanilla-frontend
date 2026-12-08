"use client";

import Image from "next/image";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ConfirmButton, Field, PageHeader, Spinner, Toggle } from "./ui";
import { api, ApiError, useApi, useToast } from "@/lib/dash";
import type { AdminCategory, AdminImage, AdminProduct } from "@/lib/dash-types";
import { money } from "@/lib/format";

type Form = {
  category: string; name: string; subtitle: string; short_description: string; description: string; ingredients: string; usage: string;
  size_label: string; origin: string; price: string; compare_at_price: string; cost_price: string; sku: string; stock: string;
  low_stock_threshold: string; track_stock: boolean; is_active: boolean; is_featured: boolean; is_new: boolean; seo_title: string; seo_description: string;
  family: string; image_focus: string;
};

const EMPTY: Form = {
  category: "", name: "", subtitle: "", short_description: "", description: "", ingredients: "", usage: "", size_label: "", origin: "",
  price: "", compare_at_price: "", cost_price: "", sku: "", stock: "0", low_stock_threshold: "5", track_stock: true, is_active: true, is_featured: false, is_new: false,
  seo_title: "", seo_description: "", family: "", image_focus: "50% 50%",
};

const toForm = (p: AdminProduct): Form => ({
  category: String(p.category), name: p.name, subtitle: p.subtitle, short_description: p.short_description, description: p.description,
  ingredients: p.ingredients, usage: p.usage, size_label: p.size_label, origin: p.origin, price: p.price, compare_at_price: p.compare_at_price ?? "",
  cost_price: p.cost_price ?? "", sku: p.sku, stock: String(p.stock), low_stock_threshold: String(p.low_stock_threshold), track_stock: p.track_stock,
  is_active: p.is_active, is_featured: p.is_featured, is_new: p.is_new, seo_title: p.seo_title, seo_description: p.seo_description,
  family: p.family ?? "", image_focus: p.image_focus || "50% 50%",
});

const slugify = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function payload(f: Form) {
  const num = (v: string) => (v.trim() === "" ? null : v);
  return {
    category: Number(f.category), name: f.name.trim(), subtitle: f.subtitle, short_description: f.short_description, description: f.description,
    ingredients: f.ingredients, usage: f.usage, size_label: f.size_label, origin: f.origin, price: f.price, compare_at_price: num(f.compare_at_price),
    cost_price: num(f.cost_price), ...(f.sku ? { sku: f.sku } : {}), stock: Number(f.stock || 0), low_stock_threshold: Number(f.low_stock_threshold || 0),
    track_stock: f.track_stock, is_active: f.is_active, is_featured: f.is_featured, is_new: f.is_new, seo_title: f.seo_title, seo_description: f.seo_description,
    family: slugify(f.family), image_focus: f.image_focus,
  };
}

export function ProductForm({ id }: { id?: number }) {
  const cats = useApi<AdminCategory[]>("/dashboard/categories/");
  const existing = useApi<AdminProduct>(id ? `/dashboard/products/${id}/` : null);
  const err = cats.error ?? existing.error;
  if (err && (!cats.data || (id && !existing.data))) return <p className="d-card text-bad">{err}</p>;
  if (!cats.data || (id && !existing.data)) return <Spinner />;
  const product = existing.data;
  const initial = product ? toForm(product) : { ...EMPTY, category: String(cats.data[0]?.id ?? "") };
  // remount with fresh values after each save (updated_at changes)
  return <ProductFormInner key={product?.updated_at ?? "new"} id={id} cats={cats.data} product={product} initial={initial} onSaved={existing.reload} />;
}

function ProductFormInner({ id, cats, product, initial, onSaved }: { id?: number; cats: AdminCategory[]; product: AdminProduct | null; initial: Form; onSaved: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState<Form>(initial);
  const [images, setImages] = useState<AdminImage[]>(product?.images ?? []);
  const [pending, setPending] = useState<{ file: File; url: string }[]>([]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const slug = product?.slug ?? "";
  const dirty = JSON.stringify(f) !== JSON.stringify(initial) || pending.length > 0;
  const saving = useRef(false);

  // warn before losing unsaved edits: closing the tab, or clicking a link inside the dashboard
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    const onClick = (e: MouseEvent) => {
      if (saving.current) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || !a.getAttribute("href")?.startsWith("/")) return;
      if (!window.confirm("Vous avez des modifications non enregistrées. Quitter sans enregistrer ?")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", beforeUnload); document.removeEventListener("click", onClick, true); };
  }, [dirty]);

  const set = <K extends keyof Form>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const err = (k: string) => errs[k];
  const margin = f.price && f.cost_price ? Math.round(((parseFloat(f.price) - parseFloat(f.cost_price)) / parseFloat(f.price)) * 100) : null;

  async function uploadFiles(pid: number, files: File[]) {
    const fd = new FormData();
    files.forEach((x) => fd.append("images", x));
    return api<AdminImage[]>(`/dashboard/products/${pid}/images/`, { method: "POST", body: fd });
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list).filter((x) => x.type.startsWith("image/"));
    if (!files.length) return;
    if (id) {
      try {
        const added = await uploadFiles(id, files);
        setImages((s) => [...s, ...added]);
        toast(`${added.length} photo${added.length > 1 ? "s" : ""} ajoutée${added.length > 1 ? "s" : ""}`);
      } catch (e) { toast((e as Error).message, "err"); }
    } else {
      setPending((p) => [...p, ...files.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    }
  }

  async function removeImage(img: AdminImage) {
    try {
      await api(`/dashboard/products/${id}/images/${img.id}/`, { method: "DELETE" });
      setImages((s) => s.filter((x) => x.id !== img.id));
      toast("Photo supprimée");
    } catch (e) { toast((e as Error).message, "err"); }
  }
  async function move(i: number, dir: -1 | 1) {
    const arr = [...images];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setImages(arr);
    try { await api(`/dashboard/products/${id}/images/reorder/`, { method: "POST", json: { ids: arr.map((x) => x.id) } }); }
    catch (e) { toast((e as Error).message, "err"); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    saving.current = true;
    setErrs({});
    try {
      if (id) {
        await api(`/dashboard/products/${id}/`, { method: "PATCH", json: payload(f) });
        toast("Produit enregistré");
        onSaved();
      } else {
        const created = await api<AdminProduct>("/dashboard/products/", { method: "POST", json: payload(f) });
        if (pending.length) await uploadFiles(created.id, pending.map((p) => p.file));
        toast("Produit créé et publié");
        router.replace(`/dashboard/products/${created.id}`);
      }
    } catch (ex) {
      if (ex instanceof ApiError) { setErrs(ex.fields); toast(ex.message, "err"); } else toast("Erreur", "err");
    } finally { setBusy(false); saving.current = false; }
  }

  async function del() {
    saving.current = true;
    try { await api(`/dashboard/products/${id}/`, { method: "DELETE" }); toast("Produit supprimé"); router.replace("/dashboard/products"); }
    catch (e) { toast((e as Error).message, "err"); }
  }

  const shown = id ? images.map((i) => ({ key: String(i.id), src: i.image, img: i })) : pending.map((p, i) => ({ key: String(i), src: p.url, img: null as AdminImage | null }));

  return (
    <form onSubmit={submit} className="pb-24">
      <PageHeader
        title={id ? f.name || "Produit" : "Nouveau produit"}
        sub={id ? `SKU ${f.sku}` : "Il apparaîtra automatiquement sur le site une fois enregistré."}
        actions={
          <>
            <Link href="/dashboard/products" className="d-btn-soft">← Retour</Link>
            {id && slug && <a href={`/produit/${slug}`} target="_blank" rel="noopener noreferrer" className="d-btn-soft">Voir sur le site ↗</a>}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Informations</h2>
            <Field label="Nom du produit *" error={err("name")}><input required className="d-input" value={f.name} onChange={set("name")} placeholder="Extrait de Vanille Bourbon" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Catégorie *" error={err("category")}>
                <Select ariaLabel="Catégorie" value={f.category} onChange={(v) => setF((x) => ({ ...x, category: v }))}
                  options={cats.map((c) => ({ value: String(c.id), label: c.name, hint: c.is_active ? undefined : "Catégorie masquée" }))} />
              </Field>
              <Field label="Sous-titre"><input className="d-input" value={f.subtitle} onChange={set("subtitle")} placeholder="Flacon 100 ml" /></Field>
              <Field label="Format / contenance"><input className="d-input" value={f.size_label} onChange={set("size_label")} placeholder="100 ml, 250 g…" /></Field>
              <Field label="Origine"><input className="d-input" value={f.origin} onChange={set("origin")} placeholder="Madagascar · Maroc" /></Field>
            </div>
            <Field label="Accroche (courte description)" hint="Affichée sur les cartes produit."><textarea rows={2} maxLength={300} className="d-input" value={f.short_description} onChange={set("short_description")} /></Field>
            <Field label="Description complète"><textarea rows={5} className="d-input" value={f.description} onChange={set("description")} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ingrédients"><textarea rows={3} className="d-input" value={f.ingredients} onChange={set("ingredients")} /></Field>
              <Field label="Utilisation & conservation"><textarea rows={3} className="d-input" value={f.usage} onChange={set("usage")} /></Field>
            </div>
          </section>

          <section className="d-card">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Photos</h2>
            <p className="mb-4 mt-1 text-sm text-muted">La première photo est l&apos;image principale. Glissez-déposez plusieurs images à la fois.</p>
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
              className={`grid grid-cols-2 gap-3 rounded-2xl border-2 border-dashed p-3 transition sm:grid-cols-3 md:grid-cols-4 ${drag ? "border-wine bg-wine/5" : "border-line"}`}
            >
              {shown.map((s, i) => (
                <div key={s.key} className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {s.src.startsWith("blob:") ? <img src={s.src} alt="" className="h-full w-full object-cover" /> : <Image src={s.src} alt="" fill sizes="200px" className="object-cover" />}
                  {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-wine px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-ivory">Principale</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-cocoa/80 to-transparent p-2">
                    <span className="flex gap-1">
                      {s.img && <><button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="h-8 w-8 rounded-lg bg-ivory/90 disabled:opacity-30" aria-label="Déplacer à gauche">←</button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === shown.length - 1} className="h-8 w-8 rounded-lg bg-ivory/90 disabled:opacity-30" aria-label="Déplacer à droite">→</button></>}
                    </span>
                    <button type="button" onClick={() => { if (!s.img) { setPending((p) => p.filter((_, k) => k !== i)); return; } if (window.confirm("Supprimer définitivement cette photo ?")) removeImage(s.img); }} className="flex h-8 items-center gap-1 rounded-lg bg-bad px-2 text-xs font-medium text-white" aria-label="Supprimer la photo">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      Suppr.
                    </button>
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-xl border border-line bg-cream/50 text-sm text-muted transition hover:border-wine hover:text-wine">
                <span className="text-3xl leading-none">+</span>Ajouter
              </button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
            {shown[0] && (
              <div className="mt-5 flex flex-col gap-4 rounded-2xl bg-cream/60 p-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  aria-label="Cliquer pour choisir le point de cadrage"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
                    const y = Math.round(((e.clientY - r.top) / r.height) * 100);
                    setF((v) => ({ ...v, image_focus: `${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%` }));
                  }}
                  className="relative aspect-[4/5] w-36 shrink-0 cursor-crosshair overflow-hidden rounded-[1rem] bg-white shadow-sm"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shown[0].src} alt="" className="h-full w-full object-cover" style={{ objectPosition: f.image_focus }} />
                  <span className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-wine/70 shadow" style={{ left: f.image_focus.split(" ")[0], top: f.image_focus.split(" ")[1] }} />
                </button>
                <div className="text-sm">
                  <b className="block text-ink">Aperçu de la carte produit</b>
                  <span className="mt-1 block text-muted">C&apos;est ainsi que la photo principale apparaît dans la boutique. Touchez l&apos;image pour centrer le cadrage sur le produit.</span>
                  {f.image_focus !== "50% 50%" && <button type="button" onClick={() => setF((v) => ({ ...v, image_focus: "50% 50%" }))} className="mt-2 text-xs font-medium text-wine underline-offset-4 hover:underline">Recentrer</button>}
                </div>
              </div>
            )}
          </section>

          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Référencement Google (SEO)</h2>
            <Field label={`Titre SEO · ${f.seo_title.length}/70`} hint="Laissez vide pour un titre automatique."><input maxLength={70} className="d-input" value={f.seo_title} onChange={set("seo_title")} /></Field>
            <Field label={`Meta description · ${f.seo_description.length}/170`}><textarea maxLength={170} rows={2} className="d-input" value={f.seo_description} onChange={set("seo_description")} /></Field>
            <div className="rounded-xl border border-line bg-white p-4">
              <p className="text-xs text-muted">Aperçu Google</p>
              <p className="mt-1 truncate text-[1.05rem] text-[#1a0dab]">{f.seo_title || `${f.name || "Produit"} ${f.size_label} — Vanilla Vanille`}</p>
              <p className="truncate text-xs text-ok">vanillavanille.com › produit › {slug || "…"}</p>
              <p className="mt-0.5 line-clamp-2 text-sm text-muted">{f.seo_description || f.short_description || "…"}</p>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Publication</h2>
            <div className="flex items-center justify-between gap-3"><span><b className="block text-sm">Visible sur le site</b><span className="text-xs text-muted">Décochez pour masquer sans supprimer.</span></span><Toggle checked={f.is_active} onChange={(v) => setF((x) => ({ ...x, is_active: v }))} label="Visible sur le site" /></div>
            <div className="flex items-center justify-between gap-3"><span><b className="block text-sm">Coup de cœur</b><span className="text-xs text-muted">Mis en avant sur l&apos;accueil.</span></span><Toggle checked={f.is_featured} onChange={(v) => setF((x) => ({ ...x, is_featured: v }))} label="Coup de cœur" /></div>
            <div className="flex items-center justify-between gap-3"><span><b className="block text-sm">Badge « Nouveau »</b></span><Toggle checked={f.is_new} onChange={(v) => setF((x) => ({ ...x, is_new: v }))} label="Nouveau" /></div>
          </section>

          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Prix</h2>
            <Field label="Prix de vente (DH) *" error={err("price")}><input required type="number" min="0" step="0.01" className="d-input" value={f.price} onChange={set("price")} /></Field>
            <Field label="Ancien prix (barré)" error={err("compare_at_price")} hint="Doit être supérieur au prix de vente."><input type="number" min="0" step="0.01" className="d-input" value={f.compare_at_price} onChange={set("compare_at_price")} /></Field>
            <Field label="Prix de revient" hint="Privé : jamais visible sur le site."><input type="number" min="0" step="0.01" className="d-input" value={f.cost_price} onChange={set("cost_price")} /></Field>
            {margin !== null && <p className="rounded-xl bg-cream px-4 py-3 text-sm">Marge : <b className={margin >= 0 ? "text-ok" : "text-bad"}>{margin}%</b> · {money(parseFloat(f.price) - parseFloat(f.cost_price))} par unité</p>}
          </section>

          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Stock</h2>
            <div className="flex items-center justify-between gap-3"><span className="text-sm font-medium">Suivre le stock</span><Toggle checked={f.track_stock} onChange={(v) => setF((x) => ({ ...x, track_stock: v }))} label="Suivre le stock" /></div>
            {f.track_stock && (
              <>
                <Field label={id ? "Quantité en stock" : "Stock initial"} hint={id ? "Modifier crée un mouvement d'ajustement. Pour un réapprovisionnement détaillé, utilisez la page Stock." : undefined}><input type="number" min="0" className="d-input" value={f.stock} onChange={set("stock")} /></Field>
                <Field label="Alerte stock bas à"><input type="number" min="0" className="d-input" value={f.low_stock_threshold} onChange={set("low_stock_threshold")} /></Field>
              </>
            )}
            <Field label="SKU" hint="Généré automatiquement si vide."><input className="d-input" value={f.sku} onChange={set("sku")} /></Field>
          </section>

          {id && (
            <section className="d-card">
              <h2 className="font-display text-2xl font-semibold text-wine-deep">Zone sensible</h2>
              <p className="mb-3 mt-1 text-sm text-muted">Supprimer retire le produit du site. Préférez « masquer » pour garder l&apos;historique.</p>
              <ConfirmButton onConfirm={del} confirmLabel="Oui, supprimer">Supprimer ce produit</ConfirmButton>
            </section>
          )}
        </div>
      </div>
      {/* sticky save bar (above the phone tab bar) */}
      <div className="fixed inset-x-3 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-30 lg:bottom-6 lg:left-[calc(16rem+2.5rem)] lg:right-10">
        <div className={`mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-[0_18px_40px_-18px_rgba(42,28,23,0.45)] backdrop-blur transition-colors ${dirty ? "border-wine/30 bg-ivory/95" : "border-line bg-white/90"}`}>
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <span className={`h-2 w-2 shrink-0 rounded-full ${dirty ? "bg-warn" : "bg-ok"}`} />
            <span className="truncate text-muted">{dirty ? "Modifications non enregistrées" : id ? "Tout est enregistré" : "Remplissez les informations puis créez le produit"}</span>
          </span>
          <button disabled={busy || (!!id && !dirty)} className="d-btn-primary shrink-0 !px-6">{busy ? "Enregistrement…" : id ? "Enregistrer" : "Créer le produit"}</button>
        </div>
      </div>
    </form>
  );
}
