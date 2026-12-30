import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { Shell } from "@/components/shell";
import { useCart } from "@/lib/cart";
import { catalogReference } from "@/lib/reference";
import { CATEGORIES, cop, waLink } from "@/lib/format";
import { homeData, type Product } from "@/lib/store.functions";

export const Route = createFileRoute("/")({
  loader: () => homeData(),
  component: Home,
});

function Home() {
  const data = Route.useLoaderData();
  const add = useCart((state) => state.add);
  const navigate = useNavigate();
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState("");
  const models = useMemo(
    () =>
      data.models
        .filter((item) => !brand || item.brand === brand)
        .map((item) => item.model)
        .filter((value, index, list) => list.indexOf(value) === index),
    [brand, data.models],
  );
  const cover = Object.fromEntries(
    CATEGORIES.map((item) => {
      const hit =
        data.featured.find((product) => product.category === item.name && product.image_url) ??
        null;
      return [item.name, hit?.image_url ?? ""];
    }),
  );

  function addProduct(product: Product) {
    add({
      slug: product.slug,
      name: catalogReference(product).plain,
      code: product.code,
      image: product.image_url,
      price: product.price,
    });
  }

  return (
    <Shell>
      <section className="bg-bark text-white">
        <div className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember-bright">
              Carrocería e iluminación
            </p>
            <h1 className="mt-3 font-display text-5xl font-extrabold uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
              Transforma tu camioneta <span className="text-ember-bright">sin cambiar de carro</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-foam">
              Kits de transformación, faros, stops, bomperes, exploradoras, persianas y guardafangos.
              Dinos tu vehículo y te confirmamos la referencia exacta.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                className="inline-flex h-12 items-center rounded-sm bg-ember px-6 font-semibold text-white"
                href={waLink("573219485863", "Hola DAMCAR, quiero cotizar una referencia.")}
                target="_blank"
                rel="noreferrer"
              >
                Cotizar por WhatsApp
              </a>
              <Link
                to="/catalogo"
                search={{ categoria: "Kits de transformación" }}
                className="inline-flex h-12 items-center rounded-sm border-2 border-white px-6 font-semibold"
              >
                Ver kits
              </Link>
            </div>
          </div>
          <form
            className="rounded-lg bg-paper p-6 text-ink sm:p-7"
            onSubmit={(event) => {
              event.preventDefault();
              void navigate({
                to: "/catalogo",
                search: {
                  marca: brand || undefined,
                  modelo: model || undefined,
                  anio: year || undefined,
                  categoria: category || undefined,
                },
              });
            }}
          >
            <h2 className="font-display text-3xl font-bold uppercase">Encuentra tu repuesto</h2>
            <p className="mt-2 text-ink-soft">Selecciona tu vehículo para ver las piezas compatibles.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <select className="field" value={brand} onChange={(event) => { setBrand(event.target.value); setModel(""); }}>
                <option value="">Marca</option>
                {data.brands.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select className="field" value={model} onChange={(event) => setModel(event.target.value)}>
                <option value="">Modelo</option>
                {models.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select className="field" value={year} onChange={(event) => setYear(event.target.value)}>
                <option value="">Año</option>
                {data.years.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <select className="field" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">Categoría</option>
                {CATEGORIES.map((item) => (
                  <option key={item.name}>{item.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="mt-4 h-12 w-full rounded-sm bg-ember font-semibold text-white">
              Buscar piezas
            </button>
          </form>
        </div>
      </section>

      <section className="border-b border-line bg-paper">
        <div className="wrap grid gap-5 py-6 sm:grid-cols-2 lg:grid-cols-4">
          <Trust title="Envío nacional" text="Transportadora a todo el país. Gratis desde $1.500.000." />
          <Trust title="Garantía" text="15 días para reportar un daño de fábrica." />
          <Trust title="Compatibilidad" text="Te confirmamos referencia, modelo y año antes de despachar." />
          <Trust title="Pago" text="Transferencia, llaves, QR o pago en punto de venta." />
        </div>
      </section>

      <section className="py-16">
        <div className="wrap">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">Catálogo</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">Categorías principales</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((category) => (
              <Link
                key={category.name}
                to="/catalogo"
                search={{ categoria: category.name }}
                className="overflow-hidden rounded-md border border-line bg-paper"
              >
                <div className="grid aspect-[4/3] place-items-center bg-sand">
                  {cover[category.name] ? (
                    <img src={cover[category.name]} alt="" className="h-full w-full object-contain p-4" />
                  ) : (
                    <span className="text-sm text-ink-soft">{data.counts[category.name] ?? 0} referencias</span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-semibold">{category.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft">
                    {category.blurb}
                    {data.counts[category.name] ? ` · ${data.counts[category.name]} refs.` : ""}
                  </p>
                </div>
              </Link>
            ))}
            <div className="flex flex-col items-center justify-center rounded-md bg-bark p-6 text-center text-white">
              <h3 className="text-lg font-semibold">¿No ves tu modelo?</h3>
              <p className="mt-2 text-foam">Escríbenos y lo buscamos en el catálogo.</p>
              <a
                href={waLink("573219485863", "Hola DAMCAR, busco una referencia para mi vehículo.")}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex h-12 items-center rounded-sm bg-ember px-5 font-semibold"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-cream-2 py-16">
        <div className="wrap">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">Más vendidos</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">Kits de transformación destacados</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.featured.slice(0, 4).map((product) => (
              <ProductCard key={product.slug} product={product} onAdd={addProduct} />
            ))}
          </div>
          {data.discounts.length > 0 && (
            <p className="mt-6 text-sm text-ink-soft">
              Descuento por monto:{" "}
              {data.discounts
                .map((rule) => `${rule.percent}% desde ${cop(rule.min_amount, "$0")}`)
                .join(" · ")}
              . Se aplica solo en el carrito.
            </p>
          )}
        </div>
      </section>

      {data.ready.length > 0 ? (
        <section className="py-16">
          <div className="wrap">
            <p className="text-sm font-semibold uppercase tracking-wide text-ember">Listos para enviar</p>
            <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">Faros, stops y exploradoras con precio</h2>
            <p className="mt-3 max-w-2xl text-ink-soft">
              Precio de mostrador con IVA. El número de unidades es el cupo de compra en línea, no la bodega completa.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.ready.map((product) => (
                <ProductCard key={product.slug} product={product} onAdd={addProduct} />
              ))}
            </div>
            <Link to="/catalogo" search={{ listo: "1" }} className="mt-6 inline-flex h-12 items-center rounded-sm bg-bark px-5 font-semibold text-white">
              Ver todo lo que tiene precio
            </Link>
          </div>
        </section>
      ) : null}

      <section className="py-16">
        <div className="wrap">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">Por qué DAMCAR</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">Compra con seguridad</h2>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            <Info title="Referencia exacta" text="Cada pieza muestra su código, la marca, el modelo y el año de aplicación." />
            <Info title="Asesoría por WhatsApp" text="Envíanos una foto o el código y te confirmamos compatibilidad antes de pagar." />
            <Info title="Envíos y garantía" text="Despacho a todo el país, 15 días por daño de fábrica y 3 días hábiles si el modelo no era el pedido." />
          </div>
        </div>
      </section>

      <section className="bg-paper py-16">
        <div className="wrap max-w-3xl">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">Preguntas frecuentes</p>
          <h2 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">Resolvemos tus dudas</h2>
          <div className="mt-6 space-y-3">
            <Faq q="¿Cómo sé si la pieza es compatible con mi vehículo?">
              Busca por marca, modelo y año, o envíanos la referencia. Confirmamos versión y conectores antes de despachar. La foto es de referencia.
            </Faq>
            <Faq q="¿Hacen envíos a todo el país y cuánto tardan?">
              Sí. El despacho suele tardar de 1 a 5 días hábiles. Desde $1.500.000 el flete lo cubre DAMCAR. Entre $600.000 y $1.000.000 se comparte 50/50.
            </Faq>
            <Faq q="¿Qué garantía tienen los productos?">
              15 días desde la recepción para reportar un daño de fábrica, con fotos y el número de pedido.
            </Faq>
            <Faq q="¿Qué medios de pago aceptan?">
              Transferencia, llaves, QR de llaves, consignación al banco o pago en el punto de venta. Todavía no cobramos con tarjeta en la página.
            </Faq>
            <Faq q="¿Por qué aparecen pocas unidades?">
              El cupo que ves es lo que puedes comprar en la página. La bodega puede tener más. Si necesitas una cantidad mayor, escríbenos por WhatsApp y la confirmamos antes de pagar.
            </Faq>
            <Faq q="¿Cómo funcionan los cambios y devoluciones?">
              Si pediste un modelo distinto, tienes 3 días hábiles desde que recibes la mercancía, con la pieza sin instalar. El retracto legal de compras a distancia es de 5 días hábiles si el producto no se usó.
            </Faq>
          </div>
        </div>
      </section>

      <section className="bg-ember py-14 text-center text-white">
        <div className="wrap">
          <h2 className="font-display text-4xl font-extrabold uppercase sm:text-5xl">¿Necesitas una referencia?</h2>
          <p className="mt-3 text-lg">Escríbenos con tu marca, modelo y año.</p>
          <a
            href={waLink("573219485863", "Hola DAMCAR, esta es mi marca, modelo y año:")}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex h-12 items-center rounded-sm bg-bark-deep px-6 font-semibold"
          >
            Hablar por WhatsApp
          </a>
        </div>
      </section>
    </Shell>
  );
}

function Trust({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-ink-soft">{text}</p>
    </div>
  );
}

function Info({ title, text }: { title: string; text: string }) {
  return (
    <article className="rounded-md border border-line bg-paper p-5">
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-ink-soft">{text}</p>
    </article>
  );
}

function Faq({ q, children }: { q: string; children: string }) {
  return (
    <details className="rounded-md border border-line bg-cream px-4 py-3">
      <summary className="cursor-pointer font-semibold">{q}</summary>
      <p className="mt-2 text-ink-soft">{children}</p>
    </details>
  );
}
