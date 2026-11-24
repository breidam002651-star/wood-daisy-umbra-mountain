import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/logo";
import { authClient } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");
    const name = String(form.get("name") || "DAMCAR");
    const result =
      mode === "up"
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });
    setPending(false);
    if (result.error) {
      setError(result.error.message || "No se pudo entrar.");
      return;
    }
    await navigate({ to: "/admin" });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-cream px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-md border border-line bg-paper p-6">
        <Logo />
        <h1 className="mt-6 font-display text-3xl font-bold uppercase">
          {mode === "in" ? "Entrar al panel" : "Crear acceso de administrador"}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          Usa el correo breidam002651@gmail.com para administrar precios, stock y pedidos.
        </p>
        {mode === "up" ? <input className="field mt-4" name="name" placeholder="Nombre" defaultValue="Breyder Damian Villadiego Duarte" /> : null}
        <input className="field mt-3" type="email" name="email" required placeholder="Correo" autoComplete="username" />
        <input className="field mt-3" type="password" name="password" required minLength={8} placeholder="Contraseña" autoComplete={mode === "up" ? "new-password" : "current-password"} />
        {error ? <p className="mt-3 text-sm font-semibold text-ember">{error}</p> : null}
        <button type="submit" disabled={pending} className="mt-4 h-12 w-full rounded-sm bg-ember font-semibold text-white disabled:opacity-60">
          {pending ? "Espera…" : mode === "in" ? "Entrar" : "Crear cuenta"}
        </button>
        <button
          type="button"
          className="mt-3 text-sm font-semibold text-ink-soft"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
        >
          {mode === "in" ? "¿Primera vez? Crear la cuenta" : "Ya tengo cuenta"}
        </button>
      </form>
    </main>
  );
}
