"use client";

import { useEffect } from "react";

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl font-semibold text-wine-deep sm:text-[2.6rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    // a nested control (e.g. an open <Select>) that handled Escape calls preventDefault: leave the modal open
    const k = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && onClose();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-cocoa/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-ivory shadow-2xl sm:rounded-3xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-display text-2xl font-semibold text-wine-deep">{title}</h2>
          <button onClick={onClose} className="h-9 w-9 rounded-full text-2xl leading-none text-muted hover:bg-cream" aria-label="Fermer">×</button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "ok" | "warn" | "bad" | "neutral" | "wine" | "info"; children: React.ReactNode }) {
  const t = {
    ok: "bg-ok/10 text-ok",
    warn: "bg-warn/12 text-warn",
    bad: "bg-bad/10 text-bad",
    neutral: "bg-sand/60 text-muted",
    wine: "bg-wine/10 text-wine",
    info: "bg-[#2f6fcb]/10 text-[#2f6fcb]",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.7rem] font-semibold ${t}`}>{children}</span>;
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="d-label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-bad">{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-ok" : "bg-sand"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export function Empty({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <p className="font-display text-3xl italic text-wine-deep">{title}</p>
      {sub && <p className="max-w-sm text-sm text-muted">{sub}</p>}
      {action}
    </div>
  );
}

export function Spinner() {
  return <div className="flex justify-center py-16"><div className="h-7 w-7 animate-spin rounded-full border-2 border-wine border-t-transparent" role="status" aria-label="Chargement" /></div>;
}

export function ConfirmButton({ onConfirm, children, className = "d-btn-danger", confirmLabel = "Confirmer ?" }: { onConfirm: () => void; children: React.ReactNode; className?: string; confirmLabel?: string }) {
  // inline two-step confirm (dialogs are avoided on purpose)
  return <ConfirmInner onConfirm={onConfirm} className={className} confirmLabel={confirmLabel}>{children}</ConfirmInner>;
}
import { useState } from "react";
function ConfirmInner({ onConfirm, children, className, confirmLabel }: { onConfirm: () => void; children: React.ReactNode; className: string; confirmLabel: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" className={armed ? "d-btn bg-bad text-white" : className} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirmLabel : children}
    </button>
  );
}
