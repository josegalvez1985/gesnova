import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tecnicos")({
  head: () => seo("Técnicos", "Equipo técnico en GESNOVA."),
  component: () => (
    <CrudPage
      ruta="/tecnicos" title="Técnicos" entity="técnico"
      description="Tu equipo de campo: especialidades, carga de trabajo y rendimiento."
      searchKeys={["nombre", "especialidad", "email"]}
      filterKey="estado" filterOptions={["Disponible", "En campo", "Licencia"]}
      deleteWarning="Sus órdenes y mantenimientos quedarán sin asignar."
      columns={[
        { key: "nombre", label: "Técnico", className: "font-medium" },
        { key: "especialidad", label: "Especialidad", badge: true },
        { key: "email", label: "Email", className: "text-muted-foreground" },
        { key: "ordenes_activas", label: "Órdenes activas", className: "tabular-nums" },
        { key: "rendimiento", label: "Rendimiento", render: (r) => (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Number(r["rendimiento"]) || 0)}%` }} /></div>
            <span className="text-xs tabular-nums text-muted-foreground">{r["rendimiento"]}%</span>
          </div>
        ) },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre completo", required: true },
        { key: "categoria_id", label: "Especialidad", type: "select", required: true, optionsFrom: { ruta: "/categorias", label: "nombre" } },
        { key: "email", label: "Email", type: "email", required: true },
        { key: "rendimiento", label: "Rendimiento (%)", type: "number" },
        { key: "estado", label: "Estado", type: "select", options: ["Disponible", "En campo", "Licencia"] },
      ]}
    />
  ),
});
