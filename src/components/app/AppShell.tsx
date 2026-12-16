import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronsLeft, Menu, MonitorDown, Moon, Sun, LogOut, User } from "lucide-react";
import { NAV, RUTAS_SOLO_ADMIN } from "./nav";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useSession, logout, initials } from "@/lib/auth";
import { useInstalarApp } from "./InstalarApp";

function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-sidebar-primary to-teal text-sm font-bold text-sidebar-primary-foreground">G</div>
      {!collapsed && <span className="text-[15px] font-bold tracking-[0.18em] text-sidebar-accent-foreground">{BRAND.name}</span>}
    </div>
  );
}

function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const active = (to: string) => (to === "/" ? path === "/" : path.startsWith(to));
  const esAdmin = useSession()?.rol === "Administrador";
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV.map((g) => (
        <div key={g.label}>
          {!collapsed && <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-sidebar-muted">{g.label}</p>}
          <ul className="space-y-0.5">
            {g.items.filter((it) => esAdmin || !RUTAS_SOLO_ADMIN.includes(it.to)).map((it) => (
              <li key={it.to}>
                <Link to={it.to} onClick={onNavigate} title={collapsed ? it.title : undefined}
                  className={cn("flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                    collapsed && "justify-center",
                    active(it.to) ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_2px_0_0_var(--sidebar-primary)]" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground")}>
                  <it.icon className={cn("size-4 shrink-0", active(it.to) && "text-sidebar-primary")} />
                  {!collapsed && <span className="truncate">{it.title}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  const toggle = () => {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("gesnova:theme", next ? "dark" : "light");
  };
  return { dark, toggle };
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const session = useSession();
  const pwa = useInstalarApp();
  const userName = session?.nombre ?? "Usuario";

  return (
    <div className="flex min-h-screen w-full">
      <aside className={cn("sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex", collapsed ? "w-[68px]" : "w-64")}>
        <div className="flex h-16 items-center justify-between px-4">
          <Logo collapsed={collapsed} />
        </div>
        <NavList collapsed={collapsed} />
        <button onClick={() => setCollapsed(!collapsed)} className="m-3 flex items-center justify-center gap-2 rounded-md py-2 text-xs text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <ChevronsLeft className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
          {!collapsed && "Colapsar menú"}
        </button>
      </aside>

      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="flex w-72 flex-col border-sidebar-border bg-sidebar p-0">
          <SheetTitle className="flex h-16 items-center px-4"><Logo /></SheetTitle>
          <NavList onNavigate={() => setMobile(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-6 lg:px-8">
          <button className="rounded-md p-2 hover:bg-muted lg:hidden pointer-coarse:min-h-11 pointer-coarse:w-11" onClick={() => setMobile(true)} aria-label="Abrir menú de navegación"><Menu className="size-5" /></button>
          <div className="ml-auto flex items-center gap-1">
            <button onClick={toggle} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:min-h-11 pointer-coarse:w-11" aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>{dark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}</button>
            <DropdownMenu>
              <DropdownMenuTrigger className="ml-1 flex items-center gap-2.5 rounded-md p-1 pr-2 hover:bg-muted pointer-coarse:min-h-11 pointer-coarse:pl-2">
                <div className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-primary to-teal text-xs font-semibold text-primary-foreground pointer-coarse:size-10">{initials(userName)}</div>
                <div className="hidden text-left leading-tight md:block"><p className="text-sm font-medium">{userName}</p><p className="text-xs text-muted-foreground">{session?.rol ?? "Sin rol asignado"}</p></div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild><Link to="/configuracion"><User className="size-4" /> Mi perfil</Link></DropdownMenuItem>
                {pwa.visible && <DropdownMenuItem onClick={() => void pwa.onInstalar()}><MonitorDown className="size-4" /> Instalar app</DropdownMenuItem>}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={async () => { await logout(); toast.success("Sesión cerrada"); navigate({ to: "/login" }); }}><LogOut className="size-4" /> Cerrar sesión</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {pwa.dialogo}
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
