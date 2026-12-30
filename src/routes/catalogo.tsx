import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/product-card";
import { Shell } from "@/components/shell";
import { useCart } from "@/lib/cart";
import { catalogReference } from "@/lib/reference";
import { browseCatalog, type Product } from "@/lib/store.functions";

type CatalogSearch = {
  q?: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  anio?: string;
  oferta?: string;
  listo?: string;
  pmin?: number;
  pmax?: number;
  orden?: "relevancia" | "precio-asc" | "precio-desc" | "nombre";
  pagina?: number;
};

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function amount(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.min(50_000_000, Math.round(parsed));
}

export const Route = createFileRoute("/catalogo")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => {
    const page = Number(search.pagina);
    const orden = search.orden;
    return {
      q: text(search.q),
      categoria: text(search.categoria),
      marca: text(search.marca),
      modelo: text(search.modelo),
      anio: text(search.anio),
      oferta: text(search.oferta),
      listo: search.listo === "1" ? "1" : undefined,
      pmin: amount(search.pmin),
      pmax: amount(search.pmax),
      orden:
        orden === "precio-asc" || orden === "precio-desc" || orden === "nombre" || orden === "relevancia"
          ? orden
          : undefined,
      pagina: Number.isFinite(page) && page > 0 ? page : undefined,
    };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => browseCatalog({ data: deps }),
  component: CatalogPage,
});

function CatalogPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const add = useCart((state) => state.add);
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const title = search.oferta === "1" ? "Ofertas" : search.categoria || "Catálogo";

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
      <div className="wrap py-10">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">
          {data.total} referencias
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold uppercase sm:text-5xl">{title}</h1>
        {search.q ? <p className="mt-2 text-ink-soft">Resultados para “{search.q}”.</p> : null}

        <CatalogFilters data={data} search={search} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/catalogo" search={{ listo: "1" }} className="inline-flex h-10 items-center rounded-sm border border-line bg-paper px-3 text-sm font-semibold">
            Listos para comprar
          </Link>
          <Link to="/catalogo" search={{ categoria: "Faros", listo: "1" }} className="inline-flex h-10 items-center rounded-sm border border-line bg-paper px-3 text-sm font-semibold">
            Faros con precio
          </Link>
          <Link to="/catalogo" search={{ categoria: "Stops", listo: "1" }} className="inline-flex h-10 items-center rounded-sm border border-line bg-paper px-3 text-sm font-semibold">
            Stops con precio
          </Link>
          <Link to="/catalogo" search={{ categoria: "Exploradoras", listo: "1" }} className="inline-flex h-10 items-center rounded-sm border border-line bg-paper px-3 text-sm font-semibold">
            Exploradoras con precio
          </Link>
        </div>

        {data.items.length === 0 ? (
          <p className="mt-10 text-ink-soft">
            No encontré piezas para esa búsqueda. Prueba la marca, el año o el tipo, por ejemplo “faro Kia” o “stop izquierdo”.
          </p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.items.map((product) => (
              <ProductCard key={product.slug} product={product} onAdd={addProduct} />
            ))}
          </div>
        )}

        {pages > 1 && (
          <div className="mt-8 flex flex-wrap items-center gap-2">
            {Array.from({ length: pages }, (_, index) => index + 1)
              .filter((page) => page === 1 || page === pages || Math.abs(page - data.page) < 3)
              .map((page) => (
                <Link
                  key={page}
                  to="/catalogo"
                  search={{ ...search, pagina: page }}
                  className={`grid size-11 place-items-center rounded-sm border ${page === data.page ? "border-ember bg-ember text-white" : "border-line bg-paper"}`}
                >
                  {page}
                </Link>
              ))}
          </div>
        )}
      </div>
    </Shell>
  );
}

function CatalogFilters({
  data,
  search,
}: {
  data: { categories: { name: string; n: number }[]; brands: string[]; models: string[] };
  search: CatalogSearch;
}) {
  function fields() {
    return (
    <form className="grid gap-3 md:grid-cols-4" method="get">
      <select className="field" name="categoria" defaultValue={search.categoria ?? ""}>
        <option value="">Todas las categorías</option>
        {data.categories.map((item) => (
          <option key={item.name} value={item.name}>
            {item.name} ({item.n})
          </option>
        ))}
      </select>
      <select className="field" name="marca" defaultValue={search.marca ?? ""}>
        <option value="">Todas las marcas</option>
        {data.brands.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <select className="field" name="modelo" defaultValue={search.modelo ?? ""}>
        <option value="">Todos los modelos</option>
        {data.models.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <select className="field" name="orden" defaultValue={search.orden ?? "relevancia"}>
        <option value="relevancia">Más relevantes</option>
        <option value="precio-asc">Precio: menor a mayor</option>
        <option value="precio-desc">Precio: mayor a menor</option>
        <option value="nombre">Nombre</option>
      </select>
      <input className="field" name="pmin" type="number" min={0} placeholder="Precio mínimo" defaultValue={search.pmin ?? ""} />
      <input className="field" name="pmax" type="number" min={0} placeholder="Precio máximo" defaultValue={search.pmax ?? ""} />
      <select className="field" name="listo" defaultValue={search.listo ?? ""}>
        <option value="">Todas las existencias</option>
        <option value="1">Con precio y cupo</option>
      </select>
      <button type="submit" className="h-12 rounded-sm bg-ember font-semibold text-white">
        Filtrar
      </button>
      {search.q ? <input type="hidden" name="q" value={search.q} /> : null}
      {search.oferta ? <input type="hidden" name="oferta" value={search.oferta} /> : null}
      {search.anio ? <input type="hidden" name="anio" value={search.anio} /> : null}
    </form>
    );
  }
  return (
    <>
      <details className="mt-6 rounded-md border border-line bg-paper p-4 md:hidden">
        <summary className="cursor-pointer font-semibold">Filtros</summary>
        <div className="mt-4">{fields()}</div>
      </details>
      <div className="mt-6 hidden rounded-md border border-line bg-paper p-4 md:block">{fields()}</div>
    </>
  );
}
