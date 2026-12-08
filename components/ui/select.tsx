"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type SelectOption = { value: string; label: string; hint?: string; disabled?: boolean };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** "line" = minimal underline (storefront), "box" = rounded field (dashboard) */
  variant?: "line" | "box";
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  /** Show a filter box inside the menu (defaults to on for long lists). */
  searchable?: boolean;
  disabled?: boolean;
  id?: string;
};

type Pos = { left: number; top: number; width: number; maxHeight: number; up: boolean };

/**
 * Brand-styled replacement for <select>: accessible listbox (ARIA), keyboard support
 * (arrows, Home/End, Enter/Space, Escape, Tab, type-ahead), and a menu rendered in a portal
 * with fixed positioning so it is never clipped by modals, cards or sticky bars.
 */
export function Select({ value, onChange, options, variant = "box", placeholder = "Choisir…", ariaLabel, className = "", searchable, disabled, id }: Props) {
  const uid = useId();
  const listId = `${uid}-list`;
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<Pos | null>(null);

  const withSearch = searchable ?? options.length > 8;
  const selected = options.find((o) => o.value === value);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const place = useCallback(() => {
    const b = btnRef.current?.getBoundingClientRect();
    if (!b) return;
    const gap = 6;
    const below = window.innerHeight - b.bottom - gap - 12;
    const above = b.top - gap - 12;
    const up = below < 220 && above > below;
    const maxHeight = Math.max(160, Math.min(340, up ? above : below));
    const width = Math.max(b.width, 220);
    // align to the trigger's left edge; if that overflows the viewport, align right edges instead
    const left = Math.max(12, b.left + width > window.innerWidth - 12 ? b.right - width : b.left);
    setPos({ left, top: up ? b.top - gap : b.bottom + gap, width, maxHeight, up });
  }, []);

  const openMenu = () => {
    if (disabled) return;
    const i = Math.max(0, options.findIndex((o) => o.value === value));
    setQuery("");
    setActive(i);
    place();
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) btnRef.current?.focus();
  };
  const choose = (o: SelectOption | undefined) => {
    if (!o || o.disabled) return;
    if (o.value !== value) onChange(o.value);
    close();
  };

  // keep the menu attached while scrolling/resizing; close on outside click
  useLayoutEffect(() => {
    if (!open) return;
    const onMove = () => place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !panelRef.current?.contains(t)) setOpen(false);
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    if (withSearch) searchRef.current?.focus();
    panelRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, withSearch]);

  function move(delta: number) {
    if (!shown.length) return;
    let i = active;
    for (let n = 0; n < shown.length; n++) {
      i = (i + delta + shown.length) % shown.length;
      if (!shown[i].disabled) break;
    }
    setActive(i);
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); move(1); break;
      case "ArrowUp": e.preventDefault(); move(-1); break;
      case "Home": e.preventDefault(); setActive(0); break;
      case "End": e.preventDefault(); setActive(shown.length - 1); break;
      case "Enter": e.preventDefault(); choose(shown[active]); break;
      case " ":
        if (!withSearch) { e.preventDefault(); choose(shown[active]); }
        break;
      case "Escape": e.preventDefault(); e.stopPropagation(); close(); break;
      case "Tab": close(false); break;
      default:
        if (!withSearch && e.key.length === 1) {
          const now = Date.now();
          const t = typeahead.current;
          t.text = now - t.at > 700 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
          t.at = now;
          const i = shown.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(t.text));
          if (i >= 0) setActive(i);
        }
    }
  }

  const trigger =
    variant === "line"
      ? "h-10 border-0 border-b border-ink/20 bg-transparent pl-0 pr-7 text-sm hover:border-ink/50"
      : "h-[42px] w-full rounded-xl border border-line bg-white pl-3.5 pr-9 text-sm shadow-[0_1px_0_rgba(42,28,23,0.02)] hover:border-wine/40";
  const focus = variant === "line" ? "focus-visible:border-wine" : "focus-visible:border-wine focus-visible:ring-2 focus-visible:ring-wine/15";

  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-activedescendant={open && shown[active] ? `${uid}-opt-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKey}
        className={`relative inline-flex items-center text-left outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${trigger} ${focus} ${open ? "!border-wine" : ""} ${className}`}
      >
        <span className={`block truncate ${selected ? "text-ink" : "text-muted/70"}`}>{selected?.label ?? placeholder}</span>
        <svg
          aria-hidden
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted transition-transform duration-300 ${variant === "line" ? "right-0" : "right-3.5"} ${open ? "rotate-180 text-wine" : ""}`}
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && pos &&
        createPortal(
          <div
            ref={panelRef}
            className="vv-select-panel fixed z-[80] overflow-hidden rounded-2xl border border-line bg-ivory shadow-[0_24px_60px_-18px_rgba(42,28,23,0.45)]"
            style={{ left: pos.left, width: pos.width, ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }), transformOrigin: pos.up ? "bottom" : "top" }}
          >
            {withSearch && (
              <div className="border-b border-line p-2">
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                  onKeyDown={onKey}
                  placeholder="Rechercher…"
                  aria-label="Filtrer les options"
                  aria-controls={listId}
                  className="h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-wine"
                />
              </div>
            )}
            <ul id={listId} role="listbox" aria-label={ariaLabel} className="overflow-y-auto p-1.5" style={{ maxHeight: pos.maxHeight - (withSearch ? 54 : 0) }}>
              {shown.length === 0 && <li className="px-3 py-3 text-sm text-muted">Aucun résultat</li>}
              {shown.map((o, i) => {
                const isSel = o.value === value;
                const isAct = i === active;
                return (
                  <li
                    key={o.value}
                    id={`${uid}-opt-${i}`}
                    data-idx={i}
                    role="option"
                    aria-selected={isSel}
                    aria-disabled={o.disabled || undefined}
                    onPointerEnter={() => !o.disabled && setActive(i)}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      o.disabled ? "cursor-not-allowed opacity-40" : isAct ? "bg-cream text-wine-deep" : "text-ink"
                    } ${isSel ? "font-medium" : ""}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{o.label}</span>
                      {o.hint && <span className="mt-0.5 block truncate text-xs text-muted">{o.hint}</span>}
                    </span>
                    <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={`shrink-0 text-gold-deep ${isSel ? "opacity-100" : "opacity-0"}`}>
                      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}
