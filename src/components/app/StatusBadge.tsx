import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  success: "bg-success/12 text-success ring-success/25",
  warning: "bg-warning/15 text-warning ring-warning/30",
  danger: "bg-destructive/10 text-destructive ring-destructive/25",
  primary: "bg-primary/10 text-primary ring-primary/25",
  teal: "bg-teal/12 text-teal ring-teal/30",
  muted: "bg-muted text-muted-foreground ring-border",
};
const map: Record<string, keyof typeof tones> = {
  Activo: "success", Activa: "success", Completada: "success", Realizado: "success", Operativo: "success", Disponible: "success", "En stock": "success", OK: "success",
  "En progreso": "primary", "En curso": "primary", Programado: "primary", "En campo": "primary", Media: "primary",
  "En espera": "warning", Pendiente: "warning", Alta: "warning", "Stock bajo": "warning", "En mantenimiento": "warning", Licencia: "warning", "En apertura": "warning",
  Cancelada: "danger", Vencido: "danger", Urgente: "danger", "Sin stock": "danger", "Fuera de servicio": "danger", Suspendido: "danger",
  Abierta: "teal", Baja: "muted", Inactivo: "muted",
};

export function StatusBadge({ value, tone }: { value: string; tone?: keyof typeof tones }) {
  const t = tone ?? map[value] ?? "muted";
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tones[t])}>
      <span className="size-1.5 rounded-full bg-current" />
      {value}
    </span>
  );
}
