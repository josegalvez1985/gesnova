---
name: diagnosticar-error
description: Diagnóstico sistemático de un error en GESNOVA — ubicar si está en datos viejos de localStorage, en la ruta, en CrudPage, en el tipado, en el build o en el SSR de TanStack Start — antes de corregir. Usar cuando Jose diga "no funciona", "da error", "no se ve", "no guarda", "me saca del login", o pegue un error de consola, de tsc o del build.
---

# Diagnosticar un error

Primero ubicar la capa y tener evidencia de la causa; después corregir.

## 1. Reproducir

Pedir: ruta, pasos, mensaje exacto (consola del navegador o terminal), ancho de pantalla,
claro/oscuro. Si es posible, reproducirlo uno mismo (`npm run dev`, `npm test`,
`npx tsc --noEmit`).

## 2. Mapa de síntomas

| Síntoma | Causa probable | Dónde mirar |
| --- | --- | --- |
| Cambié `mock.ts` y no se ve | `localStorage` ya tiene la clave; el seed se ignora | `store.ts` → `read()`; borrar `gesnova:<clave>` |
| Datos raros o campos faltantes tras cambiar columnas | Registros viejos guardados con la forma anterior | Igual que arriba |
| Al abrir "Nuevo"/"Editar" la pantalla se rompe | `React.useRef`/`React.useEffect` sin importar `React` en `FormBody` | `CrudPage.tsx` ~219 (error conocido) |
| Me saca al login / pantalla en blanco al cargar | `useSession()` devuelve `undefined` hasta hidratar; redirección en `__root.tsx` | `__root.tsx`, `auth.ts` |
| Error de hidratación (SSR ≠ cliente) | Lectura de `localStorage`/`window`/`Date` durante el render en el servidor | Moverla a `useEffect` (como `useCollection`) |
| Ruta nueva da 404 | `routeTree.gen.ts` no regenerado o `createFileRoute("/x")` no coincide con el nombre del archivo | Correr `npm run dev`; revisar el path |
| La página no aparece en el menú | Falta en `nav.ts` | `src/components/app/nav.ts` |
| Error TS "possibly undefined" al indexar | `noUncheckedIndexedAccess` | Manejar el `undefined`, no `!` a ciegas |
| Error TS con prop opcional `undefined` | `exactOptionalPropertyTypes` | Omitir la prop en vez de pasar `undefined` |
| Miles de errores `Delete ␍` en ESLint | CRLF en Windows sin `.gitattributes` | No es el bug; correr con `--rule "prettier/prettier: off"` |
| Se ve mal en móvil / hay scroll horizontal | Ancho fijo, tabla sin `hidden md:block`, falta `min-w-0` | `RESPONSIVE.md` |
| Colores ilegibles en oscuro | Color fijo en vez de token | `styles.css`, tokens |
| Build falla en Nitro | Import de módulo servidor desde el cliente (`importProtection`) | `vite.config.ts`, archivos `*.server.ts` |

## 3. Aislar

- ¿Pasa en todas las pantallas de `CrudPage` o solo en una? → componente vs configuración.
- ¿Pasa con `localStorage` limpio? → datos vs código.
- ¿Pasa en `npm run build && npm run preview`? → dev vs producción.
- `git log -p <archivo>` para ver cuándo cambió.

## 4. Reportar

Causa (con evidencia: archivo:línea y mensaje), corrección propuesta, qué otras pantallas
afecta y cómo verificarlo. Si la causa no está confirmada, decirlo.
