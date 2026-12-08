export type Paged<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type AdminImage = { id: number; image: string; alt: string; order: number };

export type AdminProduct = {
  id: number;
  category: number;
  category_name: string;
  name: string;
  slug: string;
  subtitle: string;
  short_description: string;
  description: string;
  ingredients: string;
  usage: string;
  size_label: string;
  origin: string;
  price: string;
  compare_at_price: string | null;
  cost_price: string | null;
  sku: string;
  stock: number;
  low_stock_threshold: number;
  track_stock: boolean;
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  family: string;
  image_focus: string;
  seo_title: string;
  seo_description: string;
  images: AdminImage[];
  in_stock: boolean;
  is_low_stock: boolean;
  updated_at: string;
};

export type AdminCategory = {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  order: number;
  is_active: boolean;
  seo_title: string;
  seo_description: string;
  product_count: number;
};

export type Movement = {
  id: number;
  product: number;
  product_name: string;
  product_sku: string;
  kind: string;
  kind_label: string;
  delta: number;
  stock_after: number;
  note: string;
  user: string | null;
  created_at: string;
};

export type AdminOrder = {
  id: number;
  reference: string;
  customer_name: string;
  phone: string;
  city: string;
  address: string;
  note: string;
  status: "new" | "confirmed" | "shipped" | "delivered" | "cancelled";
  status_label: string;
  subtotal: string;
  shipping_fee: string;
  total: string;
  source: string;
  stock_applied: boolean;
  created_at: string;
  items: { id: number; product: number | null; name: string; unit_price: string; quantity: number; line_total: string }[];
};
