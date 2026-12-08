import type { Metadata } from "next";
import { Checkout } from "@/components/site/checkout";

export const metadata: Metadata = {
  title: "Mon panier",
  robots: { index: false, follow: true },
};

export default function PanierPage() {
  return (
    <div className="container-x pb-24 pt-14">
      <Checkout />
    </div>
  );
}
