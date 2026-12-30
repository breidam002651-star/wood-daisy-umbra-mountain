import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { UserButton } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { CATEGORIES, cop, ORDER_STATUSES, paymentLabel, waLink } from "@/lib/format";
import { catalogReference } from "@/lib/reference";
import {
  adminDiscounts,
  adminOrders,
  adminOverview,
  adminProducts,
  adminSession,
  adminSettings,
  claimAdmin,
  deleteProduct,
  quickUpdate,
  recalculatePrices,
  replenishStock,
  saveDiscount,
  saveProduct,
  saveSettings,
  setOrderStatus,
  type AdminProduct,
  type OrderRow,
  type Settings,
} from "@/lib/store.functions";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

type Draft = {
  id?: number;
  code: string;
  alt_code: string;
  name: string;
  category: string;
  brand: string;
  model: string;
  years: string;
  description: string;
  image_url: string;
  price: number;
  compare_at: number | null;
  stock: number;
  stock_real: number;
  price_locked: boolean;
  cost_net: number;
  source: string;
  track_stock: boolean;
  active: boolean;
  featured: boolean;
  offer: boolean;
};

const emptyDraft: Draft = {
  code: "",
  alt_code: "",
  name: "",
  category: "Faros",
  brand: "",
  model: "",
  years: "",
  description: "",
  image_url: "",
  price: 0,
  compare_at: null,
  stock: 0,
  stock_real: 0,
  price_locked: false,
  cost_net: 0,
  source: "catalogo",
  track_stock: false,
  active: true,
  featured: false,
  offer: false,
};

function toDraft(product: AdminProduct): Draft {
  return {
    id: product.id,
    code: product.code,
    alt_code: product.alt_code ?? "",
    name: product.name,
    category: product.category,
    brand: product.brand ?? "",
    model: product.model ?? "",
    years: product.years ?? "",
    description: product.description ?? "",
    image_url: product.image_url ?? "",
    price: product.price,
    compare_at: product.compare_at,
    stock: product.stock,
    stock_real: product.stock_real,
    price_locked: product.price_locked,
    cost_net: product.cost_net,
    source: product.source,
    track_stock: product.track_stock,
    active: product.active,
    featured: product.featured,
    offer: product.offer,
  };
}

function AdminPage() {
  const { user, isPending } = useCurrentUserState();
  const [status, setStatus] = useState<{ admin: boolean; email: string } | null>(null);
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) {
      setStatus(null);
      return;
    }
    let cancel = false;
    adminSession()
      .then((next) => {
        if (!cancel) setStatus(next);
      })
      .catch(() => {
        if (!cancel) setStatus({ admin: false, email: user.primaryEmail ?? "" });
      });
    return () => {
      cancel = true;
    };
  }, [user]);

  if (isPending || (user && !status)) {
    return <AdminFrame><p className="text-ink-soft">Cargando acceso…</p></AdminFrame>;
  }
  if (!user) {
    return (
      <AdminFrame>
        <h1 className="font-display text-4xl font-bold uppercase">Panel de la tienda</h1>
        <p className="mt-2 max-w-lg text-ink-soft">
          Entra con el correo de DAMCAR para cambiar precios, stock, referencias y pedidos.
        </p>
        <Link to="/login" className="mt-6 inline-flex h-12 items-center rounded-sm bg-ember px-5 font-semibold text-white">
          Entrar
        </Link>
      </AdminFrame>
    );
  }
  if (!status?.admin) {
    return (
      <AdminFrame>
        <h1 className="font-display text-4xl font-bold uppercase">Activar administrador</h1>
        <p className="mt-2 max-w-lg text-ink-soft">
          Sesión de {status?.email || user.primaryEmail}. Si este es tu primer ingreso desde aquí, escribe la clave de activación.
          Con breidam002651@gmail.com el acceso queda habilitado sin clave.
        </p>
        <form
          className="mt-4 flex max-w-md flex-col gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setMessage("");
            try {
              await claimAdmin({ data: { key } });
              setStatus({ admin: true, email: status?.email || "" });
            } catch (reason) {
              setMessage(reason instanceof Error ? reason.message : "No se pudo activar");
            }
          }}
        >
          <input className="field" value={key} onChange={(event) => setKey(event.target.value)} placeholder="Clave de activación" />
          {message ? <p className="text-sm font-semibold text-ember">{message}</p> : null}
          <button type="submit" className="h-12 rounded-sm bg-ember font-semibold text-white">Activar</button>
        </form>
      </AdminFrame>
    );
  }
  return (
    <AdminFrame>
      <Panel />
    </AdminFrame>
  );
}

function AdminFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-line bg-bark text-foam">
        <div className="wrap flex items-center justify-between gap-4 py-4">
          <Link to="/"><Logo light compact /></Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/" className="hover:text-white">Ver tienda</Link>
            <UserButton />
          </div>
        </div>
      </header>
      <div className="wrap py-8">{children}</div>
    </div>
  );
}

function Panel() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [filtro, setFiltro] = useState<"todos" | "inventario" | "catalogo" | "bajos" | "sin-precio" | "con-precio">("inventario");
  const [tab, setTab] = useState<"resumen" | "inventario" | "pedidos" | "precios" | "datos">("resumen");
  const [orderStatus, setOrderStatus] = useState("todos");
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof adminOverview>> | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [notice, setNotice] = useState("");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [discounts, setDiscounts] = useState<{ id: number; min_amount: number; percent: number }[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [minAmount, setMinAmount] = useState(1000000);
  const [percent, setPercent] = useState(3);

  async function loadProducts(nextPage = page, query = q, nextFiltro = filtro) {
    const result = await adminProducts({ data: { q: query, pagina: nextPage, filtro: nextFiltro } });
    setItems(result.items);
    setTotal(result.total);
    setPage(result.page);
    setPageSize(result.pageSize);
  }

  async function loadOverview() {
    setOverview(await adminOverview());
  }

  useEffect(() => {
    void loadProducts(1, "", "inventario");
    void loadOverview();
    void adminOrders().then(setOrders);
    void adminDiscounts().then(setDiscounts);
    void adminSettings().then(setSettings);
  }, []);

  async function onSaveProduct(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    await saveProduct({ data: draft });
    setDraft(emptyDraft);
    setNotice("Referencia guardada.");
    await loadProducts(1, q);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 350_000) {
      setNotice("La foto debe pesar menos de 350 KB.");
      return;
    }
    const image = await file.arrayBuffer().then((buffer) => {
      const bytes = new Uint8Array(buffer);
      let binary = "";
      bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
      });
      return `data:${file.type};base64,${btoa(binary)}`;
    });
    setDraft((current) => ({ ...current, image_url: image }));
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl font-bold uppercase">Administrar DAMCAR</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          El catálogo de fotos sigue para cotizar. El inventario con precio sale de tu lista: el cliente ve un cupo de 1 a 5 unidades, nunca la cantidad de bodega. El precio público es el costo con IVA más el margen que definas aquí.
        </p>
        {notice ? <p className="mt-3 font-semibold text-ember">{notice}</p> : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {(
            [
              ["resumen", "Resumen"],
              ["inventario", "Inventario"],
              ["pedidos", "Pedidos"],
              ["precios", "Precios"],
              ["datos", "Datos de pago"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`h-11 shrink-0 rounded-sm px-4 text-left text-sm font-semibold lg:w-full ${tab === id ? "bg-ember text-white" : "border border-line bg-paper"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 space-y-8">

      {tab === "resumen" && overview ? (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Pedidos nuevos" value={String(overview.nuevos)} />
          <Kpi label="Ventas registradas" value={cop(overview.ventas, "$0")} />
          <Kpi label="Con precio" value={String(overview.con_precio)} />
          <Kpi label="Cupo bajo o agotado" value={`${overview.bajos} / ${overview.agotados}`} />
          <div className="rounded-md border border-line bg-paper p-4 sm:col-span-2 lg:col-span-4">
            <h2 className="font-display text-2xl font-bold uppercase">Cupo bajo</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {overview.inventario} referencias cargadas desde la lista. La bodega solo se ve en este panel.
            </p>
            <ul className="mt-3 divide-y divide-line">
              {overview.low.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="flex w-full flex-wrap items-center justify-between gap-2 py-2 text-left text-sm hover:text-ember"
                    onClick={() => {
                      setTab("inventario");
                      setQ(item.code);
                      setFiltro("todos");
                      void loadProducts(1, item.code, "todos");
                    }}
                  >
                    <span><span className="font-semibold text-ember">{item.code}</span> {item.name}</span>
                    <span className="tabular-nums">Vitrina {item.stock} · Bodega {item.stock_real}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {tab === "inventario" ? (
      <>
      <section className="rounded-md border border-line bg-paper p-4">
        <h2 className="font-display text-2xl font-bold uppercase">{draft.id ? `Editar ${draft.code}` : "Nueva referencia"}</h2>
        <form onSubmit={onSaveProduct} className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm font-semibold">Código<input className="field mt-1" required value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} /></label>
          <label className="text-sm font-semibold">Código alterno<input className="field mt-1" value={draft.alt_code} onChange={(event) => setDraft({ ...draft, alt_code: event.target.value })} /></label>
          <label className="text-sm font-semibold md:col-span-2">Nombre<input className="field mt-1" required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label className="text-sm font-semibold">Categoría<select className="field mt-1" value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
            {CATEGORIES.map((item) => <option key={item.name}>{item.name}</option>)}
          </select></label>
          <label className="text-sm font-semibold">Marca<input className="field mt-1" value={draft.brand} onChange={(event) => setDraft({ ...draft, brand: event.target.value })} /></label>
          <label className="text-sm font-semibold">Modelo<input className="field mt-1" value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} /></label>
          <label className="text-sm font-semibold">Años<input className="field mt-1" value={draft.years} onChange={(event) => setDraft({ ...draft, years: event.target.value })} /></label>
          <label className="text-sm font-semibold">Precio de venta<input className="field mt-1" type="number" min={0} value={draft.price} onChange={(event) => setDraft({ ...draft, price: Number(event.target.value) })} /></label>
          <label className="text-sm font-semibold">Cupo en la página<input className="field mt-1" type="number" min={0} value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: Number(event.target.value) })} /></label>
          <label className="text-sm font-semibold">Existencia en bodega<input className="field mt-1" type="number" min={0} value={draft.stock_real} onChange={(event) => setDraft({ ...draft, stock_real: Number(event.target.value) })} /></label>
          {draft.cost_net > 0 ? <p className="text-sm text-ink-soft">Costo sin IVA {cop(draft.cost_net, "$0")}. No se publica.</p> : <span />}
          <textarea className="area md:col-span-2" placeholder="Descripción" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          <input className="field md:col-span-2" placeholder="URL de imagen o déjala vacía" value={draft.image_url.startsWith("data:") ? "(foto cargada)" : draft.image_url} onChange={(event) => setDraft({ ...draft, image_url: event.target.value === "(foto cargada)" ? draft.image_url : event.target.value })} />
          <input type="file" accept="image/*" onChange={(event) => void onFile(event.target.files?.[0])} />
          <div className="flex flex-wrap gap-4 text-sm md:col-span-2">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={draft.track_stock} onChange={(event) => setDraft({ ...draft, track_stock: event.target.checked })} /> Controlar inventario</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={draft.active} onChange={(event) => setDraft({ ...draft, active: event.target.checked })} /> Visible</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={draft.featured} onChange={(event) => setDraft({ ...draft, featured: event.target.checked })} /> Destacado</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={draft.offer} onChange={(event) => setDraft({ ...draft, offer: event.target.checked })} /> Oferta</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={draft.price_locked} onChange={(event) => setDraft({ ...draft, price_locked: event.target.checked })} /> Precio fijo</label>
          </div>
          <div className="flex gap-3 md:col-span-2">
            <button type="submit" className="h-12 rounded-sm bg-ember px-5 font-semibold text-white">Guardar referencia</button>
            {draft.id ? <button type="button" className="h-12 rounded-sm border border-line px-5" onClick={() => setDraft(emptyDraft)}>Cancelar</button> : null}
          </div>
        </form>
      </section>

      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-bold uppercase">Referencias</h2>
          <p className="text-sm text-ink-soft">
            {total === 0 ? "0 de 0" : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} de ${total}`}
          </p>
          <form
            className="ml-auto flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void loadProducts(1, q);
            }}
          >
            <select className="field w-44" value={filtro} onChange={(event) => {
              const next = event.target.value as typeof filtro;
              setFiltro(next);
              void loadProducts(1, q, next);
            }}>
              <option value="inventario">Inventario con costo</option>
              <option value="con-precio">Con precio</option>
              <option value="sin-precio">Sin precio</option>
              <option value="bajos">Cupo bajo</option>
              <option value="catalogo">Catálogo de fotos</option>
              <option value="todos">Todas</option>
            </select>
            <input className="field w-56" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Código, marca o modelo" />
            <button className="h-12 rounded-sm bg-bark px-4 font-semibold text-white" type="submit">Buscar</button>
          </form>
        </div>
        <div className="mt-4 space-y-3">
          {items.map((product) => (
            <article key={product.id} className="grid gap-3 rounded-md border border-line bg-paper p-3 md:grid-cols-[72px_1fr_auto]">
              <div className="grid size-[72px] place-items-center bg-sand text-xs font-semibold text-ink-soft">
                {product.image_url ? <img src={product.image_url} alt="" className="size-full object-contain" /> : product.category.slice(0, 4)}
              </div>
              <div>
                <p className="font-display font-bold text-ember">{product.code}</p>
                <p className="font-mono text-xs font-semibold tracking-wide">{catalogReference(product).dotted}</p>
                <p className="font-semibold">{product.name}</p>
                <p className="text-sm text-ink-soft">
                  {[product.brand, product.model, product.years].filter(Boolean).join(" · ")} · {product.active ? "Visible" : "Oculta"}
                  {product.cost_net > 0 ? ` · Costo ${cop(product.cost_net, "$0")}` : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <label className="text-xs font-semibold">Venta
                    <input className="field mt-1 w-32" type="number" defaultValue={product.price} aria-label="Precio de venta" onBlur={(event) => {
                      const next = Number(event.target.value);
                      if (next === product.price) return;
                      if (!confirm(`¿Cambiar el precio de ${product.code} a ${cop(next, "$0")}?`)) {
                        event.target.value = String(product.price);
                        return;
                      }
                      void quickUpdate({ data: { id: product.id, price: next } }).then(() => setNotice(`Precio de ${product.code} actualizado`));
                    }} />
                  </label>
                  <label className="text-xs font-semibold">Vitrina
                    <input className="field mt-1 w-28" type="number" defaultValue={product.stock} aria-label="Cupo en la página" onBlur={(event) => void quickUpdate({ data: { id: product.id, stock: Number(event.target.value) } }).then(() => loadProducts())} />
                  </label>
                  <label className="text-xs font-semibold">Bodega
                    <input className="field mt-1 w-28" type="number" defaultValue={product.stock_real} aria-label="Bodega" onBlur={(event) => void quickUpdate({ data: { id: product.id, stock_real: Number(event.target.value) } }).then(() => setNotice(`Bodega de ${product.code} actualizada`))} />
                  </label>
                </div>
              </div>
              <div className="flex gap-2 md:flex-col">
                <button type="button" className="h-11 rounded-sm border border-line px-3 text-sm font-semibold" onClick={() => { setDraft(toDraft(product)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
                <button
                  type="button"
                  className="h-11 rounded-sm border border-line px-3 text-sm font-semibold"
                  onClick={() => void quickUpdate({ data: { id: product.id, active: !product.active } }).then(() => loadProducts())}
                >
                  {product.active ? "Ocultar" : "Mostrar"}
                </button>
                <button
                  type="button"
                  className="h-11 px-3 text-left text-sm font-semibold text-ink-soft"
                  onClick={() => {
                    if (!confirm(`¿Eliminar ${product.code}?`)) return;
                    void deleteProduct({ data: { id: product.id } }).then(() => loadProducts());
                  }}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <button type="button" className="h-11 rounded-sm border border-line px-4" disabled={page <= 1} onClick={() => void loadProducts(page - 1)}>Anterior</button>
          <button type="button" className="h-11 rounded-sm border border-line px-4" disabled={page * pageSize >= total} onClick={() => void loadProducts(page + 1)}>Siguiente</button>
        </div>
      </section>
      </>
      ) : null}

      {tab === "precios" ? (
      <section className="rounded-md border border-line bg-paper p-4">
        <h2 className="font-display text-2xl font-bold uppercase">Margen y descuentos</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Precio público = costo con IVA + este margen, redondeado a la centena. Solo cambia las referencias que no marcaste como precio fijo. Altas existencias se publican en 3 o 5. Cerca de 10, en 1 o 2. Cinco o menos, en 1.
        </p>
        {settings ? (
          <div className="mt-4 flex flex-wrap items-end gap-2">
            <label className="text-sm font-semibold">
              Margen %
              <input className="field mt-1 w-28" type="number" min={0} max={200} value={settings.margin_percent} onChange={(event) => setSettings({ ...settings, margin_percent: Number(event.target.value) })} />
            </label>
            <button type="button" className="h-12 rounded-sm border border-line px-4 font-semibold" onClick={() => void saveSettings({ data: settings }).then(() => setNotice("Margen guardado. Recalcula para aplicarlo."))}>Guardar margen</button>
            <button type="button" className="h-12 rounded-sm bg-ember px-4 font-semibold text-white" onClick={() => void saveSettings({ data: settings }).then(() => recalculatePrices()).then((result) => setNotice(`Precios recalculados: ${result.changed} con margen ${result.margin}%.`))}>Recalcular precios</button>
            <button type="button" className="h-12 rounded-sm bg-bark px-4 font-semibold text-white" onClick={() => void replenishStock().then((result) => setNotice(`Cupo de vitrina actualizado en ${result.changed} referencias.`))}>Reponer cupo desde bodega</button>
          </div>
        ) : null}
        <ul className="mt-4 space-y-2 text-sm">
          {discounts.map((rule) => (
            <li key={rule.id} className="flex items-center justify-between gap-3">
              <span>{rule.percent}% desde {cop(rule.min_amount, "$0")}</span>
              <button type="button" className="font-semibold text-ink-soft" onClick={() => void saveDiscount({ data: { id: rule.id, min_amount: rule.min_amount, percent: rule.percent, remove: true } }).then(() => adminDiscounts().then(setDiscounts))}>Quitar</button>
            </li>
          ))}
        </ul>
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void saveDiscount({ data: { min_amount: minAmount, percent } }).then(() => adminDiscounts().then(setDiscounts));
          }}
        >
          <label className="text-sm font-semibold">Desde
            <input className="field mt-1 w-40" type="number" value={minAmount} onChange={(event) => setMinAmount(Number(event.target.value))} />
          </label>
          <label className="text-sm font-semibold">Porcentaje
            <input className="field mt-1 w-28" type="number" value={percent} onChange={(event) => setPercent(Number(event.target.value))} />
          </label>
          <p className="max-w-sm text-sm text-ink-soft">Se descuenta {percent}% cuando el pedido llega a {cop(minAmount, "$0")}.</p>
          <button className="h-12 rounded-sm bg-ember px-4 font-semibold text-white" type="submit">Agregar descuento</button>
        </form>
      </section>
      ) : null}

      {tab === "pedidos" ? (
      <section>
        <h2 className="font-display text-2xl font-bold uppercase">Pedidos</h2>
        <label className="mt-4 block max-w-xs text-sm font-semibold">Estado
          <select className="field mt-1" value={orderStatus} onChange={(event) => setOrderStatus(event.target.value)}>
            <option value="todos">Todos</option>
            {ORDER_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <div className="mt-4 space-y-3">
          {orders.filter((order) => orderStatus === "todos" || order.status === orderStatus).length === 0 ? <p className="text-ink-soft">Todavía no hay pedidos con ese estado.</p> : null}
          {orders.filter((order) => orderStatus === "todos" || order.status === orderStatus).map((order) => (
            <article key={order.id} className="rounded-md border border-line bg-paper p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">Pedido {order.id} · {order.customer_name}</p>
                  <p className="text-sm text-ink-soft">{new Date(order.created_at).toLocaleString("es-CO")} · {order.phone} · {order.city} · {paymentLabel(order.payment_method)}</p>
                  <p className="mt-1 text-sm">{order.items.map((item) => `${item.qty} x ${item.name || item.code}`).join(" · ")}</p>
                  <p className="mt-1 tabular-nums">{cop(order.total, "$0")} · {order.shipping_note}</p>
                  <a className="mt-2 inline-flex text-sm font-semibold text-ember" href={waLink(order.phone, `Hola ${order.customer_name}, te escribo de DAMCAR por el pedido ${order.id}.`)} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>
                </div>
                <select
                  className="field w-40"
                  value={order.status}
                  onChange={(event) => {
                    const status = event.target.value;
                    void setOrderStatus({ data: { id: order.id, status } })
                      .then(() => setOrders((current) => current.map((row) => (row.id === order.id ? { ...row, status } : row))))
                      .catch((reason) => setNotice(reason instanceof Error ? reason.message : "No se pudo cambiar el estado"));
                  }}
                >
                  {ORDER_STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
            </article>
          ))}
        </div>
      </section>
      ) : null}

      {tab === "datos" && settings ? (
        <section className="rounded-md border border-line bg-paper p-4">
          <h2 className="font-display text-2xl font-bold uppercase">Datos de pago y contacto</h2>
          <p className="mt-2 text-sm text-ink-soft">La cuenta solo se muestra en el checkout, cuando la persona ya va a pagar. El costo y la bodega no salen al catálogo.</p>
          <form
            className="mt-4 grid gap-3 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!settings) return;
              void saveSettings({ data: settings }).then(() => setNotice("Datos de la tienda actualizados."));
            }}
          >
            <input className="field" value={settings.owner_name} onChange={(event) => setSettings({ ...settings, owner_name: event.target.value })} aria-label="Nombre" />
            <input className="field" value={settings.city} onChange={(event) => setSettings({ ...settings, city: event.target.value })} aria-label="Ciudad" />
            <input className="field" value={settings.email} onChange={(event) => setSettings({ ...settings, email: event.target.value })} aria-label="Correo" />
            <input className="field" value={settings.whatsapp} onChange={(event) => setSettings({ ...settings, whatsapp: event.target.value })} aria-label="WhatsApp" />
            <input className="field" placeholder="Banco" value={settings.bank_name} onChange={(event) => setSettings({ ...settings, bank_name: event.target.value })} />
            <input className="field" placeholder="Tipo de cuenta" value={settings.account_type} onChange={(event) => setSettings({ ...settings, account_type: event.target.value })} />
            <input className="field" placeholder="Número de cuenta" value={settings.account_number} onChange={(event) => setSettings({ ...settings, account_number: event.target.value })} />
            <input className="field" placeholder="Titular" value={settings.account_holder} onChange={(event) => setSettings({ ...settings, account_holder: event.target.value })} />
            <input className="field md:col-span-2" placeholder="Llave" value={settings.llave} onChange={(event) => setSettings({ ...settings, llave: event.target.value })} />
            <textarea className="area md:col-span-2" value={settings.pickup_note} onChange={(event) => setSettings({ ...settings, pickup_note: event.target.value })} />
            <button className="h-12 rounded-sm bg-ember px-5 font-semibold text-white" type="submit">Guardar datos</button>
          </form>
        </section>
      ) : null}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-md border border-line bg-paper p-4">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums">{value}</p>
    </article>
  );
}
