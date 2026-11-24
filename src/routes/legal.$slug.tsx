import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { POLICIES } from "@/lib/policies";

export const Route = createFileRoute("/legal/$slug")({
  loader: ({ params }) => {
    const page = POLICIES[params.slug];
    if (!page) throw new Error("Página no encontrada");
    return page;
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? "Ayuda"} · DAMCAR` }] }),
  component: LegalPage,
});

function LegalPage() {
  const page = Route.useLoaderData();
  return (
    <Shell>
      <article className="wrap max-w-3xl py-12">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">DAMCAR Autopartes</p>
        <h1 className="mt-2 font-display text-5xl font-bold uppercase">{page.title}</h1>
        <div className="mt-6 space-y-4 text-ink-soft">
          {page.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <Link to="/contacto" className="mt-8 inline-flex h-12 items-center rounded-sm bg-ember px-5 font-semibold text-white">
          Escribir por contacto
        </Link>
      </article>
    </Shell>
  );
}
