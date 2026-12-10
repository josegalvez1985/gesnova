export const money = (n: number) => "$ " + Number(n || 0).toLocaleString("es-AR");
export const fdate = (d?: string | null) =>
  d ? new Date(d.slice(0, 10) + "T12:00:00").toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" }) : "—";

/** "hace 5 min", "ayer", etc., a partir de un ISO con offset. */
export function haceCuanto(iso?: string | null, ahora = Date.now()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const min = Math.max(0, Math.round((ahora - t) / 60000));
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ayer" : `hace ${d} días`;
}

/** "2026-11" -> "nov" */
export const mesCorto = (ym: string) => new Date(ym + "-15T12:00:00").toLocaleDateString("es", { month: "short" }).replace(".", "");
export const compacto = (n: number) => new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
