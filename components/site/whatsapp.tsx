"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useSettings } from "./providers";
import { waLink } from "@/lib/format";
import { track } from "@/lib/track";

export function WhatsAppIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden>
      <path d="M16.02 3C8.84 3 3 8.83 3 16c0 2.3.6 4.55 1.75 6.53L3 29l6.65-1.7A13 13 0 0 0 16.02 29C23.2 29 29 23.17 29 16S23.2 3 16.02 3zm0 23.8c-1.95 0-3.86-.53-5.53-1.52l-.4-.23-3.95 1.01 1.06-3.84-.26-.4A10.7 10.7 0 0 1 5.3 16c0-5.9 4.82-10.7 10.72-10.7 5.9 0 10.7 4.8 10.7 10.7 0 5.9-4.8 10.8-10.7 10.8zm5.9-8.03c-.32-.16-1.9-.94-2.2-1.05-.3-.1-.52-.16-.73.17-.2.32-.84 1.05-1.03 1.27-.19.2-.38.23-.7.08-.33-.16-1.37-.5-2.6-1.6-.96-.86-1.6-1.9-1.8-2.22-.18-.32-.02-.5.14-.66.15-.14.33-.38.5-.57.15-.2.2-.33.3-.55.1-.2.05-.4-.03-.56-.08-.16-.73-1.76-1-2.4-.27-.64-.53-.55-.73-.56h-.62c-.2 0-.56.08-.85.4-.3.32-1.13 1.1-1.13 2.7 0 1.6 1.17 3.14 1.33 3.36.16.2 2.3 3.5 5.57 4.9.78.34 1.38.54 1.86.7.78.25 1.5.2 2.05.12.63-.1 1.9-.78 2.17-1.53.27-.75.27-1.4.2-1.53-.1-.14-.3-.22-.63-.38z" />
    </svg>
  );
}

/**
 * Floating WhatsApp button: full pill at the top of the page, shrinks to an icon once the visitor scrolls,
 * steps aside when the footer is on screen, and on mobile product pages leaves room for the sticky buy bar.
 */
export function WhatsAppFloat() {
  const s = useSettings();
  const pathname = usePathname();
  const [compact, setCompact] = useState(false);
  const [atFooter, setAtFooter] = useState(false);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const footer = document.querySelector("footer");
    const io = footer ? new IntersectionObserver(([e]) => setAtFooter(e.isIntersecting), { rootMargin: "0px 0px -40px 0px" }) : null;
    if (footer && io) io.observe(footer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
    };
  }, [pathname]);

  const onProduct = pathname.startsWith("/produit/");
  const href = waLink(s.whatsapp_number, `Bonjour ${s.brand_name} 👋, j'aimerais avoir des informations sur vos produits.`);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("whatsapp_click")}
      aria-label="Discuter sur WhatsApp"
      title="Discuter sur WhatsApp"
      className={`pulse-wa fixed bottom-5 right-5 z-40 items-center gap-3 rounded-full bg-[#1faa59] text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-500 hover:bg-[#188a49] sm:bottom-7 sm:right-7 ${
        onProduct ? "hidden md:flex" : "flex"
      } ${compact ? "h-14 w-14 justify-center" : "h-14 pl-4 pr-4 sm:pr-5"} ${atFooter ? "pointer-events-none translate-y-24 opacity-0" : ""}`}
    >
      <WhatsAppIcon className="h-7 w-7 shrink-0" />
      {!compact && <span className="hidden text-sm font-medium tracking-wide sm:inline">Discuter avec nous</span>}
    </a>
  );
}
