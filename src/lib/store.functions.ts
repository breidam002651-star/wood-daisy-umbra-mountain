import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import { pickDiscount, shippingQuote } from "@/lib/format";
import { ensureSeed } from "@/lib/seed.server";
import { publishedStock } from "@/lib/stock";

const OWNER_EMAIL = "breidam002651@gmail.com";
const SETUP_KEY = process.env.ADMIN_SETUP_KEY?.trim() || "NARANJA-4816-FARO";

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
  margin_percent: number;
};

export type AdminProduct = Product & {
  cost_net: number;
  stock_real: number;
  iva_percent: number;
  price_locked: boolean;
  source: string;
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

const PUBLIC_COLUMNS = `id, slug, code, alt_code, name, category, brand, model, years, description, image_url, price, compare_at, stock, track_stock, active, featured, offer`;

function num(value: unknown) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function likeTerm(value: string) {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function publicProduct(row: Product): Product {
  return {
    id: num(row.id),
    slug: row.slug,
    code: row.code,
    alt_code: row.alt_code,
    name: row.name,
    category: row.category,
    brand: row.brand,
    model: row.model,
    years: row.years,
    description: row.description,
    image_url: row.image_url,
    price: num(row.price),
    compare_at: row.compare_at == null ? null : num(row.compare_at),
    stock: num(row.stock),
    track_stock: Boolean(row.track_stock),
    active: Boolean(row.active),
    featured: Boolean(row.featured),
    offer: Boolean(row.offer),
  };
}

function adminProduct(row: AdminProduct): AdminProduct {
  return {
    ...publicProduct(row),
    cost_net: num(row.cost_net),
    stock_real: num(row.stock_real),
    iva_percent: num(row.iva_percent) || 19,
    price_locked: Boolean(row.price_locked),
    source: row.source || "catalogo",
  };
}

const browseSchema = z.object({
  q: z.string().max(80).optional(),
  categoria: z.string().max(60).optional(),
  marca: z.string().max(60).optional(),
  modelo: z.string().max(80).optional(),
  anio: z.string().max(40).optional(),
  oferta: z.string().optional(),
  listo: z.string().optional(),
  pmin: z.number().int().min(0).max(50_000_000).optional(),
  pmax: z.number().int().min(0).max(50_000_000).optional(),
  orden: z.enum(["relevancia", "precio-asc", "precio-desc", "nombre"]).optional(),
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
    if (data.listo === "1") where.push("price > 0 and (track_stock = false or stock > 0)");
    const minPrice = data.pmin;
    const maxPrice = data.pmax;
    if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
      add("price >= $#", maxPrice);
      add("price <= $#", minPrice);
    } else {
      if (minPrice != null) add("price >= $#", minPrice);
      if (maxPrice != null) add("price <= $#", maxPrice);
    }
    const q = data.q?.trim();
    if (q) {
      params.push(likeTerm(q));
      const i = params.length;
      where.push(
        `(code ilike $${i} escape '\\' or name ilike $${i} escape '\\' or coalesce(brand,'') ilike $${i} escape '\\' or coalesce(model,'') ilike $${i} escape '\\' or coalesce(alt_code,'') ilike $${i} escape '\\' or coalesce(years,'') ilike $${i} escape '\\')`,
      );
    }
    const whereSql = where.join(" and ");
    const orderSql =
      data.orden === "precio-asc"
        ? "price asc, code"
        : data.orden === "precio-desc"
          ? "price desc, code"
          : data.orden === "nombre"
            ? "name, code"
            : "featured desc, (price > 0 and (track_stock = false or stock > 0)) desc, brand, code";
    const items = await sql.query<Product>(
      `select ${PUBLIC_COLUMNS} from products where ${whereSql}
       order by ${orderSql}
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
    const categories = await sql<{ category: string; n: number }>`
      select category, count(*)::int as n from products where active = true group by category order by category`;
    return {
      items: items.map(publicProduct),
      total: num(totalRows[0]?.n),
      page,
      pageSize,
      brands: brands.map((row) => row.brand),
      models: models.map((row) => row.model),
      years: years.map((row) => row.years),
      categories: categories.map((row) => ({ name: row.category, n: num(row.n) })),
    };
  });

export const homeData = createServerFn({ method: "GET" }).handler(async () => {
  await ensureSeed();
  const sql = await getSql();
  const featured = await sql.query<Product>(
    `select ${PUBLIC_COLUMNS} from products
     where active = true and (featured = true or category = 'Kits de transformación')
     order by featured desc, name
     limit 8`,
  );
  const ready = await sql.query<Product>(
    `select ${PUBLIC_COLUMNS} from products
     where active = true and price > 0 and (track_stock = false or stock > 0)
       and category in ('Faros', 'Stops', 'Exploradoras')
     order by category, brand, code
     limit 8`,
  );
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
    featured: featured.map(publicProduct),
    ready: ready.map(publicProduct),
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
    const rows = await sql.query<Product>(
      `select ${PUBLIC_COLUMNS} from products where slug = $1 and active = true limit 1`,
      [data.slug],
    );
    const current = rows[0];
    if (!current) return { product: null, related: [] as Product[] };
    const related = await sql.query<Product>(
      `select ${PUBLIC_COLUMNS} from products
       where active = true and slug <> $1
         and (
           (brand = $2 and model = $3)
           or (category = $4 and brand = $2)
         )
       order by (model = $3) desc, price desc
       limit 4`,
      [current.slug, current.brand, current.model, current.category],
    );
    return { product: publicProduct(current), related: related.map(publicProduct) };
  });

export const getSettings = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await getSql();
  const rows = await sql<Settings>`
    select id, owner_name, city, email, whatsapp, bank_name, account_type,
           account_number, account_holder, llave, pickup_note
    from store_settings where id = 1`;
  return rows[0];
});

export const suggestProducts = createServerFn({ method: "GET" })
  .validator(z.object({ q: z.string().trim().min(2).max(60) }))
  .handler(async ({ data }) => {
    await ensureSeed();
    const sql = await getSql();
    const rows = await sql.query<Product>(
      `select ${PUBLIC_COLUMNS} from products
       where active = true
         and (
           code ilike $1 escape '\\'
           or name ilike $1 escape '\\'
           or coalesce(brand,'') ilike $1 escape '\\'
           or coalesce(model,'') ilike $1 escape '\\'
           or coalesce(alt_code,'') ilike $1 escape '\\'
         )
       order by (price > 0) desc, code
       limit 6`,
      [likeTerm(data.q.trim())],
    );
    return rows.map(publicProduct);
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
    `select ${PUBLIC_COLUMNS} from products where slug = any($1::text[]) and active = true`,
    [slugs],
  );
  const bySlug = new Map(rows.map((row) => [row.slug, publicProduct(row)]));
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
          update products
          set stock = stock - ${line.qty},
              stock_real = greatest(stock_real - ${line.qty}, 0)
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
  q: z.string().max(80).optional(),
  pagina: z.number().int().optional(),
  filtro: z.enum(["todos", "inventario", "catalogo", "bajos", "sin-precio", "con-precio"]).optional(),
});

export const adminProducts = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator(adminListSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    await ensureSeed();
    const sql = await getSql();
    const pageSize = 25;
    const page = Math.max(1, data.pagina ?? 1);
    const q = data.q?.trim() ?? "";
    const params: unknown[] = [];
    const where: string[] = ["true"];
    if (q) {
      params.push(likeTerm(q));
      where.push(
        `(code ilike $${params.length} escape '\\' or name ilike $${params.length} escape '\\' or coalesce(brand,'') ilike $${params.length} escape '\\' or coalesce(model,'') ilike $${params.length} escape '\\' or coalesce(alt_code,'') ilike $${params.length} escape '\\')`,
      );
    }
    if (data.filtro === "inventario") where.push("source = 'inventario'");
    if (data.filtro === "catalogo") where.push("source <> 'inventario'");
    if (data.filtro === "bajos") where.push("track_stock = true and stock <= 2");
    if (data.filtro === "sin-precio") where.push("price = 0");
    if (data.filtro === "con-precio") where.push("price > 0");
    const whereSql = where.join(" and ");
    const items = await sql.query<AdminProduct>(
      `select * from products where ${whereSql} order by id desc limit ${pageSize} offset ${(page - 1) * pageSize}`,
      params,
    );
    const totalRows = await sql.query<{ n: number }>(
      `select count(*)::int as n from products where ${whereSql}`,
      params,
    );
    return { items: items.map(adminProduct), total: num(totalRows[0]?.n), page, pageSize };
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
  stock_real: z.number().int().min(0).max(1_000_000).optional(),
  price_locked: z.boolean().optional(),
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
          stock_real = case when ${data.stock_real != null} then ${data.stock_real ?? 0} else stock_real end,
          price_locked = case
            when source = 'inventario' then ${Boolean(data.price_locked)}
            else price_locked
          end,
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
    const current = await sql<OrderRow & { stock_restored: boolean }>`
      select id, status, items, stock_restored from orders where id = ${data.id}`;
    const order = current[0];
    if (!order) throw new Error("Pedido no encontrado");
    const items = Array.isArray(order.items) ? order.items : [];
    const wasCancelled = order.status === "cancelado";
    const willCancel = data.status === "cancelado";
    let restored = Boolean(order.stock_restored);
    if (!wasCancelled && willCancel && !restored) {
      for (const item of items) {
        await sql`
          update products
          set stock = stock + ${item.qty},
              stock_real = stock_real + ${item.qty}
          where slug = ${item.slug} and track_stock = true`;
      }
      restored = true;
    }
    if (wasCancelled && !willCancel && restored) {
      for (const item of items) {
        const updated = await sql`
          update products
          set stock = stock - ${item.qty},
              stock_real = greatest(stock_real - ${item.qty}, 0)
          where slug = ${item.slug} and track_stock = true and stock >= ${item.qty}
          returning id`;
        if (updated.length === 0) {
          throw new Error(`Ya no hay cupo de ${item.code} para reactivar el pedido.`);
        }
      }
      restored = false;
    }
    await sql`
      update orders set status = ${data.status}, stock_restored = ${restored}
      where id = ${data.id}`;
    return { ok: true };
  });

export const adminSettings = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const rows = await sql<Settings>`select * from store_settings where id = 1`;
    const row = rows[0];
    if (!row) return row;
    return { ...row, margin_percent: num(row.margin_percent) || 30 };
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
      margin_percent: z.number().min(0).max(200),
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
        pickup_note = ${data.pickup_note},
        margin_percent = ${data.margin_percent}
      where id = 1`;
    return { ok: true };
  });

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    await ensureSeed();
    const sql = await getSql();
    const stats = await sql<{
      activos: number;
      con_precio: number;
      bajos: number;
      agotados: number;
      inventario: number;
      pedidos: number;
      nuevos: number;
      ventas: number;
    }>`
      select
        (select count(*)::int from products where active = true) as activos,
        (select count(*)::int from products where active = true and price > 0) as con_precio,
        (select count(*)::int from products where track_stock = true and stock > 0 and stock <= 2) as bajos,
        (select count(*)::int from products where track_stock = true and stock = 0) as agotados,
        (select count(*)::int from products where source = 'inventario') as inventario,
        (select count(*)::int from orders) as pedidos,
        (select count(*)::int from orders where status = 'nuevo') as nuevos,
        (select coalesce(sum(total), 0)::int from orders where status <> 'cancelado') as ventas`;
    const low = await sql<AdminProduct>`
      select * from products
      where active = true and track_stock = true and stock <= 2
      order by stock, code
      limit 8`;
    const row = stats[0];
    return {
      activos: num(row?.activos),
      con_precio: num(row?.con_precio),
      bajos: num(row?.bajos),
      agotados: num(row?.agotados),
      inventario: num(row?.inventario),
      pedidos: num(row?.pedidos),
      nuevos: num(row?.nuevos),
      ventas: num(row?.ventas),
      low: low.map(adminProduct),
    };
  });

export const quickUpdate = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(
    z.object({
      id: z.number().int(),
      price: z.number().int().min(0).max(50_000_000).optional(),
      stock: z.number().int().min(0).max(100_000).optional(),
      stock_real: z.number().int().min(0).max(1_000_000).optional(),
      active: z.boolean().optional(),
      offer: z.boolean().optional(),
      price_locked: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const sets: string[] = [];
    const params: unknown[] = [];
    const set = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };
    if (data.price != null) {
      set("price", data.price);
      set("price_locked", true);
    } else if (data.price_locked != null) {
      set("price_locked", data.price_locked);
    }
    if (data.stock != null) {
      set("stock", data.stock);
      set("track_stock", true);
    }
    if (data.stock_real != null) set("stock_real", data.stock_real);
    if (data.active != null) set("active", data.active);
    if (data.offer != null) set("offer", data.offer);
    if (sets.length === 0) return { ok: true };
    params.push(data.id);
    const sql = await getSql();
    const updated = await sql.query(
      `update products set ${sets.join(", ")} where id = $${params.length} returning id`,
      params,
    );
    if (updated.length === 0) throw new Error("No se encontró la referencia");
    return { ok: true };
  });

export const recalculatePrices = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const settings = await sql<{ margin_percent: number }>`
      select margin_percent from store_settings where id = 1`;
    const margin = num(settings[0]?.margin_percent) || 30;
    const updated = await sql`
      update products
      set price = (
        round(
          round(cost_net * (100 + iva_percent) / 100.0)
          * (100 + ${margin}) / 100.0
          / 100.0
        ) * 100
      )::int
      where source = 'inventario' and price_locked = false and cost_net > 0
      returning id`;
    return { changed: updated.length, margin };
  });

export const replenishStock = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const sql = await getSql();
    const rows = await sql<{ id: number; code: string; stock_real: number }>`
      select id, code, stock_real from products where source = 'inventario'`;
    let changed = 0;
    const size = 80;
    for (let offset = 0; offset < rows.length; offset += size) {
      const chunk = rows.slice(offset, offset + size);
      const values: unknown[] = [];
      const tuples = chunk.map((row) => {
        const base = values.length;
        values.push(num(row.id), publishedStock(num(row.stock_real), row.code));
        return `($${base + 1}::int, $${base + 2}::int)`;
      });
      await sql.query(
        `update products as p
         set stock = v.stock, track_stock = true
         from (values ${tuples.join(",")}) as v(id, stock)
         where p.id = v.id`,
        values,
      );
      changed += chunk.length;
    }
    return { changed };
  });
