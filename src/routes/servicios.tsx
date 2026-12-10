import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { money } from "@/lib/format";
import { useOpciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/servicios")({
  head: () => seo("Servicios", "Catálogo de servicios en GESNOVA."),
  component: Servicios,
});

function Servicios() {
  const categorias = useOpciones("categorias");
  return (
    <CrudPage
      resource="servicios" title="Servicios" entity="servicio"
      description="Catálogo de servicios ofrecidos, con precios y duración estimada."
      searchKeys={["nombre", "descripcion", "categoria"]}
      filterKey="categoria" filterOptions={categorias.map((c) => c.label)}
      columns={[
        { key: "nombre", label: "Servicio", className: "font-medium" },
        { key: "categoria", label: "Categoría", badge: true },
        { key: "duracion", label: "Duración", className: "text-muted-foreground" },
        { key: "precio", label: "Precio", render: (r) => <span className="font-medium tabular-nums">{money(r["precio"])}</span> },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre del servicio", required: true, full: true },
        { key: "descripcion", label: "Descripción", type: "textarea" },
        { key: "categoria_id", label: "Categoría", type: "select", options: categorias, required: true },
        { key: "duracion", label: "Duración estimada" },
        { key: "precio", label: "Precio", type: "number", required: true },
        { key: "estado", label: "Estado", type: "select", options: ["Activo", "Inactivo"] },
      ]}
    />
  );
}
