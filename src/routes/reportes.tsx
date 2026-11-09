import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, Panel } from "@/components/app/PageHeader";
import { monthly, ordenes, tecnicos, servicios, ESTADOS_OT } from "@/data/mock";
import { money } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reportes")({
  head: () => seo("Reportes", "Reportes e indicadores en GESNOVA."),
  component: ReportesPage,
});

const axis = { tick: { fontSize: 11, fill: "var(--muted-foreground)" }, axisLine: false, tickLine: false };
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" } };

function ReportesPage() {
  const porEstado = ESTADOS_OT.map((s, i) => ({ name: s, value: ordenes.filter((o) => o.estado === s).length, fill: `var(--chart-${i + 1})` }));
  const porTecnico = tecnicos.slice(0, 7).map((t) => ({ nombre: t.nombre.split(" ")[0], ordenes: t.ordenes, rendimiento: t.rendimiento }));
  const porServicio = servicios.filter((s) => s.estado === "Activo").map((s) => ({ nombre: String(s.nombre).slice(0, 18), precio: s.precio }));
  const completadas = ordenes.filter((o) => o.estado === "Completada").length;
  const facturado = ordenes.filter((o) => o.estado === "Completada").reduce((a, o) => a + o.monto, 0);

  const kpis = [
    { label: "Órdenes totales", value: String(ordenes.length) },
    { label: "Tasa de completitud", value: Math.round((completadas / ordenes.length) * 100) + "%" },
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
        <Panel title="Ingresos vs. gastos (millones)">
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="ri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-1)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient>
                  <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart-2)" stopOpacity={0.3} /><stop offset="1" stopColor="var(--chart-2)" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" {...axis} /><YAxis {...axis} width={32} /><Tooltip {...tip} />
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
