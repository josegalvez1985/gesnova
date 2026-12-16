# GESNOVA — reglas del proyecto

Panel SaaS multi-empresa para empresas de servicios técnicos: clientes, órdenes de trabajo,
mantenimientos, equipos, productos, inventario, técnicos, proveedores, reportes, usuarios.
Responder siempre en **español**. La interfaz usa **voseo rioplatense** ("Completá",
"Revisá", "Probá"): mantenerlo en todo texto visible.

## Estado actual: app conectada a la API (NestJS)

- Ya no es una demo: los datos vienen de la API REST del backend NestJS (repo hermano
  `gesnova-nestjs-rest`, PostgreSQL en Neon, desplegado en Render:
  `https://gesnova-api.onrender.com/api`; dev `http://localhost:3000/api`). Contrato completo:
  `docs/integracion-frontend.md` de ese repo. Diseño y pendientes de los CRUD:
  `docs/guia-backend-cruds.md` de este repo.
- Se borraron `src/data/mock.ts` y `src/lib/store.ts` (`useCollection`). Ya no hay datos en
  `localStorage`. Solo la sesión se guarda en el navegador (`gesnova:sesion`, en
  `localStorage` si "Mantener la sesión" o en `sessionStorage`).
- Cliente HTTP: `src/lib/api.ts` (`api<T>()`, `ApiError`, header `X-Gesnova-Token`). Sesión:
  `src/lib/auth.ts` (valida con `GET /auth/yo` al cargar). Datos: `src/lib/queries.ts`
  (React Query).
- Autenticación real: `/login` (usuario o correo) y `/registro` (crea empresa + usuario
  Administrador). `/usuarios` (solo Administrador: alta, edición, suspender/reactivar, restablecer
  contraseña) y cambio de la propia clave en Mi perfil (`PATCH /auth/clave`). El backend exige
  Administrador para `/usuarios` y `PATCH /empresa`, y bloquea toda escritura al rol "Solo lectura":
  el front oculta esas acciones. `/perfil` (Mi perfil): datos propios en lectura y cambio de la
  propia clave. Contraseña olvidada: la restablece un Administrador (ayuda en el login); el sistema
  no envía correos por ahora. Pendiente: notificaciones.
- Multi-tenant: la empresa sale de la sesión en el backend. El front nunca envía `empresa_id`.
- Despliegue: GitHub Pages con `.github/workflows/deploy-pages.yml` (en cada push a `main`:
  `npm run build:pages`). URL: `https://josegalvez1985.github.io/gesnova/`. Requiere
  Settings → Pages → Source = GitHub Actions. Variable opcional `vars.VITE_API_URL`; si no
  está, usa Render. El workflow solo builda y publica: no corre lint ni tests.
- La base de datos real es PostgreSQL en Neon, administrada por el backend. Este repo no la
  toca.

## Stack

TanStack Start + TanStack Router (rutas por archivo), React 19, Vite 8, Tailwind 4,
shadcn/ui sobre Radix (`src/components/ui/`), lucide-react, Recharts,
sonner (toasts), React Query (datos de la API), PWA (`public/sw.js`, manifest). Tests con
Vitest + Testing Library (jsdom).

## Comandos

| Qué | Comando |
| --- | --- |
| Dev (puerto 8080) | `npm run dev` |
| Type-check | `npx tsc --noEmit` |
| Lint de archivos | `npx eslint <archivos> --rule "prettier/prettier: off"` (ver "Estado conocido") |
| Tests | `npm test` (Vitest, una corrida) |
| Build (Nitro, cloudflare-module) | `npm run build` |
| Build de GitHub Pages | `npm run build:pages` (deja `dist-pages/`) |

## Estructura y patrones

- `src/routes/*.tsx` — una página por archivo. `src/routeTree.gen.ts` **es generado**: no se
  edita a mano.
- `src/components/app/CrudPage.tsx` — recibe `ruta` de la API (p. ej. `"/clientes"`) y arma
  listado + búsqueda + filtro + paginado + alta/edición/baja. Configuración: `columns`,
  `fields`, `searchKeys`, `filterKey`/`filterOptions`, y opcionales: `optionsFrom` (select de
  FK: envía el `id`), `nullable`, `integer`, `defaultValue`, `emptyLabel`, `deleteWarning`,
  `onView`, `derive`, `extra`. Trae estados de carga, error (Reintentar) y vacío. Al editar
  envía solo lo que cambió (`src/lib/crud-body.ts`). Reutilizarlo antes de escribir una
  pantalla a mano.
- `src/components/app/nav.ts` — el menú lateral. Una pantalla nueva se agrega acá.
- `src/lib/seo.ts` — `head: () => seo(título, descripción)` en cada ruta.
- `src/lib/format.ts` (`fdate`, `formatMoney`, etc.); `useMoney()` de `queries.ts` formatea con
  la moneda de la empresa. `StatusBadge` para estados.
- Alias `@/` → `src/`.
- `src/lib/api.ts`: URL base en `VITE_API_URL`; si no está, Render en producción y
  `localhost:3000` en desarrollo.
- PWA: `public/manifest.webmanifest`, `public/sw.js` (network-first para navegaciones,
  cache-first para `/assets`, nunca cachea la API; solo se registra en producción),
  `src/lib/pwa.ts`, `src/components/app/InstalarApp.tsx`. Íconos: `scripts/generar-iconos.mjs`.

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
- Los valores de los `CHECK` de estado coinciden exactamente con los de las pantallas
  (`filterOptions` y `options` de cada ruta) y con el backend.
- La base real está en Neon y la usa el backend NestJS. Nunca ejecutar scripts contra ella
  desde acá.
- La rama `respaldo-neon` del front (existe local y en `origin`) tiene una versión más nueva
  de los scripts SQL que `main`. No está integrada en `main`. No verificado el contenido en
  esta sesión.

## Estado conocido (16/12/2026) — no confundir con errores nuevos

- `npx tsc --noEmit`: 0 errores.
- `npx eslint src --rule "prettier/prettier: off"`: 0 errores, 7 warnings `react-refresh` en
  `components/ui`.
- `npm test`: 4 archivos, 15 tests, pasan (`src/lib/api.test.ts`, `src/lib/crud-body.test.ts`,
  `src/components/app/CrudPage.test.tsx`, `src/test/app-routing.test.tsx`). Usan `fetch` mockeado.
- Prettier: el repo no tiene `.gitattributes` y `core.autocrlf=true` deja los archivos en
  CRLF, así que ESLint con la regla de Prettier marca miles de `Delete ␍`. Para ver lo real:
  `npx eslint <archivos> --rule "prettier/prettier: off"`.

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
