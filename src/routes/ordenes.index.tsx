import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { ordenes, ESTADOS_OT } from "@/data/mock";
import { fdate, money } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ordenes/")({
  head: () => seo("Órdenes de trabajo", "Órdenes de trabajo en GESNOVA."),
  component: OrdenesPage,
});

function OrdenesPage() {
  const navigate = useNavigate();
  return (
    <CrudPage
      storeKey="ordenes" seed={ordenes} title="Órdenes de trabajo" entity="orden"
      description="Seguimiento de trabajos: estado, prioridad, técnico asignado y monto."
      searchKeys={["numero", "cliente", "descripcion", "tecnico"]}
      filterKey="estado" filterOptions={ESTADOS_OT}
      onView={(r) => navigate({ to: "/ordenes/$id", params: { id: r.id } })}
      columns={[
        { key: "numero", label: "N°", className: "font-mono text-xs font-medium" },
        { key: "cliente", label: "Cliente", className: "font-medium" },
        { key: "descripcion", label: "Trabajo", className: "max-w-64 truncate text-muted-foreground" },
        { key: "tecnico", label: "Técnico" },
        { key: "prevista", label: "Fecha prevista", render: (r) => fdate(r["prevista"]) },
        { key: "prioridad", label: "Prioridad", badge: true },
        { key: "estado", label: "Estado", badge: true },
        { key: "monto", label: "Monto", render: (r) => <span className="tabular-nums">{money(r["monto"])}</span> },
      ]}
      fields={[
        { key: "numero", label: "N° de orden", required: true },
        { key: "cliente", label: "Cliente", required: true },
        { key: "descripcion", label: "Descripción del trabajo", type: "textarea", required: true },
        { key: "tecnico", label: "Técnico asignado" },
        { key: "apertura", label: "Fecha de apertura", type: "date" },
        { key: "prevista", label: "Fecha prevista", type: "date" },
        { key: "prioridad", label: "Prioridad", type: "select", options: ["Baja", "Media", "Alta", "Urgente"] },
        { key: "estado", label: "Estado", type: "select", options: ESTADOS_OT },
        { key: "monto", label: "Monto", type: "number" },
      ]}
    />
  );
}
