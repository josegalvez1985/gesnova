import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { fdate } from "@/lib/format";
import { useOpciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/mantenimiento")({
  head: () => seo("Mantenimiento", "Planes de mantenimiento en GESNOVA."),
  component: Mantenimiento,
});

function Mantenimiento() {
  const equipos = useOpciones("equipos", (r) => `${r["nombre"]} · ${r["codigo"]}`);
  const tecnicos = useOpciones("tecnicos");
  return (
    <CrudPage
      resource="mantenimientos" title="Mantenimiento" entity="mantenimiento"
      description="Planes preventivos por equipo: frecuencia, responsable y próxima visita."
      searchKeys={["equipo", "cliente", "tecnico"]}
      filterKey="estado_actual" filterOptions={["Programado", "Vencido", "Realizado"]}
      columns={[
        { key: "equipo", label: "Equipo", className: "font-medium" },
        { key: "cliente", label: "Cliente", className: "text-muted-foreground" },
        { key: "frecuencia", label: "Frecuencia", badge: true },
        { key: "fecha_proximo", label: "Próximo", render: (r) => fdate(r["fecha_proximo"]) },
        { key: "fecha_ultimo", label: "Último", render: (r) => <span className="text-muted-foreground">{fdate(r["fecha_ultimo"])}</span> },
        { key: "tecnico", label: "Técnico" },
        { key: "estado_actual", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "equipo_id", label: "Equipo", type: "select", options: equipos, required: true, full: true },
        { key: "tecnico_id", label: "Técnico asignado", type: "select", options: tecnicos, blank: "Sin asignar" },
        { key: "frecuencia", label: "Frecuencia", type: "select", options: ["Mensual", "Trimestral", "Semestral", "Anual"] },
        { key: "fecha_proximo", label: "Próximo mantenimiento", type: "date", required: true },
        { key: "fecha_ultimo", label: "Último mantenimiento", type: "date" },
        { key: "estado", label: "Estado", type: "select", options: ["Programado", "Vencido", "Realizado"] },
      ]}
    />
  );
}
