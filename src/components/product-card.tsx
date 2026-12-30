import { Link } from "@tanstack/react-router";
import { cop, waLink } from "@/lib/format";
import { availabilityLabel } from "@/lib/stock";
import { catalogReference } from "@/lib/reference";
import type { Product } from "@/lib/store.functions";

const PHONE = "573219485863";

export function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (product: Product) => void;
}) {
  const soldOut = product.price > 0 && product.track_stock && product.stock <= 0;
  const label = availabilityLabel(product);
  const fit = catalogReference(product);
  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-line bg-paper transition-colors duration-200 hover:border-ember">
      <Link to="/producto/$slug" params={{ slug: product.slug }} className="relative block bg-sand">
        {product.offer ? (
          <span className="absolute left-3 top-3 rounded-full bg-price px-2 py-1 text-xs font-semibold text-white">Oferta</span>
        ) : null}
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/3] w-full object-contain p-3 transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <Mark category={product.category} code={product.code} />
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-sm font-bold tracking-wide text-ember">{product.code}</p>
          <p className={`text-xs font-semibold ${soldOut ? "text-ink-soft" : "text-bark"}`}>{label}</p>
        </div>
        <p className="mt-1 font-mono text-xs font-semibold tracking-wide text-bark">{fit.dotted}</p>
        <h3 className="mt-1 font-display text-lg font-semibold leading-tight uppercase">
          <Link to="/producto/$slug" params={{ slug: product.slug }}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 min-h-5 text-sm text-ink-soft">{fit.plain}</p>
        <p className="mt-3 font-display text-2xl font-semibold tabular-nums text-price">{cop(product.price)}</p>
        {product.offer && product.compare_at && product.compare_at > product.price ? (
          <p className="text-sm text-ink-soft line-through tabular-nums">{cop(product.compare_at, "")}</p>
        ) : null}
        <div className="mt-auto grid gap-2 pt-4">
          <button
            type="button"
            disabled={soldOut || product.price <= 0}
            onClick={() => onAdd(product)}
            className="w-full rounded-sm bg-ember px-4 py-3 text-center text-base font-semibold text-white transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {soldOut ? "Agotado" : product.price > 0 ? "Agregar" : "Pedir cotización"}
          </button>
          <a
            href={waLink(PHONE, `Hola DAMCAR, consulto ${fit.dotted} (${product.code}). ${fit.plain}.`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-sm border border-line text-sm font-semibold text-bark"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}

function Mark({ category, code }: { category: string; code: string }) {
  return (
    <div className="grid aspect-[4/3] place-items-center bg-sand px-3 text-center">
      <div>
        <p className="font-display text-3xl font-bold uppercase text-bark">{category.slice(0, 4)}</p>
        <p className="mt-1 text-xs text-ink-soft">{code}</p>
      </div>
    </div>
  );
}