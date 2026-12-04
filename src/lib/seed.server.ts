import { getSql } from "@/lib/db";
import catalog from "@/data/catalog.json";
import inventory from "@/data/inventory.json";
import { salePrice } from "@/lib/stock";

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

type InventoryRow = {
  slug: string;
  code: string;
  alt: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  description: string;
  cost_net: number;
  iva: number;
  stock_real: number;
  stock: number;
};

const INVENTORY_REV = 1;
const DEFAULT_MARGIN = 30;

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
  if (Number(existing[0]?.n ?? 0) === 0) {
    await insertCatalog(catalog as SeedProduct[]);
  }
  const rev = await sql<{ inventory_rev: number }>`
    select inventory_rev from store_settings where id = 1`;
  if (Number(rev[0]?.inventory_rev ?? 0) >= INVENTORY_REV) return;
  await insertInventory(inventory as InventoryRow[]);
  await sql`update store_settings set inventory_rev = ${INVENTORY_REV} where id = 1`;
}

async function insertCatalog(rows: SeedProduct[]) {
  const sql = await getSql();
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

async function insertInventory(rows: InventoryRow[]) {
  const sql = await getSql();
  const size = 40;
  for (let offset = 0; offset < rows.length; offset += size) {
    const group = rows.slice(offset, offset + size);
    const values: unknown[] = [];
    const tuples = group.map((product) => {
      const price = salePrice(product.cost_net, product.iva, DEFAULT_MARGIN);
      const base = values.length;
      values.push(
        product.slug,
        product.code,
        product.alt || null,
        product.name,
        product.category,
        product.brand || null,
        product.model || null,
        product.description,
        price,
        product.stock,
        product.stock_real,
        product.cost_net,
        product.iva,
      );
      const placeholders = Array.from({ length: 13 }, (_, index) => `$${base + index + 1}`);
      return `(${placeholders.join(",")})`;
    });
    await sql.query(
      `insert into products (
         slug, code, alt_code, name, category, brand, model, description,
         price, stock, stock_real, cost_net, iva_percent,
         track_stock, active, source
       ) values ${tuples
         .map((tuple) => `${tuple.slice(0, -1)}, true, true, 'inventario')`)
         .join(",")}
       on conflict (slug) do nothing`,
      values,
    );
  }
}
