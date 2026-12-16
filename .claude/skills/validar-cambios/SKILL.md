---
name: validar-cambios
description: Qué validaciones existen en GESNOVA y cómo correrlas (type-check, ESLint, Vitest, build), cuál es el estado de partida conocido para no confundir errores viejos con nuevos, qué no se puede verificar desde aquí y cómo reportarlo con honestidad. Usar al terminar cualquier cambio de código, antes de entregar o de pedir un commit.
---

# Validar un cambio

## Validación automática

Correr en primer plano y reportar el resultado real:

| Paso | Comando | Notas |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit` | Ver estado de partida abajo |
| Lint de lo cambiado | `npx eslint <archivos> --rule "prettier/prettier: off"` | Sin la regla de Prettier, para no ahogarse en `Delete ␍` (CRLF) |
| Formato de lo cambiado | `npx prettier --check <archivos>` | Opcional; dará CRLF en Windows hasta que exista `.gitattributes` |
| Tests | `npm test` | Vitest + jsdom; tests en `src/**/*.test.tsx` |
| Build | `npm run build` | Si se tocó configuración, rutas o dependencias |

Archivos cambiados: `git diff --name-only` y `git ls-files --others --exclude-standard`.

## Estado de partida (27/11/2026)

- `tsc`: 4 errores, todos en `src/components/app/CrudPage.tsx` (líneas 93, 127, 219, 221).
- ESLint (sin Prettier): 6 errores `no-explicit-any` (`mock.ts`, `store.ts`, `CrudPage.tsx`)
  y 7 warnings `react-refresh` en `components/ui/`.
- `npm test`: 1 archivo, 1 test, pasa.

Todo error fuera de esa lista es **nuevo**. Si se corrige alguno de esa lista, actualizar
esta sección y la de `CLAUDE.md`. Nunca usar `git stash`/`git checkout` para comparar.

## Tests

- Si el cambio tiene lógica pura (filtros, cálculos, validaciones, `derive`), agregar un
  test en `src/test/` o junto al archivo (`*.test.ts`).
- Componentes: Testing Library, consultando por rol y nombre accesible (`getByRole`), lo que
  además verifica la accesibilidad.
- `localStorage` existe en jsdom: limpiarlo en `beforeEach` si el test usa `useCollection`.

## Lo que no se puede verificar desde aquí — decirlo siempre

- **Los scripts SQL**: no se ejecutan contra ninguna base desde acá. Revisarlos leyendo.
- **La vista real** en 360/768/1920 px, el modo oscuro y el lector de pantalla, salvo que
  se use un navegador. Si no, dejarlo como prueba manual.

## Prueba manual para la entrega (según `TESTING_GUIA.md`)

- Ruta y pasos con el resultado esperado.
- 360px: sin scroll horizontal, tarjetas en lugar de tabla, Guardar visible en diálogos.
- 768px y 1920px: tabla completa, layout correcto.
- Claro y oscuro.
- Teclado: Tab en orden lógico, foco visible, `Esc` cierra diálogos.
- Vacío, sin coincidencias, error de validación, éxito.
- Si cambió `mock.ts`: borrar `gesnova:<clave>` en `localStorage` antes de probar.

## Formato del reporte

| Verificación | Resultado |
| --- | --- |
| `npx tsc --noEmit` | ✅ sin errores nuevos / ❌ N nuevos: … |
| ESLint (archivos) | … |
| `npm test` | … |
| `npm run build` | … / no corrido (motivo) |
| SQL | no verificable aquí |
| Manual | pendiente para Jose: … |

"No verificado" es una respuesta válida. "Pasó" solo si se corrió y se vio la salida.
