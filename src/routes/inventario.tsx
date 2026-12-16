import { createFileRoute } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { CrudPage } from "@/components/app/CrudPage";
import { useMoney } from "@/lib/queries";
import { seo } from "@/lib/seo";

const CATEGORIAS = ["Repuestos", "Insumos", "Herramientas"];

export const Route = createFileRoute("/inventario")({
  head: () => seo("Inventario", "Stock de repuestos e insumos en GESNOVA."),
  component: InventarioPage,
});

function InventarioPage() {
  const money = useMoney();
  return (
    <CrudPage
      ruta="/productos" title="Inventario" entity="producto"
      description="Stock de repuestos, insumos y herramientas. Se destacan los productos bajo el mínimo."
      searchKeys={["descripcion", "codigo", "categoria"]}
      filterKey="categoria" filterOptions={CATEGORIAS}
      columns={[
        { key: "codigo", label: "Código", className: "font-mono text-xs text-muted-foreground" },
        { key: "descripcion", label: "Producto", className: "font-medium" },
        { key: "categoria", label: "Categoría", badge: true },
        { key: "stock", label: "Stock", render: (r) => (
          <span className="flex items-center gap-1.5 tabular-nums">
            {r["alerta"] === "Stock bajo" && <TriangleAlert className="size-3.5 text-chart-5" aria-label="Stock bajo" />}
            {r["stock"]}
          </span>
        ) },
        { key: "minimo", label: "Mínimo", className: "tabular-nums text-muted-foreground" },
        { key: "precio", label: "Precio", render: (r) => <span className="tabular-nums">{money(r["precio"])}</span> },
        { key: "alerta", label: "Alerta", badge: true },
      ]}
      fields={[
        { key: "codigo", label: "Código", required: true },
        { key: "descripcion", label: "Descripción", required: true, full: true },
        { key: "categoria", label: "Categoría", type: "select", options: CATEGORIAS },
        { key: "stock", label: "Stock actual", type: "number", required: true },
        { key: "minimo", label: "Stock mínimo", type: "number" },
        { key: "precio", label: "Precio unitario", type: "number", required: true },
      ]}
    />
  );
}
