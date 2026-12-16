import { useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { abrirReporte, TIPOS_REPORTE, type TipoReporte } from "@/components/app/EnviarSugerencia";
import { CambiarClave } from "@/components/app/CambiarClave";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useSession, validarSesion } from "@/lib/auth";
import { mensajeError, useEmpresa, type Empresa } from "@/lib/queries";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/configuracion")({
  head: () => seo("Configuración", "Configuración de la empresa en GESNOVA."),
  component: ConfigPage,
});

const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base";
const MONEDAS = [["PYG", "Guaraní (₲)"], ["USD", "Dólar (USD)"], ["ARS", "Peso argentino (ARS)"]] as const;
const ZONAS = [["America/Asuncion", "América/Asunción"], ["America/Argentina/Buenos_Aires", "América/Buenos Aires"], ["America/Sao_Paulo", "América/São Paulo"]] as const;

type Form = Record<"nombre_comercial" | "razon_social" | "ruc" | "telefono" | "email" | "direccion" | "moneda" | "zona_horaria" | "prefijo_ot" | "dias_alerta", string>;
const NULLABLE = ["razon_social", "ruc", "telefono", "email", "direccion"] as const;

const aForm = (e: Empresa): Form => ({
  nombre_comercial: e.nombre_comercial, razon_social: e.razon_social ?? "", ruc: e.ruc ?? "", telefono: e.telefono ?? "",
  email: e.email ?? "", direccion: e.direccion ?? "", moneda: e.moneda, zona_horaria: e.zona_horaria,
  prefijo_ot: e.prefijo_ot, dias_alerta: String(e.dias_alerta),
});

function ConfigPage() {
  const q = useEmpresa();
  if (q.isPending) {
    return (
      <div>
        <PageHeader title="Configuración" description="Datos de tu empresa y preferencias del sistema." />
        <div role="status" aria-label="Cargando configuración" className="grid max-w-4xl gap-4 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      </div>
    );
  }
  if (q.isError) {
    return (
      <div>
        <PageHeader title="Configuración" description="Datos de tu empresa y preferencias del sistema." />
        <div role="alert" className="panel flex max-w-4xl flex-col items-center gap-3 px-4 py-12 text-center">
          <TriangleAlert className="size-8 text-destructive" aria-hidden="true" />
          <p className="max-w-md text-sm text-muted-foreground">{q.error.message}</p>
          <Button variant="outline" onClick={() => void q.refetch()}>Reintentar</Button>
        </div>
      </div>
    );
  }
  return <ConfigForm empresa={q.data} />;
}

function ConfigForm({ empresa }: { empresa: Empresa }) {
  const qc = useQueryClient();
  const sesion = useSession();
  // PATCH /empresa solo lo permite el backend al Administrador (los demás reciben 403).
  const puedeEditar = sesion?.rol === "Administrador";
  const [tipo, setTipo] = useState<TipoReporte>("Error");
  const [form, setForm] = useState<Form>(() => aForm(empresa));
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const guardar = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Empresa>("/empresa", { method: "PATCH", body }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["api"] }); await validarSesion(); },
  });
  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Partial<Record<keyof Form, string>> = {};
    if (!form.nombre_comercial.trim()) errs.nombre_comercial = "Este campo es obligatorio";
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = "Email inválido";
    if (!form.prefijo_ot.trim()) errs.prefijo_ot = "Este campo es obligatorio";
    else if (form.prefijo_ot.trim().length > 10) errs.prefijo_ot = "Hasta 10 caracteres";
    if (!/^\d{1,4}$/.test(form.dias_alerta.trim())) errs.dias_alerta = "Debe ser un número entero entre 0 y 9999";
    setErrors(errs);
    setFormError(null);
    const primero = (Object.keys(errs) as (keyof Form)[])[0];
    if (primero) { toast.error("Revisá los campos marcados"); document.getElementById(`cfg-${primero}`)?.focus(); return; }

    const base = aForm(empresa);
    const body: Record<string, unknown> = {};
    for (const k of Object.keys(form) as (keyof Form)[]) {
      const v = form[k].trim();
      if (v === base[k]) continue;
      body[k] = k === "dias_alerta" ? Number(v) : v === "" && (NULLABLE as readonly string[]).includes(k) ? null : v;
    }
    if (Object.keys(body).length === 0) { toast.info("No hay cambios para guardar"); return; }
    try {
      await guardar.mutateAsync(body);
      toast.success("Configuración guardada");
    } catch (err) {
      const msg = mensajeError(err);
      setFormError(msg);
      toast.error(msg);
    }
  };

  const err = (k: keyof Form) => errors[k];
  const props = (k: keyof Form) => ({
    id: `cfg-${k}`, value: form[k], onChange: (e: { target: { value: string } }) => set(k, e.target.value),
    "aria-invalid": !!err(k), "aria-describedby": err(k) ? `cfg-${k}-error` : undefined,
  });

  return (
    <div>
      <PageHeader title="Configuración" description="Datos de tu empresa y preferencias del sistema." />
      <form onSubmit={submit} noValidate className="grid max-w-4xl gap-4 lg:grid-cols-2">
        {!puedeEditar && sesion && <p className="rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground lg:col-span-2">Solo un Administrador puede cambiar los datos de la empresa. Acá los ves en modo lectura.</p>}
        <fieldset disabled={!puedeEditar} className="contents">
        <Panel title="Datos de la empresa">
          <div className="space-y-4 p-5">
            <Field k="nombre_comercial" label="Nombre comercial" required error={err("nombre_comercial")}><Input {...props("nombre_comercial")} className={cn("pointer-coarse:min-h-11")} /></Field>
            <Field k="razon_social" label="Razón social" error={err("razon_social")}><Input {...props("razon_social")} className="pointer-coarse:min-h-11" /></Field>
            <Field k="ruc" label="RUC" error={err("ruc")}><Input {...props("ruc")} className="pointer-coarse:min-h-11" /></Field>
            <Field k="telefono" label="Teléfono" error={err("telefono")}><Input {...props("telefono")} className="pointer-coarse:min-h-11" /></Field>
            <Field k="email" label="Email" error={err("email")}><Input type="email" {...props("email")} className="pointer-coarse:min-h-11" /></Field>
            <Field k="direccion" label="Dirección" error={err("direccion")}><Input {...props("direccion")} className="pointer-coarse:min-h-11" /></Field>
          </div>
        </Panel>
        <Panel title="Preferencias">
          <div className="space-y-4 p-5">
            <Field k="moneda" label="Moneda" error={err("moneda")}>
              <select className={sel} {...props("moneda")}>{MONEDAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </Field>
            <Field k="zona_horaria" label="Zona horaria" error={err("zona_horaria")}>
              <select className={sel} {...props("zona_horaria")}>{ZONAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </Field>
            <Field k="prefijo_ot" label="Prefijo de órdenes de trabajo" required error={err("prefijo_ot")} hint="Cambiarlo no renumera las órdenes existentes.">
              <Input {...props("prefijo_ot")} maxLength={10} className="pointer-coarse:min-h-11" />
            </Field>
            <Field k="dias_alerta" label="Días de anticipación para alertas de mantenimiento" required error={err("dias_alerta")}>
              <Input inputMode="numeric" {...props("dias_alerta")} className="pointer-coarse:min-h-11" />
            </Field>
          </div>
        </Panel>
        </fieldset>
        {puedeEditar && (
          <div className="space-y-3 lg:col-span-2">
            {formError && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
            <Button type="submit" disabled={guardar.isPending}>{guardar.isPending ? "Guardando…" : "Guardar cambios"}</Button>
          </div>
        )}
      </form>
      <div className="mt-4 max-w-4xl">
        <Panel title="Cambiar mi contraseña"><CambiarClave /></Panel>
      </div>
      <div className="mt-4 max-w-4xl">
        <Panel title="Soporte">
          <div className="space-y-3 p-5 text-sm">
            <p className="text-muted-foreground">¿Encontraste un error o tenés una idea para mejorar {BRAND.name}? Elegí el tipo y escribinos.</p>
            <div className="space-y-1.5 sm:max-w-xs">
              <Label htmlFor="reporte-tipo">Tipo de mensaje</Label>
              <select id="reporte-tipo" className={sel} value={tipo} onChange={(e) => setTipo(e.target.value as TipoReporte)}>
                {TIPOS_REPORTE.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <Button type="button" variant="outline" onClick={() => abrirReporte(tipo, sesion)}>Reportar por correo</Button>
            <p className="text-xs text-muted-foreground">Se abrirá tu aplicación de correo. Si no se abre, escribí a <span className="select-all font-medium text-foreground">{BRAND.contacto}</span>.</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Field({ k, label, required, error, hint, children }: { k: string; label: string; required?: boolean; error: string | undefined; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`cfg-${k}`}>{label}{required && <span className="text-destructive"> *</span>}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`cfg-${k}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
