"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";
import { DEFAULT_SETTINGS, type Product, type SiteSettings } from "@/lib/types";

/* ───────── settings ───────── */
const SettingsCtx = createContext<SiteSettings>(DEFAULT_SETTINGS);
export const useSettings = () => useContext(SettingsCtx);

/* ───────── cart ───────── */
export type CartLine = {
  id: number;
  slug: string;
  name: string;
  size: string;
  price: number;
  image: string | null;
  qty: number;
};

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (p: Pick<Product, "id" | "slug" | "name" | "size_label" | "price" | "image">, qty?: number) => void;
  setQty: (id: number, qty: number) => void;
  remove: (id: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartCtx | null>(null);
export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart outside provider");
  return c;
}

const KEY = "vv_cart_v1";
const EMPTY_CART: CartLine[] = [];

/* Cart store backed by localStorage, read through useSyncExternalStore:
   the server snapshot is always empty, so hydration never mismatches. */
const cartStore = (() => {
  let lines: CartLine[] | null = null;
  const listeners = new Set<() => void>();
  const read = (): CartLine[] => {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  return {
    get: () => (lines ??= read()),
    set(next: CartLine[]) {
      lines = next;
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          lines = read();
          l();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
      };
    },
  };
})();

export function Providers({ settings, children }: { settings: SiteSettings; children: React.ReactNode }) {
  const lines = useSyncExternalStore(cartStore.subscribe, cartStore.get, () => EMPTY_CART);
  const setLines = useCallback((fn: (cur: CartLine[]) => CartLine[]) => cartStore.set(fn(cartStore.get())), []);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<{ name: string; image: string | null; at: number } | null>(null);
  const pathname = usePathname();

  // "Ajouté ✓" toast disappears by itself
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!pathname.startsWith("/dashboard")) track("page_view");
  }, [pathname]);

  const add = useCallback<CartCtx["add"]>((p, qty = 1) => {
    setLines((cur) => {
      const ex = cur.find((l) => l.id === p.id);
      if (ex) return cur.map((l) => (l.id === p.id ? { ...l, qty: Math.min(50, l.qty + qty) } : l));
      return [...cur, { id: p.id, slug: p.slug, name: p.name, size: p.size_label, price: parseFloat(p.price), image: p.image, qty }];
    });
    track("add_to_cart", p.id);
    setNotice({ name: p.name, image: p.image, at: Date.now() }); // keep the customer browsing; drawer opens from the cart icon
  }, [setLines]);

  const setQty = useCallback((id: number, qty: number) => {
    setLines((cur) => (qty <= 0 ? cur.filter((l) => l.id !== id) : cur.map((l) => (l.id === id ? { ...l, qty: Math.min(50, qty) } : l))));
  }, [setLines]);
  const remove = useCallback((id: number) => setLines((cur) => cur.filter((l) => l.id !== id)), [setLines]);
  const clear = useCallback(() => setLines(() => []), [setLines]);

  const value = useMemo<CartCtx>(() => {
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const threshold = parseFloat(settings.free_shipping_threshold);
    const shipping = lines.length === 0 || subtotal >= threshold ? 0 : parseFloat(settings.shipping_fee);
    return {
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      open,
      setOpen,
      add,
      setQty,
      remove,
      clear,
    };
  }, [lines, open, settings, add, setQty, remove, clear]);

  return (
    <SettingsCtx.Provider value={settings}>
      <CartContext.Provider value={value}>
        {children}
        {notice && !open && (
          <div key={notice.at} role="status" className="vv-toast fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 flex w-[min(92vw,420px)] items-center gap-3 rounded-2xl bg-cocoa p-3 pr-4 text-ivory shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)] sm:bottom-8">
            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-ivory/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {notice.image && <img src={notice.image} alt="" className="h-full w-full object-cover" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-gold-soft">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Ajouté au panier
              </span>
              <span className="block truncate text-sm">{notice.name}</span>
            </span>
            <button onClick={() => { setNotice(null); setOpen(true); }} className="shrink-0 rounded-full bg-gold px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-cocoa hover:bg-gold-soft">
              Voir
            </button>
          </div>
        )}
      </CartContext.Provider>
    </SettingsCtx.Provider>
  );
}
