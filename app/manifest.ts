import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vanilla Vanille",
    short_name: "Vanilla",
    description: "La 1ère marque de vanille BIO au Maroc",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf8f2",
    theme_color: "#6e2433",
    lang: "fr",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
