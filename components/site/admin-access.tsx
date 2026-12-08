"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "./logo";
import { useSettings } from "./providers";

const ACCESS = "vv_dash_access";
const REFRESH = "vv_dash_refresh";

/** Discreet footer link that opens the chef's login in a popup; goes straight to the dashboard if already signed in. */
export function AdminAccess() {
  const router = useRouter();
  const { logo } = useSettings();
  const [open, setOpen] = useState(false);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const userRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    userRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function onClick() {
    let signedIn = false;
    try {
      signedIn = !!localStorage.getItem(REFRESH);
    } catch {}
    if (signedIn) router.push("/dashboard");
    else {
      setErr(null);
      setOpen(true);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/auth/login/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u.trim(), password: p }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(r.status === 429 ? "Trop de tentatives. Patientez une minute." : d.detail ?? "Connexion impossible.");
      localStorage.setItem(ACCESS, d.access);
      localStorage.setItem(REFRESH, d.refresh);
      router.push("/dashboard");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Erreur");
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-ivory/45 transition-colors hover:text-gold-soft">
        <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
        Espace admin
      </button>

      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Connexion à l'espace admin">
          <div className="absolute inset-0 bg-cocoa/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <form onSubmit={submit} className="vv-select-panel relative w-full max-w-sm rounded-[1.8rem] bg-ivory p-8 text-ink shadow-2xl sm:p-10">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-4 top-4 h-9 w-9 rounded-full text-2xl leading-none text-muted hover:bg-cream" aria-label="Fermer">×</button>
            <div className="flex justify-center"><BrandLogo src={logo} /></div>
            <h2 className="mt-6 text-center font-display text-3xl text-wine-deep">Espace chef</h2>
            <p className="mt-1 text-center text-sm text-muted">Gérez produits, prix, offres et commandes.</p>
            <div className="mt-7 space-y-4">
              <label className="block"><span className="d-label">Email ou identifiant</span><input ref={userRef} className="d-input" autoComplete="username" placeholder="admin@gmail.com" value={u} onChange={(e) => setU(e.target.value)} required /></label>
              <label className="block"><span className="d-label">Mot de passe</span><span className="relative block"><input className="d-input !pr-12" type={showPw ? "text" : "password"} autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} required /><button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPw} className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-cream hover:text-wine">{showPw ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a12.6 12.6 0 0 1-3.2 4.3M6.2 6.2C4.1 7.6 2.6 9.7 2 12c1 2.5 5 7 10 7a9.8 9.8 0 0 0 4.2-.9" strokeLinecap="round" /></svg> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" /><circle cx="12" cy="12" r="3" /></svg>}</button></span></label>
            <p className="-mt-1 text-xs text-muted">Mot de passe oublié ? Contactez la personne qui gère le site pour le réinitialiser.</p>
            </div>
            {err && <p role="alert" className="mt-4 rounded-xl bg-bad/10 px-4 py-3 text-sm text-bad">{err}</p>}
            <button disabled={busy} className="d-btn-primary mt-6 w-full !py-3.5">{busy ? "Connexion…" : "Se connecter"}</button>
          </form>
        </div>
      )}
    </>
  );
}
