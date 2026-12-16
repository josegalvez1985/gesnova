import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { CambiarClave } from "@/components/app/CambiarClave";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/perfil")({
  head: () => seo("Mi perfil", "Tus datos de usuario y tu contraseña en GESNOVA."),
  component: PerfilPage,
});

function PerfilPage() {
  const yo = useSession();
  const datos: [string, string][] = yo
    ? [["Nombre", yo.nombre], ["Usuario", yo.username], ["Correo", yo.email], ["Rol", yo.rol ?? "Sin rol"], ["Empresa", yo.empresa]]
    : [];

  return (
    <div>
      <PageHeader title="Mi perfil" description="Tus datos de usuario y tu contraseña." />
      <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
        <Panel title="Mis datos">
          {yo ? (
            <dl className="space-y-3 p-5 text-sm">
              {datos.map(([k, v]) => (
                <div key={k} className="grid gap-0.5 sm:grid-cols-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="break-words font-medium sm:col-span-2">{v}</dd>
                </div>
              ))}
              <p className="pt-2 text-xs text-muted-foreground">Para cambiar tu nombre, usuario, correo o rol, pedíselo al administrador de tu empresa.</p>
            </dl>
          ) : (
            <div role="status" aria-label="Cargando perfil" className="p-5"><Skeleton className="h-40" /></div>
          )}
        </Panel>
        <Panel title="Cambiar mi contraseña"><CambiarClave /></Panel>
      </div>
    </div>
  );
}
