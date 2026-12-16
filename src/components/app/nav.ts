import { LayoutDashboard, CalendarDays, Activity, Users, Wrench, ClipboardList, Settings2, Cpu, Package, Boxes, HardHat, Building2, Truck, BarChart3, ShieldCheck, Settings } from "lucide-react";

export const NAV = [
  { label: "Principal", items: [
    { title: "Dashboard", to: "/", icon: LayoutDashboard },
    { title: "Calendario", to: "/calendario", icon: CalendarDays },
    { title: "Actividades", to: "/actividades", icon: Activity },
  ]},
  { label: "Gestión", items: [
    { title: "Clientes", to: "/clientes", icon: Users },
    { title: "Servicios", to: "/servicios", icon: Wrench },
    { title: "Órdenes de trabajo", to: "/ordenes", icon: ClipboardList },
    { title: "Mantenimiento", to: "/mantenimiento", icon: Settings2 },
    { title: "Equipos", to: "/equipos", icon: Cpu },
    { title: "Productos", to: "/productos", icon: Package },
    { title: "Inventario", to: "/inventario", icon: Boxes },
  ]},
  { label: "Organización", items: [
    { title: "Técnicos y colaboradores", to: "/tecnicos", icon: HardHat },
    { title: "Empresas y sucursales", to: "/empresas", icon: Building2 },
    { title: "Proveedores", to: "/proveedores", icon: Truck },
  ]},
  { label: "Administración", items: [
    { title: "Reportes", to: "/reportes", icon: BarChart3 },
    { title: "Usuarios y permisos", to: "/usuarios", icon: ShieldCheck },
    { title: "Configuración", to: "/configuracion", icon: Settings },
  ]},
] as const;

/** Pantallas que el backend solo permite al Administrador (a los demás les da 403): no se muestran en el menú. */
export const RUTAS_SOLO_ADMIN: readonly string[] = ["/usuarios"];
