import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/shell";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";
import { quoteCart } from "@/lib/store.functions";

export const Route = createFileRoute("/carrito")({
  component: CartPage,
});

function CartPage() {
  const lines = useCart((state) => state.lines);
  const setQty = useCart((state) => state.setQty);
  const remove = useCart((state) => state.remove);
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof quoteCart>> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancel = false;
    quoteCart({ data: { lines: lines.map((line) => ({ slug: line.slug, qty: line.qty })) } })
      .then((next) => {
        if (!cancel) setQuote(next);
      })
      .catch(() => {
        if (!cancel) setError("No pudimos calcular el pedido. Intenta de nuevo.");
      });
    return () => {
      cancel = true;
    };
  }, [lines]);

  return (
    <Shell>
      <div className="wrap py-10">
        <h1 className="font-display text-4xl font-bold uppercase">Tu pedido</h1>
        {lines.length === 0 ? (
          <div className="mt-8">
            <p className="text-ink-soft">El carrito está vacío.</p>
            <Link to="/catalogo" className="mt-4 inline-flex h-12 items-center rounded-sm bg-ember px-5 font-semibold text-white">
              Ver catálogo
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
            <ul className="space-y-3">
              {lines.map((line) => (
                <li key={line.slug} className="flex gap-4 rounded-md border border-line bg-paper p-3">
                  <div className="grid size-20 shrink-0 place-items-center bg-sand">
                    {line.image ? <img src={line.image} alt="" className="size-full object-contain p-1" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-ember">{line.code}</p>
                    <p className="font-semibold">{line.name}</p>
                    <p className="tabular-nums text-ink-soft">{cop(line.price)}</p>
                    {quote && !quote.lines.some((item) => item.slug === line.slug) ? (
                      <p className="text-sm font-semibold text-ember">Sin cupo en este momento.</p>
                    ) : null}
                    {quote?.lines.some((item) => item.slug === line.slug && item.qty < line.qty) ? (
                      <p className="text-sm font-semibold text-ember">
                        Ajustamos la cantidad al cupo disponible.
                      </p>
                    ) : null}
                    <div className="mt-2 flex items-center gap-2">
                      <button type="button" className="size-10 rounded-sm border border-line" onClick={() => setQty(line.slug, line.qty - 1)} aria-label="Disminuir">−</button>
                      <span className="w-6 text-center tabular-nums">{line.qty}</span>
                      <button type="button" className="size-10 rounded-sm border border-line" onClick={() => setQty(line.slug, line.qty + 1)} aria-label="Aumentar">+</button>
                      <button type="button" className="ml-auto text-sm font-semibold text-ink-soft" onClick={() => remove(line.slug)}>
                        Quitar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <aside className="h-fit rounded-md border border-line bg-paper p-5">
              {error ? <p className="text-sm text-ember">{error}</p> : null}
              <Row label="Subtotal" value={cop(quote?.subtotal ?? 0, "$0")} />
              <Row label={`Descuento${quote?.percent ? ` (${quote.percent}%)` : ""}`} value={quote ? `−${cop(quote.discount, "$0")}` : "—"} />
              <p className="mt-3 text-lg font-semibold tabular-nums">Total {quote ? cop(quote.total, "$0") : "…"}</p>
              <p className="mt-2 text-sm font-semibold text-ink">{quote?.shipping.label}</p>
              <ul className="mt-3 space-y-1 text-sm text-ink-soft">
                <li>Más de $1.500.000: DAMCAR cubre el flete.</li>
                <li>De $600.000 a $1.000.000: el flete se comparte 50/50 y la parte del cliente entra al cobro.</li>
              </ul>
              <p className="mt-2 text-sm text-ink-soft">
                Las referencias en “Cotizar” no suman precio hasta que las actualices en administración.
              </p>
              <Link to="/checkout" className="mt-5 flex h-12 items-center justify-center rounded-sm bg-ember font-semibold text-white">
                Continuar pedido
              </Link>
            </aside>
          </div>
        )}
      </div>
    </Shell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex justify-between gap-4 text-sm">
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
}
