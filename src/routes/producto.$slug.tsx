import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ProductCard } from "@/components/product-card";
import { Shell } from "@/components/shell";
import { useCart } from "@/lib/cart";
import { cop, waLink } from "@/lib/format";
import { availabilityLabel } from "@/lib/stock";
import { catalogReference } from "@/lib/reference";
import { getProduct, getSettings, type Product } from "@/lib/store.functions";

export const Route = createFileRoute("/producto/$slug")({
  loader: async ({ params }) => {
    const [detail, settings] = await Promise.all([
      getProduct({ data: { slug: params.slug } }),
      getSettings(),
    ]);
    return { ...detail, settings };
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.product ? `${loaderData.product.name} · DAMCAR` : "Pieza · DAMCAR" }],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { product, related, settings } = Route.useLoaderData();
  const add = useCart((state) => state.add);
  const [qty, setQty] = useState(1);
  if (!product || !settings) {
    return (
      <Shell>
        <div className="wrap py-16">
          <h1 className="font-display text-4xl font-bold uppercase">Referencia no disponible</h1>
          <Link to="/catalogo" className="mt-4 inline-block font-semibold text-ember">
            Volver al catálogo
          </Link>
        </div>
      </Shell>
    );
  }
  const soldOut = product.price > 0 && product.track_stock && product.stock <= 0;
  const maxQty = product.track_stock && product.stock > 0 ? product.stock : 10;
  const phone = settings.whatsapp;
  const fit = catalogReference(product);

  return (
    <Shell>
      <div className="wrap py-10">
        <p className="text-sm text-ink-soft">
          <Link to="/catalogo" search={{ categoria: product.category }} className="hover:text-ember">
            {product.category}
          </Link>
          {" · "}
          {product.brand}
        </p>
        <div className="mt-4 grid gap-8 lg:grid-cols-2">
          <div className="rounded-md border border-line bg-sand">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="aspect-square w-full object-contain p-6" />
            ) : (
              <div className="grid aspect-square place-items-center bg-sand text-center">
                <div>
                  <p className="font-display text-5xl font-bold uppercase text-bark">{product.category.slice(0, 4)}</p>
                  <p className="mt-2 text-ink-soft">{product.code}</p>
                </div>
              </div>
            )}
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-wide text-ember">{product.code}</p>
            <div className="mt-3 rounded-md border border-line bg-sand p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Referencia de catálogo</p>
              <p className="mt-1 font-mono text-xl font-bold tracking-wide">{fit.dotted}</p>
              <p className="mt-1 text-sm">{fit.plain}</p>
              {fit.side ? <p className="mt-2 text-sm font-semibold">Lado: {fit.side}</p> : null}
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold uppercase leading-none">{product.name}</h1>
            <p className="mt-3 text-ink-soft">
              {[product.brand, product.model, product.years].filter(Boolean).join(" · ")}
            </p>
            {product.alt_code ? <p className="mt-1 text-sm text-ink-soft">Código alterno {product.alt_code}</p> : null}
            <p className="mt-5 font-display text-4xl font-semibold tabular-nums text-price">{cop(product.price)}</p>
            <p className="mt-4 max-w-xl text-ink-soft">
              {product.description || "Confirma la aplicación por año, versión y conectores antes de comprar."}
            </p>
            <div className="mt-4 grid gap-2 rounded-md border border-line bg-sand p-4 text-sm sm:grid-cols-2">
              <p><span className="font-semibold">Garantía.</span> 15 días para reportar un daño de fábrica.</p>
              <p><span className="font-semibold">Cambio de modelo.</span> 3 días hábiles después de recibir la mercancía, si el error fue al solicitarla.</p>
            </div>
            <p className="mt-3 text-sm font-semibold text-bark">{availabilityLabel(product)}</p>
            <p className="mt-1 text-sm text-ink-soft">
              {product.price > 0
                ? "El cupo en línea es limitado. Si necesitas más unidades, confírmalas por WhatsApp."
                : "Esta referencia se cotiza. Escríbenos y te confirmamos precio y disponibilidad."}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex h-12 items-center rounded-sm border border-line-strong bg-paper">
                <button type="button" className="size-12" onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Menos">
                  −
                </button>
                <span className="w-8 text-center tabular-nums">{qty}</span>
                <button type="button" className="size-12" onClick={() => setQty((value) => Math.min(maxQty, value + 1))} aria-label="Más">
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={soldOut || product.price <= 0}
                onClick={() =>
                  add(
                    {
                      slug: product.slug,
                      name: fit.plain,
                      code: product.code,
                      image: product.image_url,
                      price: product.price,
                    },
                    qty,
                  )
                }
                className="h-12 rounded-sm bg-ember px-6 font-semibold text-white disabled:opacity-50"
              >
                {soldOut ? "Agotado" : product.price > 0 ? "Agregar al carrito" : "Sin precio publicado"}
              </button>
              <a
                href={waLink(phone, `Hola DAMCAR, consulto stock de ${fit.dotted} (${product.code}). ${fit.plain}.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-12 items-center rounded-sm border border-bark px-5 font-semibold"
              >
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </div>
        {related.length > 0 && (
          <div className="mt-14">
            <h2 className="font-display text-3xl font-bold uppercase">También para este modelo</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.slug} product={item} onAdd={(next: Product) =>
                  add({
                    slug: next.slug,
                    name: catalogReference(next).plain,
                    code: next.code,
                    image: next.image_url,
                    price: next.price,
                  })
                } />
              ))}
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
