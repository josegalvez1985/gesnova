import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { mensajeError, type Row } from "@/lib/api";
import { ESTADOS_OT } from "@/lib/constantes";
import { compacto, mesCorto, money } from "@/lib/format";
import { useConsulta, useLista } from "@/lib/queries";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reportes")({
  head: () => seo("Reportes", "Reportes e indicadores en GESNOVA."),
  component: ReportesPage,
});

const axis = { tick: { fontSize: 11, fill: "var(--muted-foreground)" }, axisLine: false, tickLine: false };
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" } };

type Mes = { mes: string; servicios: number; ingresos: number; gastos: number };

function ReportesPage() {
  const ords = useLista("ordenes");
  const tecs = useLista("tecnicos");
  const servs = useLista("servicios");
  const resumen = useConsulta<Mes[]>("reportes/resumen?meses=12", ["reportes", "resumen", 12]);
  const qs = [ords, tecs, servs, resumen];
  const error = qs.find((q) => q.isError);

  if (error) {
    return (
      <div>
        <PageHeader title="Reportes" description="Indicadores clave del negocio y desempeño del equipo." />
        <div role="alert" className="panel flex flex-col items-center gap-3 px-4 py-14 text-center">
          <TriangleAlert className="size-8 text-destructive" />
          <div><p className="font-medium">No pudimos cargar los reportes</p><p className="mt-1 text-sm text-muted-foreground">{mensajeError(error.error)}</p></div>
          <Button variant="outline" disabled={qs.some((q) => q.isFetching)} onClick={() => qs.forEach((q) => q.isError && q.refetch())}>
            {qs.some((q) => q.isFetching) ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Reintentar
          </Button>
        </div>
      </div>
    );
  }
  if (qs.some((q) => q.isPending)) {
    return (
      <div>
        <PageHeader title="Reportes" description="Indicadores clave del negocio y desempeño del equipo." />
        <div role="status" aria-busy="true" aria-label="Cargando reportes" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          <Skeleton className="h-72 w-full sm:col-span-2 lg:col-span-4" />
        </div>
      </div>
    );
  }
  return <ReportesContenido ordenes={ords.data ?? []} tecnicos={tecs.data ?? []} servicios={servs.data ?? []} resumen={resumen.data ?? []} />;
}

function ReportesContenido({ ordenes, tecnicos, servicios, resumen }: { ordenes: Row[]; tecnicos: Row[]; servicios: Row[]; resumen: Mes[] }) {
  const monthly = resumen.map((m) => ({ ...m, mes: mesCorto(m.mes) }));
  const porEstado = ESTADOS_OT.map((s, i) => ({ name: s, value: ordenes.filter((o) => o["estado"] === s).length, fill: `var(--chart-${i + 1})` }));
  const porTecnico = tecnicos.slice(0, 7).map((t) => ({ nombre: String(t["nombre"]).split(" ")[0], ordenes: t["ordenes_activas"], rendimiento: t["rendimiento"] }));
  const porServicio = servicios.filter((s) => s["estado"] === "Activo").map((s) => ({ nombre: String(s["nombre"]).slice(0, 18), precio: s["precio"] }));
  const completadas = ordenes.filter((o) => o["estado"] === "Completada").length;
  const facturado = ordenes.filter((o) => o["estado"] === "Completada").reduce((a, o) => a + Number(o["monto"] ?? 0), 0);

  const kpis = [
    { label: "Órdenes totales", value: String(ordenes.length) },
    { label: "Tasa de completitud", value: Math.round((completadas / Math.max(1, ordenes.length)) * 100) + "%" },
    { label: "Facturado (completadas)", value: money(facturado) },
    { label: "Ticket promedio", value: money(Math.round(facturado / Math.max(1, completadas))) },
  ];

  return (
    <div>
      <PageHeader title="Reportes" description="Indicadores clave del negocio y desempeño del equipo." />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Panel key={k.label} className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{k.label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{k.value}</p>
          </Panel>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Ingresos vs. gastos por mes">
          <div className="h-72 p-4">
            {monthly.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay órdenes completadas ni gastos registrados en los últimos 12 meses.</p>}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="ri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient>
                  <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-2)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-2)" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" {...axis} /><YAxis {...axis} width={44} tickFormatter={(v) => compacto(Number(v))} /><Tooltip {...tip} formatter={(v) => money(Number(v))} />
                <Area dataKey="ingresos" name="Ingresos" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#ri)" />
                <Area dataKey="gastos" name="Gastos" stroke="var(--chart-2)" strokeWidth={2.5} fill="url(#rg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Órdenes por estado">
          <div className="flex h-72 items-center p-4">
            <ResponsiveContainer width="55%" height="100%">
              <PieChart><Pie data={porEstado} dataKey="value" innerRadius="55%" outerRadius="85%" paddingAngle={3} stroke="none">{porEstado.map((d) => <Cell key={d.name} fill={d.fill} />)}</Pie><Tooltip {...tip} /></PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2 text-sm">
              {porEstado.map((d) => <div key={d.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: d.fill }} /><span className="text-muted-foreground">{d.name}</span><span className="ml-auto font-semibold tabular-nums">{d.value}</span></div>)}
            </div>
          </div>
        </Panel>
        <Panel title="Carga de trabajo por técnico">
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={porTecnico}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="nombre" {...axis} /><YAxis {...axis} width={32} /><Tooltip {...tip} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="ordenes" name="Órdenes activas" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Precio de servicios activos">
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={porServicio} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" {...axis} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="nombre" {...axis} width={110} />
                <Tooltip {...tip} formatter={(v) => money(Number(v))} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="precio" name="Precio" fill="var(--chart-4)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}
