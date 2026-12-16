import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, CalendarCheck, User, Building2, Wrench, Wallet, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ApiError } from "@/lib/api";
import { fdate } from "@/lib/format";
import { mensajeError, useApiQuery, useMoney, useMutaciones } from "@/lib/queries";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ordenes/$id")({
  head: () => seo("Detalle de orden", "Detalle de orden de trabajo en GESNOVA."),
  component: OrdenDetalle,
});

type Orden = {
  id: number; numero: string; cliente_id: number; cliente: string; tecnico_id: number | null; tecnico: string;
  descripcion: string; fecha_apertura: string; fecha_prevista: string | null; fecha_cierre: string | null;
  prioridad: string; estado: string; monto: number;
};

const FLUJO = ["Abierta", "En progreso", "En espera", "Completada"];
const ESTADOS = [...FLUJO, "Cancelada"];

function OrdenDetalle() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const money = useMoney();
  const q = useApiQuery<Orden>(`/ordenes/${id}`);
  const { editar, borrar } = useMutaciones<Orden>("/ordenes");
  const [confirmar, setConfirmar] = useState(false);
  const ot = q.data;

  const volver = (
    <Button asChild variant="outline"><Link to="/ordenes"><ArrowLeft className="size-4" /> Volver a órdenes</Link></Button>
  );

  if (q.isPending) {
    return (
      <div role="status" aria-label="Cargando orden" className="space-y-4">
        <Skeleton className="h-10 w-72" /><Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (q.isError || !ot) {
    const noExiste = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 400);
    return (
      <div>
        <PageHeader title={noExiste ? "Orden no encontrada" : "No se pudo cargar la orden"}
          description={noExiste ? "La orden que buscás no existe o fue eliminada." : (q.error?.message ?? "Ocurrió un error, intentá de nuevo")} />
        <div role="alert" className="flex gap-2">
          {!noExiste && <Button onClick={() => void q.refetch()}>Reintentar</Button>}
          {volver}
        </div>
      </div>
    );
  }

  const cambiarEstado = async (estado: string) => {
    try {
      await editar.mutateAsync({ id: ot.id, body: { estado } });
      toast.success(`Estado: ${estado}`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  };
  const siguiente = FLUJO[FLUJO.indexOf(ot.estado) + 1];
  const eliminar = async () => {
    try {
      await borrar.mutateAsync(ot.id);
      toast.success("Orden eliminada");
      await navigate({ to: "/ordenes" });
    } catch (e) {
      toast.error(mensajeError(e));
      setConfirmar(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={`${ot.numero} — ${ot.cliente}`}
        description={ot.descripcion}
        actions={
          <>
            <Button variant="outline" asChild><Link to="/ordenes"><ArrowLeft className="size-4" /> Volver</Link></Button>
            {siguiente && ot.estado !== "Cancelada" && (
              <Button onClick={() => void cambiarEstado(siguiente)} disabled={editar.isPending}>Avanzar a “{siguiente}”</Button>
            )}
            <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setConfirmar(true)}>
              <Trash2 className="size-4" /> Eliminar
            </Button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Resumen" className="lg:col-span-2">
          <dl className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
            <Item icon={Building2} label="Cliente" value={ot.cliente} />
            <Item icon={User} label="Técnico asignado" value={ot.tecnico_id ? ot.tecnico : "Sin asignar"} />
            <Item icon={CalendarDays} label="Apertura" value={fdate(ot.fecha_apertura)} />
            <Item icon={CalendarDays} label="Fecha prevista" value={fdate(ot.fecha_prevista)} />
            {ot.fecha_cierre && <Item icon={CalendarCheck} label="Cierre" value={fdate(ot.fecha_cierre)} />}
            <Item icon={Wallet} label="Monto" value={money(ot.monto)} />
            <Item icon={Wrench} label="Trabajo" value={ot.descripcion} full />
          </dl>
        </Panel>
        <Panel title="Estado">
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Estado actual</span><StatusBadge value={ot.estado} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Prioridad</span><StatusBadge value={ot.prioridad} />
            </div>
            <div className="border-t pt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Cambiar estado</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cambiar estado">
                {ESTADOS.map((e) => (
                  <button key={e} type="button" disabled={editar.isPending} aria-pressed={ot.estado === e}
                    onClick={() => ot.estado !== e && void cambiarEstado(e)}
                    className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors pointer-coarse:min-h-11 pointer-coarse:px-3 pointer-coarse:text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60",
                      ot.estado === e ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                    {e}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar esta orden?</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminará la orden {ot.numero}.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); void eliminar(); }}>Eliminar</AlertDialogAction>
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
