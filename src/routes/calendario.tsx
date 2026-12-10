import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { mensajeError } from "@/lib/api";
import { useConsulta } from "@/lib/queries";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/calendario")({
  head: () => seo("Calendario", "Calendario de visitas y mantenimientos en GESNOVA."),
  component: CalendarioPage,
});

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type Ev = { fecha: string; titulo: string; tipo: "Mantenimiento" | "Actividad" | "Orden" };
const TONO_DEF = "bg-muted text-muted-foreground";
const TONE: Record<Ev["tipo"], string> = {
  Mantenimiento: "bg-chart-1/15 text-chart-1",
  Actividad: "bg-chart-2/15 text-chart-2",
  Orden: "bg-chart-4/15 text-chart-4",
};

function CalendarioPage() {
  const hoy = new Date();
  const [cur, setCur] = useState(() => new Date(hoy.getFullYear(), hoy.getMonth(), 1));

  const y = cur.getFullYear(), m = cur.getMonth();
  const pad = (n: number) => String(n).padStart(2, "0");
  const desde = `${y}-${pad(m + 1)}-01`;
  const hasta = `${y}-${pad(m + 1)}-${pad(new Date(y, m + 1, 0).getDate())}`;
  const q = useConsulta<Ev[]>(`reportes/calendario?desde=${desde}&hasta=${hasta}`, ["reportes", "calendario", desde, hasta]);
  const eventos = q.data ?? [];

  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // lunes = 0
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const iso = (d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const hoyIso = hoy.toISOString().slice(0, 10);

  return (
    <div>
      <PageHeader title="Calendario" description="Visitas, mantenimientos programados y órdenes con fecha prevista."
        actions={
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" aria-label="Mes anterior" onClick={() => setCur(new Date(y, m - 1, 1))}><ChevronLeft className="size-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setCur(new Date(hoy.getFullYear(), hoy.getMonth(), 1))}>Hoy</Button>
            <Button variant="outline" size="sm" aria-label="Mes siguiente" onClick={() => setCur(new Date(y, m + 1, 1))}><ChevronRight className="size-4" /></Button>
          </div>
        } />
      {q.isError && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span className="flex-1">No pudimos cargar los eventos: {mensajeError(q.error)}</span>
          <Button size="sm" variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}><RefreshCw className="size-4" /> Reintentar</Button>
        </div>
      )}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold capitalize" aria-live="polite">{MESES[m]} de {y}{q.isFetching && <Loader2 className="ml-2 inline size-3.5 animate-spin" aria-label="Actualizando" />}</h2>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {(Object.keys(TONE) as Ev["tipo"][]).map((t) => (
              <span key={t} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", TONE[t].split(" ")[0])} />{t}</span>
            ))}
          </div>
        </div>
        {q.isSuccess && eventos.length === 0 && <p className="border-b px-5 py-3 text-sm text-muted-foreground">No hay eventos programados en este mes.</p>}
        <div className="grid grid-cols-7 border-b text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {DIAS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7" aria-busy={q.isPending}>
          {cells.map((d, i) => {
            const evs = d ? eventos.filter((e) => e.fecha === iso(d)) : [];
            return (
              <div key={i} className={cn("min-h-24 border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0", !d && "bg-muted/30")}>
                {d && (
                  <>
                    <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", iso(d) === hoyIso ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground")}>{d}</span>
                    <div className="mt-1 space-y-1">
                      {evs.slice(0, 3).map((e, j) => (
                        <div key={j} className={cn("truncate rounded px-1.5 py-0.5 text-[10px] font-medium", (TONE[e.tipo] ?? TONO_DEF))} title={e.titulo}>{e.titulo}</div>
                      ))}
                      {evs.length > 3 && <div className="px-1 text-[10px] text-muted-foreground">+{evs.length - 3} más</div>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
