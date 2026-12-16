import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, Users, ClipboardList, CheckCircle2, CalendarClock, Wallet, AlertTriangle, ArrowRight, TriangleAlert, type LucideIcon } from "lucide-react";
import { Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { seo } from "@/lib/seo";
import { compacto, fdate, mesCorto, tiempoRelativo } from "@/lib/format";
import { useApiQuery, useMoney } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => seo("Dashboard", "Resumen operativo: KPIs, órdenes de trabajo, mantenimientos e ingresos de tu empresa."),
  component: Dashboard,
});

type Dash = {
  kpis: { total_clientes: number; ot_pendientes: number; ot_atrasadas: number; mantenimientos_programados: number; servicios_realizados: number; ingresos_periodo: number };
  variacion: { servicios_realizados: number | null; ingresos_periodo: number | null; total_clientes: number | null };
  mensual: { mes: string; servicios: number; ingresos: number; gastos: number }[];
  ordenes_por_estado: { estado: string; total: number }[];
  ultimas_ordenes: { id: number; numero: string; cliente: string; descripcion: string; tecnico: string; prioridad: string; estado: string }[];
  proximos_mantenimientos: { id: number; equipo: string; cliente: string; fecha_proximo: string; estado_actual: string }[];
  rendimiento_tecnicos: { id: number; nombre: string; rendimiento: number }[];
  actividad_reciente: { quien: string; que: string; tono: string; creado_en: string }[];
  tareas: { total: number; completadas: number; pendientes: { id: number; titulo: string; fecha: string }[] };
};

const PERIODOS = [["7d", "7 días"], ["30d", "30 días"], ["90d", "Trimestre"], ["1y", "Año"]] as const;
const TONO: Record<string, string> = { success: "bg-success", primary: "bg-primary", warning: "bg-warning", teal: "bg-teal", danger: "bg-destructive" };
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" } };
const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false };

function Spark({ data, color }: { data: number[]; color: string }) {
  return (
    <ResponsiveContainer width="100%" height={36}>
      <AreaChart data={data.map((v, i) => ({ i, v }))}>
        <defs><linearGradient id={"g" + color} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`var(--${color})`} stopOpacity={0.35} /><stop offset="1" stopColor={`var(--${color})`} stopOpacity={0} /></linearGradient></defs>
        <Area dataKey="v" stroke={`var(--${color})`} strokeWidth={1.75} fill={`url(#g${color})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

type Kpi = { label: string; value: string | number; delta?: number | null; bad?: boolean; icon: LucideIcon; color: string; spark?: number[] };

function Dashboard() {
  const [period, setPeriod] = useState<(typeof PERIODOS)[number][0]>("30d");
  const q = useApiQuery<Dash>(`/dashboard?periodo=${period}`, { keepPrevious: true });
  const session = useSession();
  const money = useMoney();
  const hour = new Date().getHours();
  const d = q.data;

  const mensual = (d?.mensual ?? []).map((m) => ({ ...m, etiqueta: mesCorto(m.mes) }));
  const hayGastos = mensual.some((m) => m.gastos > 0);
  const porEstado = (d?.ordenes_por_estado ?? []).map((o, i) => ({ name: o.estado, value: o.total, fill: `var(--chart-${i + 1})` }));
  const kpis: Kpi[] = d ? [
    { label: "Total de clientes", value: d.kpis.total_clientes, delta: d.variacion.total_clientes, icon: Users, color: "chart-1" },
    { label: "OT pendientes", value: d.kpis.ot_pendientes, icon: ClipboardList, color: "chart-2" },
    { label: "Servicios realizados", value: d.kpis.servicios_realizados, delta: d.variacion.servicios_realizados, icon: CheckCircle2, color: "chart-4", spark: mensual.map((m) => m.servicios) },
    { label: "Mantenimientos programados", value: d.kpis.mantenimientos_programados, icon: CalendarClock, color: "chart-1" },
    { label: "Ingresos del período", value: money(d.kpis.ingresos_periodo), delta: d.variacion.ingresos_periodo, icon: Wallet, color: "chart-4", spark: mensual.map((m) => m.ingresos) },
    { label: "Trabajos atrasados", value: d.kpis.ot_atrasadas, icon: AlertTriangle, color: "chart-5" },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{session?.empresa}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-[28px]">{hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches"}, {(session?.nombre ?? "").split(" ")[0]}</h1>
          {d && <p className="mt-1 text-sm text-muted-foreground">Tenés <b className="text-foreground">{d.kpis.ot_pendientes} órdenes pendientes</b> y <b className="text-destructive">{d.kpis.ot_atrasadas} atrasadas</b> hoy.</p>}
        </div>
        <div className="inline-flex rounded-lg border bg-card p-1 text-xs font-medium" role="group" aria-label="Período">
          {PERIODOS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setPeriod(k)} aria-pressed={period === k}
              className={cn("rounded-md px-3 py-1.5 transition-colors pointer-coarse:min-h-11 pointer-coarse:px-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", period === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
      </div>

      {q.isPending && (
        <div role="status" aria-label="Cargando dashboard" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28 w-full" />)}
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
        <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6", q.isPlaceholderData && "opacity-60 transition-opacity")} aria-busy={q.isPlaceholderData}>
          {kpis.map((k) => {
            const delta = k.delta ?? null;
            return (
              <div key={k.label} className="panel p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
                  <k.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <div className="mt-2 flex items-end justify-between gap-2">
                  <span className="text-2xl font-semibold tracking-tight">{k.value}</span>
                  {delta !== null && (
                    <span className={cn("inline-flex items-center text-xs font-semibold", delta >= 0 ? "text-success" : "text-destructive")}>
                      {delta >= 0 ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}{Math.abs(delta)}%
                      <span className="sr-only"> respecto del período anterior</span>
                    </span>
                  )}
                </div>
                {k.spark && <div className="-mx-1 mt-2" aria-hidden="true"><Spark data={k.spark} color={k.color} /></div>}
              </div>
            );
          })}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Evolución mensual de servicios" className="lg:col-span-2">
            <div className="h-72 p-4">
              <ResponsiveContainer>
                <AreaChart data={mensual}>
                  <defs><linearGradient id="sv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="etiqueta" {...axis} /><YAxis {...axis} width={32} allowDecimals={false} /><Tooltip {...tip} />
                  <Area type="monotone" dataKey="servicios" name="Servicios" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#sv)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel title="Órdenes por estado">
            <div className="flex h-72 flex-col items-center p-4">
              <ResponsiveContainer height="70%">
                <PieChart><Pie data={porEstado} dataKey="value" innerRadius="60%" outerRadius="90%" paddingAngle={3} stroke="none">{porEstado.map((x) => <Cell key={x.name} fill={x.fill} />)}</Pie><Tooltip {...tip} /></PieChart>
              </ResponsiveContainer>
              <div className="mt-3 grid w-full grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {porEstado.map((x) => <div key={x.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: x.fill }} /><span className="text-muted-foreground">{x.name}</span><span className="ml-auto font-semibold">{x.value}</span></div>)}
              </div>
            </div>
          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Ingresos por mes">
            <div className="h-64 p-4">
              <ResponsiveContainer>
                <BarChart data={mensual} barGap={4}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="etiqueta" {...axis} /><YAxis {...axis} width={44} tickFormatter={compacto} />
                  <Tooltip {...tip} cursor={{ fill: "var(--muted)" }} formatter={(v) => money(v)} />
                  <Bar dataKey="ingresos" name="Ingresos" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                  {hayGastos && <Bar dataKey="gastos" name="Gastos" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
          <Panel title="Rendimiento de técnicos" action={<Link to="/tecnicos" className="text-xs font-medium text-primary">Ver todos</Link>}>
            {d.rendimiento_tecnicos.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no hay técnicos. Cargalos en la sección Técnicos.</p> : (
              <ul className="space-y-3.5 p-5">
                {d.rendimiento_tecnicos.map((t) => (
                  <li key={t.id} className="flex items-center gap-3">
                    <div className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground" aria-hidden="true">{t.nombre.split(" ").map((x) => x.charAt(0)).slice(0, 2).join("")}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-sm"><span className="truncate font-medium">{t.nombre}</span><span className="font-semibold">{t.rendimiento}%</span></div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-primary to-teal" style={{ width: Math.min(100, t.rendimiento) + "%" }} /></div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Últimas órdenes de trabajo" action={<Link to="/ordenes" className="inline-flex items-center gap-1 text-xs font-medium text-primary">Ver todas <ArrowRight className="size-3" aria-hidden="true" /></Link>}>
          {d.ultimas_ordenes.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no hay órdenes. Creá la primera desde Órdenes de trabajo.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <caption className="sr-only">Últimas órdenes de trabajo</caption>
                <tbody>
                  {d.ultimas_ordenes.map((o) => (
                    <tr key={o.id} className="border-b last:border-0 hover:bg-muted/40">
                      <td className="px-5 py-3 font-mono text-xs"><Link to="/ordenes/$id" params={{ id: String(o.id) }} className="text-primary hover:underline">{o.numero}</Link></td>
                      <td className="px-3 py-3"><p className="font-medium">{o.cliente}</p><p className="text-xs text-muted-foreground">{o.descripcion}</p></td>
                      <td className="hidden px-3 py-3 text-muted-foreground md:table-cell">{o.tecnico}</td>
                      <td className="px-3 py-3"><StatusBadge value={o.prioridad} /></td>
                      <td className="px-5 py-3 text-right"><StatusBadge value={o.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Próximos mantenimientos">
            {d.proximos_mantenimientos.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No hay mantenimientos pendientes.</p> : (
              <ul className="divide-y">
                {d.proximos_mantenimientos.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-11 rounded-md border text-center"><p className="bg-muted text-[9px] font-semibold uppercase text-muted-foreground">{mesCorto(m.fecha_proximo)}</p><p className="text-sm font-bold">{m.fecha_proximo.slice(8, 10)}</p></div>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.equipo}</p><p className="truncate text-xs text-muted-foreground">{m.cliente}</p></div>
                    <StatusBadge value={m.estado_actual} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Actividad reciente">
            {d.actividad_reciente.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no hay actividad registrada.</p> : (
              <ul className="space-y-4 p-5">
                {d.actividad_reciente.map((a, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", TONO[a.tono] ?? "bg-muted-foreground")} aria-hidden="true" />
                    <div><p><b className="font-medium">{a.quien}</b> <span className="text-muted-foreground">{a.que}</span></p><p className="text-xs text-muted-foreground">{tiempoRelativo(a.creado_en)}</p></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Tareas del equipo">
            <div className="p-5">
              {(() => { const pct = d.tareas.total ? Math.round((d.tareas.completadas / d.tareas.total) * 100) : 0; return (
                <>
                  <div className="flex items-end justify-between"><span className="text-3xl font-semibold">{pct}%</span><span className="text-xs text-muted-foreground">{d.tareas.completadas} de {d.tareas.total} completadas</span></div>
                  <div className="mt-3 h-2 rounded-full bg-muted" role="progressbar" aria-label="Tareas completadas" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-success" style={{ width: pct + "%" }} /></div>
                </>); })()}
              <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Trabajos pendientes</p>
              {d.tareas.pendientes.length === 0 ? <p className="text-sm text-muted-foreground">No hay tareas pendientes.</p> : (
                <ul className="space-y-2">
                  {d.tareas.pendientes.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{a.titulo}</span><span className="shrink-0 text-xs text-muted-foreground">{fdate(a.fecha)}</span></li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
        </div>
      </>)}
    </div>
  );
}
