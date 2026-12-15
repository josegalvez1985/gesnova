import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronDown, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { mailtoSoporte } from "@/lib/constantes";
import { BRAND } from "@/lib/brand";
import { getSession } from "@/lib/auth";
import { useLogin } from "@/lib/queries";
import { mensajeError } from "@/lib/api";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión — GESNOVA" },
      {
        name: "description",
        content: "Ingresá a GESNOVA para gestionar clientes, órdenes de trabajo y mantenimientos.",
      },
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
  const login = useLogin();
  const [usuario, setUsuario] = useState("");
  const [pass, setPass] = useState("");
  const [recordar, setRecordar] = useState(false);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const s = getSession();
    if (s) navigate({ to: s.usuario.cambiar_clave ? "/cambiar-clave" : "/" });
  }, [navigate]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login.isPending) return;
    setErr(null);
    const u = usuario.trim();
    if (!u) return setErr("Ingresá tu usuario o correo.");
    if (u.length > 100) return setErr("El usuario o correo no puede pasar de 100 caracteres.");
    if (!pass) return setErr("Ingresá tu contraseña.");
    if (pass.length > 100) return setErr("La contraseña no puede pasar de 100 caracteres.");
    login.mutate(
      { usuario: u, clave: pass, recordar },
      {
        onSuccess: (r) => navigate({ to: r.usuario.cambiar_clave ? "/cambiar-clave" : "/" }),
        onError: (e) => setErr(mensajeError(e)),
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
            Tus operaciones,
            <br />
            en un solo lugar.
          </h1>
          <p className="mt-4 max-w-md text-sidebar-foreground/75">
            Clientes, órdenes de trabajo, mantenimientos, equipos y técnicos — organizados y al día.
          </p>
        </div>
        <p className="text-xs text-sidebar-muted">© 2026 {BRAND.name}</p>
      </div>

      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-6">
          <form onSubmit={submit} noValidate className="space-y-5" aria-busy={login.isPending}>
            <div>
              <h2 className="text-2xl font-bold">Iniciar sesión</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ingresá con tu usuario o correo y tu contraseña.
              </p>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Usuario o correo</span>
              <input
                className={field}
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                placeholder="usuario o vos@empresa.com"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={100}
                aria-invalid={!!err}
                aria-describedby={err ? "login-error" : undefined}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Contraseña</span>
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  className={field + " pr-12"}
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  maxLength={100}
                  aria-invalid={!!err}
                  aria-describedby={err ? "login-error" : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-pressed={show}
                  className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
                  aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </label>
            <p className="text-right text-sm">
              <Link
                to="/olvide-clave"
                className="inline-flex min-h-9 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </p>
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm pointer-coarse:min-h-11">
              <input
                type="checkbox"
                checked={recordar}
                onChange={(e) => setRecordar(e.target.checked)}
                className="size-4 accent-[var(--primary)]"
              />
              Mantener la sesión iniciada
            </label>
            {err && (
              <p
                id="login-error"
                role="alert"
                className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {err}
              </p>
            )}
            <button
              disabled={login.isPending}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70 pointer-coarse:min-h-11"
            >
              {login.isPending && <Loader2 className="size-4 animate-spin" />}
              {login.isPending ? "Ingresando…" : "Ingresar"}
            </button>
            <p className="text-center text-sm text-muted-foreground">
              ¿Tu empresa todavía no usa GESNOVA?{" "}
              <Link
                to="/registro"
                className="inline-flex min-h-9 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
              >
                Registrala
              </Link>
            </p>
          </form>

          <details className="group rounded-lg border bg-card text-sm">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-4 py-2 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
              ¿Primera vez en GESNOVA?
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="space-y-4 border-t px-4 py-4 text-muted-foreground">
              <p>
                <strong className="text-foreground">Mi empresa todavía no usa GESNOVA.</strong>{" "}
                <Link
                  to="/registro"
                  className="inline-flex min-h-9 items-center rounded-sm font-medium text-primary underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
                >
                  Registrala
                </Link>
                . Quien la registra queda como Administrador y elige su contraseña.
              </p>
              <div>
                <p>
                  <strong className="text-foreground">Mi administrador me creó un usuario.</strong>
                </p>
                <ol className="mt-1 list-decimal space-y-1 pl-5">
                  <li>
                    Te llega la contraseña provisoria a tu correo (vale 24 horas). Ingresá con tu
                    usuario o correo y esa contraseña.
                  </li>
                  <li>Definí tu contraseña: de 8 a 100 caracteres, con letras y números.</li>
                  <li>Listo, ya podés usar GESNOVA.</li>
                </ol>
              </div>
              <p>
                <strong className="text-foreground">
                  Olvidé mi contraseña o la provisoria venció.
                </strong>{" "}
                Usá "¿Olvidaste tu contraseña?" para recibir una temporal por correo (vale 1 hora).
                Si no te llega, pedile al administrador de tu empresa que use "Restablecer
                contraseña".
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Con 5 intentos fallidos, el ingreso se bloquea 15 minutos. Esperá y volvé a
                  intentar.
                </li>
                <li>
                  "Mantener la sesión iniciada" la deja abierta 30 días; si no la marcás, dura 8
                  horas. Marcala solo en un equipo tuyo.
                </li>
              </ul>
            </div>
          </details>

          <p className="text-center text-xs text-muted-foreground">
            <a
              href={mailtoSoporte("Ayuda")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
            >
              <Mail aria-hidden="true" className="size-3.5 shrink-0" />
              ¿Necesitás ayuda o querés dejarnos una sugerencia? Escribinos
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
