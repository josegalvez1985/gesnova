import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { mantenimientos, actividades, ordenes } from "@/data/mock";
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

  const eventos = useMemo<Ev[]>(() => [
    ...mantenimientos.map((m) => ({ fecha: m.proximo, titulo: m.equipo, tipo: "Mantenimiento" as const })),
    ...actividades.map((a) => ({ fecha: a.fecha, titulo: a.titulo, tipo: "Actividad" as const })),
    ...ordenes.filter((o) => o.estado !== "Completada" && o.estado !== "Cancelada").map((o) => ({ fecha: o.prevista, titulo: `${o.numero} · ${o.cliente}`, tipo: "Orden" as const })),
  ], []);

  const y = cur.getFullYear(), m = cur.getMonth();
  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // lunes = 0
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const iso = (d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const hoyIso = hoy.toISOString().slice(0, 10);

  return (
    <div>
      <PageHeader title="Calendario" description="Visitas, mantenimientos programados y órdenes con fecha prevista."
        actions={
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => setCur(new Date(y, m - 1, 1))}><ChevronLeft className="size-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setCur(new Date(hoy.getFullYear(), hoy.getMonth(), 1))}>Hoy</Button>
            <Button variant="outline" size="sm" onClick={() => setCur(new Date(y, m + 1, 1))}><ChevronRight className="size-4" /></Button>
          </div>
        } />
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="text-sm font-semibold capitalize">{MESES[m]} de {y}</h2>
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
            const evs = d ? eventos.filter((e) => e.fecha === iso(d)) : [];
            return (
              <div key={i} className={cn("min-h-24 border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0", !d && "bg-muted/30")}>
                {d && (
                  <>
                    <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs", iso(d) === hoyIso ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground")}>{d}</span>
                    <div className="mt-1 space-y-1">
                      {evs.slice(0, 3).map((e, j) => (
                        <div key={j} className={cn("truncate rounded px-1.5 py-0.5 text-[10px] font-medium", TONE[e.tipo])} title={e.titulo}>{e.titulo}</div>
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
