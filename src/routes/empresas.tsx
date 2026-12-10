import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { useOpciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

const ESTADOS = ["Activa", "En apertura", "Cerrada"];

export const Route = createFileRoute("/empresas")({
  head: () => seo("Sucursales", "Sucursales y depósitos en GESNOVA."),
  component: Sucursales,
});

function Sucursales() {
  const usuarios = useOpciones("usuarios");
  return (
    <CrudPage
      resource="sucursales" title="Sucursales" entity="sucursal" femenino
      description="Tus sedes, sucursales y depósitos."
      searchKeys={["nombre", "ciudad", "responsable", "direccion"]}
      filterKey="estado" filterOptions={ESTADOS}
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
        { key: "responsable_id", label: "Responsable", type: "select", options: usuarios, blank: "Sin responsable" },
        { key: "empleados", label: "Empleados", type: "number" },
        { key: "estado", label: "Estado", type: "select", options: ESTADOS },
      ]}
    />
  );
}
