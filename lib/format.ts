export function money(v: string | number, currency = "DH") {
  const n = typeof v === "string" ? parseFloat(v) : v;
  const s = new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 0 }).format(n);
  return `${s} ${currency}`;
}

export function discountPct(price: string, compare: string | null) {
  if (!compare) return 0;
  const p = parseFloat(price);
  const c = parseFloat(compare);
  return c > p ? Math.round(((c - p) / c) * 100) : 0;
}

export function waLink(number: string, text: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function phoneDisplay(intl: string) {
  const d = intl.replace(/\D/g, "");
  const m = d.match(/^212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/);
  return m ? `+212 ${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}` : `+${d}`;
}

export function dateFr(iso: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) {
  return new Intl.DateTimeFormat("fr-FR", opts).format(new Date(iso));
}

/** ISO date (YYYY-MM-DD) n days from now – used for schema.org priceValidUntil. */
export function isoDateIn(days: number) {
  return new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
}

export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
