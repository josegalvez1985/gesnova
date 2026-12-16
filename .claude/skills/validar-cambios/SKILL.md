---
name: validar-cambios
description: Qué validaciones existen en GESNOVA y cómo correrlas (type-check, ESLint, Vitest, build de Nitro y build de GitHub Pages), dónde está el estado de partida para no confundir errores viejos con nuevos, qué no se puede verificar desde aquí (API real, SQL, navegador) y cómo reportarlo con honestidad. Usar al terminar cualquier cambio de código, antes de entregar o de pedir un commit.
---

# Validar un cambio

## Validación automática

Correr en primer plano y reportar el resultado real:

| Paso | Comando | Notas |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit` | Estado de partida en `CLAUDE.md` ("Estado conocido") |
| Lint de lo cambiado | `npx eslint <archivos> --rule "prettier/prettier: off"` | Sin la regla de Prettier: el repo está en CRLF y sin `.gitattributes` |
| Tests | `npm test` | Vitest + jsdom; hoy 4 archivos de test (ver "Tests") |
| Build Nitro | `npm run build` | Si se tocó `vite.config.ts`, `src/routes/` (rutas), `tsconfig` o dependencias. Preset `cloudflare-module` |
| Build de Pages | `npm run build:pages` | El que publica GitHub Pages en cada push a `main`. Corre `scripts/finish-pages.mjs` |

Archivos cambiados: `git diff --name-only` y `git ls-files --others --exclude-standard`.

`npm run lint` (`eslint .`) recorre todo el repo y en Windows da miles de `Delete ␍`: usar el
comando por archivos de arriba.

## Estado de partida

No re-medido en esta skill. La última medición registrada está en `CLAUDE.md`, sección
"Estado conocido (16/12/2026)". Si hoy el resultado difiere, el error es nuevo: comparar contra
esa sección, no con `git stash` ni `git checkout`.

El workflow de GitHub Pages **no** corre lint, type-check ni tests: un push a `main` puede
publicar aunque estos fallen. Validar antes de pushear.

## Tests

- Tests actuales (`npm test`): `src/lib/api.test.ts` (cliente HTTP y sesión),
  `src/lib/crud-body.test.ts` (cuerpo de POST/PATCH), `src/components/app/CrudPage.test.tsx`
  (listado, alta, errores) y `src/test/app-routing.test.tsx` (ruta `/`).
- Si el cambio tiene lógica pura (filtros, cálculos, validaciones, `armarCuerpo`), agregar un
  test junto al archivo (`*.test.ts`) o en `src/test/`.
- La API se mockea con `vi.stubGlobal("fetch", ...)`. La sesión vive en `localStorage` o
  `sessionStorage` (ambos existen en jsdom): limpiarlos en `beforeEach`, como hace `api.test.ts`.
- Componentes: Testing Library, consultando por rol y nombre accesible (`getByRole`), lo que
  además verifica la accesibilidad.
- No hay tests de login, registro ni del service worker.

## Lo que no se puede verificar desde aquí — decirlo siempre

- **Los scripts SQL**: no se ejecutan contra ninguna base desde acá. Revisarlos leyendo.
- **La API real**: sin el backend levantado (`localhost:3000` o Render) las pantallas de datos
  no se pueden probar. Decirlo.
- **Las pantallas** en 360/768/1920 px, el modo oscuro y el lector de pantalla, salvo que se
  use un navegador. Si no, dejarlo como prueba manual.
- **La PWA** (instalación, "Sin conexión"): solo funciona con build de producción, no con
  `npm run dev`.

## Prueba manual para la entrega (según `TESTING_GUIA.md`)

- Ruta y pasos con el resultado esperado, contra la API (local o Render).
- 360px: sin scroll horizontal, tarjetas en lugar de tabla, Guardar visible en diálogos.
- 768px y 1920px: tabla completa, layout correcto.
- Claro y oscuro.
- Teclado: Tab en orden lógico, foco visible, `Esc` cierra diálogos.
- Vacío, sin coincidencias, error (con **Reintentar**), éxito (toast).
- Sesión: si el cambio toca auth, probar 401 (sesión vencida vuelve al ingreso con el motivo).
- Si cambió `sw.js` o `pwa.ts`: build de producción y prueba de instalación y "Sin conexión".

## Formato del reporte

| Verificación | Resultado |
| --- | --- |
| `npx tsc --noEmit` | ✅ sin errores nuevos / ❌ N nuevos: … / no corrido (motivo) |
| ESLint (archivos) | … |
| `npm test` | … |
| `npm run build` / `npm run build:pages` | … / no corrido (motivo) |
| SQL | no verificable aquí |
| API real | pendiente / resultado |
| Manual | pendiente para Jose: … |

"No verificado" es una respuesta válida. "Pasó" solo si se corrió y se vio la salida.
