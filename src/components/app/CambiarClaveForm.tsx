import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { patchUsuario } from "@/lib/auth";
import { mensajeError } from "@/lib/api";
import { validarFormatoClave } from "@/lib/clave";
import { useCambiarClave } from "@/lib/queries";

type Campo = "actual" | "nueva" | "repetir";
type Err = { campo: Campo; msg: string };

function validarNueva(actual: string, nueva: string, repetir: string): Err | null {
  const f = validarFormatoClave(nueva, "La nueva contraseña");
  if (f) return { campo: "nueva", msg: f };
  if (nueva === actual)
    return { campo: "nueva", msg: "La nueva contraseña tiene que ser distinta de la actual." };
  if (nueva !== repetir) return { campo: "repetir", msg: "Las contraseñas nuevas no coinciden." };
  return null;
}

const field =
  "h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";

/** Formulario compartido por /cambiar-clave (obligatorio) y /perfil. Guarda con auth/clave y avisa con onDone. */
export function CambiarClaveForm({
  obligatorio = false,
  onDone,
  children,
}: {
  obligatorio?: boolean;
  onDone?: () => void;
  children?: ReactNode;
}) {
  const uid = useId();
  const cambiar = useCambiarClave();
  const [v, setV] = useState({ actual: "", nueva: "", repetir: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<Err | null>(null);
  const errId = `${uid}-error`;
  const idDe = (k: Campo) => `${uid}-${k}`;

  const fallar = (e: Err) => {
    setErr(e);
    requestAnimationFrame(() => document.getElementById(idDe(e.campo))?.focus());
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cambiar.isPending) return;
    setErr(null);
    const { actual, nueva, repetir } = v;
    if (!actual)
      return fallar({
        campo: "actual",
        msg: obligatorio
          ? "Ingresá tu contraseña actual (la provisoria, si recién ingresaste)."
          : "Ingresá tu contraseña actual.",
      });
    if (actual.length > 100)
      return fallar({ campo: "actual", msg: "La contraseña no puede pasar de 100 caracteres." });
    const inv = validarNueva(actual, nueva, repetir);
    if (inv) return fallar(inv);
    cambiar.mutate(
      { actual, nueva },
      {
        onSuccess: () => {
          patchUsuario({ cambiar_clave: false });
          setV({ actual: "", nueva: "", repetir: "" });
          toast.success("Contraseña actualizada");
          onDone?.();
        },
        // Un 400 "La contraseña actual no es correcta" no es sesión vencida: se muestra acá.
        onError: (e) => fallar({ campo: "actual", msg: mensajeError(e) }),
      },
    );
  };

  const campo = (k: Campo, label: string, auto: string, hint?: string) => (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input
        id={idDe(k)}
        type={show ? "text" : "password"}
        className={field}
        value={v[k]}
        autoComplete={auto}
        maxLength={100}
        onChange={(e) => {
          setV((p) => ({ ...p, [k]: e.target.value }));
          if (err?.campo === k) setErr(null);
        }}
        aria-invalid={err?.campo === k}
        aria-describedby={err?.campo === k ? errId : undefined}
      />
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate aria-busy={cambiar.isPending} className="space-y-5">
      {campo(
        "actual",
        obligatorio ? "Contraseña provisoria (actual)" : "Contraseña actual",
        "current-password",
      )}
      {campo(
        "nueva",
        "Nueva contraseña",
        "new-password",
        "De 8 a 100 caracteres, con letras y números, distinta de la actual.",
      )}
      {campo("repetir", "Repetí la nueva contraseña", "new-password")}
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-pressed={show}
        className="inline-flex min-h-9 items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        {show ? "Ocultar contraseñas" : "Mostrar contraseñas"}
      </button>
      {err && (
        <p
          id={errId}
          role="alert"
          className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {err.msg}
        </p>
      )}
      <button
        disabled={cambiar.isPending}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70 pointer-coarse:min-h-11"
      >
        {cambiar.isPending && <Loader2 className="size-4 animate-spin" />}
        {cambiar.isPending ? "Guardando…" : "Guardar contraseña"}
      </button>
      {children}
    </form>
  );
}
