import { Mail } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import type { Usuario } from "@/lib/api";

export type TipoReporte = "Error" | "Mejora" | "Mensaje";
export const TIPOS_REPORTE: readonly TipoReporte[] = ["Error", "Mejora", "Mensaje"];

/** Abre el programa de correo con un reporte para GESNOVA. `yo` es el usuario de la sesión (si hay). */
export function abrirReporte(tipo: TipoReporte, yo?: Pick<Usuario, "username" | "empresa"> | null) {
  // Se arma al hacer clic: necesita window y navigator (no existen en SSR).
  const datos = [
    `Pantalla: ${window.location.href}`,
    yo ? `Usuario: ${yo.username}` : "Usuario: (sin iniciar sesión)",
    yo?.empresa ? `Empresa: ${yo.empresa}` : null,
    `Navegador: ${navigator.userAgent}`,
  ].filter(Boolean).join("\n");
  const cuerpo = `Describí lo que pasó o tu sugerencia:\n\n\n---\n${datos}`;
  window.location.href = `mailto:${BRAND.contacto}?subject=${encodeURIComponent(`[Gesnova] ${tipo}`)}&body=${encodeURIComponent(cuerpo)}`;
}

/** Enlace de texto que abre el reporte (para pantallas sin sesión, como el login). */
export function EnlaceReporte({ tipo, yo, children, className }: {
  tipo: TipoReporte; yo?: Pick<Usuario, "username" | "empresa"> | null; children: string; className?: string;
}) {
  return (
    <button type="button" onClick={() => abrirReporte(tipo, yo)}
      className={cn("inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:min-h-11", className)}>
      <Mail className="size-4" aria-hidden="true" />{children}
    </button>
  );
}
