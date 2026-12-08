import { getCategories, getSettings, SITE_URL } from "@/lib/api";
import { jsonLd } from "@/lib/format";
import { CartDrawer } from "@/components/site/cart-drawer";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Providers } from "@/components/site/providers";
import { WhatsAppFloat } from "@/components/site/whatsapp";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);

  const org = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "Store"],
        "@id": `${SITE_URL}/#org`,
        name: settings.brand_name,
        slogan: settings.tagline,
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
        image: `${SITE_URL}/brand/hero-chef.jpg`,
        telephone: `+${settings.whatsapp_number}`,
        priceRange: "$$",
        address: { "@type": "PostalAddress", addressCountry: "MA", addressLocality: settings.city, streetAddress: settings.address || undefined },
        sameAs: [settings.instagram_url],
        contactPoint: [{ "@type": "ContactPoint", telephone: `+${settings.whatsapp_number}`, contactType: "customer service", availableLanguage: ["fr", "ar"], areaServed: "MA" }],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: settings.brand_name,
        inLanguage: "fr-MA",
        publisher: { "@id": `${SITE_URL}/#org` },
        potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/boutique?q={search_term_string}`, "query-input": "required name=search_term_string" },
      },
    ],
  };

  return (
    <Providers settings={settings}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(org) }} />
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-wine focus:px-5 focus:py-3 focus:text-ivory">
        Aller au contenu
      </a>
      <Header />
      <main id="contenu">{children}</main>
      <Footer settings={settings} categories={categories} />
      <CartDrawer />
      <WhatsAppFloat />
    </Providers>
  );
}
