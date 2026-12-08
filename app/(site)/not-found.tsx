import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-32 text-center">
      <p className="eyebrow">Erreur 404</p>
      <h1 className="h-display mt-4 text-7xl">Cette page s&apos;est évaporée</h1>
      <p className="mx-auto mt-5 max-w-md text-muted">Comme un parfum de vanille… Retrouvez nos produits dans la boutique.</p>
      <div className="mt-9 flex justify-center gap-4"><Link href="/" className="btn-ghost">Accueil</Link><Link href="/boutique" className="btn-wine">Boutique</Link></div>
    </div>
  );
}
