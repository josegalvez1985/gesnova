import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api, mensajeError, type Row } from "@/lib/api";
import { usePermisos } from "@/lib/auth";
import { useConsulta, useRefrescar } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/configuracion")({
  head: () => seo("Configuración", "Configuración de la empresa en GESNOVA."),
  component: ConfigPage,
});

const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-60 pointer-coarse:min-h-11 pointer-coarse:text-base";
const MONEDAS = [["PYG", "Guaraní (₲)"], ["USD", "Dólar (USD)"], ["ARS", "Peso argentino (ARS)"]] as const;
const ZONAS = [["America/Asuncion", "América/Asunción (UTC-3)"], ["America/Argentina/Buenos_Aires", "América/Buenos Aires (UTC-3)"], ["America/Sao_Paulo", "América/São Paulo (UTC-3)"]] as const;
const CLAVES = ["nombre_comercial", "razon_social", "ruc", "telefono", "email", "direccion", "moneda", "zona_horaria", "prefijo_ot", "dias_alerta"] as const;

function ConfigPage() {
  const q = useConsulta<Row>("empresa");
  return (
    <div>
      <PageHeader title="Configuración" description="Datos de tu empresa y preferencias del sistema." />
      {q.isPending ? (
        <div role="status" aria-busy="true" aria-label="Cargando la configuración" className="grid max-w-4xl gap-4 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" /><Skeleton className="h-80 w-full" />
        </div>
      ) : q.isError ? (
        <div role="alert" className="panel flex max-w-4xl flex-col items-center gap-3 px-4 py-14 text-center">
          <TriangleAlert className="size-8 text-destructive" />
          <div><p className="font-medium">No pudimos cargar la configuración</p><p className="mt-1 text-sm text-muted-foreground">{mensajeError(q.error)}</p></div>
          <Button variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>
            {q.isFetching ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Reintentar
          </Button>
        </div>
      ) : <ConfigForm key={JSON.stringify(q.data)} empresa={q.data} />}
    </div>
  );
}

function ConfigForm({ empresa }: { empresa: Row }) {
  const { isAdmin } = usePermisos();
  const refrescar = useRefrescar();
  const [data, setData] = useState<Record<string, string>>(() => Object.fromEntries(CLAVES.map((k) => [k, empresa[k] == null ? "" : String(empresa[k])])));
  const [err, setErr] = useState<string | null>(null);
  const set = (k: string, v: string) => setData((d) => ({ ...d, [k]: v }));

  const guardar = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<Row>("empresa", { method: "PUT", body }),
    onSuccess: () => refrescar(),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardar.isPending || !isAdmin) return;
    setErr(null);
    if (!data["nombre_comercial"]?.trim()) return setErr("El nombre comercial es obligatorio.");
    if (!data["prefijo_ot"]?.trim()) return setErr("El prefijo de órdenes es obligatorio.");
    const dias = data["dias_alerta"]?.trim() ?? "";
    if (!/^\d+$/.test(dias)) return setErr("Los días de anticipación deben ser un número entero, 0 o más.");
    if (data["email"]?.trim() && !/^\S+@\S+\.\S+$/.test(data["email"].trim())) return setErr("Ingresá un email válido.");

    const body: Record<string, unknown> = {};
    for (const k of CLAVES) {
      const raw = (data[k] ?? "").trim();
      const val = k === "dias_alerta" ? Number(raw) : raw === "" ? null : raw;
      if (val !== (empresa[k] ?? null)) body[k] = val;
    }
    if (!Object.keys(body).length) return void toast.info("No hay cambios para guardar");
    try {
      await guardar.mutateAsync(body);
      toast.success("Configuración guardada");
    } catch (e2) { setErr(mensajeError(e2)); }
  };

  const ro = !isAdmin;
  return (
    <form onSubmit={submit} noValidate aria-busy={guardar.isPending} className="grid max-w-4xl gap-4 lg:grid-cols-2">
      {ro && <p className="rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground lg:col-span-2">Solo el Administrador puede modificar los datos de la empresa.</p>}
      <Panel title="Datos de la empresa">
        <div className="space-y-4 p-5">
          <Field id="nombre_comercial" label="Nombre comercial" required><Input id="nombre_comercial" value={data["nombre_comercial"]} onChange={(e) => set("nombre_comercial", e.target.value)} disabled={ro} /></Field>
          <Field id="razon_social" label="Razón social"><Input id="razon_social" value={data["razon_social"]} onChange={(e) => set("razon_social", e.target.value)} disabled={ro} /></Field>
          <Field id="ruc" label="RUC"><Input id="ruc" value={data["ruc"]} onChange={(e) => set("ruc", e.target.value)} disabled={ro} /></Field>
          <Field id="telefono" label="Teléfono"><Input id="telefono" value={data["telefono"]} onChange={(e) => set("telefono", e.target.value)} disabled={ro} /></Field>
          <Field id="email" label="Email"><Input id="email" type="email" value={data["email"]} onChange={(e) => set("email", e.target.value)} disabled={ro} /></Field>
          <Field id="direccion" label="Dirección"><Input id="direccion" value={data["direccion"]} onChange={(e) => set("direccion", e.target.value)} disabled={ro} /></Field>
        </div>
      </Panel>
      <Panel title="Preferencias">
        <div className="space-y-4 p-5">
          <Field id="moneda" label="Moneda">
            <select id="moneda" className={sel} value={data["moneda"]} onChange={(e) => set("moneda", e.target.value)} disabled={ro}>
              {MONEDAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field id="zona_horaria" label="Zona horaria">
            <select id="zona_horaria" className={sel} value={data["zona_horaria"]} onChange={(e) => set("zona_horaria", e.target.value)} disabled={ro}>
              {ZONAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field id="prefijo_ot" label="Prefijo de órdenes de trabajo" required><Input id="prefijo_ot" maxLength={10} value={data["prefijo_ot"]} onChange={(e) => set("prefijo_ot", e.target.value)} disabled={ro} /></Field>
          <Field id="dias_alerta" label="Días de anticipación para alertas de mantenimiento"><Input id="dias_alerta" inputMode="numeric" value={data["dias_alerta"]} onChange={(e) => set("dias_alerta", e.target.value)} disabled={ro} /></Field>
        </div>
      </Panel>
      <div className="space-y-3 lg:col-span-2">
        {err && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>}
        {isAdmin && <Button type="submit" disabled={guardar.isPending}>{guardar.isPending && <Loader2 className="size-4 animate-spin" />} {guardar.isPending ? "Guardando…" : "Guardar cambios"}</Button>}
      </div>
    </form>
  );
}

function Field({ id, label, required, children }: { id: string; label: string; required?: boolean; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label htmlFor={id}>{label}{required && <span className="text-destructive"> *</span>}</Label>{children}</div>;
}
