import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { mantenimientos } from "@/data/mock";
import { fdate } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/mantenimiento")({
  head: () => seo("Mantenimiento", "Planes de mantenimiento en GESNOVA."),
  component: () => (
    <CrudPage
      storeKey="mantenimientos" seed={mantenimientos} title="Mantenimiento" entity="mantenimiento"
      description="Planes preventivos por equipo: frecuencia, responsable y próxima visita."
      searchKeys={["equipo", "cliente", "tecnico"]}
      filterKey="estado" filterOptions={["Programado", "Vencido", "Realizado"]}
      columns={[
        { key: "equipo", label: "Equipo", className: "font-medium" },
        { key: "cliente", label: "Cliente", className: "text-muted-foreground" },
        { key: "frecuencia", label: "Frecuencia", badge: true },
        { key: "proximo", label: "Próximo", render: (r) => fdate(r["proximo"]) },
        { key: "ultimo", label: "Último", render: (r) => <span className="text-muted-foreground">{fdate(r["ultimo"])}</span> },
        { key: "tecnico", label: "Técnico" },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "equipo", label: "Equipo", required: true, full: true },
        { key: "cliente", label: "Cliente", required: true },
        { key: "tecnico", label: "Técnico asignado" },
        { key: "frecuencia", label: "Frecuencia", type: "select", options: ["Mensual", "Trimestral", "Semestral", "Anual"] },
        { key: "proximo", label: "Próximo mantenimiento", type: "date", required: true },
        { key: "ultimo", label: "Último mantenimiento", type: "date" },
        { key: "estado", label: "Estado", type: "select", options: ["Programado", "Vencido", "Realizado"] },
      ]}
    />
  ),
});
