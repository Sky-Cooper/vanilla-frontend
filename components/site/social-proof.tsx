import Image from "next/image";
import type { Review, SiteSettings } from "@/lib/types";
import { ReviewCard } from "./reviews";
import { Reveal, SectionTitle } from "./ui";

const IG_PHOTOS = ["/brand/flat-pastries.jpg", "/brand/caviar-spoon.jpg", "/brand/chef-plate.jpg", "/brand/paste-pour.jpg", "/brand/flan-burgundy.jpg", "/brand/macro-bean.jpg"];

/** Reviews (only when the chef has added real ones) + the Instagram community block. */
export function SocialProof({ reviews, settings }: { reviews: Review[]; settings: SiteSettings }) {
  return (
    <section className="py-24 lg:py-32" aria-labelledby="proof-title">
      <div className="container-x">
        {reviews.length > 0 && (
          <>
            <Reveal><SectionTitle eyebrow="Ils en parlent" title={<span id="proof-title">La parole à nos gourmands</span>} intro="Clients, pâtissiers et chefs partagent leur expérience Vanilla Vanille." /></Reveal>
            {/* swipe row on mobile, grid from tablet */}
            <div className="no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
              {reviews.slice(0, 6).map((r, i) => (
                <Reveal key={r.id} delay={(i % 3) * 0.08} className="w-[82%] shrink-0 snap-start sm:w-auto">
                  <ReviewCard r={r} />
                </Reveal>
              ))}
            </div>
          </>
        )}

        <Reveal className={reviews.length ? "mt-20" : ""}>
          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="group grid items-center gap-8 overflow-hidden rounded-[2rem] bg-cream p-6 sm:p-10 md:grid-cols-[1fr_1.1fr]"
            aria-labelledby={reviews.length ? undefined : "proof-title"}
          >
            <div>
              <p className="eyebrow">Notre communauté</p>
              {settings.instagram_followers ? (
                <h2 id={reviews.length ? undefined : "proof-title"} className="h-display mt-3 text-5xl sm:text-6xl">
                  <span className="text-wine">{settings.instagram_followers}</span> passionnés
                  <span className="block text-[0.55em] italic text-gold-deep">nous suivent sur Instagram</span>
                </h2>
              ) : (
                <h2 id={reviews.length ? undefined : "proof-title"} className="h-display mt-3 text-5xl">Rejoignez-nous sur Instagram</h2>
              )}
              <p className="mt-4 max-w-md text-muted">Recettes du chef, coulisses de l&apos;atelier, nouveautés et retours de nos clients.</p>
              <span className="btn-wine mt-7">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
                @vanilla_vanille01
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {IG_PHOTOS.map((src) => (
                <span key={src} className="relative aspect-square overflow-hidden rounded-xl">
                  <Image src={src} alt="" fill sizes="(min-width:768px) 15vw, 30vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
              ))}
            </div>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
