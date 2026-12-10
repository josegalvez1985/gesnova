import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/lib/brand";
import { patchUsuario, useSession } from "@/lib/auth";
import { mensajeError } from "@/lib/api";
import { validarFormatoClave } from "@/lib/clave";
import { useCambiarClave, useLogout } from "@/lib/queries";

export const Route = createFileRoute("/cambiar-clave")({
  head: () => ({ meta: [{ title: "Cambiar contraseña — GESNOVA" }] }),
  component: CambiarClavePage,
});

function validarNueva(actual: string, nueva: string, repetir: string): string | null {
  const f = validarFormatoClave(nueva, "La nueva contraseña");
  if (f) return f;
  if (nueva === actual) return "La nueva contraseña tiene que ser distinta de la actual.";
  if (nueva !== repetir) return "Las contraseñas nuevas no coinciden.";
  return null;
}

function CambiarClavePage() {
  const navigate = useNavigate();
  const session = useSession();
  const cambiar = useCambiarClave();
  const salir = useLogout();
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const obligatorio = !!session?.usuario.cambiar_clave;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cambiar.isPending) return;
    setErr(null);
    if (!actual) return setErr("Ingresá tu contraseña actual (la provisoria, si recién ingresaste).");
    if (actual.length > 100) return setErr("La contraseña no puede pasar de 100 caracteres.");
    const v = validarNueva(actual, nueva, repetir);
    if (v) return setErr(v);
    cambiar.mutate({ actual, nueva }, {
      onSuccess: () => {
        patchUsuario({ cambiar_clave: false });
        toast.success("Contraseña actualizada");
        navigate({ to: "/" });
      },
      // Un 400 "La contraseña actual no es correcta" no es sesión vencida: se muestra acá.
      onError: (e) => setErr(mensajeError(e)),
    });
  };

  const field = "h-10 w-full rounded-md border bg-card px-3 pr-12 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";
  const campo = (label: string, value: string, set: (v: string) => void, auto: string, hint?: string) => (
    <label className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>
      <input type={show ? "text" : "password"} className={field} value={value} onChange={(e) => set(e.target.value)} autoComplete={auto} maxLength={100}
        aria-invalid={!!err} aria-describedby={err ? "clave-error" : undefined} />
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <form onSubmit={submit} noValidate aria-busy={cambiar.isPending} className="w-full max-w-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-sidebar-primary to-teal font-bold text-sidebar-primary-foreground">G</div>
          <span className="font-bold tracking-[0.18em]">{BRAND.name}</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold">{obligatorio ? "Definí tu contraseña" : "Cambiar contraseña"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {obligatorio
              ? "Ingresaste con una contraseña provisoria. Elegí una nueva para seguir usando GESNOVA."
              : "Ingresá tu contraseña actual y elegí una nueva."}
          </p>
        </div>
        {campo(obligatorio ? "Contraseña provisoria (actual)" : "Contraseña actual", actual, setActual, "current-password")}
        {campo("Nueva contraseña", nueva, setNueva, "new-password", "De 8 a 100 caracteres, con letras y números, distinta de la actual.")}
        {campo("Repetí la nueva contraseña", repetir, setRepetir, "new-password")}
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
          className="inline-flex min-h-9 items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{show ? "Ocultar contraseñas" : "Mostrar contraseñas"}
        </button>
        {err && <p id="clave-error" role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        <button disabled={cambiar.isPending} className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70 pointer-coarse:min-h-11">
          {cambiar.isPending && <Loader2 className="size-4 animate-spin" />}{cambiar.isPending ? "Guardando…" : "Guardar contraseña"}
        </button>
        <div className="text-center">
          {obligatorio ? (
            <button type="button" disabled={cambiar.isPending} onClick={() => { void salir(); }} className="min-h-9 text-sm text-muted-foreground hover:underline pointer-coarse:min-h-11">Cerrar sesión</button>
          ) : (
            <button type="button" onClick={() => navigate({ to: "/" })} className="min-h-9 text-sm text-muted-foreground hover:underline pointer-coarse:min-h-11">Volver</button>
          )}
        </div>
      </form>
    </div>
  );
}
