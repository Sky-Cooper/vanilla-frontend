/** The brand logo (public/brand/logo.svg), drawn as a mask so it can take any colour. */
export function Logo({ tone = "wine", className = "" }: { tone?: "wine" | "light"; className?: string }) {
  return (
    <span
      role="img"
      aria-label="Vanilla Vanille"
      className={`inline-block aspect-[330/262] h-14 sm:h-16 ${tone === "wine" ? "bg-[#4a1a22]" : "bg-ivory"} ${className}`}
      style={{ maskImage: "url(/brand/logo.svg)", WebkitMaskImage: "url(/brand/logo.svg)", maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" }}
    />
  );
}

/** Uses the logo uploaded in Dashboard → Réglages when there is one, otherwise the brand logo. */
export function BrandLogo({ src, tone = "wine", className = "" }: { src?: string | null; tone?: "wine" | "light"; className?: string }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="Vanilla Vanille" className={`h-11 w-auto max-w-[200px] object-contain sm:h-12 ${tone === "light" ? "brightness-0 invert" : ""} ${className}`} />
    );
  }
  return <Logo tone={tone} className={className} />;
}
