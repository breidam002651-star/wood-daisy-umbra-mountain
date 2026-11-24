import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { cartCount, useCart } from "@/lib/cart";
import { CATEGORIES, waLink } from "@/lib/format";
import { Logo } from "@/components/logo";

const PHONE = "573219485863";

export function Shell({ children }: { children: ReactNode }) {
  const lines = useCart((state) => state.lines);
  const count = cartCount(lines);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    setOpen(false);
    void navigate({ to: "/catalogo", search: { q: q.trim() || undefined } });
  }

  return (
    <div className="min-h-screen">
      <div className="bg-bark-deep text-foam">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <p>Envíos a todo Colombia · Garantía de fábrica · Atención por WhatsApp</p>
          <p>321 948 5863 · breidam002651@gmail.com</p>
        </div>
      </div>
      <header className="border-b border-line bg-paper">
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
          <form onSubmit={onSearch} className="hidden min-w-0 flex-1 md:block">
            <label className="relative block">
              <span className="sr-only">Buscar</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
              <input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Buscar por referencia, marca o modelo (ej. CCROCCOTOY, Fortuner 2018)"
                className="field pl-10"
              />
            </label>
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
        <form onSubmit={onSearch} className="wrap pb-4 md:hidden">
          <label className="relative block">
            <span className="sr-only">Buscar</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Referencia, marca o modelo"
              className="field pl-10"
            />
          </label>
        </form>
      </header>
      <nav className={`${open ? "block" : "hidden"} bg-bark text-foam md:block`}>
        <div className="wrap flex gap-1 overflow-x-auto py-1 md:gap-0 md:py-0">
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
            <FooterA to="/catalogo" search={{ categoria: "Bomperes" }}>Bomperes</FooterA>
            <FooterA to="/catalogo" search={{ categoria: "Guardafangos" }}>Guardafangos</FooterA>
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
            <Link to="/admin" className="text-sm text-foam/80 hover:text-white">
              Administración
            </Link>
          </FooterCol>
        </div>
        <div className="border-t border-white/10">
          <p className="wrap py-4 text-xs text-foam/75">
            © 2026 DAMCAR Autopartes · Breyder Damian Villadiego Duarte · Persona natural
          </p>
        </div>
      </footer>
      <a
        href={waLink(PHONE, "Hola DAMCAR, quiero cotizar una referencia.")}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-4 right-4 z-30 inline-flex h-14 items-center gap-2 rounded-full bg-ember px-4 font-semibold text-white shadow-lg"
      >
        <MessageCircle className="size-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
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
      className="shrink-0 px-3 py-3 text-[15px] font-medium whitespace-nowrap hover:text-ember-bright"
      activeOptions={{ exact: props.to === "/" }}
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
