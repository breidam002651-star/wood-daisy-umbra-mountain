import { getSql } from "@/lib/db";
import catalog from "@/data/catalog.json";

type SeedProduct = {
  slug: string;
  code: string;
  alt: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  years: string;
  description: string;
  image: string;
  featured: boolean;
};

let seeding: Promise<void> | null = null;

export function ensureSeed() {
  if (!seeding) {
    seeding = runSeed().catch((error) => {
      seeding = null;
      throw error;
    });
  }
  return seeding;
}

async function runSeed() {
  const sql = await getSql();
  const existing = await sql<{ n: number }>`select count(*)::int as n from products`;
  if (Number(existing[0]?.n ?? 0) > 0) return;

  const rows = catalog as SeedProduct[];
  const size = 40;
  for (let offset = 0; offset < rows.length; offset += size) {
    const group = rows.slice(offset, offset + size);
    const values: unknown[] = [];
    const tuples = group.map((product) => {
      const base = values.length;
      values.push(
        product.slug,
        product.code,
        product.alt || null,
        product.name,
        product.category,
        product.brand || null,
        product.model || null,
        product.years || null,
        product.description || null,
        product.image || null,
        Boolean(product.featured),
      );
      const placeholders = Array.from({ length: 11 }, (_, index) => `$${base + index + 1}`);
      return `(${placeholders.join(",")})`;
    });
    await sql.query(
      `insert into products
        (slug, code, alt_code, name, category, brand, model, years, description, image_url, featured)
       values ${tuples.join(",")}
       on conflict (slug) do nothing`,
      values,
    );
  }
}
