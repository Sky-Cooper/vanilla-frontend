"use client";

import { useRef, useState } from "react";
import { Badge, ConfirmButton, Empty, Field, Modal, PageHeader, Spinner, Toggle } from "@/components/dashboard/ui";
import { Select } from "@/components/ui/select";
import { api, ApiError, useApi, useToast } from "@/lib/dash";
import type { AdminProduct, Paged } from "@/lib/dash-types";

type Review = {
  id: number;
  author: string;
  role: string;
  text: string;
  rating: number;
  product: number | null;
  product_name: string | null;
  photo: string | null;
  source: string;
  is_published: boolean;
};
type Draft = Omit<Review, "id" | "product_name" | "product"> & { id?: number; product: string };
const blank: Draft = { author: "", role: "", text: "", rating: 5, product: "", photo: null, source: "Instagram", is_published: true };

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Note">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="p-1 text-gold transition hover:scale-110">
          <svg width="26" height="26" viewBox="0 0 24 24" fill={n <= value ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" strokeLinejoin="round" /></svg>
        </button>
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  const toast = useToast();
  const { data, loading, reload } = useApi<Review[]>("/dashboard/reviews/");
  const prods = useApi<Paged<AdminProduct>>("/dashboard/products/?page_size=200");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function open(r?: Review) {
    setErrs({}); setFile(null); setPreview(null);
    setDraft(r ? { id: r.id, author: r.author, role: r.role, text: r.text, rating: r.rating, product: r.product ? String(r.product) : "", photo: r.photo, source: r.source, is_published: r.is_published } : { ...blank });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setErrs({});
    const fd = new FormData();
    fd.set("author", draft.author); fd.set("role", draft.role); fd.set("text", draft.text); fd.set("rating", String(draft.rating));
    fd.set("source", draft.source); fd.set("is_published", String(draft.is_published)); fd.set("product", draft.product);
    if (file) fd.set("photo", file);
    try {
      await api(draft.id ? `/dashboard/reviews/${draft.id}/` : "/dashboard/reviews/", { method: draft.id ? "PATCH" : "POST", body: fd });
      toast(draft.id ? "Avis mis à jour" : "Avis ajouté et publié");
      setDraft(null); reload();
    } catch (ex) {
      if (ex instanceof ApiError) { setErrs(ex.fields); toast(ex.message, "err"); }
    } finally { setBusy(false); }
  }

  async function toggle(r: Review, v: boolean) {
    try { await api(`/dashboard/reviews/${r.id}/`, { method: "PATCH", json: { is_published: v } }); toast(v ? "Avis publié" : "Avis masqué"); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  }
  async function removePhoto() {
    if (!draft) return;
    if (preview) { setFile(null); setPreview(null); return; }
    if (!draft.id || !draft.photo) return;
    try {
      await api(`/dashboard/reviews/${draft.id}/`, { method: "PATCH", json: { photo: null } });
      setDraft({ ...draft, photo: null });
      toast("Photo supprimée");
      reload();
    } catch (e) { toast((e as Error).message, "err"); }
  }

  async function remove(id: number) {
    try { await api(`/dashboard/reviews/${id}/`, { method: "DELETE" }); toast("Avis supprimé"); setDraft(null); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  }

  const productOptions = [{ value: "", label: "Avis général (sur la marque)" }, ...(prods.data?.results ?? []).map((p) => ({ value: String(p.id), label: `${p.name}${p.size_label ? ` · ${p.size_label}` : ""}` }))];
  const img = preview ?? draft?.photo ?? null;

  return (
    <>
      <PageHeader title="Avis clients" sub="Témoignages affichés sur l'accueil et sur les fiches produit." actions={<button className="d-btn-primary" onClick={() => open()}>+ Ajouter un avis</button>} />
      <p className="mb-6 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">
        Ajoutez uniquement de <b className="text-ink">vrais avis</b> : messages WhatsApp, commentaires et stories Instagram (« Retours clients », « Retours chefs »). Demandez l&apos;accord de la personne avant de publier son nom.
      </p>

      {loading && !data ? <Spinner /> : !data?.length ? (
        <div className="d-card"><Empty title="Aucun avis pour l'instant" sub="Dès le premier avis publié, une section « Ils en parlent » apparaît sur l'accueil." action={<button className="d-btn-primary" onClick={() => open()}>+ Ajouter un avis</button>} /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((r) => (
            <div key={r.id} className="d-card flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.photo ? <img src={r.photo} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream font-display text-lg text-wine">{r.author.charAt(0)}</span>}
                  <span><b className="block text-sm">{r.author}</b><span className="text-xs text-muted">{r.role}</span></span>
                </span>
                <Toggle checked={r.is_published} onChange={(v) => toggle(r, v)} label={`Publier l'avis de ${r.author}`} />
              </div>
              <p className="text-gold" aria-label={`${r.rating} sur 5`}>{"★".repeat(r.rating)}<span className="text-sand">{"★".repeat(5 - r.rating)}</span></p>
              <p className="line-clamp-4 flex-1 font-display text-lg leading-snug text-wine-deep">« {r.text} »</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                <span className="flex flex-wrap gap-2">{!r.is_published && <Badge>Masqué</Badge>}<Badge tone="wine">{r.product_name ?? "Avis général"}</Badge></span>
                <button onClick={() => open(r)} className="d-btn-soft !px-3 !py-1.5">Modifier</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? "Modifier l'avis" : "Nouvel avis"} wide>
        {draft && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom affiché *" error={errs.author}><input required maxLength={80} className="d-input" placeholder="Salma B." value={draft.author} onChange={(e) => setDraft({ ...draft, author: e.target.value })} /></Field>
              <Field label="Qui est-ce ?" hint="ex : Cliente, Casablanca · Chef pâtissier"><input maxLength={80} className="d-input" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} /></Field>
            </div>
            <Field label="Avis *" error={errs.text}><textarea required rows={4} maxLength={600} className="d-input" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><span className="d-label">Note</span><StarInput value={draft.rating} onChange={(n) => setDraft({ ...draft, rating: n })} /></div>
              <Field label="Source"><input maxLength={40} className="d-input" placeholder="Instagram, WhatsApp…" value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} /></Field>
            </div>
            <div><span className="d-label">Produit concerné</span><Select ariaLabel="Produit concerné" value={draft.product} onChange={(v) => setDraft({ ...draft, product: v })} options={productOptions} /></div>
            <div className="flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="h-14 w-14 overflow-hidden rounded-full bg-cream">{img && <img src={img} alt="" className="h-full w-full object-cover" />}</span>
              <button type="button" className="d-btn-soft" onClick={() => fileRef.current?.click()}>{img ? "Changer la photo" : "Photo (optionnel)"}</button>
              {img && <ConfirmButton className="d-btn-danger" confirmLabel="Supprimer ?" onConfirm={removePhoto}>Retirer</ConfirmButton>}
              <input ref={fileRef} hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
              <span className="ml-auto flex items-center gap-3 text-sm"><span>Publié</span><Toggle checked={draft.is_published} onChange={(v) => setDraft({ ...draft, is_published: v })} label="Publié" /></span>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-4">
              {draft.id ? <ConfirmButton onConfirm={() => remove(draft.id!)}>Supprimer</ConfirmButton> : <span />}
              <button disabled={busy} className="d-btn-primary !px-8">{busy ? "…" : "Enregistrer"}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
