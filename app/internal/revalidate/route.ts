import { revalidatePath } from "next/cache";

const BACKEND = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";

/**
 * Called by the dashboard after every change (product, price, photo, offer, category, settings)
 * so the public site shows it immediately instead of after the 60 s cache window.
 * Only a signed-in staff user may trigger it: the bearer token is verified against Django.
 */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return Response.json({ detail: "Non autorisé" }, { status: 401 });

  const me = await fetch(`${BACKEND}/api/auth/me/`, { headers: { Authorization: auth }, cache: "no-store" }).catch(() => null);
  if (!me || !me.ok) return Response.json({ detail: "Non autorisé" }, { status: 401 });

  revalidatePath("/", "layout"); // every public page + its cached API data
  return Response.json({ revalidated: true });
}
