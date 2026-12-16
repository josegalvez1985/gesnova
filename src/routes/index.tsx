import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, Users, ClipboardList, CheckCircle2, CalendarClock, Wallet, AlertTriangle, ArrowRight } from "lucide-react";
import { Panel } from "@/components/app/PageHeader";
import { StatusBadge } from "@/components/app/StatusBadge";
import { BRAND } from "@/lib/brand";
import { seo } from "@/lib/seo";
import { fdate, money, useCollection } from "@/lib/store";
import { clientes, ordenes, mantenimientos, monthly, recentActivity, tecnicos, actividades, ESTADOS_OT } from "@/data/mock";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth";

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

function Dashboard() {
  const [period, setPeriod] = useState("30d");
  const ots = useCollection("ordenes", ordenes).items;
  const cls = useCollection("clientes", clientes).items;
  const mts = useCollection("mantenimientos", mantenimientos).items;
  const today = new Date().toISOString().slice(0, 10);
  const pend = ots.filter((o) => ["Abierta", "En progreso", "En espera"].includes(o.estado));
  const late = pend.filter((o) => o.prevista < today);
  const hour = new Date().getHours();
  const session = useSession();

  const kpis = [
    { label: "Total de clientes", value: cls.length, delta: 8.2, icon: Users, color: "chart-1", spark: [4, 6, 5, 8, 9, 11, 12] },
    { label: "OT pendientes", value: pend.length, delta: -4.1, icon: ClipboardList, color: "chart-2", spark: [12, 10, 11, 9, 10, 8, 9] },
    { label: "Servicios realizados", value: 221, delta: 12.5, icon: CheckCircle2, color: "chart-4", spark: monthly.map((m) => m.servicios ?? 0) },
    { label: "Mantenimientos programados", value: mts.filter((m) => m.estado === "Programado").length, delta: 3.0, icon: CalendarClock, color: "chart-1", spark: [3, 4, 4, 5, 6, 6, 7] },
    { label: "Ingresos del período", value: money(142_000_000), delta: 10.1, icon: Wallet, color: "chart-4", spark: monthly.map((m) => m.ingresos ?? 0) },
    { label: "Trabajos atrasados", value: late.length, delta: 2.0, bad: true, icon: AlertTriangle, color: "chart-5", spark: [1, 2, 1, 3, 2, 3, 4] },
  ];
  const byState = ESTADOS_OT.map((s, i) => ({ name: s, value: ots.filter((o) => o.estado === s).length, fill: `var(--chart-${i + 1})` }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{session?.empresa ?? BRAND.company}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-[28px]">{hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches"}, {(session?.nombre ?? BRAND.user).split(" ")[0]} 👋</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tenés <b className="text-foreground">{pend.length} órdenes abiertas</b> y <b className="text-destructive">{late.length} atrasadas</b> hoy.</p>
        </div>
        <div className="inline-flex rounded-lg border bg-card p-1 text-xs font-medium">
          {([["7d", "7 días"], ["30d", "30 días"], ["90d", "Trimestre"], ["1y", "Año"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setPeriod(k!)} className={cn("rounded-md px-3 py-1.5 transition-colors", period === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((k) => {
          const good = k.bad ? k.delta < 0 : k.delta >= 0;
          return (
            <div key={k.label} className="panel p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
                <k.icon className="size-4 text-muted-foreground" />
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <span className="text-2xl font-semibold tracking-tight">{k.value}</span>
                <span className={cn("inline-flex items-center text-xs font-semibold", good ? "text-success" : "text-destructive")}>
                  {k.delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}{Math.abs(k.delta)}%
                </span>
              </div>
              <div className="-mx-1 mt-2"><Spark data={k.spark} color={k.color} /></div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Evolución mensual de servicios" className="lg:col-span-2">
          <div className="h-72 p-4">
            <ResponsiveContainer>
              <AreaChart data={monthly}>
                <defs><linearGradient id="sv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" {...axis} /><YAxis {...axis} width={32} /><Tooltip {...tip} />
                <Area type="monotone" dataKey="servicios" name="Servicios" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#sv)" />
              </AreaChart>
            </ResponsiveContainer>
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
        <Panel title="Ingresos por período (millones ₲)">
          <div className="h-64 p-4">
            <ResponsiveContainer>
              <BarChart data={monthly} barGap={4}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" {...axis} /><YAxis {...axis} width={32} /><Tooltip {...tip} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="ingresos" name="Ingresos" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gastos" name="Gastos" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Rendimiento de técnicos" action={<Link to="/tecnicos" className="text-xs font-medium text-primary">Ver todos</Link>}>
          <ul className="space-y-3.5 p-5">
            {[...tecnicos].sort((a, b) => b.rendimiento - a.rendimiento).slice(0, 6).map((t) => (
              <li key={t.id} className="flex items-center gap-3">
                <div className="grid size-8 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">{t.nombre.split(" ").map((x) => x.charAt(0)).join("")}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-sm"><span className="truncate font-medium">{t.nombre}</span><span className="font-semibold">{t.rendimiento}%</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-primary to-teal" style={{ width: t.rendimiento + "%" }} /></div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Últimas órdenes de trabajo" action={<Link to="/ordenes" className="inline-flex items-center gap-1 text-xs font-medium text-primary">Ver todas <ArrowRight className="size-3" /></Link>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <tbody>
              {ots.slice(0, 6).map((o) => (
                <tr key={o.id} className="border-b last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3 font-mono text-xs"><Link to="/ordenes/$id" params={{ id: o.id }} className="text-primary hover:underline">{o.numero}</Link></td>
                  <td className="px-3 py-3"><p className="font-medium">{o.cliente}</p><p className="text-xs text-muted-foreground">{o.descripcion}</p></td>
                  <td className="hidden px-3 py-3 text-muted-foreground md:table-cell">{o.tecnico}</td>
                  <td className="px-3 py-3"><StatusBadge value={o.prioridad} /></td>
                  <td className="px-5 py-3 text-right"><StatusBadge value={o.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Próximos mantenimientos">
          <ul className="divide-y">
            {[...mts].filter((m) => m.estado !== "Realizado").sort((a, b) => a.proximo.localeCompare(b.proximo)).slice(0, 5).map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                <div className="w-11 rounded-md border text-center"><p className="bg-muted text-[9px] font-semibold uppercase text-muted-foreground">{new Date(m.proximo + "T12:00").toLocaleDateString("es", { month: "short" })}</p><p className="text-sm font-bold">{m.proximo.slice(8)}</p></div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.equipo}</p><p className="truncate text-xs text-muted-foreground">{m.cliente}</p></div>
                <StatusBadge value={m.estado} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Actividad reciente">
          <ul className="space-y-4 p-5">
            {recentActivity.map((a, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", { success: "bg-success", primary: "bg-primary", warning: "bg-warning", teal: "bg-teal" }[a.tone])} />
                <div><p><b className="font-medium">{a.who}</b> <span className="text-muted-foreground">{a.what}</span></p><p className="text-xs text-muted-foreground">{a.when}</p></div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Tareas del equipo">
          <div className="p-5">
            {(() => { const done = actividades.filter((a) => a.estado === "Completada").length; const pct = Math.round((done / actividades.length) * 100); return (
              <>
                <div className="flex items-end justify-between"><span className="text-3xl font-semibold">{pct}%</span><span className="text-xs text-muted-foreground">{done} de {actividades.length} completadas</span></div>
                <div className="mt-3 h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-success" style={{ width: pct + "%" }} /></div>
              </>); })()}
            <p className="mt-5 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Trabajos pendientes</p>
            <ul className="space-y-2">
              {actividades.filter((a) => a.estado !== "Completada").slice(0, 4).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{a.titulo}</span><span className="shrink-0 text-xs text-muted-foreground">{fdate(a.fecha)}</span></li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>
    </div>
  );
}
