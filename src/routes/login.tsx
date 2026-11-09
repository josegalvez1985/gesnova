import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { getSession, signIn } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión — GESNOVA" },
      { name: "description", content: "Ingresá a GESNOVA para gestionar clientes, órdenes de trabajo y mantenimientos." },
      { property: "og:title", content: "Iniciar sesión — GESNOVA" },
      { property: "og:description", content: "Ingresá a tu panel de operaciones GESNOVA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (getSession()) navigate({ to: "/" }); }, [navigate]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (mode === "signup" && name.trim().length < 2) return setErr("Ingresá tu nombre.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Ingresá un correo válido.");
    if (pass.length < 6) return setErr("La contraseña debe tener al menos 6 caracteres.");
    setLoading(true);
    setTimeout(() => {
      const fallback = (email.split("@")[0] ?? "").replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      signIn({ name: name.trim() || fallback, email });
      navigate({ to: "/" });
    }, 500);
  };

  const field = "h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-sidebar-primary to-teal font-bold text-sidebar-primary-foreground">G</div>
          <span className="font-bold tracking-[0.18em] text-sidebar-accent-foreground">{BRAND.name}</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight text-sidebar-accent-foreground">Tus operaciones,<br />en un solo lugar.</h1>
          <p className="mt-4 max-w-md text-sidebar-foreground/75">Clientes, órdenes de trabajo, mantenimientos, equipos y técnicos — organizados y al día.</p>
        </div>
        <p className="text-xs text-sidebar-muted">© 2026 {BRAND.name}</p>
      </div>

      <div className="flex items-center justify-center bg-background p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div>
            <h2 className="text-2xl font-bold">{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{mode === "login" ? "Ingresá con tu correo y contraseña." : "Completá tus datos para empezar."}</p>
          </div>
          {mode === "signup" && (
            <label className="block space-y-1.5"><span className="text-sm font-medium">Nombre</span>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ana Pérez" /></label>
          )}
          <label className="block space-y-1.5"><span className="text-sm font-medium">Correo electrónico</span>
            <input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vos@empresa.com" autoComplete="email" /></label>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Contraseña</span>
            <div className="relative">
              <input type={show ? "text" : "password"} className={field + " pr-10"} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground" aria-label="Mostrar contraseña">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            </div></label>
          {err && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
          <button disabled={loading} className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-70">
            {loading && <Loader2 className="size-4 animate-spin" />}{mode === "login" ? "Ingresar" : "Crear cuenta"}
          </button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" ? "¿No tenés cuenta? " : "¿Ya tenés cuenta? "}
            <button type="button" className="font-medium text-primary hover:underline" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErr(null); }}>
              {mode === "login" ? "Crear una" : "Iniciar sesión"}</button>
          </p>
          <p className="rounded-md border border-dashed px-3 py-2 text-center text-xs text-muted-foreground">Modo demostración: cualquier correo y contraseña (6+ caracteres) funciona.</p>
        </form>
      </div>
    </div>
  );
}
