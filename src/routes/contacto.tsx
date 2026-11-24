import { createFileRoute } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Shell } from "@/components/shell";
import { waLink } from "@/lib/format";
import { getSettings } from "@/lib/store.functions";

export const Route = createFileRoute("/contacto")({
  loader: () => getSettings(),
  component: ContactPage,
});

function ContactPage() {
  const settings = Route.useLoaderData();
  const [text, setText] = useState("Hola DAMCAR, quiero cotizar esta referencia:");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    window.open(waLink(settings.whatsapp, text), "_blank", "noopener,noreferrer");
  }

  return (
    <Shell>
      <div className="wrap grid gap-10 py-12 lg:grid-cols-2">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ember">Contacto</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase">Hablemos de tu referencia</h1>
          <p className="mt-4 text-ink-soft">
            {settings.owner_name}. Persona natural. {settings.city}, Colombia.
          </p>
          <dl className="mt-6 space-y-2 text-sm">
            <div><dt className="font-semibold">WhatsApp</dt><dd>{settings.whatsapp}</dd></div>
            <div><dt className="font-semibold">Correo</dt><dd>{settings.email}</dd></div>
            <div><dt className="font-semibold">Punto de venta</dt><dd>{settings.pickup_note}</dd></div>
          </dl>
        </div>
        <form onSubmit={onSubmit} className="rounded-md border border-line bg-paper p-5">
          <label className="text-sm font-semibold">
            Mensaje
            <textarea className="area mt-2" value={text} onChange={(event) => setText(event.target.value)} />
          </label>
          <button type="submit" className="mt-4 h-12 rounded-sm bg-ember px-5 font-semibold text-white">
            Abrir WhatsApp
          </button>
        </form>
      </div>
    </Shell>
  );
}
