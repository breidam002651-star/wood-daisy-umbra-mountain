import { Link } from "@tanstack/react-router";
import { cop } from "@/lib/format";
import type { Product } from "@/lib/store.functions";

export function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (product: Product) => void;
}) {
  const soldOut = product.track_stock && product.stock <= 0;
  return (
    <article className="flex flex-col overflow-hidden rounded-md border border-line bg-paper">
      <Link to="/producto/$slug" params={{ slug: product.slug }} className="block bg-sand">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/3] w-full object-contain p-3"
          />
        ) : (
          <div className="grid aspect-[4/3] place-items-center text-sm text-ink-soft">Sin foto</div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="font-display text-[15px] font-bold tracking-wide text-ember">{product.code}</p>
        <h3 className="mt-1 font-display text-lg font-semibold leading-tight uppercase">
          <Link to="/producto/$slug" params={{ slug: product.slug }}>
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-ink-soft">
          {[product.brand, product.model, product.years].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-3 font-display text-[1.35rem] font-semibold tabular-nums">{cop(product.price)}</p>
        {product.offer && product.compare_at && product.compare_at > product.price ? (
          <p className="text-sm text-ink-soft line-through tabular-nums">{cop(product.compare_at, "")}</p>
        ) : null}
        <button
          type="button"
          disabled={soldOut}
          onClick={() => onAdd(product)}
          className="mt-auto w-full rounded-sm bg-ember px-4 py-3 text-center text-base font-semibold text-white transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {soldOut ? "Agotado" : "Agregar al carrito"}
        </button>
      </div>
    </article>
  );
}
