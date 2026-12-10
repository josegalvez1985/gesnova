import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Info, Mail } from "lucide-react";
import { toast } from "sonner";
import { CORREO_SOPORTE, MOTIVOS_CORREO, mailtoSoporte, type MotivoCorreo } from "@/lib/constantes";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { CambiarClaveForm } from "@/components/app/CambiarClaveForm";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/perfil")({
  head: () => seo("Mi perfil", "Tus datos de cuenta y cambio de contraseña en GESNOVA."),
  component: PerfilPage,
});

function PerfilPage() {
  const session = useSession();
  const u = session?.usuario;
  const [guardada, setGuardada] = useState(false);
  const [motivo, setMotivo] = useState<MotivoCorreo>("Ayuda");
  // Se arma solo al hacer clic/foco (cliente), nunca en el render del servidor.
  const armarMailto = () =>
    mailtoSoporte(
      motivo,
      [
        `Usuario: ${u?.username ?? ""}`,
        `Empresa: ${u?.empresa ?? ""}`,
        `Rol: ${u?.rol ?? ""}`,
        `Ruta: ${window.location.pathname}`,
        `Navegador: ${navigator.userAgent}`,
      ].join("\n"),
    );
  const copiarCorreo = async () => {
    try {
      await navigator.clipboard.writeText(CORREO_SOPORTE);
      toast.success("Dirección copiada.");
    } catch {
      toast.error(`No pudimos copiarla. Escribí a ${CORREO_SOPORTE}.`);
    }
  };
  const datos: [string, string | undefined][] = [
    ["Nombre", u?.nombre],
    ["Usuario", u?.username],
    ["Correo", u?.email],
    ["Rol", u?.rol],
    ["Empresa", u?.empresa],
  ];

  return (
    <div>
      <PageHeader title="Mi perfil" description="Los datos de tu cuenta y tu contraseña." />
      <div className="grid max-w-4xl gap-4 lg:grid-cols-2">
        <Panel title="Tu cuenta">
          {u ? (
            <dl className="divide-y px-5 text-sm">
              {datos.map(([k, v]) => (
                <div
                  key={k}
                  className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 break-words font-medium sm:text-right">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div
              role="status"
              aria-busy="true"
              aria-label="Cargando tu perfil"
              className="space-y-3 p-5"
            >
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          )}
          <p className="border-t px-5 py-3 text-xs text-muted-foreground">
            Para cambiar estos datos, pedíselo al administrador de tu empresa.
          </p>
        </Panel>

        <Panel title="Cambiar contraseña">
          <div className="space-y-4 p-5">
            {guardada && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-md bg-success/10 px-3 py-2 text-sm"
              >
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                Tu contraseña se actualizó. Cerramos las demás sesiones que tenías abiertas; en esta
                seguís adentro.
              </p>
            )}
            <CambiarClaveForm onDone={() => setGuardada(true)} />
          </div>
        </Panel>

        <Panel title="Ayuda y sugerencias">
          <div className="space-y-4 p-5 text-sm">
            <p className="text-muted-foreground">
              Escribinos si necesitás ayuda, querés proponer algo o encontraste un error.
            </p>
            <label className="block space-y-1.5">
              <span className="font-medium">Motivo</span>
              <select
                value={motivo}
                onChange={(e) => setMotivo(e.target.value as MotivoCorreo)}
                className="h-10 w-full rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 pointer-coarse:min-h-11 pointer-coarse:text-base"
              >
                {MOTIVOS_CORREO.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <a
              href={`mailto:${CORREO_SOPORTE}`}
              onClick={(e) => {
                e.preventDefault();
                window.location.href = armarMailto();
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
            >
              <Mail aria-hidden="true" className="size-4" />
              Escribir correo
            </a>
            <div className="flex flex-wrap items-center gap-2 border-t pt-4 text-muted-foreground">
              <span>¿No se abre tu correo? Escribinos a</span>
              <span className="font-medium text-foreground">{CORREO_SOPORTE}</span>
              <button
                type="button"
                onClick={copiarCorreo}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border px-2.5 font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11"
              >
                <Copy aria-hidden="true" className="size-3.5" />
                Copiar dirección
              </button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
