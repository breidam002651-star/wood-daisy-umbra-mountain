import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { cartCount, useCart } from "@/lib/cart";
import { CATEGORIES, cop, waLink } from "@/lib/format";
import { Logo } from "@/components/logo";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { catalogReference } from "@/lib/reference";
import { suggestProducts, type Product } from "@/lib/store.functions";

const PHONE = "573219485863";

export function Shell({ children }: { children: ReactNode }) {
  const lines = useCart((state) => state.lines);
  const lastAdded = useCart((state) => state.lastAdded);
  const dismissNotice = useCart((state) => state.dismissNotice);
  const count = cartCount(lines);
  const navigate = useNavigate();
  const { user } = useCurrentUserState();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<Product[]>([]);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(() => {
      suggestProducts({ data: { q: query } })
        .then(setHits)
        .catch(() => setHits([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(() => dismissNotice(), 4200);
    return () => clearTimeout(timer);
  }, [lastAdded, dismissNotice]);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    setOpen(false);
    setHits([]);
    void navigate({ to: "/catalogo", search: { q: q.trim() || undefined } });
  }

  return (
    <div className="min-h-screen">
      <div className="bg-bark-deep text-foam">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <p>Envíos a todo Colombia · Garantía de fábrica · Cupo en línea limitado</p>
          <p>321 948 5863 · breidam002651@gmail.com</p>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="wrap flex items-center gap-4 py-4">
          <button
            type="button"
            className="grid size-11 place-items-center rounded-sm border border-line md:hidden"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <Link to="/" className="shrink-0" onClick={() => setOpen(false)}>
            <Logo />
          </Link>
          <form onSubmit={onSearch} className="relative hidden min-w-0 flex-1 md:block">
            <SearchField q={q} setQ={setQ} hits={hits} onPick={() => setHits([])} />
          </form>
          <Link
            to="/carrito"
            className="ml-auto inline-flex h-12 items-center gap-2 rounded-sm bg-ember px-4 font-semibold text-white"
          >
            <ShoppingBag className="size-4" />
            <span className="hidden sm:inline">Carrito</span>
            <span className="tabular-nums">({count})</span>
          </Link>
        </div>
        <form onSubmit={onSearch} className="wrap relative pb-4 md:hidden">
          <SearchField q={q} setQ={setQ} hits={hits} onPick={() => { setHits([]); setOpen(false); }} />
        </form>
      </header>
      <nav className={`${open ? "block" : "hidden"} border-b border-line bg-cream md:block`}>
        <div className="wrap flex gap-2 overflow-x-auto py-3">
          <NavLink to="/" onClick={() => setOpen(false)}>
            Inicio
          </NavLink>
          {CATEGORIES.map((category) => (
            <NavLink
              key={category.name}
              to="/catalogo"
              search={{ categoria: category.name }}
              onClick={() => setOpen(false)}
            >
              {category.name === "Kits de transformación" ? "Kits" : category.name}
            </NavLink>
          ))}
          <NavLink to="/catalogo" search={{ oferta: "1" }} onClick={() => setOpen(false)}>
            Ofertas
          </NavLink>
          <NavLink to="/contacto" onClick={() => setOpen(false)}>
            Contacto
          </NavLink>
        </div>
      </nav>
      <main>{children}</main>
      <footer className="bg-bark-deep text-foam">
        <div className="wrap grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-foam/90">
              Carrocería e iluminación para tu vehículo. Kits, faros, stops, exploradoras, bomperes,
              persianas y guardafangos.
            </p>
            <p className="mt-3 text-sm">Bogotá, Colombia</p>
          </div>
          <FooterCol title="Tienda">
            <FooterA to="/catalogo" search={{ categoria: "Kits de transformación" }}>Kits</FooterA>
            <FooterA to="/catalogo" search={{ categoria: "Faros" }}>Faros y stops</FooterA>
            <FooterA to="/catalogo" search={{ categoria: "Exploradoras" }}>Exploradoras</FooterA>
            <FooterA to="/catalogo" search={{ categoria: "Iluminación" }}>Iluminación</FooterA>
          </FooterCol>
          <FooterCol title="Ayuda">
            <FooterA to="/legal/$slug" params={{ slug: "envios" }}>Envíos</FooterA>
            <FooterA to="/legal/$slug" params={{ slug: "garantia" }}>Garantía</FooterA>
            <FooterA to="/legal/$slug" params={{ slug: "cambios" }}>Cambios y devoluciones</FooterA>
            <FooterA to="/contacto">Contacto</FooterA>
          </FooterCol>
          <FooterCol title="Legal">
            <FooterA to="/legal/$slug" params={{ slug: "terminos" }}>Términos y condiciones</FooterA>
            <FooterA to="/legal/$slug" params={{ slug: "datos" }}>Política de datos</FooterA>
            <FooterA to="/legal/$slug" params={{ slug: "retracto" }}>Derecho de retracto</FooterA>
          </FooterCol>
        </div>
        <div className="border-t border-white/10">
          <p className="wrap py-4 text-xs text-foam/75">
            © 2026 DAMCAR Autopartes · Breyder Damian Villadiego Duarte · Persona natural
          </p>
        </div>
        <div className="border-t border-white/10">
          <div className="wrap py-3">
            <Link to={user ? "/admin" : "/login"} className="text-xs font-semibold text-foam/80 underline-offset-2 hover:text-white hover:underline">
              {user ? "Ir al panel" : "Acceso administrador"}
            </Link>
          </div>
        </div>
      </footer>
      {lastAdded ? (
        <div className="fixed bottom-4 left-4 z-30 max-w-sm rounded-md border border-line bg-paper p-4 text-ink shadow-lg">
          <p className="text-sm font-semibold">Agregado al carrito</p>
          <p className="mt-1 text-sm text-ink-soft">{lastAdded}</p>
          <div className="mt-3 flex gap-2">
            <Link to="/carrito" className="inline-flex h-11 items-center rounded-sm bg-ember px-4 text-sm font-semibold text-white" onClick={dismissNotice}>
              Ver carrito
            </Link>
            <button type="button" className="h-11 rounded-sm border border-line px-4 text-sm font-semibold" onClick={dismissNotice}>
              Seguir
            </button>
          </div>
        </div>
      ) : null}
      <a
        href={waLink(PHONE, "Hola DAMCAR, quiero cotizar una referencia.")}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-4 right-4 z-30 inline-flex h-14 items-center gap-2 rounded-full bg-wa px-4 font-semibold text-white shadow-lg"
      >
        <MessageCircle className="size-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
}

function SearchField({
  q,
  setQ,
  hits,
  onPick,
}: {
  q: string;
  setQ: (value: string) => void;
  hits: Product[];
  onPick: () => void;
}) {
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Buscar</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Ejemplo: Kia 2015 o faro Renault"
          className="field pl-10"
          autoComplete="off"
        />
      </label>
      {hits.length > 0 ? (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-line bg-paper shadow-lg">
          {hits.map((item) => (
            <li key={item.slug}>
              <Link
                to="/producto/$slug"
                params={{ slug: item.slug }}
                onClick={onPick}
                className="flex items-center justify-between gap-3 px-3 py-3 text-sm hover:bg-sand"
              >
                <span>
                  <span className="font-semibold text-ember">{item.code}</span>
                  <span className="mt-0.5 block font-mono text-xs text-bark">{catalogReference(item).dotted}</span>
                  <span className="mt-0.5 block text-ink-soft">{catalogReference(item).plain}</span>
                </span>
                <span className="shrink-0 tabular-nums">{cop(item.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function NavLink({
  children,
  onClick,
  ...props
}: {
  children: ReactNode;
  onClick?: () => void;
  to: string;
  search?: Record<string, string>;
  params?: Record<string, string>;
}) {
  return (
    <Link
      {...props}
      onClick={onClick}
      className="shrink-0 rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap"
      activeOptions={{ exact: true, includeSearch: true }}
      activeProps={{ className: "shrink-0 rounded-full bg-ember px-3 py-2 text-sm font-semibold whitespace-nowrap text-white" }}
      inactiveProps={{ className: "shrink-0 rounded-full border border-line bg-paper px-3 py-2 text-sm font-semibold whitespace-nowrap text-ink hover:border-ember" }}
    >
      {children}
    </Link>
  );
}

function FooterCol({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-white">{title}</p>
      {children}
    </div>
  );
}

function FooterA({
  children,
  ...props
}: {
  children: ReactNode;
  to: string;
  search?: Record<string, string>;
  params?: Record<string, string>;
}) {
  return (
    <Link {...props} className="text-sm text-foam/80 hover:text-white">
      {children}
    </Link>
  );
}
