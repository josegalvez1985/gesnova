import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./PasswordInput";
import { api } from "@/lib/api";
import { MENSAJE_CLAVE, validarClaveNueva } from "@/lib/clave";
import { mensajeError } from "@/lib/queries";

type Campo = "actual" | "nueva" | "confirmar";
type Errores = Partial<Record<Campo, string>>;

/** Asigna el error del backend al campo que corresponde; si no es claro, queda como error del formulario. */
function campoDelError(msg: string): Campo | null {
  if (/distinta/i.test(msg) || /entre 8 y 100/i.test(msg)) return "nueva";
  if (/clave actual/i.test(msg)) return "actual";
  return null;
}

/** Cambiar la propia contraseña (PATCH /auth/clave). Disponible para todos los roles. */
export function CambiarClave() {
  const [v, setV] = useState<Record<Campo, string>>({ actual: "", nueva: "", confirmar: "" });
  const [errs, setErrs] = useState<Errores>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k: Campo, val: string) => setV((d) => ({ ...d, [k]: val }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    // Las contraseñas no se recortan: los espacios cuentan.
    const nuevos: Errores = {};
    if (!v.actual) nuevos.actual = "Ingresá tu contraseña actual";
    const malaNueva = validarClaveNueva(v.nueva);
    if (malaNueva) nuevos.nueva = malaNueva;
    if (v.confirmar !== v.nueva) nuevos.confirmar = "Las contraseñas no coinciden";
    setErrs(nuevos);
    const primero = (["actual", "nueva", "confirmar"] as const).find((k) => nuevos[k]);
    if (primero) { document.getElementById(`clave-${primero}`)?.focus(); return; }

    setGuardando(true);
    try {
      await api<void>("/auth/clave", { method: "PATCH", body: { clave_actual: v.actual, clave_nueva: v.nueva } });
      setV({ actual: "", nueva: "", confirmar: "" });
      toast.success("Contraseña actualizada");
    } catch (err) {
      const msg = mensajeError(err);
      const campo = campoDelError(msg);
      if (campo) { setErrs({ [campo]: msg }); document.getElementById(`clave-${campo}`)?.focus(); }
      else setFormError(msg);
    } finally {
      setGuardando(false);
    }
  };

  const campo = (k: Campo, label: string, auto: string, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`clave-${k}`}>{label}</Label>
      <PasswordInput id={`clave-${k}`} value={v[k]} onChange={(e) => set(k, e.target.value)} autoComplete={auto}
        aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `clave-${k}-error` : hint ? `clave-${k}-hint` : undefined} />
      {hint && !errs[k] && <p id={`clave-${k}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {errs[k] && <p id={`clave-${k}-error`} className="text-xs text-destructive">{errs[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-4 p-5">
      {campo("actual", "Contraseña actual", "current-password")}
      {campo("nueva", "Contraseña nueva", "new-password", MENSAJE_CLAVE)}
      {campo("confirmar", "Repetí la contraseña nueva", "new-password")}
      {formError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
      <Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Cambiar contraseña"}</Button>
    </form>
  );
}
