import Link from "next/link";
import type { Review } from "@/lib/types";

export function Stars({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 text-gold ${className}`} role="img" aria-label={`${n} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill={i <= n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  );
}

/** A real testimonial entered by the chef in Dashboard → Avis. */
export function ReviewCard({ r, showProduct = true }: { r: Review; showProduct?: boolean }) {
  return (
    <figure className="flex h-full flex-col rounded-[1.6rem] border border-line bg-white p-6 sm:p-7">
      <Stars n={r.rating} />
      <blockquote className="mt-4 flex-1 font-display text-[1.35rem] leading-snug text-wine-deep">« {r.text} »</blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        {r.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.photo} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream font-display text-xl text-wine" aria-hidden>
            {r.author.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 text-sm">
          <b className="block truncate font-medium text-ink">{r.author}</b>
          <span className="block truncate text-muted">{[r.role, r.source && `via ${r.source}`].filter(Boolean).join(" · ")}</span>
        </span>
      </figcaption>
      {showProduct && r.product_slug && (
        <Link href={`/produit/${r.product_slug}`} className="mt-4 truncate border-t border-line pt-3 text-xs uppercase tracking-[0.14em] text-gold-deep hover:text-wine">
          {r.product_name} →
        </Link>
      )}
    </figure>
  );
}
