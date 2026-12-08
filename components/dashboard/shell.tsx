"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/site/logo";
import { api, useAuth } from "@/lib/dash";

const I = (d: string) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const ICON = {
  home: I("M3 12 12 4l9 8M5 10v10h14V10"),
  orders: I("M6 3h12l2 5H4l2-5zM4 8v13h16V8M9 13h6"),
  products: I("M12 3 3 7.5 12 12l9-4.5L12 3zM3 7.5v9L12 21l9-4.5v-9M12 12v9"),
  offers: I("M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01"),
  reviews: I("m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"),
  categories: I("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"),
  stock: I("M4 7l8-4 8 4v10l-8 4-8-4V7zM12 11v10M4 7l8 4 8-4"),
  settings: I("M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.3 3h-4l-.4 2.7a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.7h4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"),
  more: I("M5 12h.01M12 12h.01M19 12h.01"),
};
const NAV = [
  { href: "/dashboard", label: "Vue d'ensemble", short: "Accueil", icon: ICON.home },
  { href: "/dashboard/orders", label: "Commandes", short: "Commandes", icon: ICON.orders },
  { href: "/dashboard/products", label: "Produits", short: "Produits", icon: ICON.products },
  { href: "/dashboard/offers", label: "Offres", short: "Offres", icon: ICON.offers },
  { href: "/dashboard/reviews", label: "Avis clients", short: "Avis", icon: ICON.reviews },
  { href: "/dashboard/categories", label: "Catégories", short: "Catégories", icon: ICON.categories },
  { href: "/dashboard/stock", label: "Stock", short: "Stock", icon: ICON.stock },
  { href: "/dashboard/settings", label: "Réglages", short: "Réglages", icon: ICON.settings },
];
const TABS = NAV.slice(0, 4); // bottom bar on phones; the rest lives under "Plus"

/** Polls new orders every 30 s: badge in the menu, "(n)" in the tab title, and a soft chime when one arrives. */
function useNewOrders(pathname: string) {
  const [count, setCount] = useState(0);
  const prev = useRef<number | null>(null);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const d = await api<{ count: number }>("/dashboard/orders/?status=new&page_size=1");
        if (!alive) return;
        if (prev.current !== null && d.count > prev.current) chime();
        prev.current = d.count;
        setCount(d.count);
      } catch {
        /* offline: try again next tick */
      }
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  // keep "(n)" in front of the page title, re-applied after each navigation (Next.js resets the title)
  useEffect(() => {
    const t = setTimeout(() => {
      const base = document.title.replace(/^\(\d+\)\s*/, "") || "Dashboard · Vanilla Vanille";
      document.title = count ? `(${count}) ${base}` : base;
    }, 50);
    return () => clearTimeout(t);
  }, [count, pathname]);
  return count;
}

function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.55);
    });
  } catch {
    /* audio blocked until the user interacts: the badge is enough */
  }
}

const Count = ({ n, className = "" }: { n: number; className?: string }) =>
  n > 0 ? <span className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-bad px-1.5 text-[0.65rem] font-bold text-white ${className}`} aria-label={`${n} nouvelle${n > 1 ? "s" : ""}`}>{n > 99 ? "99+" : n}</span> : null;

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const newOrders = useNewOrders(pathname);
  const [moreAt, setMoreAt] = useState<string | null>(null);
  const more = moreAt === pathname; // closes by itself on navigation
  const active = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <div className="min-h-dvh bg-[#faf6ef] print:bg-white">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 print:!hidden flex-col border-r border-line bg-ivory p-5 lg:flex">
        <Link href="/dashboard" className="mb-8 mt-2 flex justify-center"><Logo /></Link>
        <nav className="flex flex-col gap-1" aria-label="Dashboard">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${active(n.href) ? "bg-wine text-ivory shadow-sm" : "text-ink/75 hover:bg-cream"}`}>
              {n.icon}<span className="flex-1">{n.label}</span>
              {n.href === "/dashboard/orders" && <Count n={newOrders} />}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3 border-t border-line pt-5 text-sm">
          <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-muted hover:text-wine">↗ Voir le site</a>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-muted">{user?.email || user?.username}</span>
            <button onClick={logout} className="text-xs font-medium uppercase tracking-wider text-wine hover:underline">Quitter</button>
          </div>
        </div>
      </aside>

      {/* phone / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 print:hidden items-center justify-between gap-3 border-b border-line bg-ivory/90 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard" aria-label="Accueil du dashboard"><Logo className="!h-10" /></Link>
        <a href="/" target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-medium uppercase tracking-wider text-wine">Site ↗</a>
      </header>

      <main className="px-4 pb-32 pt-6 sm:px-8 lg:ml-64 lg:px-10 lg:py-10 print:m-0 print:p-0">{children}</main>

      {/* phone / tablet bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 print:hidden border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navigation du dashboard">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={`relative flex flex-col items-center gap-1 py-2.5 text-[0.68rem] font-medium ${active(n.href) ? "text-wine" : "text-muted"}`}>
              <span className="relative">
                {n.icon}
                {n.href === "/dashboard/orders" && <Count n={newOrders} className="absolute -right-3 -top-2" />}
              </span>
              {n.short}
              {active(n.href) && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-wine" />}
            </Link>
          ))}
          <button onClick={() => setMoreAt(more ? null : pathname)} aria-expanded={more} className={`flex flex-col items-center gap-1 py-2.5 text-[0.68rem] font-medium ${more || NAV.slice(4).some((n) => active(n.href)) ? "text-wine" : "text-muted"}`}>
            {ICON.more}Plus
          </button>
        </div>
      </nav>

      {/* "Plus" sheet */}
      {more && (
        <div className="fixed inset-0 z-30 lg:hidden" onClick={() => setMoreAt(null)}>
          <div className="absolute inset-0 bg-cocoa/40" />
          <div className="vv-select-panel absolute inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] rounded-3xl bg-ivory p-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-2 gap-2">
              {NAV.slice(4).map((n) => (
                <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium ${active(n.href) ? "bg-wine text-ivory" : "bg-white text-ink"}`}>
                  {n.icon}{n.label}
                </Link>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line px-2 pt-3 text-sm">
              <span className="truncate text-muted">{user?.email || user?.username}</span>
              <button onClick={logout} className="rounded-xl border border-line px-4 py-2 font-medium text-wine">Se déconnecter</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
