import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { useOpciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tecnicos")({
  head: () => seo("Técnicos", "Equipo técnico en GESNOVA."),
  component: Tecnicos,
});

function Tecnicos() {
  const categorias = useOpciones("categorias");
  const usuarios = useOpciones("usuarios");
  return (
    <CrudPage
      resource="tecnicos" title="Técnicos" entity="técnico"
      description="Tu equipo de campo: especialidades, carga de trabajo y rendimiento."
      searchKeys={["nombre", "especialidad", "email"]}
      filterKey="estado" filterOptions={["Disponible", "En campo", "Licencia"]}
      columns={[
        { key: "nombre", label: "Técnico", className: "font-medium" },
        { key: "especialidad", label: "Especialidad", badge: true },
        { key: "email", label: "Email", className: "text-muted-foreground" },
        { key: "ordenes_activas", label: "Órdenes activas", className: "tabular-nums" },
        { key: "rendimiento", label: "Rendimiento", render: (r) => {
          const v = Math.max(0, Math.min(100, Number(r["rendimiento"] ?? 0)));
          return (
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${v}%` }} /></div>
              <span className="text-xs tabular-nums text-muted-foreground">{Math.round(v)}%</span>
            </div>
          );
        } },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre completo", required: true },
        { key: "categoria_id", label: "Especialidad", type: "select", options: categorias, required: true },
        { key: "email", label: "Email", type: "email", required: true },
        { key: "usuario_id", label: "Usuario del sistema", type: "select", options: usuarios, blank: "Sin usuario" },
        { key: "rendimiento", label: "Rendimiento (%)", type: "number", max: 100 },
        { key: "estado", label: "Estado", type: "select", options: ["Disponible", "En campo", "Licencia"] },
      ]}
    />
  );
}
