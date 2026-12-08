import { DEFAULT_SETTINGS, type Category, type Offer, type Product, type ProductDetail, type Review, type SiteSettings } from "./types";

/** Server-side base URL for the Django API (browser code uses relative /api via the Next rewrite). */
const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

async function get<T>(path: string, fallback: T, revalidate = 60): Promise<T> {
  try {
    const res = await fetch(`${BACKEND}/api/public${path}`, { next: { revalidate } });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export const getSettings = () => get<SiteSettings>("/settings/", DEFAULT_SETTINGS, 120);
export const getReviews = (qs = "") => get<Review[]>(`/reviews/${qs}`, []);
export const getOffers = () => get<Offer[]>("/offers/", [], 60);
export const getCategories = () => get<Category[]>("/categories/", []);
export const getProducts = (qs = "") => get<Product[]>(`/products/${qs}`, []);
export const getProduct = (slug: string) => get<ProductDetail | null>(`/products/${encodeURIComponent(slug)}/`, null);

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
