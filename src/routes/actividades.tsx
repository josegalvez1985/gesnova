import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { fdate } from "@/lib/format";
import { seo } from "@/lib/seo";

const TIPOS = ["Visita", "Llamada", "Administrativo", "Reunión"];

export const Route = createFileRoute("/actividades")({
  head: () => seo("Actividades", "Actividades y seguimiento en GESNOVA."),
  component: () => (
    <CrudPage
      ruta="/actividades" title="Actividades" entity="actividad"
      description="Visitas, llamadas y tareas de seguimiento del equipo."
      searchKeys={["titulo", "responsable"]}
      filterKey="tipo" filterOptions={TIPOS}
      columns={[
        { key: "titulo", label: "Actividad", className: "font-medium" },
        { key: "tipo", label: "Tipo", badge: true },
        { key: "responsable", label: "Responsable" },
        { key: "fecha", label: "Fecha", render: (r) => fdate(r["fecha"]) },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "titulo", label: "Título", required: true, full: true },
        { key: "tipo", label: "Tipo", type: "select", options: TIPOS },
        { key: "tecnico_id", label: "Responsable", type: "select", required: true, optionsFrom: { ruta: "/tecnicos", label: "nombre" } },
        { key: "fecha", label: "Fecha", type: "date", required: true },
        { key: "estado", label: "Estado", type: "select", options: ["Pendiente", "En curso", "Completada"] },
      ]}
    />
  ),
});
