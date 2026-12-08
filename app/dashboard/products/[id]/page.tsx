"use client";

import { useParams } from "next/navigation";
import { ProductForm } from "@/components/dashboard/product-form";

export default function EditProduct() {
  const { id } = useParams<{ id: string }>();
  return <ProductForm id={Number(id)} key={id} />;
}
