import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { fdate } from "@/lib/format";
import { seo } from "@/lib/seo";

const ESTADOS = ["Programado", "Vencido", "Realizado"];

export const Route = createFileRoute("/mantenimiento")({
  head: () => seo("Mantenimiento", "Planes de mantenimiento en GESNOVA."),
  component: () => (
    <CrudPage
      ruta="/mantenimientos" title="Mantenimiento" entity="mantenimiento"
      description="Planes preventivos por equipo: frecuencia, responsable y próxima visita."
      searchKeys={["equipo", "cliente", "tecnico"]}
      filterKey="estado_actual" filterOptions={ESTADOS}
      columns={[
        { key: "equipo", label: "Equipo", className: "font-medium" },
        { key: "cliente", label: "Cliente", className: "text-muted-foreground" },
        { key: "frecuencia", label: "Frecuencia", badge: true },
        { key: "fecha_proximo", label: "Próximo", render: (r) => fdate(r["fecha_proximo"]) },
        { key: "fecha_ultimo", label: "Último", render: (r) => <span className="text-muted-foreground">{fdate(r["fecha_ultimo"])}</span> },
        { key: "tecnico", label: "Técnico", render: (r) => r["tecnico"] || "Sin asignar" },
        { key: "estado_actual", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "equipo_id", label: "Equipo", type: "select", required: true, full: true,
          optionsFrom: { ruta: "/equipos", label: (r) => `${r["nombre"]} · ${r["codigo"]}` } },
        { key: "tecnico_id", label: "Técnico asignado", type: "select", nullable: true, emptyLabel: "Sin asignar", optionsFrom: { ruta: "/tecnicos", label: "nombre" } },
        { key: "frecuencia", label: "Frecuencia", type: "select", options: ["Mensual", "Trimestral", "Semestral", "Anual"] },
        { key: "fecha_proximo", label: "Próximo mantenimiento", type: "date", required: true },
        { key: "fecha_ultimo", label: "Último mantenimiento", type: "date", nullable: true },
        { key: "estado", label: "Estado", type: "select", options: ESTADOS },
      ]}
    />
  ),
});
