"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "./logo";
import { useCart, useSettings } from "./providers";

const NAV = [
  { href: "/boutique", label: "Boutique" },
  { href: "/categorie/extraits-de-vanille", label: "Extraits" },
  { href: "/categorie/coffrets", label: "Coffrets" },
  { href: "/le-chef", label: "Le Chef" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const s = useSettings();
  const cart = useCart();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menu = menuAt === pathname;
  const setMenu = (v: boolean) => setMenuAt(v ? pathname : null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu]);

  return (
    <>
      {s.announcement && (
        <div className="bg-wine-deep px-4 py-2 text-center text-[0.62rem] font-medium uppercase tracking-[0.14em] text-gold-soft sm:text-[0.7rem] sm:tracking-[0.22em]">
          {s.announcement}
        </div>
      )}
      <header
        className={`sticky top-0 z-40 transition-all duration-500 ${
          scrolled ? "bg-ivory/90 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl" : "bg-ivory"
        }`}
      >
        <div className="container-x grid h-[76px] grid-cols-[1fr_auto_1fr] items-center">
          <nav aria-label="Navigation principale" className="hidden items-center gap-8 lg:flex">
            {NAV.slice(0, 3).map((n) => (
              <Link key={n.href} href={n.href} className={`link-u text-[0.78rem] font-medium uppercase tracking-[0.2em] ${pathname === n.href ? "text-wine" : "text-ink/80"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <button className="-ml-2 flex h-11 w-11 items-center justify-center lg:hidden" onClick={() => setMenu(true)} aria-label="Ouvrir le menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 7h18M3 12h18M3 17h12" strokeLinecap="round" /></svg>
          </button>

          <Link href="/" aria-label={`${s.brand_name} — accueil`} className="justify-self-center">
            <BrandLogo src={s.logo} />
          </Link>

          <div className="flex items-center justify-end gap-1 sm:gap-6">
            <nav className="hidden items-center gap-8 lg:flex">
              {NAV.slice(3).map((n) => (
                <Link key={n.href} href={n.href} className={`link-u text-[0.78rem] font-medium uppercase tracking-[0.2em] ${pathname === n.href ? "text-wine" : "text-ink/80"}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
            <button onClick={() => cart.setOpen(true)} className="relative flex h-11 w-11 items-center justify-center text-wine" aria-label={`Panier, ${cart.count} article${cart.count > 1 ? "s" : ""}`}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              {cart.count > 0 && (
                <span key={cart.count} className="vv-pop absolute right-0.5 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[0.65rem] font-semibold text-cocoa">{cart.count}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-cocoa/60" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-sm flex-col bg-ivory p-8">
            <div className="mb-10 flex items-center justify-between">
              <BrandLogo src={s.logo} />
              <button onClick={() => setMenu(false)} aria-label="Fermer" className="h-10 w-10 text-2xl leading-none">×</button>
            </div>
            <nav className="flex flex-col gap-1">
              {[{ href: "/", label: "Accueil" }, ...NAV].map((n) => (
                <Link key={n.href} href={n.href} className="border-b border-line py-4 font-display text-3xl text-wine-deep">
                  {n.label}
                </Link>
              ))}
            </nav>
            <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="mt-auto text-xs uppercase tracking-[0.25em] text-muted">
              Instagram · @vanilla_vanille01
            </a>
          </div>
        </div>
      )}
    </>
  );
}
