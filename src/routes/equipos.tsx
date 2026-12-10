import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { useOpciones } from "@/lib/queries";
import { seo } from "@/lib/seo";

const ESTADOS = ["Operativo", "En mantenimiento", "Fuera de servicio"];

export const Route = createFileRoute("/equipos")({
  head: () => seo("Equipos", "Equipos instalados en GESNOVA."),
  component: Equipos,
});

function Equipos() {
  const categorias = useOpciones("categorias");
  const clientes = useOpciones("clientes");
  return (
    <CrudPage
      resource="equipos" title="Equipos" entity="equipo"
      description="Equipos instalados en clientes, con marca, serie y estado operativo."
      searchKeys={["nombre", "codigo", "cliente", "serie", "marca"]}
      filterKey="estado" filterOptions={ESTADOS}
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
        { key: "categoria_id", label: "Categoría", type: "select", options: categorias, required: true },
        { key: "marca", label: "Marca" },
        { key: "modelo", label: "Modelo" },
        { key: "serie", label: "N° de serie" },
        { key: "cliente_id", label: "Cliente", type: "select", options: clientes, required: true },
        { key: "estado", label: "Estado", type: "select", options: ESTADOS },
      ]}
    />
  );
}
