import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/proveedores")({
  head: () => seo("Proveedores", "Proveedores en GESNOVA."),
  component: () => (
    <CrudPage
      ruta="/proveedores" title="Proveedores" entity="proveedor"
      description="Empresas que te abastecen de repuestos e insumos."
      searchKeys={["nombre", "rubro", "contacto", "email"]}
      filterKey="estado" filterOptions={["Activo", "Inactivo"]}
      columns={[
        { key: "nombre", label: "Proveedor", className: "font-medium" },
        { key: "rubro", label: "Rubro", badge: true },
        { key: "contacto", label: "Contacto" },
        { key: "telefono", label: "Teléfono", className: "text-muted-foreground" },
        { key: "email", label: "Email", className: "text-muted-foreground" },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre", required: true },
        { key: "categoria_id", label: "Rubro", type: "select", required: true, optionsFrom: { ruta: "/categorias", label: "nombre" } },
        { key: "contacto", label: "Persona de contacto", nullable: true },
        { key: "telefono", label: "Teléfono", nullable: true },
        { key: "email", label: "Email", type: "email", nullable: true },
        { key: "estado", label: "Estado", type: "select", options: ["Activo", "Inactivo"] },
      ]}
    />
  ),
});
