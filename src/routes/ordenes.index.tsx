import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { ESTADOS_OT, PRIORIDADES } from "@/lib/constantes";
import { fdate, money } from "@/lib/format";
import { useOpciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ordenes/")({
  head: () => seo("Órdenes de trabajo", "Órdenes de trabajo en GESNOVA."),
  component: OrdenesPage,
});

function OrdenesPage() {
  const navigate = useNavigate();
  const clientes = useOpciones("clientes");
  const tecnicos = useOpciones("tecnicos");
  return (
    <CrudPage
      resource="ordenes" title="Órdenes de trabajo" entity="orden" femenino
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
        { key: "numero", label: "N° de orden", hint: "Si lo dejás vacío, se genera solo con el prefijo de tu empresa." },
        { key: "cliente_id", label: "Cliente", type: "select", options: clientes, required: true },
        { key: "descripcion", label: "Descripción del trabajo", type: "textarea", required: true },
        { key: "tecnico_id", label: "Técnico asignado", type: "select", options: tecnicos, blank: "Sin asignar" },
        { key: "fecha_apertura", label: "Fecha de apertura", type: "date" },
        { key: "fecha_prevista", label: "Fecha prevista", type: "date" },
        { key: "fecha_cierre", label: "Fecha de cierre", type: "date" },
        { key: "prioridad", label: "Prioridad", type: "select", options: PRIORIDADES, defecto: "Media" },
        { key: "estado", label: "Estado", type: "select", options: ESTADOS_OT },
        { key: "monto", label: "Monto", type: "number" },
      ]}
    />
  );
}
