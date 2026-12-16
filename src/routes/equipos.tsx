import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/equipos")({
  head: () => seo("Equipos", "Equipos instalados en GESNOVA."),
  component: () => (
    <CrudPage
      ruta="/equipos" title="Equipos" entity="equipo"
      description="Equipos instalados en clientes, con marca, serie y estado operativo."
      searchKeys={["nombre", "codigo", "cliente", "serie", "marca"]}
      filterKey="estado" filterOptions={["Operativo", "En mantenimiento", "Fuera de servicio"]}
      deleteWarning="También se eliminarán los mantenimientos de este equipo."
      columns={[
        { key: "codigo", label: "Código", className: "font-mono text-xs text-muted-foreground" },
        { key: "nombre", label: "Equipo", className: "font-medium" },
        { key: "categoria", label: "Categoría", badge: true },
        { key: "marca", label: "Marca" },
        { key: "cliente", label: "Cliente", className: "text-muted-foreground" },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "codigo", label: "Código", required: true },
        { key: "nombre", label: "Nombre del equipo", required: true },
        { key: "categoria_id", label: "Categoría", type: "select", required: true, optionsFrom: { ruta: "/categorias", label: "nombre" } },
        { key: "cliente_id", label: "Cliente", type: "select", required: true, optionsFrom: { ruta: "/clientes", label: "nombre" } },
        { key: "marca", label: "Marca", nullable: true },
        { key: "modelo", label: "Modelo", nullable: true },
        { key: "serie", label: "N° de serie", nullable: true },
        { key: "estado", label: "Estado", type: "select", options: ["Operativo", "En mantenimiento", "Fuera de servicio"] },
      ]}
    />
  ),
});
