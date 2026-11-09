import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/configuracion")({
  head: () => seo("Configuración", "Configuración de la empresa en GESNOVA."),
  component: ConfigPage,
});

const sel = "h-9 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30";

function ConfigPage() {
  const [empresa, setEmpresa] = useState(() => {
    try { return JSON.parse(localStorage.getItem("gesnova:config") || "null") ?? defaults; } catch { return defaults; }
  });

  const set = (k: string, v: string) => setEmpresa({ ...empresa, [k]: v });
  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("gesnova:config", JSON.stringify(empresa));
    toast.success("Configuración guardada");
  };

  return (
    <div>
      <PageHeader title="Configuración" description="Datos de tu empresa y preferencias del sistema." />
      <form onSubmit={guardar} className="grid max-w-4xl gap-4 lg:grid-cols-2">
        <Panel title="Datos de la empresa">
          <div className="space-y-4 p-5">
            <Field label="Nombre comercial"><Input value={empresa.nombre} onChange={(e) => set("nombre", e.target.value)} /></Field>
            <Field label="RUC"><Input value={empresa.ruc} onChange={(e) => set("ruc", e.target.value)} /></Field>
            <Field label="Teléfono"><Input value={empresa.telefono} onChange={(e) => set("telefono", e.target.value)} /></Field>
            <Field label="Email"><Input type="email" value={empresa.email} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label="Dirección"><Input value={empresa.direccion} onChange={(e) => set("direccion", e.target.value)} /></Field>
          </div>
        </Panel>
        <Panel title="Preferencias">
          <div className="space-y-4 p-5">
            <Field label="Moneda">
              <select className={sel} value={empresa.moneda} onChange={(e) => set("moneda", e.target.value)}>
                <option>Guaraní (₲)</option><option>Dólar (USD)</option><option>Peso argentino (ARS)</option>
              </select>
            </Field>
            <Field label="Zona horaria">
              <select className={sel} value={empresa.zona} onChange={(e) => set("zona", e.target.value)}>
                <option>América/Asunción (UTC-3)</option><option>América/Buenos Aires (UTC-3)</option><option>América/São Paulo (UTC-3)</option>
              </select>
            </Field>
            <Field label="Prefijo de órdenes de trabajo"><Input value={empresa.prefijoOT} onChange={(e) => set("prefijoOT", e.target.value)} /></Field>
            <Field label="Días de anticipación para alertas de mantenimiento"><Input inputMode="numeric" value={empresa.diasAlerta} onChange={(e) => set("diasAlerta", e.target.value)} /></Field>
          </div>
        </Panel>
        <div className="lg:col-span-2">
          <Button type="submit">Guardar cambios</Button>
        </div>
      </form>
    </div>
  );
}

const defaults = {
  nombre: "GESNOVA Servicios Técnicos", ruc: "80012345-6", telefono: "+595 21 600 100",
  email: "contacto@gesnova.app", direccion: "Av. Mcal. López 3420, Asunción",
  moneda: "Guaraní (₲)", zona: "América/Asunción (UTC-3)", prefijoOT: "OT-", diasAlerta: "7",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}
