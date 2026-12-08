"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/site/logo";
import { useAuth } from "@/lib/dash";

export default function LoginPage() {
  const { login } = useAuth();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await login(u.trim(), p);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image src="/brand/chef-atelier.jpg" alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa/80 to-transparent" />
        <p className="absolute bottom-12 left-12 max-w-sm font-display text-4xl italic leading-tight text-ivory">Gérez votre univers de vanille, en toute élégance.</p>
      </div>
      <div className="flex items-center justify-center bg-ivory px-6 py-16">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="mb-10 flex justify-center"><Logo /></div>
          <h1 className="text-center font-display text-4xl text-wine-deep">Espace chef</h1>
          <p className="mt-2 text-center text-sm text-muted">Connectez-vous pour gérer produits, stock et commandes.</p>
          <div className="mt-8 space-y-4">
            <label className="block"><span className="d-label">Email ou identifiant</span><input className="d-input" autoComplete="username" placeholder="admin@gmail.com" value={u} onChange={(e) => setU(e.target.value)} required autoFocus /></label>
            <label className="block"><span className="d-label">Mot de passe</span><span className="relative block"><input className="d-input !pr-12" type={showPw ? "text" : "password"} autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} required /><button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPw} className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-cream hover:text-wine">{showPw ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a12.6 12.6 0 0 1-3.2 4.3M6.2 6.2C4.1 7.6 2.6 9.7 2 12c1 2.5 5 7 10 7a9.8 9.8 0 0 0 4.2-.9" strokeLinecap="round" /></svg> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" /><circle cx="12" cy="12" r="3" /></svg>}</button></span></label>
            <p className="-mt-1 text-xs text-muted">Mot de passe oublié ? Contactez la personne qui gère le site pour le réinitialiser.</p>
          </div>
          {err && <p role="alert" className="mt-4 rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{err}</p>}
          <button disabled={busy} className="d-btn-primary mt-6 w-full !py-3.5">{busy ? "Connexion…" : "Se connecter"}</button>
          <p className="mt-8 text-center text-xs text-muted"><Link href="/" className="hover:text-wine">← Retour au site</Link></p>
        </form>
      </div>
    </div>
  );
}
