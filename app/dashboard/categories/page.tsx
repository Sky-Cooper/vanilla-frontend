"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Badge, ConfirmButton, Empty, Field, Modal, PageHeader, Spinner, Toggle } from "@/components/dashboard/ui";
import { api, ApiError, useApi, useToast } from "@/lib/dash";
import type { AdminCategory } from "@/lib/dash-types";

type Draft = { id?: number; name: string; description: string; order: string; is_active: boolean; seo_title: string; seo_description: string; image: string | null };
const blank: Draft = { name: "", description: "", order: "0", is_active: true, seo_title: "", seo_description: "", image: null };

export default function CategoriesPage() {
  const toast = useToast();
  const { data, loading, reload } = useApi<AdminCategory[]>("/dashboard/categories/");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function open(c?: AdminCategory) {
    setErrs({}); setFile(null); setPreview(null);
    setDraft(c ? { id: c.id, name: c.name, description: c.description, order: String(c.order), is_active: c.is_active, seo_title: c.seo_title, seo_description: c.seo_description, image: c.image } : { ...blank, order: String((data?.length ?? 0)) });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true); setErrs({});
    const fd = new FormData();
    fd.set("name", draft.name); fd.set("description", draft.description); fd.set("order", draft.order || "0");
    fd.set("is_active", String(draft.is_active)); fd.set("seo_title", draft.seo_title); fd.set("seo_description", draft.seo_description);
    if (file) fd.set("image", file);
    try {
      await api(draft.id ? `/dashboard/categories/${draft.id}/` : "/dashboard/categories/", { method: draft.id ? "PATCH" : "POST", body: fd });
      toast(draft.id ? "Catégorie mise à jour" : "Catégorie créée");
      setDraft(null); reload();
    } catch (ex) {
      if (ex instanceof ApiError) { setErrs(ex.fields); toast(ex.message, "err"); }
    } finally { setBusy(false); }
  }

  async function removeImage() {
    if (!draft) return;
    if (preview) { setFile(null); setPreview(null); return; }
    if (!draft.id || !draft.image) return;
    try {
      await api(`/dashboard/categories/${draft.id}/`, { method: "PATCH", json: { image: null } });
      setDraft({ ...draft, image: null });
      toast("Image supprimée");
      reload();
    } catch (e) { toast((e as Error).message, "err"); }
  }

  async function remove(c: AdminCategory) {
    try { await api(`/dashboard/categories/${c.id}/`, { method: "DELETE" }); toast("Catégorie supprimée"); setDraft(null); reload(); }
    catch (e) { toast((e as Error).message, "err"); }
  }

  return (
    <>
      <PageHeader title="Catégories" sub="Elles structurent la boutique et le menu du site." actions={<button className="d-btn-primary" onClick={() => open()}>+ Nouvelle catégorie</button>} />
      {loading && !data ? <Spinner /> : !data?.length ? <div className="d-card"><Empty title="Aucune catégorie" sub="Créez une catégorie avant d'ajouter des produits." /></div> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((c) => (
            <button key={c.id} onClick={() => open(c)} className="d-card group !p-0 overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="relative aspect-[16/9] bg-cream">{c.image && <Image src={c.image} alt="" fill sizes="400px" className="object-cover transition duration-700 group-hover:scale-105" />}</div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3"><h2 className="font-display text-2xl font-semibold text-wine-deep">{c.name}</h2>{!c.is_active && <Badge>Masquée</Badge>}</div>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{c.description || "Pas de description"}</p>
                <p className="mt-3 text-xs uppercase tracking-wider text-gold-deep">{c.product_count} produit{c.product_count > 1 ? "s" : ""} · ordre {c.order}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? "Modifier la catégorie" : "Nouvelle catégorie"}>
        {draft && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Nom *" error={errs.name}><input required className="d-input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
            <Field label="Description"><textarea rows={3} className="d-input" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
            <div>
              <span className="d-label">Image</span>
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-32 overflow-hidden rounded-xl bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : draft.image ? <Image src={draft.image} alt="" fill sizes="128px" className="object-cover" /> : null}
                </div>
                <button type="button" className="d-btn-soft" onClick={() => fileRef.current?.click()}>{preview || draft.image ? "Changer" : "Choisir une image"}</button>
                {(preview || draft.image) && <ConfirmButton className="d-btn-danger" confirmLabel="Supprimer ?" onConfirm={removeImage}>Retirer</ConfirmButton>}
                <input ref={fileRef} hidden type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Ordre d'affichage"><input type="number" className="d-input" value={draft.order} onChange={(e) => setDraft({ ...draft, order: e.target.value })} /></Field>
              <div className="flex items-end justify-between gap-3 pb-2"><span className="text-sm font-medium">Visible</span><Toggle checked={draft.is_active} onChange={(v) => setDraft({ ...draft, is_active: v })} label="Visible" /></div>
            </div>
            <Field label={`Titre SEO · ${draft.seo_title.length}/70`}><input maxLength={70} className="d-input" value={draft.seo_title} onChange={(e) => setDraft({ ...draft, seo_title: e.target.value })} /></Field>
            <Field label={`Meta description · ${draft.seo_description.length}/170`}><textarea maxLength={170} rows={2} className="d-input" value={draft.seo_description} onChange={(e) => setDraft({ ...draft, seo_description: e.target.value })} /></Field>
            <div className="flex justify-between gap-3 pt-2">
              {draft.id ? <ConfirmButton onConfirm={() => remove(data!.find((c) => c.id === draft.id)!)}>Supprimer</ConfirmButton> : <span />}
              <button disabled={busy} className="d-btn-primary">{busy ? "…" : "Enregistrer"}</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
