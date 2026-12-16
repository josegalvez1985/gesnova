import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";

/** Pantalla dividida de login y registro: marca a la izquierda (solo escritorio), formulario a la derecha. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-sidebar-primary to-teal font-bold text-sidebar-primary-foreground">G</div>
          <span className="font-bold tracking-[0.18em] text-sidebar-accent-foreground">{BRAND.name}</span>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight text-sidebar-accent-foreground">Tus operaciones,<br />en un solo lugar.</h1>
          <p className="mt-4 max-w-md text-sidebar-foreground/75">Clientes, órdenes de trabajo, mantenimientos, equipos y técnicos — organizados y al día.</p>
        </div>
        <p className="text-xs text-sidebar-muted">© 2026 {BRAND.name}</p>
      </div>
      <div className="flex items-center justify-center bg-background px-4 py-10 sm:px-6">{children}</div>
    </div>
  );
}

export const authInput = "h-10 aria-[invalid=true]:border-destructive";
export const authSelect =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[invalid=true]:border-destructive pointer-coarse:min-h-11 pointer-coarse:text-base";
