"use client";

import { useEffect, useRef } from "react";

/** Scroll-reveal wrapper (IntersectionObserver, respects reduced motion via CSS). */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as React.ElementType;
  return (
    <T ref={ref} className={`reveal ${className}`} style={{ "--d": `${delay}s` } as React.CSSProperties}>
      {children}
    </T>
  );
}

export function SectionTitle({ eyebrow, title, intro, align = "center", light = false }: { eyebrow: string; title: React.ReactNode; intro?: string; align?: "center" | "left"; light?: boolean }) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl`}>
      <p className={`eyebrow ${light ? "!text-gold-soft" : ""}`}>{eyebrow}</p>
      <h2 className={`h-display mt-4 text-[2.6rem] sm:text-5xl lg:text-[3.6rem] ${light ? "!text-ivory" : ""}`}>{title}</h2>
      {intro && <p className={`mt-5 text-base leading-relaxed sm:text-lg ${light ? "text-ivory/70" : "text-muted"}`}>{intro}</p>}
    </div>
  );
}
