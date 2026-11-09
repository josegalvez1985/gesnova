import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { sucursales } from "@/data/mock";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/empresas")({
  head: () => seo("Sucursales", "Sucursales y depósitos en GESNOVA."),
  component: () => (
    <CrudPage
      storeKey="sucursales" seed={sucursales} title="Sucursales" entity="sucursal"
      description="Tus sedes, sucursales y depósitos."
      searchKeys={["nombre", "ciudad", "responsable", "direccion"]}
      filterKey="estado" filterOptions={["Activa", "En apertura", "Cerrada"]}
      columns={[
        { key: "nombre", label: "Sucursal", className: "font-medium" },
        { key: "ciudad", label: "Ciudad" },
        { key: "direccion", label: "Dirección", className: "text-muted-foreground" },
        { key: "responsable", label: "Responsable" },
        { key: "empleados", label: "Empleados", className: "tabular-nums" },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre", required: true },
        { key: "ciudad", label: "Ciudad", required: true },
        { key: "direccion", label: "Dirección", full: true },
        { key: "responsable", label: "Responsable" },
        { key: "empleados", label: "Empleados", type: "number" },
        { key: "estado", label: "Estado", type: "select", options: ["Activa", "En apertura", "Cerrada"] },
      ]}
    />
  ),
});
