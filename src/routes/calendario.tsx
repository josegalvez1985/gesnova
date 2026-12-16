import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { isoLocal } from "@/lib/format";
import { useApiQuery } from "@/lib/queries";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/calendario")({
  head: () => seo("Calendario", "Calendario de visitas y mantenimientos en GESNOVA."),
  component: CalendarioPage,
});

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type Ev = { fecha: string; titulo: string; tipo: "Mantenimiento" | "Actividad" | "Orden" };
const TONE: Record<Ev["tipo"], string> = {
  Mantenimiento: "bg-chart-1/15 text-chart-1",
  Actividad: "bg-chart-2/15 text-chart-2",
  Orden: "bg-chart-4/15 text-chart-4",
};

function CalendarioPage() {
  const hoy = new Date();
  const [cur, setCur] = useState(() => new Date(hoy.getFullYear(), hoy.getMonth(), 1));
  const y = cur.getFullYear(), m = cur.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const iso = (d: number) => isoLocal(new Date(y, m, d));

  const q = useApiQuery<Ev[]>(`/calendario?desde=${iso(1)}&hasta=${iso(daysInMonth)}`, { keepPrevious: true });
  const porFecha = useMemo(() => {
    const map = new Map<string, Ev[]>();
    for (const e of q.data ?? []) map.set(e.fecha, [...(map.get(e.fecha) ?? []), e]);
    return map;
  }, [q.data]);

  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // lunes = 0
  const cells: (number | null)[] = [...Array<null>(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const hoyIso = isoLocal(hoy);

  return (
    <div>
      <PageHeader title="Calendario" description="Visitas, mantenimientos programados y órdenes con fecha prevista."
        actions={
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" aria-label="Mes anterior" onClick={() => setCur(new Date(y, m - 1, 1))}><ChevronLeft className="size-4" /></Button>
            <Button variant="outline" size="sm" className="pointer-coarse:min-h-11" onClick={() => setCur(new Date(hoy.getFullYear(), hoy.getMonth(), 1))}>Hoy</Button>
            <Button variant="outline" size="sm" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" aria-label="Mes siguiente" onClick={() => setCur(new Date(y, m + 1, 1))}><ChevronRight className="size-4" /></Button>
          </div>
        } />
      {q.isError && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <TriangleAlert className="size-4" aria-hidden="true" />
          <span className="flex-1">{q.error.message}</span>
          <Button size="sm" variant="outline" onClick={() => void q.refetch()}>Reintentar</Button>
        </div>
      )}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold capitalize" aria-live="polite">{MESES[m]} de {y}{q.isFetching ? " · cargando…" : ""}</h2>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {(Object.keys(TONE) as Ev["tipo"][]).map((t) => (
              <span key={t} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", TONE[t].split(" ")[0])} />{t}</span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-7 border-b text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {DIAS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const evs = d ? porFecha.get(iso(d)) ?? [] : [];
            return (
              <div key={i} className={cn("min-h-24 border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0", !d && "bg-muted/30")}>
                {d && (
                  <>
                    <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", iso(d) === hoyIso ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground")}>{d}</span>
                    <div className="mt-1 space-y-1">
                      {evs.slice(0, 3).map((e, j) => (
                        <div key={j} className={cn("truncate rounded px-1.5 py-0.5 text-[10px] font-medium", TONE[e.tipo])} title={`${e.tipo}: ${e.titulo}`}>{e.titulo}</div>
                      ))}
                      {evs.length > 3 && <div className="px-1 text-[10px] text-muted-foreground">+{evs.length - 3} más</div>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
        {q.isSuccess && q.data.length === 0 && (
          <p className="border-t px-5 py-4 text-sm text-muted-foreground">No hay eventos este mes. Agregá actividades, mantenimientos u órdenes con fecha prevista para verlos acá.</p>
        )}
      </Panel>
    </div>
  );
}
