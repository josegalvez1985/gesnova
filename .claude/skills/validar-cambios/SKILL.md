---
name: validar-cambios
description: Qué validaciones existen en GESNOVA y cómo correrlas (type-check, ESLint, Vitest, build), qué no se puede verificar desde aquí (los .sql de database/, el flujo contra ORDS) y cómo reportarlo con honestidad. Usar al terminar cualquier cambio de código, antes de entregar o de pedir un commit. Versión de este repo de test-driven-development/unit-integration-testing/testing-workflow.
---

# Validar un cambio

## Validación automática disponible

Correr **en primer plano**, sin pipes que oculten la salida, y reportar el resultado real:

| Paso | Comando | Notas |
| --- | --- | --- |
| Type-check | `npx tsc --noEmit` | Rápido |
| Lint de lo cambiado | `npx eslint <archivos .ts/.tsx cambiados>` | `npm run lint` si se tocó configuración compartida |
| Tests | `npm test` | Vitest + jsdom (`src/test/`); hoy solo prueba el ruteo |
| Build | `npm run build` | Regenera `routeTree.gen.ts`; compila cliente y servidor (nitro) |

Archivos cambiados: `git diff --name-only` y `git ls-files --others --exclude-standard`.

Si un comando falla, distinguir **nuevo** (en archivos que el cambio tocó) de
**preexistente**. Nunca usar `git stash`/`git checkout` para comparar.

Una prueba nueva va en `src/**/*.test.tsx` siguiendo `src/test/app-routing.test.tsx`. Agregar
dependencias de prueba requiere aprobación.

## Lo que NO se puede verificar desde aquí — decirlo siempre

- **Que un `.sql` compile y funcione**: se corre a mano en APEX. Revisarlo leyendo y dejarle a
  Jose qué mirar en la verificación final (objetos válidos/inválidos, cantidad de endpoints,
  errores ORA-).
- **El flujo contra ORDS**: desde el entorno de Claude, oracleapex.com no responde, y
  `npm run dev` pega al ORDS real (no hay ambiente de prueba). Las pruebas de `src/lib/api.test.ts`
  simulan `fetch`. Decir siempre que no se probó contra el servidor real.

## Pruebas manuales para la entrega

Para cambios de interfaz, dejar a Jose una lista concreta (base: `TESTING_GUIA.md`):
- Ruta y pasos, con el resultado esperado.
- 360px, 768px y 1920px; modo claro y oscuro.
- Teclado: orden de tabulación y foco visible.
- Estados vacío y error; sesión vencida (lleva a `/login`); rol "Solo lectura" sin botones
  de escritura.

## Formato del reporte

| Verificación | Resultado |
| --- | --- |
| `npx tsc --noEmit` | ✅ sin errores / ❌ N errores (nuevos: …) |
| ESLint (archivos) | … |
| `npm test` | … |
| `npm run build` | … / no corrido (motivo) |
| `.sql` | no verificable aquí: correr en APEX y revisar … |
| Manual | pendiente para Jose: … |

"No verificado" es una respuesta válida. "Pasó" solo si se corrió y se vio la salida.
