import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/clientes")({
  head: () => seo("Clientes", "Gestión de clientes en GESNOVA."),
  component: () => (
    <CrudPage
      resource="clientes" title="Clientes" entity="cliente"
      description="Empresas y particulares que contratan tus servicios."
      searchKeys={["nombre", "contacto", "email", "ciudad"]}
      filterKey="estado" filterOptions={["Activo", "Inactivo"]}
      columns={[
        { key: "nombre", label: "Cliente", className: "font-medium" },
        { key: "contacto", label: "Contacto" },
        { key: "email", label: "Email", className: "text-muted-foreground" },
        { key: "telefono", label: "Teléfono", className: "text-muted-foreground" },
        { key: "ciudad", label: "Ciudad" },
        { key: "tipo", label: "Tipo", badge: true },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre / Razón social", required: true },
        { key: "contacto", label: "Persona de contacto", required: true },
        { key: "email", label: "Email", type: "email", required: true },
        { key: "telefono", label: "Teléfono" },
        { key: "ciudad", label: "Ciudad" },
        { key: "tipo", label: "Tipo", type: "select", options: ["Empresa", "Particular"] },
        { key: "estado", label: "Estado", type: "select", options: ["Activo", "Inactivo"] },
        { key: "fecha_alta", label: "Fecha de alta", type: "date", hint: "Si la dejás vacía, se usa la fecha de hoy." },
      ]}
    />
  ),
});
