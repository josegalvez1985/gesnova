---
name: frontend
description: Convenciones de las pantallas de GESNOVA (src/) — TanStack Start/Router, React 19, Tailwind 4, shadcn/Radix, CrudPage, menú, mobile-first, accesibilidad, modo oscuro y performance. Usar al diseñar, crear, modificar o revisar cualquier pantalla o componente. Reemplaza en este repo a react-development/responsive-design/accessibility-audit genéricas.
---

# Frontend de GESNOVA

Fuentes de verdad: `CLAUDE.md`, `RESPONSIVE.md`, `ACCESIBILIDAD.md`, `PERFORMANCE.md`.
Esta skill es el resumen operativo.

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Páginas (rutas por archivo) | `src/routes/<ruta>.tsx`; listado + detalle: `<ruta>.index.tsx` y `<ruta>.$id.tsx` |
| Layout: header, sidebar, tema, menú de usuario | `src/components/app/AppShell.tsx` |
| Listado/alta/edición/baja genérico | `src/components/app/CrudPage.tsx` (`CrudPage`, `EntityForm`) |
| Título + acciones de página | `PageHeader.tsx` |
| Insignias de estado | `StatusBadge.tsx` |
| Menú lateral | `src/components/app/nav.ts` (`NAV`) |
| Primitivas UI (shadcn) | `src/components/ui/`: alert-dialog, button, checkbox, dialog, dropdown-menu, input, label, separator, sheet, skeleton, sonner, textarea, toggle, tooltip |
| Cliente HTTP y errores | `src/lib/api.ts` (`api<T>()`, `ApiError`, sesión con `X-Gesnova-Token`) |
| Datos de la API (React Query) | `src/lib/queries.ts` (`useRecurso`, `useApiQuery`, `useMutaciones`, `useEmpresa`, `useMoney`) |
| Sesión | `src/lib/auth.ts` (`login`, `logout`, `validarSesion`, `useSession`) |
| Formato de montos y fechas | `src/lib/format.ts` (`formatMoney`, `fdate`) |
| PWA (instalar, service worker) | `public/sw.js`, `src/lib/pwa.ts`, `src/components/app/InstalarApp.tsx` |
| Metadatos de la página | `src/lib/seo.ts` |
| Tokens de color y tema | `src/styles.css` |

`src/routeTree.gen.ts` lo genera el plugin del router: no se edita.

## Pantalla de listado: usar CrudPage

```tsx
export const Route = createFileRoute("/proveedores")({
  head: () => seo("Proveedores", "Proveedores de repuestos y servicios."),
  component: () => (
    <CrudPage ruta="/proveedores" title="Proveedores" entity="proveedor"
      description="…" searchKeys={["nombre", "contacto"]}
      filterKey="estado" filterOptions={["Activo", "Inactivo"]}
      columns={[{ key: "nombre", label: "Proveedor", className: "font-medium" }, …]}
      fields={[{ key: "nombre", label: "Nombre", required: true }, …]} />
  ),
});
```

- La **primera columna** es el título de la tarjeta móvil; las columnas 2 y 3 se muestran
  debajo. Ordenar las columnas pensando en eso.
- `searchKeys[0]` se usa como nombre del registro en "Acciones de …" y en la confirmación
  de borrado.
- `derive` para calcular campos (p. ej. stock bajo); `onView` para ir al detalle;
  `extra` para KPIs o filtros arriba de la tabla.
- Si `CrudPage` no alcanza, extenderlo con una prop opcional antes que copiar su código.
  Un cambio en `CrudPage` afecta a **todas** las pantallas: revisar al menos clientes,
  órdenes e inventario.
- Props que existen hoy: `ruta`, `title`, `entity`, `description`, `columns`, `fields`,
  `searchKeys`, `filterKey`, `filterOptions`, `onView`, `initialQuery`, `extra`, `pageSize`,
  `derive`, `deleteWarning`. En `fields`: `optionsFrom`, `nullable`, `integer`, `defaultValue`,
  `emptyLabel`, `options`, `full`, `required`.
- Un componente de shadcn que no está en `src/components/ui/` (p. ej. `card`, `table`,
  `select`, `tabs`) no se usa sin antes agregarlo. Agregarlo suma dependencias: pedir OK a Jose.
  Mientras tanto, usar lo que existe.

## Reglas de diseño

- **Mobile-first**: base sin prefijo = móvil; crecer con `sm:`/`md:`/`lg:`. Breakpoints:
  `sm` 640, `md` 768, `lg` 1024 (sidebar fija), `xl` 1280.
- Tablas solo desde `md`; en móvil, tarjetas. Nunca scroll horizontal en 360px.
- Grillas de formulario: `grid gap-4 sm:grid-cols-2`; campos largos con `sm:col-span-2`.
- Táctil: `pointer-coarse:min-h-11` en botones, selects, filtros y disparadores de menú.
- Diálogos: `DialogContent className="flex max-h-[90dvh] flex-col"`, cuerpo con
  `overflow-y-auto`, pie con Cancelar/Guardar siempre visible.
- Colores solo por tokens (`bg-card`, `bg-muted`, `text-muted-foreground`, `bg-primary`,
  `text-destructive`, `success`, `warning`); probar claro y oscuro.
- Textos en español con voseo ("Completá los datos", "Probá otros filtros").

## Accesibilidad (WCAG 2.1 AA)

- Foco: `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`.
- Botón de solo ícono → `aria-label`. Grupo de filtros → `role="group"` + `aria-pressed`.
- Campo → `<Label htmlFor>`; error → `aria-invalid` + `aria-describedby` + foco al primer
  error al enviar.
- Contadores y resultados que cambian → `aria-live="polite"`.
- Diálogos y menús siempre con Radix (foco atrapado, `Esc`).

## Comportamiento

- Estados: carga (skeleton), error con "Reintentar", vacío ("Todavía no hay registros…" + acción),
  sin coincidencias ("Limpiar filtros"), éxito con `toast.success`, error con `toast.error`.
  Los mensajes de error del backend se muestran tal cual.
- Formularios: los genéricos validan en `EntityForm` (CrudPage); los propios usan `useState` y validación manual como `registro.tsx`. No hay react-hook-form ni zod.
- Montos con `useMoney()` (moneda de la empresa, de `queries.ts`) y fechas con `fdate()`
  (`format.ts`), no a mano.
- Recharts e imports pesados solo en la ruta que los usa (code-split automático por ruta).
- Hoy no hay permisos: no inventar controles de rol en el front hasta que exista el backend
  con `ROLES` (ver skill `seguridad-app`).

## Ver también

- Skill `modulo-nuevo` para una pantalla nueva de punta a punta.
- Skill `frontend-design:frontend-design` para dirección estética al rediseñar.
