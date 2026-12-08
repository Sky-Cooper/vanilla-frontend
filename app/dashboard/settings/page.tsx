"use client";

import { Logo } from "@/components/site/logo";
import { useRef, useState } from "react";
import { Field, PageHeader, Spinner } from "@/components/dashboard/ui";
import { api, ApiError, useApi, useToast } from "@/lib/dash";
import type { SiteSettings } from "@/lib/types";

export default function SettingsPage() {
  const { data, error } = useApi<SiteSettings>("/dashboard/settings/");
  if (error && !data) return <p className="d-card text-bad">{error}</p>;
  if (!data) return <Spinner />;
  return <SettingsForm initial={data} />;
}

function SettingsForm({ initial }: { initial: SiteSettings }) {
  const toast = useToast();
  const [f, setF] = useState<SiteSettings>(initial);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ old_password: "", new_password: "" });
  const [logoBusy, setLogoBusy] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof SiteSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { logo: _logo, ...rest } = f; // the logo is uploaded separately (file)
      void _logo;
      await api("/dashboard/settings/", { method: "PATCH", json: { ...rest, whatsapp_number: f.whatsapp_number.replace(/\D/g, "") } });
      toast("Réglages enregistrés et publiés sur le site.");
    } catch (ex) { toast(ex instanceof ApiError ? ex.message : "Erreur", "err"); } finally { setBusy(false); }
  }
  async function uploadLogo(file: File | null) {
    setLogoBusy(true);
    try {
      let saved: SiteSettings;
      if (file) {
        const fd = new FormData();
        fd.set("logo", file);
        saved = await api<SiteSettings>("/dashboard/settings/", { method: "PATCH", body: fd });
      } else {
        saved = await api<SiteSettings>("/dashboard/settings/", { method: "PATCH", json: { logo: null } });
      }
      setF((x) => ({ ...x, logo: saved.logo }));
      toast(file ? "Logo publié sur le site" : "Logo retiré : le logo par défaut est utilisé");
    } catch (ex) { toast((ex as Error).message, "err"); } finally { setLogoBusy(false); }
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    try { await api("/auth/password/", { method: "POST", json: pw }); toast("Mot de passe modifié"); setPw({ old_password: "", new_password: "" }); }
    catch (ex) { toast((ex as Error).message, "err"); }
  }

  return (
    <>
      <PageHeader title="Réglages" sub="Contact, livraison et textes d'accueil du site." />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <form onSubmit={save} className="space-y-6">
          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Marque</h2>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-24 w-full items-center justify-center rounded-2xl border border-dashed border-line bg-cream/50 p-3 sm:w-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {f.logo ? <img src={f.logo} alt="Logo actuel" className="max-h-full max-w-full object-contain" /> : <Logo />}
              </div>
              <div className="space-y-2 text-sm">
                <p className="text-muted">Le logo officiel remplace le logo par défaut dans l&apos;en-tête, le pied de page et la connexion. PNG transparent conseillé.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={logoBusy} className="d-btn-soft" onClick={() => logoRef.current?.click()}>{logoBusy ? "Envoi…" : f.logo ? "Changer le logo" : "Téléverser le logo"}</button>
                  {f.logo && <button type="button" disabled={logoBusy} className="d-btn-soft" onClick={() => uploadLogo(null)}>Retirer</button>}
                </div>
                <input ref={logoRef} hidden type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) uploadLogo(file); }} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Abonnés Instagram" hint="Affiché sur l'accueil, ex : 45,6K. Vide = masqué."><input maxLength={20} className="d-input" value={f.instagram_followers} onChange={set("instagram_followers")} /></Field>
              <Field label="Devise affichée" hint="ex : DH"><input required maxLength={8} className="d-input" value={f.currency} onChange={set("currency")} /></Field>
            </div>
          </section>

          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Contact</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Numéro WhatsApp" hint="Format international, sans + (ex : 212628436082). Utilisé par tous les boutons WhatsApp."><input required className="d-input" value={f.whatsapp_number} onChange={set("whatsapp_number")} /></Field>
              <Field label="Instagram"><input type="url" className="d-input" value={f.instagram_url} onChange={set("instagram_url")} /></Field>
              <Field label="Email"><input type="email" className="d-input" value={f.email} onChange={set("email")} /></Field>
              <Field label="Ville"><input className="d-input" value={f.city} onChange={set("city")} /></Field>
              <div className="sm:col-span-2"><Field label="Adresse (optionnel)"><input className="d-input" value={f.address} onChange={set("address")} /></Field></div>
            </div>
          </section>
          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Livraison</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Frais de livraison (DH)"><input type="number" min="0" step="0.01" className="d-input" value={f.shipping_fee} onChange={set("shipping_fee")} /></Field>
              <Field label="Livraison offerte dès (DH)" hint="0 pour désactiver."><input type="number" min="0" step="0.01" className="d-input" value={f.free_shipping_threshold} onChange={set("free_shipping_threshold")} /></Field>
            </div>
          </section>
          <section className="d-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-wine-deep">Textes du site</h2>
            <Field label="Bandeau d'annonce (tout en haut)"><input className="d-input" value={f.announcement} onChange={set("announcement")} /></Field>
            <Field label="Slogan"><input className="d-input" value={f.tagline} onChange={set("tagline")} /></Field>
            <Field label="Sous-titre de la page d'accueil"><textarea rows={3} className="d-input" value={f.hero_subtitle} onChange={set("hero_subtitle")} /></Field>
            <Field label={`Titre SEO de l'accueil · ${f.seo_title.length}/70`}><input maxLength={70} className="d-input" value={f.seo_title} onChange={set("seo_title")} /></Field>
            <Field label={`Description SEO · ${f.seo_description.length}/170`}><textarea maxLength={170} rows={2} className="d-input" value={f.seo_description} onChange={set("seo_description")} /></Field>
          </section>
          <button disabled={busy} className="d-btn-primary !px-8 !py-3">{busy ? "Enregistrement…" : "Enregistrer les réglages"}</button>
        </form>

        <form onSubmit={changePw} className="d-card h-fit space-y-4">
          <h2 className="font-display text-2xl font-semibold text-wine-deep">Sécurité</h2>
          <Field label="Mot de passe actuel"><input type="password" required autoComplete="current-password" className="d-input" value={pw.old_password} onChange={(e) => setPw({ ...pw, old_password: e.target.value })} /></Field>
          <Field label="Nouveau mot de passe" hint="10 caractères minimum."><input type="password" required minLength={10} autoComplete="new-password" className="d-input" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></Field>
          <button className="d-btn-soft w-full">Changer le mot de passe</button>
        </form>
      </div>
    </>
  );
}
