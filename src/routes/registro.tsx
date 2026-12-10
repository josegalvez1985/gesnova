import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/lib/brand";
import { getSession } from "@/lib/auth";
import { useRegistro } from "@/lib/queries";
import { ApiError, mensajeError } from "@/lib/api";
import { validarFormatoClave } from "@/lib/clave";

export const Route = createFileRoute("/registro")({
  head: () => ({
    meta: [
      { title: "Registrar mi empresa — GESNOVA" },
      {
        name: "description",
        content:
          "Registrá tu empresa en GESNOVA y creá tu cuenta de administrador para empezar a gestionar tus servicios técnicos.",
      },
      { property: "og:title", content: "Registrar mi empresa — GESNOVA" },
      {
        property: "og:description",
        content: "Creá tu empresa y tu cuenta de administrador en GESNOVA.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegistroPage,
});

const MONEDAS = [
  { value: "PYG", label: "Guaraní (PYG)" },
  { value: "USD", label: "Dólar (USD)" },
  { value: "ARS", label: "Peso argentino (ARS)" },
];
const ZONAS = [
  { value: "America/Asuncion", label: "Asunción" },
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
  { value: "America/Sao_Paulo", label: "São Paulo" },
];

type Campo =
  | "empresa"
  | "ruc"
  | "moneda"
  | "zona_horaria"
  | "nombre"
  | "username"
  | "email"
  | "clave"
  | "repetir";
type Errores = Partial<Record<Campo, string>>;
const ORDEN: Campo[] = [
  "empresa",
  "ruc",
  "moneda",
  "zona_horaria",
  "nombre",
  "username",
  "email",
  "clave",
  "repetir",
];

function validar(v: Record<Campo, string>): Errores {
  const e: Errores = {};
  const empresa = v.empresa.trim();
  if (!empresa) e.empresa = "Ingresá el nombre comercial de tu empresa.";
  else if (empresa.length > 150)
    e.empresa = "El nombre comercial no puede pasar de 150 caracteres.";
  if (v.ruc.trim().length > 30) e.ruc = "El RUC no puede pasar de 30 caracteres.";
  if (!v.nombre.trim()) e.nombre = "Ingresá tu nombre completo.";
  else if (v.nombre.trim().length > 150) e.nombre = "El nombre no puede pasar de 150 caracteres.";
  const u = v.username.trim();
  if (!u) e.username = "Elegí un nombre de usuario.";
  else if (u.length < 3 || u.length > 50)
    e.username = "El usuario debe tener entre 3 y 50 caracteres.";
  else if (/[\s@]/.test(u)) e.username = "El usuario no puede tener espacios ni @.";
  const mail = v.email.trim();
  if (!mail) e.email = "Ingresá tu correo.";
  else if (mail.length > 150) e.email = "El correo no puede pasar de 150 caracteres.";
  else if (!/^[^\s@]+@[^\s@]+$/.test(mail))
    e.email = "Ingresá un correo válido (hasta 150 caracteres).";
  if (!v.clave) e.clave = "Elegí una contraseña.";
  else {
    const f = validarFormatoClave(v.clave);
    if (f) e.clave = f;
  }
  if (!v.repetir) e.repetir = "Repetí la contraseña.";
  else if (v.repetir !== v.clave) e.repetir = "Las contraseñas no coinciden.";
  return e;
}

/** Solo los mensajes propios de la API marcan un campo; el 409 genérico (UQ_...) queda como mensaje general. */
function campoDelMensaje(m: string): Campo | null {
  if (/^Ya existe una empresa con ese RUC/i.test(m)) return "ruc";
  if (/^Ese nombre de usuario ya está en uso/i.test(m)) return "username";
  if (/^Ya existe una cuenta con ese correo/i.test(m)) return "email";
  if (/^Ingresá un correo válido/i.test(m)) return "email";
  return null;
}

function RegistroPage() {
  const navigate = useNavigate();
  const registro = useRegistro();
  const [v, setV] = useState<Record<Campo, string>>({
    empresa: "",
    ruc: "",
    moneda: "PYG",
    zona_horaria: "America/Asuncion",
    nombre: "",
    username: "",
    email: "",
    clave: "",
    repetir: "",
  });
  const [recordar, setRecordar] = useState(false);
  const [show, setShow] = useState(false);
  const [errs, setErrs] = useState<Errores>({});
  const [general, setGeneral] = useState<string | null>(null);

  useEffect(() => {
    if (getSession()) void navigate({ to: "/" });
  }, [navigate]);

  const set = (k: Campo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setV((p) => ({ ...p, [k]: e.target.value }));
    if (errs[k]) setErrs((p) => ({ ...p, [k]: undefined }));
  };

  const enfocar = (k: Campo) =>
    requestAnimationFrame(() => document.getElementById(`reg-${k}`)?.focus());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (registro.isPending) return;
    setGeneral(null);
    const found = validar(v);
    setErrs(found);
    const primero = ORDEN.find((k) => found[k]);
    if (primero) {
      enfocar(primero);
      return;
    }
    registro.mutate(
      {
        empresa: v.empresa.trim(),
        ...(v.ruc.trim() ? { ruc: v.ruc.trim() } : {}),
        moneda: v.moneda,
        zona_horaria: v.zona_horaria,
        nombre: v.nombre.trim(),
        username: v.username.trim(),
        email: v.email.trim(),
        clave: v.clave,
        recordar,
      },
      {
        onSuccess: () => {
          toast.success("Empresa registrada");
          navigate({ to: "/" });
        },
        onError: (err) => {
          const m = mensajeError(err);
          const campo =
            err instanceof ApiError && (err.status === 409 || err.status === 400)
              ? campoDelMensaje(m)
              : null;
          if (campo) {
            setErrs({ [campo]: m });
            enfocar(campo);
          } else {
            setGeneral(m);
          }
        },
      },
    );
  };

  const field =
    "h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";
  const attrs = (k: Campo) => ({
    id: `reg-${k}`,
    "aria-invalid": !!errs[k],
    "aria-describedby": errs[k] ? `reg-${k}-error` : undefined,
  });
  const error = (k: Campo) =>
    errs[k] && (
      <span id={`reg-${k}-error`} className="block text-xs text-destructive">
        {errs[k]}
      </span>
    );
  const texto = (
    k: Campo,
    label: string,
    o: { req?: boolean; auto: string; max: number; ph?: string; type?: string; hint?: string },
  ) => (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">
        {label}
        {o.req && <span aria-hidden="true"> *</span>}
      </span>
      <input
        {...attrs(k)}
        type={o.type ?? "text"}
        className={field}
        value={v[k]}
        onChange={set(k)}
        placeholder={o.ph}
        autoComplete={o.auto}
        maxLength={o.max}
        required={o.req}
        aria-required={o.req}
        autoCapitalize={o.auto === "username" || o.auto === "email" ? "none" : undefined}
        spellCheck={o.auto === "username" || o.auto === "email" ? false : undefined}
        inputMode={k === "email" ? "email" : undefined}
      />
      {o.hint && !errs[k] && <span className="block text-xs text-muted-foreground">{o.hint}</span>}
      {error(k)}
    </label>
  );
  const select = (
    k: "moneda" | "zona_horaria",
    label: string,
    opts: { value: string; label: string }[],
  ) => (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <select {...attrs(k)} className={field} value={v[k]} onChange={set(k)}>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const clave = (k: "clave" | "repetir", label: string, hint?: string) => (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">
        {label}
        <span aria-hidden="true"> *</span>
      </span>
      <input
        {...attrs(k)}
        type={show ? "text" : "password"}
        className={field + " pr-12"}
        value={v[k]}
        onChange={set(k)}
        placeholder="••••••••"
        autoComplete="new-password"
        maxLength={100}
        required
        aria-required
      />
      {hint && !errs[k] && <span className="block text-xs text-muted-foreground">{hint}</span>}
      {error(k)}
    </label>
  );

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
            Sumá tu empresa,
            <br />
            empezá hoy.
          </h1>
          <p className="mt-4 max-w-md text-sidebar-foreground/75">
            Registrá tu empresa, quedás como administrador y desde adentro creás los usuarios de tu
            equipo.
          </p>
        </div>
        <p className="text-xs text-sidebar-muted">© 2026 {BRAND.name}</p>
      </div>

      <div className="flex items-start justify-center bg-background p-6 lg:items-center">
        <form
          onSubmit={submit}
          noValidate
          className="w-full max-w-md space-y-6 py-4"
          aria-busy={registro.isPending}
        >
          <div>
            <h2 className="text-2xl font-bold">Registrá tu empresa</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Creá tu empresa y tu cuenta de administrador. Los campos con * son obligatorios.
            </p>
          </div>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Tu empresa
            </legend>
            {texto("empresa", "Nombre comercial", {
              req: true,
              auto: "organization",
              max: 150,
              ph: "Servicios Técnicos S.A.",
            })}
            {texto("ruc", "RUC", { auto: "off", max: 30, ph: "80012345-6" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {select("moneda", "Moneda", MONEDAS)}
              {select("zona_horaria", "Zona horaria", ZONAS)}
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Tu cuenta de administrador
            </legend>
            {texto("nombre", "Nombre completo", { req: true, auto: "name", max: 150 })}
            {texto("username", "Nombre de usuario", {
              req: true,
              auto: "username",
              max: 50,
              hint: "De 3 a 50 caracteres, sin espacios ni @.",
            })}
            {texto("email", "Correo", {
              req: true,
              auto: "email",
              max: 150,
              type: "email",
              ph: "vos@empresa.com",
            })}
            {clave("clave", "Contraseña", "De 8 a 100 caracteres, con letras y números.")}
            {clave("repetir", "Repetí la contraseña")}
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-pressed={show}
              className="inline-flex min-h-9 items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {show ? "Ocultar contraseñas" : "Mostrar contraseñas"}
            </button>
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm pointer-coarse:min-h-11">
              <input
                type="checkbox"
                checked={recordar}
                onChange={(e) => setRecordar(e.target.checked)}
                className="size-4 accent-[var(--primary)]"
              />
              Mantener la sesión iniciada
            </label>
          </fieldset>

          {general && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {general}
            </p>
          )}
          <button
            disabled={registro.isPending}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70 pointer-coarse:min-h-11"
          >
            {registro.isPending && <Loader2 className="size-4 animate-spin" />}
            {registro.isPending ? "Registrando…" : "Registrar empresa"}
          </button>
          <p className="text-center text-sm text-muted-foreground">
            ¿Ya tenés cuenta?{" "}
            <Link
              to="/login"
              className="inline-flex min-h-9 items-center rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
            >
              Iniciá sesión
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
