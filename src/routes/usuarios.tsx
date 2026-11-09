import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { usuarios } from "@/data/mock";
import { fdate } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/usuarios")({
  head: () => seo("Usuarios", "Usuarios y roles en GESNOVA."),
  component: () => (
    <CrudPage
      storeKey="usuarios" seed={usuarios} title="Usuarios" entity="usuario"
      description="Personas con acceso al sistema y sus permisos."
      searchKeys={["nombre", "email", "rol"]}
      filterKey="rol" filterOptions={["Administrador", "Supervisor", "Técnico", "Administrativo", "Solo lectura"]}
      columns={[
        { key: "nombre", label: "Usuario", className: "font-medium" },
        { key: "email", label: "Email", className: "text-muted-foreground" },
        { key: "rol", label: "Rol", badge: true },
        { key: "ultimoAcceso", label: "Último acceso", render: (r) => fdate(r["ultimoAcceso"]) },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre completo", required: true },
        { key: "email", label: "Email", type: "email", required: true },
        { key: "rol", label: "Rol", type: "select", options: ["Administrador", "Supervisor", "Técnico", "Administrativo", "Solo lectura"] },
        { key: "estado", label: "Estado", type: "select", options: ["Activo", "Suspendido"] },
      ]}
    />
  ),
});
