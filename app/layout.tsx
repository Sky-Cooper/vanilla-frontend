import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/api";

const display = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});
const sans = Jost({ variable: "--font-jost", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Vanilla Vanille — Vanille Bourbon BIO du Maroc · Extrait, pâte, caviar, gousses",
    template: "%s | Vanilla Vanille",
  },
  description:
    "Vanilla Vanille, la 1ère marque de vanille BIO au Maroc : extrait, pâte, caviar et gousses de vanille Bourbon 100 % naturels, créés par un chef pâtissier. Commande par WhatsApp, livraison partout au Maroc.",
  applicationName: "Vanilla Vanille",
  keywords: [
    "vanille Maroc", "vanille bio Maroc", "extrait de vanille", "pâte de vanille", "gousses de vanille",
    "caviar de vanille", "fève tonka", "vanille Bourbon", "acheter vanille Casablanca", "pâtisserie Maroc",
  ],
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "Vanilla Vanille",
    images: [{ url: "/brand/hero-chef.jpg", width: 1600, height: 2000, alt: "Vanilla Vanille — le chef et ses créations à la vanille" }],
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large" } },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  themeColor: "#6e2433",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
