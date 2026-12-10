import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, CalendarDays, User, Building2, Wrench, Wallet, Trash2, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ApiError, mensajeError } from "@/lib/api";
import { usePermisos } from "@/lib/auth";
import { ESTADOS_OT } from "@/lib/constantes";
import { fdate, money } from "@/lib/format";
import { useCrud, useDetalle } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ordenes/$id")({
  head: () => seo("Detalle de orden", "Detalle de orden de trabajo en GESNOVA."),
  component: OrdenDetalle,
});

function OrdenDetalle() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { canWrite } = usePermisos();
  const q = useDetalle("ordenes", id);
  const { actualizar, eliminar } = useCrud("ordenes");
  const [confirmar, setConfirmar] = useState(false);
  const ot = q.data;

  if (q.isPending) {
    return (
      <div role="status" aria-busy="true" aria-label="Cargando la orden" className="space-y-4">
        <Skeleton className="h-10 w-72" /><Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (q.isError || !ot) {
    const noExiste = q.error instanceof ApiError && q.error.status === 404;
    return (
      <div>
        <PageHeader title={noExiste ? "Orden no encontrada" : "No pudimos cargar la orden"}
          description={noExiste ? "La orden que buscás no existe o fue eliminada." : mensajeError(q.error)} />
        <div role={noExiste ? undefined : "alert"} className="flex flex-wrap gap-2">
          {!noExiste && (
            <Button onClick={() => q.refetch()} disabled={q.isFetching}>
              {q.isFetching ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Reintentar
            </Button>
          )}
          <Button asChild variant="outline"><Link to="/ordenes"><ArrowLeft className="size-4" /> Volver a órdenes</Link></Button>
        </div>
       
      </div>
    );
  }

  const cambiarEstado = async (estado: string) => {
    try {
      await actualizar.mutateAsync({ id: ot.id, body: { estado } });
      toast.success(`Estado: ${estado}`);
    } catch (e) { toast.error(mensajeError(e)); }
  };

  const avanzar = () => {
    const flujo = ["Abierta", "En progreso", "En espera", "Completada"];
    const next = flujo[flujo.indexOf(ot["estado"]) + 1];
    if (next) void cambiarEstado(next);
  };

  const borrar = async () => {
    try {
      await eliminar.mutateAsync(ot.id);
      toast.success("Orden eliminada");
      navigate({ to: "/ordenes" });
    } catch (e) { toast.error(mensajeError(e)); setConfirmar(false); }
  };

  const ocupado = actualizar.isPending || eliminar.isPending;
  const abierta = ot["estado"] !== "Completada" && ot["estado"] !== "Cancelada";

  return (
    <div>
      <PageHeader
        title={`${ot["numero"]} — ${ot["cliente"]}`}
        description={ot["descripcion"]}
        actions={
          <>
            <Button variant="outline" asChild><Link to="/ordenes"><ArrowLeft className="size-4" /> Volver</Link></Button>
            {canWrite && abierta && (
              <Button onClick={avanzar} disabled={ocupado}>{actualizar.isPending && <Loader2 className="size-4 animate-spin" />} Avanzar estado</Button>
            )}
            {canWrite && (
              <Button variant="outline" className="text-destructive hover:text-destructive" disabled={ocupado} onClick={() => setConfirmar(true)}>
                <Trash2 className="size-4" /> Eliminar
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Resumen" className="lg:col-span-2">
          <dl className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
            <Item icon={Building2} label="Cliente" value={ot["cliente"]} />
            <Item icon={User} label="Técnico asignado" value={ot["tecnico"] || "Sin asignar"} />
            <Item icon={CalendarDays} label="Apertura" value={fdate(ot["fecha_apertura"])} />
            <Item icon={CalendarDays} label="Fecha prevista" value={fdate(ot["fecha_prevista"])} />
            {ot["fecha_cierre"] && <Item icon={CalendarDays} label="Cierre" value={fdate(ot["fecha_cierre"])} />}
            <Item icon={Wrench} label="Trabajo" value={ot["descripcion"]} full />
            <Item icon={Wallet} label="Monto" value={money(ot["monto"])} />
          </dl>
        </Panel>
        <Panel title="Estado">
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Estado actual</span><StatusBadge value={ot["estado"]} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Prioridad</span><StatusBadge value={ot["prioridad"]} />
            </div>
            {canWrite && (
              <div className="border-t pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Cambiar estado</p>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cambiar estado">
                  {ESTADOS_OT.map((e) => (
                    <button key={e} disabled={ocupado} aria-pressed={ot["estado"] === e} onClick={() => void cambiarEstado(e)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 pointer-coarse:min-h-11 pointer-coarse:px-3 pointer-coarse:text-sm ${ot["estado"] === e ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <AlertDialog open={confirmar} onOpenChange={(o) => !o && !eliminar.isPending && setConfirmar(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta orden?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará “{ot["numero"]}”.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" disabled={eliminar.isPending}
              onClick={(e) => { e.preventDefault(); void borrar(); }}>
              {eliminar.isPending && <Loader2 className="size-4 animate-spin" />} Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Item({ icon: Icon, label, value, full }: { icon: typeof User; label: string; value: string; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground"><Icon className="size-3.5" />{label}</dt>
      <dd className="mt-1 text-sm font-medium">{value}</dd>
    </div>
  );
}
