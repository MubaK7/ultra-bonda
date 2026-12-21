import { notFound } from "next/navigation";
import { getProductBySlug, readDb } from "@/lib/demo-store";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const db = await readDb();
  return <ProductDetailClient product={product} branches={db.branches} />;
}
