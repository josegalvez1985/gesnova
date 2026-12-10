import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { getSession } from "@/lib/auth";
import { useOlvide } from "@/lib/queries";
import { mensajeError } from "@/lib/api";

export const Route = createFileRoute("/olvide-clave")({
  head: () => ({
    meta: [
      { title: "Olvidé mi contraseña — GESNOVA" },
      {
        name: "description",
        content: "Recibí una contraseña temporal en tu correo para volver a ingresar a GESNOVA.",
      },
      { property: "og:title", content: "Olvidé mi contraseña — GESNOVA" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OlvideClavePage,
});

const link =
  "inline-flex min-h-9 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11";

function OlvideClavePage() {
  const navigate = useNavigate();
  const olvide = useOlvide();
  const [usuario, setUsuario] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (getSession()) void navigate({ to: "/" });
  }, [navigate]);

  const fallar = (m: string) => {
    setErr(m);
    input.current?.focus();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (olvide.isPending) return;
    setErr(null);
    const u = usuario.trim();
    if (!u) return fallar("Ingresá tu usuario o correo.");
    if (u.length > 100) return fallar("El usuario o correo no puede pasar de 100 caracteres.");
    olvide.mutate(
      { usuario: u },
      {
        onSuccess: (r) =>
          setMensaje(
            r?.mensaje ||
              "Si los datos corresponden a una cuenta activa, te enviamos una contraseña temporal a tu correo. Revisá también la carpeta de correo no deseado.",
          ),
        onError: (e) => fallar(mensajeError(e)),
      },
    );
  };

  const field =
    "h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-sidebar-primary to-teal font-bold text-sidebar-primary-foreground">
            G
          </div>
          <span className="font-bold tracking-[0.18em] text-sidebar-accent-foreground">
            {BRAND.name}
          </span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight text-sidebar-accent-foreground">
            Volvé a entrar,
            <br />
            sin vueltas.
          </h1>
          <p className="mt-4 max-w-md text-sidebar-foreground/75">
            Te enviamos una contraseña temporal a tu correo para que recuperes el acceso.
          </p>
        </div>
        <p className="text-xs text-sidebar-muted">© 2026 {BRAND.name}</p>
      </div>

      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-6">
          {mensaje ? (
            <div className="space-y-6" role="status">
              <div className="grid size-12 place-items-center rounded-full bg-success/15 text-success">
                <MailCheck aria-hidden="true" className="size-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Revisá tu correo</h2>
                <p className="mt-2 text-sm text-muted-foreground">{mensaje}</p>
              </div>
              <Link
                to="/login"
                className="flex h-10 w-full items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
              >
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-5" aria-busy={olvide.isPending}>
              <div>
                <h2 className="text-2xl font-bold">Olvidé mi contraseña</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Ingresá tu usuario o correo y te enviamos una contraseña temporal.
                </p>
              </div>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Usuario o correo</span>
                <input
                  ref={input}
                  className={field}
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  placeholder="usuario o vos@empresa.com"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={100}
                  aria-invalid={!!err}
                  aria-describedby={err ? "olvide-error olvide-ayuda" : "olvide-ayuda"}
                />
              </label>
              <p id="olvide-ayuda" className="text-xs text-muted-foreground">
                La contraseña temporal vale 1 hora. Tu contraseña actual sigue funcionando hasta que
                uses la temporal; al entrar con ella vas a tener que definir una nueva.
              </p>
              {err && (
                <p
                  id="olvide-error"
                  role="alert"
                  className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {err}
                </p>
              )}
              <button
                disabled={olvide.isPending}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70 pointer-coarse:min-h-11"
              >
                {olvide.isPending && <Loader2 className="size-4 animate-spin" />}
                {olvide.isPending ? "Enviando…" : "Enviar contraseña temporal"}
              </button>
              <p className="text-center text-sm text-muted-foreground">
                <Link to="/login" className={link}>
                  Volver a iniciar sesión
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
