export const ESTADOS_OT = ["Abierta", "En progreso", "En espera", "Completada", "Cancelada"];
export const PRIORIDADES = ["Baja", "Media", "Alta", "Urgente"];

// Casilla que recibe los correos de ayuda, sugerencias y errores (definida por Jose, 10/12/2026).
export const CORREO_SOPORTE = "jose.jgalvez@gmail.com";

export const MOTIVOS_CORREO = ["Ayuda", "Sugerencia", "Mejora", "Error"] as const;
export type MotivoCorreo = (typeof MOTIVOS_CORREO)[number];

const PLANTILLAS: Record<MotivoCorreo, string> = {
  Ayuda: "¿En qué necesitás ayuda?\n\n",
  Sugerencia: "¿Qué sugerís?\n\n",
  Mejora: "¿Qué mejorarías y para qué te serviría?\n\n",
  Error: "¿Qué estabas haciendo?\n\n¿Qué esperabas que pasara?\n\n¿Qué pasó en realidad?\n\nPantalla donde ocurrió:\n\n",
};

/** Arma el enlace mailto. No incluir contraseñas ni tokens en `contexto`. */
export function mailtoSoporte(motivo: MotivoCorreo, contexto?: string): string {
  const cuerpo = PLANTILLAS[motivo] + (contexto ? `\n---\n${contexto}\n` : "");
  return `mailto:${CORREO_SOPORTE}?subject=${encodeURIComponent(`[GESNOVA] ${motivo}`)}&body=${encodeURIComponent(cuerpo)}`;
}
