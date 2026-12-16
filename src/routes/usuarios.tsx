import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { useSession } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/usuarios")({
  head: () => seo("Usuarios", "Usuarios y roles en GESNOVA."),
  component: UsuariosPage,
});

function UsuariosPage() {
  const u = useSession();
  return (
    <div>
      <PageHeader title="Usuarios y permisos" description="Personas con acceso al sistema y sus permisos." />
      <Panel>
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
          <ShieldCheck className="size-8 text-muted-foreground opacity-60" aria-hidden="true" />
          <p className="font-medium">La gestión de usuarios todavía no está disponible</p>
          <p className="max-w-md text-sm text-muted-foreground">Por ahora no se pueden invitar ni editar usuarios desde acá. Cuando esté lista, vas a verla en esta pantalla.</p>
        </div>
      </Panel>
      {u && (
        <Panel title="Tu usuario" className="mt-4 max-w-xl">
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Nombre</dt><dd className="mt-1 text-sm font-medium">{u.nombre}</dd></div>
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Usuario</dt><dd className="mt-1 text-sm font-medium">{u.username}</dd></div>
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Email</dt><dd className="mt-1 break-all text-sm font-medium">{u.email}</dd></div>
            <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Rol</dt><dd className="mt-1 text-sm font-medium">{u.rol ? <StatusBadge value={u.rol} /> : "Sin rol asignado"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Empresa</dt><dd className="mt-1 text-sm font-medium">{u.empresa}</dd></div>
          </dl>
        </Panel>
      )}
    </div>
  );
}
