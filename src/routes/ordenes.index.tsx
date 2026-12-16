import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { fdate } from "@/lib/format";
import { useMoney } from "@/lib/queries";
import { seo } from "@/lib/seo";

const ESTADOS_OT = ["Abierta", "En progreso", "En espera", "Completada", "Cancelada"];

export const Route = createFileRoute("/ordenes/")({
  head: () => seo("Órdenes de trabajo", "Órdenes de trabajo en GESNOVA."),
  component: OrdenesPage,
});

function OrdenesPage() {
  const navigate = useNavigate();
  const money = useMoney();
  return (
    <CrudPage
      ruta="/ordenes" title="Órdenes de trabajo" entity="orden"
      description="Seguimiento de trabajos: estado, prioridad, técnico asignado y monto."
      searchKeys={["numero", "cliente", "descripcion", "tecnico"]}
      filterKey="estado" filterOptions={ESTADOS_OT}
      onView={(r) => navigate({ to: "/ordenes/$id", params: { id: String(r.id) } })}
      columns={[
        { key: "numero", label: "N°", className: "font-mono text-xs font-medium" },
        { key: "cliente", label: "Cliente", className: "font-medium" },
        { key: "descripcion", label: "Trabajo", className: "max-w-64 truncate text-muted-foreground" },
        { key: "tecnico", label: "Técnico" },
        { key: "fecha_prevista", label: "Fecha prevista", render: (r) => fdate(r["fecha_prevista"]) },
        { key: "prioridad", label: "Prioridad", badge: true },
        { key: "estado", label: "Estado", badge: true },
        { key: "monto", label: "Monto", render: (r) => <span className="tabular-nums">{money(r["monto"])}</span> },
      ]}
      fields={[
        { key: "cliente_id", label: "Cliente", type: "select", required: true, optionsFrom: { ruta: "/clientes", label: "nombre" } },
        { key: "tecnico_id", label: "Técnico asignado", type: "select", nullable: true, emptyLabel: "Sin asignar", optionsFrom: { ruta: "/tecnicos", label: "nombre" } },
        { key: "descripcion", label: "Descripción del trabajo", type: "textarea", required: true },
        { key: "fecha_apertura", label: "Fecha de apertura", type: "date" },
        { key: "fecha_prevista", label: "Fecha prevista", type: "date", nullable: true },
        { key: "prioridad", label: "Prioridad", type: "select", options: ["Baja", "Media", "Alta", "Urgente"], defaultValue: "Media" },
        { key: "estado", label: "Estado", type: "select", options: ESTADOS_OT },
        { key: "monto", label: "Monto", type: "number" },
      ]}
    />
  );
}
