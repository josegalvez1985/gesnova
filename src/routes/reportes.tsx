import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TriangleAlert } from "lucide-react";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { compacto, mesCorto } from "@/lib/format";
import { useApiQuery, useMoney } from "@/lib/queries";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reportes")({
  head: () => seo("Reportes", "Reportes e indicadores en GESNOVA."),
  component: ReportesPage,
});

type Reporte = {
  kpis: { ordenes_totales: number; completadas: number; tasa_completitud: number; facturado: number; ticket_promedio: number };
  ingresos_gastos: { mes: string; servicios: number; ingresos: number; gastos: number }[];
  ordenes_por_estado: { estado: string; total: number }[];
  carga_por_tecnico: { id: number; nombre: string; ordenes_activas: number; rendimiento: number }[];
  servicios_activos: { id: number; nombre: string; precio: number }[];
};

const MESES = [[3, "3 meses"], [6, "6 meses"], [12, "12 meses"], [24, "24 meses"]] as const;
const axis = { tick: { fontSize: 11, fill: "var(--muted-foreground)" }, axisLine: false, tickLine: false };
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" } };

function ReportesPage() {
  const [meses, setMeses] = useState<number>(12);
  const q = useApiQuery<Reporte>(`/reportes?meses=${meses}`, { keepPrevious: true });
  const money = useMoney();
  const d = q.data;

  const serie = (d?.ingresos_gastos ?? []).map((m) => ({ ...m, etiqueta: mesCorto(m.mes) }));
  const hayGastos = serie.some((m) => m.gastos > 0);
  const porEstado = (d?.ordenes_por_estado ?? []).map((o, i) => ({ name: o.estado, value: o.total, fill: `var(--chart-${i + 1})` }));
  const porTecnico = (d?.carga_por_tecnico ?? []).slice(0, 7).map((t) => ({ nombre: t.nombre.split(" ")[0], ordenes: t.ordenes_activas }));
  const porServicio = (d?.servicios_activos ?? []).map((s) => ({ nombre: s.nombre.slice(0, 18), precio: s.precio }));

  const kpis = d ? [
    { label: "Órdenes totales", value: String(d.kpis.ordenes_totales) },
    { label: "Tasa de completitud", value: `${d.kpis.tasa_completitud}%` },
    { label: "Facturado (completadas)", value: money(d.kpis.facturado) },
    { label: "Ticket promedio", value: money(d.kpis.ticket_promedio) },
  ] : [];

  return (
    <div>
      <PageHeader title="Reportes" description="Indicadores clave del negocio y desempeño del equipo."
        actions={
          <div className="inline-flex rounded-lg border bg-card p-1 text-xs font-medium" role="group" aria-label="Meses del gráfico de ingresos">
            {MESES.map(([k, l]) => (
              <button key={k} type="button" onClick={() => setMeses(k)} aria-pressed={meses === k}
                className={cn("rounded-md px-3 py-1.5 transition-colors pointer-coarse:min-h-11 pointer-coarse:px-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", meses === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
            ))}
          </div>
        } />

      {q.isPending && (
        <div role="status" aria-label="Cargando reportes" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      )}
      {q.isError && !d && (
        <div role="alert" className="panel flex flex-col items-center gap-3 px-4 py-12 text-center">
          <TriangleAlert className="size-8 text-destructive" aria-hidden="true" />
          <p className="max-w-md text-sm text-muted-foreground">{q.error.message}</p>
          <Button variant="outline" onClick={() => void q.refetch()}>Reintentar</Button>
        </div>
      )}

      {d && (<>
        <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <Panel key={k.label} className="p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{k.label}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{k.value}</p>
            </Panel>
          ))}
        </div>
        <div className={cn("grid gap-4 lg:grid-cols-2", q.isPlaceholderData && "opacity-60 transition-opacity")} aria-busy={q.isPlaceholderData}>
          <Panel title={hayGastos ? "Ingresos vs. gastos" : "Ingresos por mes"}>
            <div className="h-72 p-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={serie}>
                  <defs>
                    <linearGradient id="ri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-2)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-2)" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="etiqueta" {...axis} /><YAxis {...axis} width={44} tickFormatter={compacto} /><Tooltip {...tip} formatter={(v) => money(v)} />
                  <Area dataKey="ingresos" name="Ingresos" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#ri)" />
                  {hayGastos && <Area dataKey="gastos" name="Gastos" stroke="var(--chart-2)" strokeWidth={2.5} fill="url(#rg)" />}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel title="Órdenes por estado">
            <div className="flex h-72 items-center p-4">
              <ResponsiveContainer width="55%" height="100%">
                <PieChart><Pie data={porEstado} dataKey="value" innerRadius="55%" outerRadius="85%" paddingAngle={3} stroke="none">{porEstado.map((x) => <Cell key={x.name} fill={x.fill} />)}</Pie><Tooltip {...tip} /></PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2 text-sm">
                {porEstado.map((x) => <div key={x.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: x.fill }} /><span className="text-muted-foreground">{x.name}</span><span className="ml-auto font-semibold tabular-nums">{x.value}</span></div>)}
              </div>
            </div>
          </Panel>
          <Panel title="Carga de trabajo por técnico">
            {porTecnico.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no hay técnicos cargados.</p> : (
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={porTecnico}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="nombre" {...axis} /><YAxis {...axis} width={32} allowDecimals={false} /><Tooltip {...tip} cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="ordenes" name="Órdenes activas" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
          <Panel title="Precio de servicios activos">
            {porServicio.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No hay servicios activos. Cargalos en la sección Servicios.</p> : (
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={porServicio} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" {...axis} tickFormatter={compacto} />
                    <YAxis type="category" dataKey="nombre" {...axis} width={110} />
                    <Tooltip {...tip} formatter={(v) => money(v)} cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="precio" name="Precio" fill="var(--chart-4)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>
      </>)}
    </div>
  );
}
