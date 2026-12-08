export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  product_count: number;
  min_price: string | null;
  seo_title?: string;
  seo_description?: string;
};

export type ProductImage = { id: number; image: string; alt: string; order: number };

export type Product = {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  short_description: string;
  price: string;
  compare_at_price: string | null;
  offer?: { title: string; percent: number; ends_at: string | null } | null;
  size_label: string;
  category: { id: number; name: string; slug: string };
  image: string | null;
  image_alt: string;
  hover_image: string | null;
  in_stock: boolean;
  is_low_stock: boolean;
  is_new: boolean;
  is_featured: boolean;
  image_focus?: string;
};

export type ProductDetail = Product & {
  description: string;
  ingredients: string;
  usage: string;
  origin: string;
  images: ProductImage[];
  seo_title: string;
  seo_description: string;
  sku: string;
  updated_at: string;
  variants: { slug: string; size_label: string; price: string; in_stock: boolean }[];
};

export type Review = {
  id: number;
  author: string;
  role: string;
  text: string;
  rating: number;
  photo: string | null;
  source: string;
  product_name: string | null;
  product_slug: string | null;
};

export type Offer = {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  image: string | null;
  button_label: string;
  link: string;
  ends_at: string | null;
  discount_percent: number;
  applies_to: "category" | "product" | "all" | "products";
  target:
    | { kind: "product"; name: string; slug: string; size_label: string; price: string; new_price: string; in_stock: boolean }
    | { kind: "category"; name: string; slug: string; product_count: number }
    | null;
};

export type SiteSettings = {
  brand_name: string;
  tagline: string;
  whatsapp_number: string;
  instagram_url: string;
  email: string;
  address: string;
  city: string;
  announcement: string;
  hero_title: string;
  hero_subtitle: string;
  shipping_fee: string;
  free_shipping_threshold: string;
  currency: string;
  seo_title: string;
  seo_description: string;
  logo: string | null;
  instagram_followers: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  brand_name: "Vanilla Vanille",
  tagline: "La 1ère marque de vanille BIO au Maroc",
  whatsapp_number: "212628436082",
  instagram_url: "https://www.instagram.com/vanilla_vanille01",
  email: "",
  address: "",
  city: "Maroc",
  announcement: "Livraison partout au Maroc · Commande directe par WhatsApp",
  hero_title: "L'art de la vanille, du Maroc à votre table",
  hero_subtitle:
    "Gousses, extraits, pâtes et caviar de vanille Bourbon 100 % naturels, sans colorants ni alcool, créés par un chef pâtissier.",
  shipping_fee: "35.00",
  free_shipping_threshold: "500.00",
  currency: "DH",
  seo_title: "",
  seo_description: "",
  logo: null,
  instagram_followers: "45,6K",
};
