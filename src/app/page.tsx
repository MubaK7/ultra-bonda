import { getProducts, readDb } from "@/lib/demo-store";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getProducts({ status: "PUBLISHED" });
  const db = await readDb();
  return <HomeClient products={products} branches={db.branches} />;
}
