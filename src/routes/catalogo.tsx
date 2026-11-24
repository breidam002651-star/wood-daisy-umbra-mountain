import { createFileRoute, Link } from "@tanstack/react-router";
import { ProductCard } from "@/components/product-card";
import { Shell } from "@/components/shell";
import { useCart } from "@/lib/cart";
import { CATEGORIES } from "@/lib/format";
import { browseCatalog, type Product } from "@/lib/store.functions";

type CatalogSearch = {
  q?: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  anio?: string;
  oferta?: string;
  pagina?: number;
};

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : undefined;
}

export const Route = createFileRoute("/catalogo")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => {
    const page = Number(search.pagina);
    return {
      q: text(search.q),
      categoria: text(search.categoria),
      marca: text(search.marca),
      modelo: text(search.modelo),
      anio: text(search.anio),
      oferta: text(search.oferta),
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
      name: product.name,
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

        <form className="mt-6 grid gap-3 rounded-md border border-line bg-paper p-4 md:grid-cols-4" method="get">
          <select className="field" name="categoria" defaultValue={search.categoria ?? ""}>
            <option value="">Todas las categorías</option>
            {CATEGORIES.map((item) => (
              <option key={item.name}>{item.name}</option>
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
          <select className="field" name="anio" defaultValue={search.anio ?? ""}>
            <option value="">Todos los años</option>
            {data.years.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          {search.q ? <input type="hidden" name="q" value={search.q} /> : null}
          <button type="submit" className="h-12 rounded-sm bg-ember font-semibold text-white md:col-span-4">
            Filtrar
          </button>
        </form>

        {data.items.length === 0 ? (
          <p className="mt-10 text-ink-soft">
            No hay piezas con ese filtro. Prueba otra marca o escríbenos por WhatsApp.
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
