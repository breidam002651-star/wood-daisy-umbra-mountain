import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import { pickDiscount, shippingQuote } from "@/lib/format";
import { ensureSeed } from "@/lib/seed.server";

const OWNER_EMAIL = "breidam002651@gmail.com";
const SETUP_KEY = "NARANJA-4816-FARO";

export type Product = {
  id: number;
  slug: string;
  code: string;
  alt_code: string | null;
  name: string;
  category: string;
  brand: string | null;
  model: string | null;
  years: string | null;
  description: string | null;
  image_url: string | null;
  price: number;
  compare_at: number | null;
  stock: number;
  track_stock: boolean;
  active: boolean;
  featured: boolean;
  offer: boolean;
};

export type Discount = { id: number; min_amount: number; percent: number; active: boolean };

export type Settings = {
  id: number;
  owner_name: string;
  city: string;
  email: string;
  whatsapp: string;
  bank_name: string;
  account_type: string;
  account_number: string;
  account_holder: string;
  llave: string;
  pickup_note: string;
};

export type OrderRow = {
  id: number;
  customer_name: string;
  phone: string;
  city: string | null;
  address: string | null;
  email: string | null;
  payment_method: string;
  notes: string | null;
  items: { slug: string; code: string; name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  discount_percent: number;
  total: number;
  shipping_note: string | null;
  status: string;
  created_at: string;
};

function num(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function product(row: Product): Product {
  return {
    ...row,
    price: num(row.price),
    compare_at: row.compare_at == null ? null : num(row.compare_at),
    stock: num(row.stock),
    track_stock: Boolean(row.track_stock),
    active: Boolean(row.active),
    featured: Boolean(row.featured),
    offer: Boolean(row.offer),
    id: num(row.id),
  };
}

const browseSchema = z.object({
  q: z.string().optional(),
  categoria: z.string().optional(),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  anio: z.string().optional(),
  oferta: z.string().optional(),
  pagina: z.number().int().optional(),
});

export const browseCatalog = createServerFn({ method: "GET" })
  .validator(browseSchema)
  .handler(async ({ data }) => {
    await ensureSeed();
    const sql = await getSql();
    const pageSize = 24;
    const page = Math.max(1, data.pagina ?? 1);
    const where = ["active = true"];
    const params: unknown[] = [];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      where.push(clause.replace("$#", `$${params.length}`));
    };
    if (data.categoria) add("category = $#", data.categoria);
    if (data.marca) add("brand = $#", data.marca);
    if (data.modelo) add("model = $#", data.modelo);
    if (data.anio) add("years = $#", data.anio);
    if (data.oferta === "1") where.push("(offer = true or featured = true)");
    const q = data.q?.trim();
    if (q) {
      params.push(`%${q}%`);
      const i = params.length;
      where.push(
        `(code ilike $${i} or name ilike $${i} or coalesce(brand,'') ilike $${i} or coalesce(model,'') ilike $${i} or coalesce(alt_code,'') ilike $${i} or coalesce(years,'') ilike $${i})`,
      );
    }
    const whereSql = where.join(" and ");
    const items = await sql.query<Product>(
      `select * from products where ${whereSql}
       order by featured desc, brand, model, code
       limit ${pageSize} offset ${(page - 1) * pageSize}`,
      params,
    );
    const totalRows = await sql.query<{ n: number }>(
      `select count(*)::int as n from products where ${whereSql}`,
      params,
    );
    const brands = await sql<{ brand: string }>`
      select distinct brand from products
      where active = true and brand is not null and brand <> ''
      order by brand`;
    const models = await sql<{ model: string }>`
      select distinct model from products
      where active = true and model is not null and model <> ''
        and (${data.marca ?? null}::text is null or brand = ${data.marca ?? null})
      order by model`;
    const years = await sql<{ years: string }>`
      select distinct years from products
      where active = true and years is not null and years <> ''
      order by years`;
    return {
      items: items.map(product),
      total: num(totalRows[0]?.n),
      page,
      pageSize,
      brands: brands.map((row) => row.brand),
      models: models.map((row) => row.model),
      years: years.map((row) => row.years),
    };
  });

export const homeData = createServerFn({ method: "GET" }).handler(async () => {
  await ensureSeed();
  const sql = await getSql();
  const featured = await sql<Product>`
    select * from products
    where active = true and (featured = true or category = 'Kits de transformación')
    order by featured desc, name
    limit 8`;
  const counts = await sql<{ category: string; n: number }>`
    select category, count(*)::int as n from products where active = true group by category`;
  const brands = await sql<{ brand: string }>`
    select distinct brand from products
    where active = true and brand is not null
    order by brand`;
  const models = await sql<{ brand: string; model: string }>`
    select brand, model from products
    where active = true and model is not null and model <> ''
    group by brand, model
    order by model`;
  const years = await sql<{ years: string }>`
    select distinct years from products
    where active = true and years is not null and years <> ''
    order by years`;
  const discounts = await listDiscountRows();
  return {
    featured: featured.map(product),
    counts: Object.fromEntries(counts.map((row) => [row.category, num(row.n)])),
    brands: brands.map((row) => row.brand),
    models,
    years: years.map((row) => row.years),
    discounts,
  };
});

async function listDiscountRows() {
  const sql = await getSql();
  const rows = await sql<Discount>`
    select id, min_amount, percent, active from discounts
    where active = true
    order by min_amount`;
  return rows.map((row) => ({
    id: num(row.id),
    min_amount: num(row.min_amount),
    percent: num(row.percent),
    active: Boolean(row.active),
  }));
}

export const listDiscounts = createServerFn({ method: "GET" }).handler(async () => {
  await ensureSeed();
  return listDiscountRows();
});

export const getProduct = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data }) => {
    await ensureSeed();
    const sql = await getSql();
    const rows = await sql<Product>`
      select * from products where slug = ${data.slug} and active = true limit 1`;
    const current = rows[0];
    if (!current) return { product: null, related: [] as Product[] };
    const related = await sql<Product>`
      select * from products
      where active = true and brand = ${current.brand} and model = ${current.model} and slug <> ${current.slug}
      limit 4`;
    return { product: product(current), related: related.map(product) };
  });

export const getSettings = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await getSql();
  const rows = await sql<Settings>`select * from store_settings where id = 1`;
  return rows[0];
});

const quoteSchema = z.object({
  lines: z.array(z.object({ slug: z.string(), qty: z.number().int().min(1).max(99) })).max(40),
});

async function computeQuote(linesIn: { slug: string; qty: number }[]) {
  await ensureSeed();
  const sql = await getSql();
  if (linesIn.length === 0) {
    return { lines: [], subtotal: 0, discount: 0, percent: 0, total: 0, shipping: shippingQuote(0) };
  }
  const slugs = linesIn.map((line) => line.slug);
  const rows = await sql.query<Product>(
    `select * from products where slug = any($1::text[]) and active = true`,
    [slugs],
  );
  const bySlug = new Map(rows.map((row) => [row.slug, product(row)]));
  const lines = linesIn.flatMap((line) => {
    const item = bySlug.get(line.slug);
    if (!item) return [];
    const qty = item.track_stock ? Math.min(line.qty, item.stock) : line.qty;
    if (qty <= 0) return [];
    return [
      {
        slug: item.slug,
        code: item.code,
        name: item.name,
        image: item.image_url,
        price: item.price,
        qty,
        track_stock: item.track_stock,
        stock: item.stock,
      },
    ];
  });
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const rules = await listDiscountRows();
  const discount = pickDiscount(subtotal, rules);
  const total = Math.max(0, subtotal - discount.amount);
  return {
    lines,
    subtotal,
    discount: discount.amount,
    percent: discount.percent,
    total,
    shipping: shippingQuote(total),
  };
}

export const quoteCart = createServerFn({ method: "POST" })
  .validator(quoteSchema)
  .handler(async ({ data }) => computeQuote(data.lines));

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(3).max(120),
  phone: z.string().trim().min(7).max(20),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().max(180).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  payment_method: z.enum(["transferencia", "llaves", "qr", "banco", "punto"]),
  notes: z.string().trim().max(500).optional(),
  lines: z.array(z.object({ slug: z.string(), qty: z.number().int().min(1).max(99) })).min(1).max(40),
});

export const placeOrder = createServerFn({ method: "POST" })
  .validator(checkoutSchema)
  .handler(async ({ data }) => {
    const quote = await computeQuote(data.lines);
    if (quote.lines.length === 0) {
      throw new Error("No hay piezas disponibles en este pedido.");
    }
    const sql = await getSql();
    for (const line of quote.lines) {
      if (line.track_stock) {
        const updated = await sql`
          update products set stock = stock - ${line.qty}
          where slug = ${line.slug} and track_stock = true and stock >= ${line.qty}
          returning id`;
        if (updated.length === 0) {
          throw new Error(`Sin stock suficiente de ${line.code}.`);
        }
      }
    }
    const items = quote.lines.map((line) => ({
      slug: line.slug,
      code: line.code,
      name: line.name,
      qty: line.qty,
      price: line.price,
    }));
    const inserted = await sql<{ id: number }>`
      insert into orders (
        customer_name, phone, city, address, email, payment_method, notes,
        items, subtotal, discount, discount_percent, total, shipping_note
      ) values (
        ${data.customer_name},
        ${data.phone},
        ${data.city},
        ${data.address || null},
        ${data.email || null},
        ${data.payment_method},
        ${data.notes || null},
        ${JSON.stringify(items)}::jsonb,
        ${quote.subtotal},
        ${quote.discount},
        ${quote.percent},
        ${quote.total},
        ${quote.shipping.label}
      )
      returning id`;
    const settings = await sql<Settings>`select * from store_settings where id = 1`;
    return {
      id: num(inserted[0]?.id),
      ...quote,
      settings: settings[0],
    };
  });

async function assertAdmin(userId: string) {
  const sql = await getSql();
  const users = await sql<{ email: string }>`select email from "user" where id = ${userId}`;
  const email = users[0]?.email?.toLowerCase();
  if (email === OWNER_EMAIL) {
    await sql`insert into store_admins (user_id) values (${userId}) on conflict (user_id) do nothing`;
    return;
  }
  const allowed = await sql`select user_id from store_admins where user_id = ${userId}`;
  if (allowed.length === 0) {
    throw new Error("No autorizado");
  }
}

export const adminSession = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    const users = await sql<{ email: string }>`select email from "user" where id = ${context.userId}`;
    const email = users[0]?.email?.toLowerCase() ?? "";
    let admin = email === OWNER_EMAIL;
    if (!admin) {
      const allowed = await sql`select user_id from store_admins where user_id = ${context.userId}`;
      admin = allowed.length > 0;
    }
    return { admin, email };
  });

export const claimAdmin = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(z.object({ key: z.string() }))
  .handler(async ({ data, context }) => {
    const sql = await getSql();
    const users = await sql<{ email: string }>`select email from "user" where id = ${context.userId}`;
    const email = users[0]?.email?.toLowerCase() ?? "";
    if (email === OWNER_EMAIL || data.key.trim() === SETUP_KEY) {
      const existing = await sql<{ n: number }>`select count(*)::int as n from store_admins`;
      if (email !== OWNER_EMAIL && num(existing[0]?.n) > 0 && data.key.trim() === SETUP_KEY) {
        const already = await sql`select user_id from store_admins where user_id = ${context.userId}`;
        if (already.length === 0) {
          throw new Error("La clave de activación ya se usó. Entra con el correo de la tienda.");
        }
      }
      await sql`insert into store_admins (user_id) values (${context.userId}) on conflict (user_id) do nothing`;
      return { ok: true };
    }
    throw new Error("Clave incorrecta");
  });

const adminListSchema = z.object({
  q: z.string().optional(),
  pagina: z.number().int().optional(),
});

export const adminProducts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator(adminListSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    await ensureSeed();
    const sql = await getSql();
    const pageSize = 20;
    const page = Math.max(1, data.pagina ?? 1);
    const q = data.q?.trim() ?? "";
    const params: unknown[] = [];
    let where = "true";
    if (q) {
      params.push(`%${q}%`);
      where = `(code ilike $1 or name ilike $1 or coalesce(brand,'') ilike $1 or coalesce(model,'') ilike $1)`;
    }
    const items = await sql.query<Product>(
      `select * from products where ${where} order by id desc limit ${pageSize} offset ${(page - 1) * pageSize}`,
      params,
    );
    const totalRows = await sql.query<{ n: number }>(
      `select count(*)::int as n from products where ${where}`,
      params,
    );
    return { items: items.map(product), total: num(totalRows[0]?.n), page, pageSize };
  });

const productWrite = z.object({
  id: z.number().int().optional(),
  code: z.string().trim().min(2).max(60),
  alt_code: z.string().trim().max(60).optional(),
  name: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(60),
  brand: z.string().trim().max(60).optional(),
  model: z.string().trim().max(80).optional(),
  years: z.string().trim().max(40).optional(),
  description: z.string().trim().max(800).optional(),
  image_url: z.string().trim().max(400_000).optional(),
  price: z.number().int().min(0).max(50_000_000),
  compare_at: z.number().int().min(0).max(50_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(100_000),
  track_stock: z.boolean(),
  active: z.boolean(),
  featured: z.boolean(),
  offer: z.boolean(),
});

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}

export const saveProduct = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(productWrite)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const compare = data.compare_at && data.compare_at > 0 ? data.compare_at : null;
    if (data.id) {
      const updated = await sql`
        update products set
          code = ${data.code},
          alt_code = ${data.alt_code || null},
          name = ${data.name},
          category = ${data.category},
          brand = ${data.brand || null},
          model = ${data.model || null},
          years = ${data.years || null},
          description = ${data.description || null},
          image_url = ${data.image_url || null},
          price = ${data.price},
          compare_at = ${compare},
          stock = ${data.stock},
          track_stock = ${data.track_stock},
          active = ${data.active},
          featured = ${data.featured},
          offer = ${data.offer}
        where id = ${data.id}
        returning id`;
      if (updated.length === 0) throw new Error("No se encontró la referencia");
      return { id: data.id };
    }
    const slug = `${slugify(data.code) || "pieza"}-${Date.now().toString(36)}`;
    const inserted = await sql<{ id: number }>`
      insert into products (
        slug, code, alt_code, name, category, brand, model, years, description, image_url,
        price, compare_at, stock, track_stock, active, featured, offer
      ) values (
        ${slug}, ${data.code}, ${data.alt_code || null}, ${data.name}, ${data.category},
        ${data.brand || null}, ${data.model || null}, ${data.years || null}, ${data.description || null},
        ${data.image_url || null}, ${data.price}, ${compare}, ${data.stock}, ${data.track_stock},
        ${data.active}, ${data.featured}, ${data.offer}
      ) returning id`;
    return { id: num(inserted[0]?.id) };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.number().int() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    await sql`delete from products where id = ${data.id}`;
    return { ok: true };
  });

export const adminDiscounts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const rows = await sql<Discount>`select id, min_amount, percent, active from discounts order by min_amount`;
    return rows.map((row) => ({
      id: num(row.id),
      min_amount: num(row.min_amount),
      percent: num(row.percent),
      active: Boolean(row.active),
    }));
  });

export const saveDiscount = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    z.object({
      id: z.number().int().optional(),
      min_amount: z.number().int().min(0),
      percent: z.number().min(0).max(80),
      remove: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    if (data.remove && data.id) {
      await sql`delete from discounts where id = ${data.id}`;
      return { ok: true };
    }
    if (data.id) {
      await sql`update discounts set min_amount = ${data.min_amount}, percent = ${data.percent} where id = ${data.id}`;
    } else {
      await sql`insert into discounts (min_amount, percent) values (${data.min_amount}, ${data.percent})`;
    }
    return { ok: true };
  });

export const adminOrders = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const rows = await sql<OrderRow>`select * from orders order by id desc limit 80`;
    return rows.map((row) => ({
      ...row,
      id: num(row.id),
      subtotal: num(row.subtotal),
      discount: num(row.discount),
      discount_percent: num(row.discount_percent),
      total: num(row.total),
      items: Array.isArray(row.items) ? row.items : [],
    }));
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.number().int(), status: z.string().min(3).max(20) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const allowed = ["nuevo", "confirmado", "pagado", "alistado", "enviado", "entregado", "cancelado"];
    if (!allowed.includes(data.status)) throw new Error("Estado inválido");
    const sql = await getSql();
    await sql`update orders set status = ${data.status} where id = ${data.id}`;
    return { ok: true };
  });

export const adminSettings = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const rows = await sql<Settings>`select * from store_settings where id = 1`;
    return rows[0];
  });

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    z.object({
      owner_name: z.string().trim().min(3).max(120),
      city: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      whatsapp: z.string().trim().min(10).max(20),
      bank_name: z.string().trim().max(80),
      account_type: z.string().trim().max(40),
      account_number: z.string().trim().max(40),
      account_holder: z.string().trim().max(120),
      llave: z.string().trim().max(80),
      pickup_note: z.string().trim().max(300),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    await sql`
      update store_settings set
        owner_name = ${data.owner_name},
        city = ${data.city},
        email = ${data.email},
        whatsapp = ${data.whatsapp},
        bank_name = ${data.bank_name},
        account_type = ${data.account_type},
        account_number = ${data.account_number},
        account_holder = ${data.account_holder},
        llave = ${data.llave},
        pickup_note = ${data.pickup_note}
      where id = 1`;
    return { ok: true };
  });
