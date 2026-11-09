import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { equipos } from "@/data/mock";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/equipos")({
  head: () => seo("Equipos", "Equipos instalados en GESNOVA."),
  component: () => (
    <CrudPage
      storeKey="equipos" seed={equipos} title="Equipos" entity="equipo"
      description="Equipos instalados en clientes, con marca, serie y estado operativo."
      searchKeys={["nombre", "codigo", "cliente", "serie", "marca"]}
      filterKey="estado" filterOptions={["Operativo", "En mantenimiento", "Fuera de servicio"]}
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
        { key: "categoria", label: "Categoría", type: "select", options: ["Climatización", "Electricidad", "Refrigeración", "Ascensores", "Redes", "Plomería"] },
        { key: "marca", label: "Marca" },
        { key: "modelo", label: "Modelo" },
        { key: "serie", label: "N° de serie" },
        { key: "cliente", label: "Cliente", required: true },
        { key: "estado", label: "Estado", type: "select", options: ["Operativo", "En mantenimiento", "Fuera de servicio"] },
      ]}
    />
  ),
});
