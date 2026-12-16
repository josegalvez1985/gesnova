import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout, authInput, authSelect } from "@/components/app/AuthLayout";
import { api, ApiError, leerSesion, type Moneda, type RegistroBody, type RegistroResponse, type ZonaHoraria } from "@/lib/api";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/registro")({
  head: () => seo("Registrar empresa", "Creá la cuenta de tu empresa en GESNOVA."),
  component: RegistroPage,
});

type Form = Omit<RegistroBody, "ruc"> & { ruc: string };
type Campo = keyof Form;
type Errores = Partial<Record<Campo, string>>;

const MONEDAS: { value: Moneda; label: string }[] = [
  { value: "PYG", label: "Guaraní (PYG)" },
  { value: "USD", label: "Dólar estadounidense (USD)" },
  { value: "ARS", label: "Peso argentino (ARS)" },
];
const ZONAS: { value: ZonaHoraria; label: string }[] = [
  { value: "America/Asuncion", label: "Asunción" },
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
  { value: "America/Sao_Paulo", label: "São Paulo" },
];
const ORDEN: Campo[] = ["empresa", "ruc", "moneda", "zona_horaria", "nombre", "username", "email", "clave"];

// Mismas reglas que el backend (guía de integración, POST /auth/registro).
function validar(d: Form): Errores {
  const e: Errores = {};
  const empresa = d.empresa.trim(), nombre = d.nombre.trim(), email = d.email.trim();
  if (!empresa || empresa.length > 150) e.empresa = "El nombre de la empresa es obligatorio y debe tener hasta 150 caracteres";
  if (d.ruc.trim().length > 30) e.ruc = "El RUC debe tener hasta 30 caracteres";
  if (!nombre || nombre.length > 150) e.nombre = "El nombre es obligatorio y debe tener hasta 150 caracteres";
  if (!/^[^\s@]{3,50}$/.test(d.username.trim())) e.username = "El usuario debe tener entre 3 y 50 caracteres, sin espacios ni @";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Ingresá un correo válido";
  else if (email.length > 150) e.email = "El correo debe tener hasta 150 caracteres";
  if (d.clave.length < 8 || d.clave.length > 100 || !/\p{L}/u.test(d.clave) || !/\d/.test(d.clave))
    e.clave = "La contraseña debe tener entre 8 y 100 caracteres, con letras y números";
  return e;
}

/** El backend devuelve un solo mensaje; se ubica el campo por su texto. null = error general. */
function campoDelError(msg: string): Campo | null {
  if (msg.includes("RUC")) return "ruc";
  if (msg.startsWith("Moneda")) return "moneda";
  if (msg.startsWith("Zona horaria")) return "zona_horaria";
  if (msg.includes("nombre de la empresa")) return "empresa";
  if (msg.includes("usuario")) return "username";
  if (msg.includes("correo")) return "email";
  if (msg.includes("contraseña")) return "clave";
  if (msg.startsWith("El nombre es")) return "nombre";
  return null;
}

function RegistroPage() {
  const navigate = useNavigate();
  const [d, setD] = useState<Form>({ empresa: "", ruc: "", moneda: "PYG", zona_horaria: "America/Asuncion", nombre: "", username: "", email: "", clave: "" });
  const [errs, setErrs] = useState<Errores>({});
  const [err, setErr] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (leerSesion()) navigate({ to: "/" }); }, [navigate]);

  const set = <K extends Campo>(k: K, v: Form[K]) => setD((prev) => ({ ...prev, [k]: v }));
  const marcar = (e: Errores) => {
    setErrs(e);
    const primero = ORDEN.find((k) => e[k]);
    if (primero) document.getElementById(primero)?.focus();
    return !!primero;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (marcar(validar(d))) return;

    const ruc = d.ruc.trim();
    const body: RegistroBody = {
      empresa: d.empresa.trim(), ...(ruc ? { ruc } : {}), moneda: d.moneda, zona_horaria: d.zona_horaria,
      nombre: d.nombre.trim(), username: d.username.trim(), email: d.email.trim(), clave: d.clave,
    };
    setLoading(true);
    try {
      const r = await api<RegistroResponse>("/auth/registro", { method: "POST", body });
      toast.success("Empresa registrada. Ingresá con tu usuario y contraseña.");
      navigate({ to: "/login", search: { usuario: r.email } });
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Ocurrió un error, intentá de nuevo";
      const campo = e instanceof ApiError && (e.status === 400 || e.status === 409) ? campoDelError(msg) : null;
      if (campo) marcar({ [campo]: msg });
      else setErr(msg);
      setLoading(false);
    }
  };

  const texto = (k: "empresa" | "ruc" | "nombre" | "username" | "email", label: string, extra: React.ComponentProps<"input"> = {}) => (
    <CampoForm id={k} label={label} error={errs[k]} requerido={k !== "ruc"}>
      <Input id={k} className={authInput} value={d[k]} onChange={(e) => set(k, e.target.value)}
        aria-required={k !== "ruc"} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `${k}-error` : undefined} {...extra} />
    </CampoForm>
  );

  return (
    <AuthLayout>
      <form onSubmit={submit} noValidate className="w-full max-w-lg space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Registrá tu empresa</h2>
          <p className="mt-1 text-sm text-muted-foreground">Creamos la empresa y tu usuario administrador. Los campos con * son obligatorios.</p>
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold">Datos de la empresa</legend>
          <div className="sm:col-span-2">{texto("empresa", "Nombre o razón social", { autoComplete: "organization", maxLength: 150 })}</div>
          {texto("ruc", "RUC", { maxLength: 30 })}
          <CampoForm id="moneda" label="Moneda" error={errs.moneda} requerido>
            <select id="moneda" className={authSelect} value={d.moneda} onChange={(e) => set("moneda", e.target.value as Moneda)}
              aria-required aria-invalid={!!errs.moneda}aria-describedby={errs.moneda ? "moneda-error" : undefined}>
              {MONEDAS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </CampoForm>
          <div className="sm:col-span-2">
            <CampoForm id="zona_horaria" label="Zona horaria" error={errs.zona_horaria} requerido>
              <select id="zona_horaria" className={authSelect} value={d.zona_horaria} onChange={(e) => set("zona_horaria", e.target.value as ZonaHoraria)}
                aria-required aria-invalid={!!errs.zona_horaria}aria-describedby={errs.zona_horaria ? "zona_horaria-error" : undefined}>
                {ZONAS.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}
              </select>
            </CampoForm>
          </div>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold">Tu usuario administrador</legend>
          <div className="sm:col-span-2">{texto("nombre", "Nombre y apellido", { autoComplete: "name", maxLength: 150 })}</div>
          {texto("username", "Usuario", { autoComplete: "username", autoCapitalize: "none", spellCheck: false, maxLength: 50 })}
          {texto("email", "Correo electrónico", { type: "email", autoComplete: "email", maxLength: 150 })}
          <div className="sm:col-span-2">
            <CampoForm id="clave" label="Contraseña" error={errs.clave} ayuda="Entre 8 y 100 caracteres, con letras y números." requerido>
              <div className="relative">
                <Input id="clave" type={show ? "text" : "password"} className={authInput + " pr-11"} value={d.clave} onChange={(e) => set("clave", e.target.value)}
                  autoComplete="new-password" maxLength={100} aria-required aria-invalid={!!errs.clave}
                  aria-describedby={errs.clave ? "clave-error" : "clave-ayuda"} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={show}
                  className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:size-11">
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </CampoForm>
          </div>
        </fieldset>

        {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}

        <Button type="submit" disabled={loading} className="h-10 w-full pointer-coarse:min-h-11">
          {loading && <Loader2 className="size-4 animate-spin" />}Crear cuenta
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tenés cuenta?{" "}
          <Link to="/login" className="rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Iniciá sesión</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

function CampoForm({ id, label, error, ayuda, requerido, children }: {
  id: string; label: string; error: string | undefined; ayuda?: string; requerido?: boolean; children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}{requerido && <span className="text-destructive" aria-hidden="true"> *</span>}</Label>
      {children}
      {error ? <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>
        : ayuda && <p id={`${id}-ayuda`} className="text-xs text-muted-foreground">{ayuda}</p>}
    </div>
  );
}
