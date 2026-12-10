import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Users, ClipboardList, CheckCircle2, CalendarClock, Wallet, AlertTriangle, ArrowRight, Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { seo } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { mensajeError, type Row } from "@/lib/api";
import { ESTADOS_OT } from "@/lib/constantes";
import { compacto, fdate, haceCuanto, mesCorto, money } from "@/lib/format";
import { useConsulta, useLista } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { initials, usePermisos } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => seo("Dashboard", "Resumen operativo: KPIs, órdenes de trabajo, mantenimientos e ingresos de tu empresa."),
  component: Dashboard,
});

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

type Mes = { mes: string; servicios: number; ingresos: number; gastos: number };
type Evento = { id: number; descripcion: string; tono: string; usuario: string | null; creado_en: string };
const PERIODOS = [[3, "3 meses"], [6, "6 meses"], [12, "Año"]] as const;

function Dashboard() {
  const [meses, setMeses] = useState<number>(6);
  const ords = useLista("ordenes");
  const cls = useLista("clientes");
  const mts = useLista("mantenimientos");
  const tecs = useLista("tecnicos");
  const acts = useLista("actividades");
  const bit = useConsulta<Evento[]>("bitacora");
  const resumen = useConsulta<Mes[]>(`reportes/resumen?meses=${meses}`, ["reportes", "resumen", meses], { mantener: true });
  const qs = [ords, cls, mts, tecs, acts, bit, resumen];
  const error = qs.find((q) => q.isError);
  const cargando = qs.some((q) => q.isPending);

  if (error) {
    return (
      <div role="alert" className="panel flex flex-col items-center gap-3 px-4 py-14 text-center">
        <TriangleAlert className="size-8 text-destructive" />
        <div><p className="font-medium">No pudimos cargar el dashboard</p><p className="mt-1 text-sm text-muted-foreground">{mensajeError(error.error)}</p></div>
        <Button variant="outline" disabled={qs.some((q) => q.isFetching)} onClick={() => qs.forEach((q) => q.isError && q.refetch())}>
          {qs.some((q) => q.isFetching) ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Reintentar
        </Button>
      </div>
    );
  }
  if (cargando) {
    return (
      <div role="status" aria-busy="true" aria-label="Cargando el dashboard" className="space-y-6">
        <Skeleton className="h-16 w-80" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }
  return (
    <Contenido meses={meses} setMeses={setMeses} ots={ords.data ?? []} cls={cls.data ?? []} mts={mts.data ?? []} tecs={tecs.data ?? []}
      acts={acts.data ?? []} eventos={bit.data ?? []} resumen={resumen.data ?? []} actualizando={resumen.isFetching} />
  );
}

function Contenido({ meses, setMeses, ots, cls, mts, tecs, acts, eventos, resumen, actualizando }: {
  meses: number; setMeses: (n: number) => void; ots: Row[]; cls: Row[]; mts: Row[]; tecs: Row[]; acts: Row[]; eventos: Evento[]; resumen: Mes[]; actualizando: boolean;
}) {
  const { usuario } = usePermisos();
  const today = new Date().toISOString().slice(0, 10);
  const pend = ots.filter((o) => ["Abierta", "En progreso", "En espera"].includes(o["estado"]));
  const late = pend.filter((o) => o["fecha_prevista"] && o["fecha_prevista"] < today);
  const hour = new Date().getHours();
  const monthly = resumen.map((m) => ({ ...m, mes: mesCorto(m.mes) }));
  const servicios = resumen.reduce((a, m) => a + Number(m.servicios ?? 0), 0);
  const ingresos = resumen.reduce((a, m) => a + Number(m.ingresos ?? 0), 0);

  const kpis = [
    { label: "Total de clientes", value: cls.length, icon: Users, color: "chart-1" },
    { label: "OT pendientes", value: pend.length, icon: ClipboardList, color: "chart-2" },
    { label: "Servicios realizados", value: servicios, icon: CheckCircle2, color: "chart-4", spark: monthly.map((m) => m.servicios ?? 0) },
    { label: "Mantenimientos programados", value: mts.filter((m) => m["estado_actual"] === "Programado").length, icon: CalendarClock, color: "chart-1" },
    { label: "Ingresos del período", value: money(ingresos), icon: Wallet, color: "chart-4", spark: monthly.map((m) => m.ingresos ?? 0) },
    { label: "Trabajos atrasados", value: late.length, icon: AlertTriangle, color: "chart-5" },
  ];
  const byState = ESTADOS_OT.map((s, i) => ({ name: s, value: ots.filter((o) => o["estado"] === s).length, fill: `var(--chart-${i + 1})` }));
  const hechas = acts.filter((a) => a["estado"] === "Completada").length;
  const pct = acts.length ? Math.round((hechas / acts.length) * 100) : 0;
  const tonos: Record<string, string> = { success: "bg-success", primary: "bg-primary", warning: "bg-warning", teal: "bg-teal" };
  const nombre = (usuario?.nombre ?? "").split(" ")[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{usuario?.empresa}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-[28px]">{hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches"}{nombre ? `, ${nombre}` : ""}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tenés <b className="text-foreground">{pend.length} órdenes abiertas</b> y <b className="text-destructive">{late.length} atrasadas</b> hoy.</p>
        </div>
        <div className="inline-flex rounded-lg border bg-card p-1 text-xs font-medium" role="group" aria-label="Período" aria-busy={actualizando}>
          {PERIODOS.map(([k, l]) => (
            <button key={k} onClick={() => setMeses(k)} aria-pressed={meses === k} className={cn("rounded-md px-3 py-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 pointer-coarse:px-4", meses === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="panel p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
              <k.icon className="size-4 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="mt-2"><span className="text-2xl font-semibold tracking-tight">{k.value}</span></div>
            {k.spark && k.spark.length > 1 && <div className="-mx-1 mt-2"><Spark data={k.spark} color={k.color} /></div>}
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Evolución mensual de servicios" className="lg:col-span-2">
          <div className="h-72 p-4">
            {monthly.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay órdenes completadas en este período.</p> : (
            <ResponsiveContainer>
              <AreaChart data={monthly}>
                <defs><linearGradient id="sv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" {...axis} /><YAxis {...axis} width={32} allowDecimals={false} /><Tooltip {...tip} />
                <Area type="monotone" dataKey="servicios" name="Servicios" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#sv)" />
              </AreaChart>
            </ResponsiveContainer>)}
          </div>
        </Panel>
        <Panel title="Órdenes por estado">
          <div className="flex h-72 flex-col items-center p-4">
            <ResponsiveContainer height="70%">
              <PieChart><Pie data={byState} dataKey="value" innerRadius="60%" outerRadius="90%" paddingAngle={3} stroke="none">{byState.map((d) => <Cell key={d.name} fill={d.fill} />)}</Pie><Tooltip {...tip} /></PieChart>
            </ResponsiveContainer>
            <div className="mt-3 grid w-full grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {byState.map((d) => <div key={d.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: d.fill }} /><span className="text-muted-foreground">{d.name}</span><span className="ml-auto font-semibold">{d.value}</span></div>)}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Ingresos y gastos por mes">
          <div className="h-64 p-4">
            {monthly.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay ingresos ni gastos en este período.</p> : (
            <ResponsiveContainer>
              <BarChart data={monthly} barGap={4}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" {...axis} /><YAxis {...axis} width={44} tickFormatter={(v) => compacto(Number(v))} /><Tooltip {...tip} cursor={{ fill: "var(--muted)" }} formatter={(v) => money(Number(v))} />
                <Bar dataKey="ingresos" name="Ingresos" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gastos" name="Gastos" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>)}
          </div>
        </Panel>
        <Panel title="Rendimiento de técnicos" action={<Link to="/tecnicos" className="text-xs font-medium text-primary">Ver todos</Link>}>
          {tecs.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no cargaste técnicos.</p> : (
          <ul className="space-y-3.5 p-5">
            {[...tecs].sort((a, b) => Number(b["rendimiento"]) - Number(a["rendimiento"])).slice(0, 6).map((t) => (
              <li key={t.id} className="flex items-center gap-3">
                <div className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground" aria-hidden="true">{initials(t["nombre"])}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-sm"><span className="truncate font-medium">{t["nombre"]}</span><span className="font-semibold">{Math.round(Number(t["rendimiento"]))}%</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-primary to-teal" style={{ width: Math.min(100, Number(t["rendimiento"])) + "%" }} /></div>
                </div>
              </li>
            ))}
          </ul>)}
        </Panel>
      </div>

      <Panel title="Últimas órdenes de trabajo" action={<Link to="/ordenes" className="inline-flex items-center gap-1 text-xs font-medium text-primary">Ver todas <ArrowRight className="size-3" /></Link>}>
        {ots.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no hay órdenes de trabajo.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <caption className="sr-only">Últimas órdenes de trabajo</caption>
            <tbody>
              {[...ots].sort((a, b) => b.id - a.id).slice(0, 6).map((o) => (
                <tr key={o.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3 font-mono text-xs"><Link to="/ordenes/$id" params={{ id: String(o.id) }} className="text-primary hover:underline">{o["numero"]}</Link></td>
                  <td className="px-3 py-3"><p className="font-medium">{o["cliente"]}</p><p className="text-xs text-muted-foreground">{o["descripcion"]}</p></td>
                  <td className="hidden px-3 py-3 text-muted-foreground md:table-cell">{o["tecnico"]}</td>
                  <td className="px-3 py-3"><StatusBadge value={o["prioridad"]} /></td>
                  <td className="px-5 py-3 text-right"><StatusBadge value={o["estado"]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>)}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Próximos mantenimientos">
          {mts.filter((m) => m["estado_actual"] !== "Realizado").length === 0 ? <p className="p-5 text-sm text-muted-foreground">No hay mantenimientos pendientes.</p> : (
          <ul className="divide-y">
            {[...mts].filter((m) => m["estado_actual"] !== "Realizado").sort((a, b) => String(a["fecha_proximo"]).localeCompare(String(b["fecha_proximo"]))).slice(0, 5).map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                <div className="w-11 rounded-md border text-center"><p className="bg-muted text-[9px] font-semibold uppercase text-muted-foreground">{new Date(m["fecha_proximo"] + "T12:00").toLocaleDateString("es", { month: "short" })}</p><p className="text-sm font-bold">{String(m["fecha_proximo"]).slice(8)}</p></div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m["equipo"]}</p><p className="truncate text-xs text-muted-foreground">{m["cliente"]}</p></div>
                <StatusBadge value={m["estado_actual"]} />
              </li>
            ))}
          </ul>)}
        </Panel>
        <Panel title="Actividad reciente">
          {eventos.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Todavía no hay actividad registrada.</p> : (
          <ul className="space-y-4 p-5">
            {eventos.slice(0, 5).map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", tonos[a.tono] ?? "bg-primary")} aria-hidden="true" />
                <div><p>{a.usuario && <b className="font-medium">{a.usuario} </b>}<span className="text-muted-foreground">{a.descripcion}</span></p><p className="text-xs text-muted-foreground">{haceCuanto(a.creado_en)}</p></div>
              </li>
            ))}
          </ul>)}
        </Panel>
        <Panel title="Tareas del equipo">
          <div className="p-5">
            <div className="flex items-end justify-between"><span className="text-3xl font-semibold">{pct}%</span><span className="text-xs text-muted-foreground">{hechas} de {acts.length} completadas</span></div>
            <div className="mt-3 h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-success" style={{ width: pct + "%" }} /></div>
            <p className="mt-5 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Trabajos pendientes</p>
            {acts.filter((a) => a["estado"] !== "Completada").length === 0 ? <p className="text-sm text-muted-foreground">No hay tareas pendientes.</p> : (
            <ul className="space-y-2">
              {acts.filter((a) => a["estado"] !== "Completada").slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{a["titulo"]}</span><span className="shrink-0 text-xs text-muted-foreground">{fdate(a["fecha"])}</span></li>
              ))}
            </ul>)}
          </div>
        </Panel>
      </div>
    </div>
  );
}
