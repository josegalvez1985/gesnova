import type { Field } from "@/components/app/CrudPage";
import type { Row } from "./queries";

export const inicial = (f: Field, row: Row | null): string => {
  if (row) { const v = row[f.key]; return v === null || v === undefined ? "" : String(v); }
  return f.defaultValue ?? (f.type === "select" && f.options ? (f.options[0] ?? "") : "");
};

const convertir = (f: Field, v: string): unknown =>
  f.type === "number" ? Number(v.replace(",", ".")) : f.optionsFrom ? Number(v) : v;

/** Cuerpo para el backend: al crear omite los vacíos; al editar solo los que cambiaron (vaciado → null si es nullable). */
export function armarCuerpo(fields: Field[], data: Record<string, string>, row: Row | null): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const f of fields) {
    if (row && f.soloAlta) continue;
    // Las contraseñas no se recortan.
    const v = f.type === "password" ? (data[f.key] ?? "") : (data[f.key] ?? "").trim();
    if (row && v === inicial(f, row)) continue;
    if (v === "") { if (row && f.nullable) body[f.key] = null; continue; }
    body[f.key] = convertir(f, v);
  }
  return body;
}
