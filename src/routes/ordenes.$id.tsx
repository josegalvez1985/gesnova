import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, User, Building2, Wrench, Wallet, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { ordenes } from "@/data/mock";
import { useCollection, fdate, money } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/ordenes/$id")({
  head: () => seo("Detalle de orden", "Detalle de orden de trabajo en GESNOVA."),
  component: OrdenDetalle,
});

function OrdenDetalle() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { items, update, remove } = useCollection("ordenes", ordenes);
  const ot = items.find((o) => o.id === id);

  if (!ot) {
    return (
      <div>
        <PageHeader title="Orden no encontrada" description="La orden que buscás no existe o fue eliminada." />
        <Button asChild variant="outline"><Link to="/ordenes"><ArrowLeft className="size-4" /> Volver a órdenes</Link></Button>
      </div>
    );
  }

  const avanzar = () => {
    const flujo = ["Abierta", "En progreso", "En espera", "Completada"];
    const i = flujo.indexOf(ot.estado);
    const next = flujo[i + 1];
    if (i >= 0 && next) {
      update(ot.id, { estado: next });
      toast.success(`Orden pasada a “${next}”`);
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
            {ot.estado !== "Completada" && ot.estado !== "Cancelada" && (
              <Button onClick={avanzar}>Avanzar estado</Button>
            )}
            <Button variant="outline" className="text-destructive hover:text-destructive"
              onClick={() => { remove(ot.id); toast.success("Orden eliminada"); navigate({ to: "/ordenes" }); }}>
              <Trash2 className="size-4" /> Eliminar
            </Button>
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Resumen" className="lg:col-span-2">
          <dl className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
            <Item icon={Building2} label="Cliente" value={ot.cliente} />
            <Item icon={User} label="Técnico asignado" value={ot.tecnico || "Sin asignar"} />
            <Item icon={CalendarDays} label="Apertura" value={fdate(ot.apertura)} />
            <Item icon={CalendarDays} label="Fecha prevista" value={fdate(ot.prevista)} />
            <Item icon={Wrench} label="Trabajo" value={ot.descripcion} full />
            <Item icon={Wallet} label="Monto" value={money(ot.monto)} />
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
              <div className="flex flex-wrap gap-1.5">
                {["Abierta", "En progreso", "En espera", "Completada", "Cancelada"].map((e) => (
                  <button key={e} onClick={() => { update(ot.id, { estado: e }); toast.success(`Estado: ${e}`); }}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${ot.estado === e ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>
                    {e}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>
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
