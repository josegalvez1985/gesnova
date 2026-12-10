import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BRAND } from "@/lib/brand";
import { useSession } from "@/lib/auth";
import { useLogout } from "@/lib/queries";
import { CambiarClaveForm } from "@/components/app/CambiarClaveForm";

export const Route = createFileRoute("/cambiar-clave")({
  head: () => ({ meta: [{ title: "Cambiar contraseña — GESNOVA" }] }),
  component: CambiarClavePage,
});

function CambiarClavePage() {
  const navigate = useNavigate();
  const session = useSession();
  const salir = useLogout();
  const obligatorio = !!session?.usuario.cambiar_clave;
  const btn = "min-h-9 text-sm text-muted-foreground hover:underline pointer-coarse:min-h-11";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-sidebar-primary to-teal font-bold text-sidebar-primary-foreground">G</div>
          <span className="font-bold tracking-[0.18em]">{BRAND.name}</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold">{obligatorio ? "Definí tu contraseña" : "Cambiar contraseña"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {obligatorio
              ? "Ingresaste con una contraseña provisoria. Elegí una nueva para seguir usando GESNOVA."
              : "Ingresá tu contraseña actual y elegí una nueva."}
          </p>
        </div>
        <CambiarClaveForm obligatorio={obligatorio} onDone={() => navigate({ to: "/" })}>
          <div className="text-center">
            {obligatorio ? (
              <button type="button" onClick={() => { void salir(); }} className={btn}>Cerrar sesión</button>
            ) : (
              <button type="button" onClick={() => navigate({ to: "/" })} className={btn}>Volver</button>
            )}
          </div>
        </CambiarClaveForm>
      </div>
    </div>
  );
}
