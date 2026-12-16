# GESNOVA — reglas del proyecto

Panel SaaS multi-empresa para empresas de servicios técnicos: clientes, órdenes de trabajo,
mantenimientos, equipos, productos, inventario, técnicos, proveedores, reportes, usuarios.
Responder siempre en **español**. La interfaz usa **voseo rioplatense** ("Completá",
"Revisá", "Probá"): mantenerlo en todo texto visible.

## Estado actual: demo sin backend

- Los datos viven en `localStorage` con prefijo `gesnova:` (`useCollection` en
  `src/lib/store.ts`), sembrados desde `src/data/mock.ts`.
- **Trampa:** si la clave ya existe en `localStorage`, el seed se ignora. Un cambio en
  `mock.ts` no se ve hasta borrar `gesnova:<clave>` (DevTools → Application).
- El login (`src/lib/auth.ts`) es simulado: acepta cualquier usuario/contraseña y guarda
  `{ name, email }`. No hay roles, permisos ni empresa en el front todavía.
- La base de datos está **diseñada pero no conectada**: `database/gesnova_postgres.sql` y
  `database/gesnova_oracle.sql` (18 tablas, 6 vistas), documentada en
  `docs/base-de-datos.md`. El backend no está elegido; la propuesta vigente es Firebase
  Data Connect (`FIREBASE_DATACONNECT_SETUP.md`). No asumir ORDS, Supabase ni otro.
- No hay despliegue configurado. El build usa Nitro con preset `cloudflare-module`.

## Stack

TanStack Start + TanStack Router (rutas por archivo), React 19, Vite 8, Tailwind 4,
shadcn/ui sobre Radix (`src/components/ui/`), lucide-react, Recharts, react-hook-form + zod,
sonner (toasts), React Query (instalado, aún sin uso real). Tests con Vitest + Testing
Library (jsdom).

## Comandos

| Qué | Comando |
| --- | --- |
| Dev (puerto 8080) | `npm run dev` |
| Type-check | `npx tsc --noEmit` |
| Lint de archivos | `npx eslint <archivos>` |
| Tests | `npm test` |
| Build | `npm run build` |

## Estructura y patrones

- `src/routes/*.tsx` — una página por archivo. `src/routeTree.gen.ts` **es generado**: no se
  edita a mano.
- `src/components/app/CrudPage.tsx` — listado + búsqueda + filtro + paginado + alta/edición/
  baja. Casi todas las pantallas son solo una configuración de `CrudPage` (`columns`,
  `fields`, `searchKeys`, `filterKey`). Reutilizarlo antes de escribir una pantalla a mano.
- `src/components/app/nav.ts` — el menú lateral. Una pantalla nueva se agrega acá.
- `src/lib/seo.ts` — `head: () => seo(título, descripción)` en cada ruta.
- `StatusBadge` para estados; `money()` y `fdate()` de `store.ts` para formatear.
- Alias `@/` → `src/`.

## Convenciones obligatorias

Fuente de verdad: `RESPONSIVE.md`, `ACCESIBILIDAD.md`, `PERFORMANCE.md`, `TESTING_GUIA.md`.

- **Mobile-first**, probado en 360px, 768px y 1920px. Sin scroll horizontal en móvil.
  Tablas: `hidden md:block`; en móvil, tarjetas (`md:hidden`), como en `CrudPage`.
- **Objetivos táctiles de 44px**: `pointer-coarse:min-h-11` (o `h-11`/`w-11`).
- **Foco visible**: `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`.
- Botones de solo ícono con `aria-label`; cada campo con `<Label htmlFor>`; errores con
  `aria-invalid` + `aria-describedby`. Diálogos con `max-h-[90dvh]` y pie siempre visible.
- Estados de vacío (que digan qué hacer), error y éxito (`toast`).
- Modo claro y oscuro (clase `dark` en `<html>`): usar tokens (`bg-card`, `text-muted-foreground`),
  nunca colores fijos.
- Librerías pesadas (Recharts) solo en la ruta que las usa.

## TypeScript

`tsconfig` es estricto: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`noPropertyAccessFromIndexSignature`. Indexar un array devuelve `T | undefined`: manejarlo,
no taparlo con `!` sin motivo. Evitar `any` nuevo (ESLint lo marca como error).

## Base de datos

- Los dos scripts (`gesnova_postgres.sql` y `gesnova_oracle.sql`) se mantienen
  **equivalentes**: un cambio en uno va en el otro, y se actualizan los conteos de la
  verificación final y `docs/base-de-datos.md`.
- **Multi-tenant**: toda tabla operativa lleva `EMPRESA_ID` y toda consulta futura debe
  filtrar por él. Ver `MULTITENANT_VERIFICACION.md`.
- Los valores de los `CHECK` de estado coinciden exactamente con los del front
  (`mock.ts`, `filterOptions`, `options`).
- Nunca ejecutar scripts contra una base real desde acá.

## Estado conocido (27/11/2026) — no confundir con errores nuevos

- `npx tsc --noEmit`: 4 errores en `CrudPage.tsx` (índice `undefined` en líneas 93 y 127;
  `React.useRef`/`React.useEffect` sin importar `React` en 219–221, lo que además rompe el
  formulario en ejecución).
- ESLint: 6 errores `no-explicit-any` (`mock.ts`, `store.ts`, `CrudPage.tsx`) y 7 warnings
  `react-refresh` en `components/ui`. Además miles de `Delete ␍` de Prettier: el repo no
  tiene `.gitattributes` y `core.autocrlf=true` deja los archivos en CRLF. Para ver lo real:
  `npx eslint <archivos> --rule "prettier/prettier: off"`.
- `npm test`: 1 test (routing), pasa.

## Límites

- No hacer commit ni push sin pedido explícito de Jose.
- No agregar dependencias sin justificarlo y sin aprobación.
- No eliminar funcionalidad existente durante un rediseño.
- Reportar con honestidad: "no verificado" es una respuesta válida; "pasa" solo si se corrió.

## Agentes y skills

Agentes en `.claude/agents/` (frontend-developer, ux-ui-designer, code-reviewer,
qa-engineer, security-engineer, database-architect, backend-developer, devops-engineer,
technical-writer). Skills en `.claude/skills/`: `frontend`, `modulo-nuevo`,
`base-de-datos`, `validar-cambios`, `diagnosticar-error`, `seguridad-app`,
`documentar-cambios`.
