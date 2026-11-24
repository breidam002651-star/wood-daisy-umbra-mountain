import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Shell } from "@/components/shell";
import { useCart } from "@/lib/cart";
import { cop, paymentLabel, PAYMENTS, waLink } from "@/lib/format";
import { getSettings, placeOrder } from "@/lib/store.functions";

export const Route = createFileRoute("/checkout")({
  loader: () => getSettings(),
  component: CheckoutPage,
});

function CheckoutPage() {
  const settings = Route.useLoaderData();
  const lines = useCart((state) => state.lines);
  const clear = useCart((state) => state.clear);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<Awaited<ReturnType<typeof placeOrder>> | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await placeOrder({
        data: {
          customer_name: String(form.get("customer_name") || ""),
          phone: String(form.get("phone") || ""),
          city: String(form.get("city") || ""),
          address: String(form.get("address") || ""),
          email: String(form.get("email") || ""),
          payment_method: String(form.get("payment_method") || "transferencia") as (typeof PAYMENTS)[number]["id"],
          notes: String(form.get("notes") || ""),
          lines: lines.map((line) => ({ slug: line.slug, qty: line.qty })),
        },
      });
      setDone(result);
      clear();
      const text = orderText(result);
      window.open(waLink(result.settings.whatsapp || settings.whatsapp, text), "_blank", "noopener,noreferrer");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo registrar el pedido.");
    } finally {
      setPending(false);
    }
  }

  if (lines.length === 0 && !done) {
    return (
      <Shell>
        <div className="wrap py-16">
          <h1 className="font-display text-4xl font-bold uppercase">Pedido</h1>
          <p className="mt-3 text-ink-soft">Primero agrega piezas al carrito.</p>
          <Link to="/catalogo" className="mt-4 inline-flex h-12 items-center rounded-sm bg-ember px-5 font-semibold text-white">
            Ver catálogo
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="wrap max-w-3xl py-10">
        <h1 className="font-display text-4xl font-bold uppercase">Confirmar pedido</h1>
        <p className="mt-2 text-ink-soft">
          El pedido queda registrado y se abre WhatsApp para cerrar precio, flete y pago. No se cobra tarjeta en esta página.
        </p>
        {done ? (
          <div className="mt-8 rounded-md border border-line bg-paper p-6">
            <p className="font-display text-2xl font-bold uppercase">Pedido {done.id} recibido</p>
            <p className="mt-2">Total {cop(done.total, "$0")} · {done.shipping.label}</p>
            <PaymentHelp settings={done.settings} method={""} />
            <a
              className="mt-5 inline-flex h-12 items-center rounded-sm bg-ember px-5 font-semibold text-white"
              href={waLink(done.settings.whatsapp, orderText(done))}
              target="_blank"
              rel="noreferrer"
            >
              Reabrir WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 grid gap-3">
            <input className="field" name="customer_name" required placeholder="Nombre completo" autoComplete="name" />
            <input className="field" name="phone" required placeholder="WhatsApp o celular" autoComplete="tel" />
            <input className="field" name="city" required placeholder="Ciudad" autoComplete="address-level2" />
            <input className="field" name="address" placeholder="Dirección de envío" autoComplete="street-address" />
            <input className="field" name="email" type="email" placeholder="Correo (opcional)" autoComplete="email" />
            <label className="text-sm font-semibold">
              Medio de pago
              <select className="field mt-1" name="payment_method" defaultValue="transferencia">
                {PAYMENTS.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </label>
            <textarea className="area" name="notes" placeholder="Marca, modelo, año o nota del vehículo" />
            <PaymentHelp settings={settings} method="" />
            {error ? <p className="text-sm font-semibold text-ember">{error}</p> : null}
            <button type="submit" disabled={pending} className="h-12 rounded-sm bg-ember font-semibold text-white disabled:opacity-60">
              {pending ? "Enviando…" : "Enviar pedido por WhatsApp"}
            </button>
            <p className="text-xs text-ink-soft">
              Al enviar aceptas los términos, la política de datos y que te contactemos para confirmar el pedido.
            </p>
          </form>
        )}
      </div>
    </Shell>
  );
}

function PaymentHelp({
  settings,
  method,
}: {
  settings: { bank_name: string; account_type: string; account_number: string; account_holder: string; llave: string; pickup_note: string };
  method: string;
}) {
  const hasBank = settings.bank_name || settings.account_number || settings.llave;
  return (
    <div className="mt-4 rounded-sm bg-cream-2 p-4 text-sm text-ink-soft">
      <p className="font-semibold text-ink">Cómo pagar{method ? `: ${paymentLabel(method)}` : ""}</p>
      {hasBank ? (
        <p className="mt-1">
          {settings.bank_name} {settings.account_type} {settings.account_number}. Titular: {settings.account_holder}.
          {settings.llave ? ` Llave: ${settings.llave}.` : ""}
        </p>
      ) : (
        <p className="mt-1">Te enviamos los datos de transferencia, llave o QR por WhatsApp al confirmar el pedido.</p>
      )}
      <p className="mt-1">{settings.pickup_note}</p>
    </div>
  );
}

function orderText(order: {
  id: number;
  lines: { qty: number; code: string; name: string; price: number }[];
  total: number;
  percent: number;
  shipping: { label: string };
  settings: { city: string };
}) {
  const items = order.lines.map((line) => `${line.qty} x ${line.code} ${line.name} (${cop(line.price)})`).join("\n");
  return `Hola DAMCAR, quiero confirmar el pedido ${order.id}:\n${items}\nTotal: ${cop(order.total, "por cotizar")}\nDescuento: ${order.percent}%\n${order.shipping.label}`;
}
