import type { Moneda } from "./api";

const SIMBOLO: Record<Moneda, string> = { PYG: "₲", USD: "US$", ARS: "$" };

/** Formatea un monto con la moneda de la empresa (por defecto guaraníes, sin decimales). */
export function formatMoney(n: unknown, moneda: Moneda = "PYG"): string {
  const v = Number(n);
  const num = (Number.isFinite(v) ? v : 0).toLocaleString("es-AR", { maximumFractionDigits: moneda === "PYG" ? 0 : 2 });
  return `${SIMBOLO[moneda]} ${num}`;
}

/** Fecha 'YYYY-MM-DD' -> "16 dic 2026". Vacío -> "—". */
export function fdate(d: unknown): string {
  if (typeof d !== "string" || !d) return "—";
  const f = new Date(d.slice(0, 10) + "T12:00:00");
  return Number.isNaN(f.getTime()) ? "—" : f.toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
}

/** Fecha local 'YYYY-MM-DD' (no UTC). */
export function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Marca de tiempo ISO -> "hace 5 min", "hace 2 h", "hace 3 d" o fecha. */
export function tiempoRelativo(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const min = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  if (min < 60 * 24) return `hace ${Math.round(min / 60)} h`;
  if (min < 60 * 24 * 7) return `hace ${Math.round(min / 1440)} d`;
  return fdate(iso.slice(0, 10));
}

/** Primer día de mes 'YYYY-MM-01' -> "dic". */
export function mesCorto(iso: string): string {
  const f = new Date(iso.slice(0, 10) + "T12:00:00");
  return Number.isNaN(f.getTime()) ? iso : f.toLocaleDateString("es", { month: "short" }).replace(".", "");
}

/** Número compacto para ejes de gráficos: 1.2 M, 350 k. */
export function compacto(v: number): string {
  const a = Math.abs(v);
  if (a >= 1e9) return `${+(v / 1e9).toFixed(1)} G`;
  if (a >= 1e6) return `${+(v / 1e6).toFixed(1)} M`;
  if (a >= 1e3) return `${Math.round(v / 1e3)} k`;
  return String(v);
}
