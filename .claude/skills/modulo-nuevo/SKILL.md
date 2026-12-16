---
name: modulo-nuevo
description: Proceso de punta a punta para agregar un módulo o pantalla nueva a GESNOVA — endpoint en el backend (gesnova-nestjs-rest), ruta con CrudPage, menú, base de datos si hace falta, documentación y validación. Usar cuando se pida "un módulo nuevo", "una pantalla para X", "agregar gastos/sucursales/…" o pasar al front un recurso que ya existe en la API.
---

# Módulo nuevo

Antes de empezar, confirmar con Jose: nombre, campos, estados posibles, si necesita
detalle (`/<ruta>/$id`) y si hay relaciones con otros módulos.

## 1. Endpoint en el backend (primero)

- La pantalla consume la API REST de `gesnova-nestjs-rest` (NestJS + PostgreSQL en Neon).
  Sin endpoint no hay pantalla: el contrato va en `docs/integracion-frontend.md` de ese repo
  y el diseño en `docs/guia-backend-cruds.md` de este.
- La forma que espera el front: array plano en la lista; objeto completo en `POST`/`PATCH`;
  `id` numérico; nombres unidos (`cliente`, `tecnico`) junto a los ids; errores
  `{ "error": "..." }` en español.
- Probarlo contra el servidor real desde `npm run dev` (CORS: `http://localhost:8080`).
  No hay datos de ejemplo en el front: si la lista está vacía, es la base la que está vacía.

## 2. Ruta — `src/routes/<ruta>.tsx`

- Copiar la forma de `clientes.tsx`: `createFileRoute`, `head: () => seo(...)` y
  `<CrudPage ruta="/<recurso>" ... />`. `CrudPage` llama a la API con `useRecurso(ruta)`; no hay
  datos locales ni semillas.
- Si el recurso necesita una pantalla de detalle, usar `ruta.index.tsx` y `ruta.$id.tsx` (ver
  `ordenes.*`, que lee `GET /ordenes/:id` con `useApiQuery`).
- `filterOptions` y `options` de los `select` = exactamente los valores del `CHECK` del
  backend (y de la base).
- FK (select de otra lista): `optionsFrom: { ruta: "/clientes", label: "nombre" }`. Requiere
  que ese recurso ya tenga pantalla o endpoint `GET`.
- Si hace falta detalle: `<ruta>.index.tsx` + `<ruta>.$id.tsx` (ver `ordenes.*`).
- El plugin regenera `routeTree.gen.ts` al correr `npm run dev` o `npm run build`.
  `scripts/finish-pages.mjs` (GitHub Pages) toma cada ruta fija de `src/routes/`.

## 3. Menú — `src/components/app/nav.ts`

Agregar el ítem en el grupo que corresponda (Principal, Gestión, Organización,
Administración) con un ícono de lucide que no esté usado.

## 4. Base de datos (si el módulo es una entidad nueva)

La tabla la crea el backend (PostgreSQL en Neon). Coordinar el cambio con el backend. En
este repo, seguir la skill `base-de-datos`: los dos scripts `database/gesnova_postgres.sql` y
`database/gesnova_oracle.sql` se mantienen equivalentes (tabla con `EMPRESA_ID`, `CHECK` de
estados) y se actualizan los conteos de `docs/base-de-datos.md`. Si la tabla ya existe, verificar
que los campos del front coincidan con las columnas.

## 5. Documentación

- `DATABASE_AUDIT.md` → fila en el mapeo Rutas → Tablas.
- `MANUAL_USUARIO.md` si el usuario final necesita saber usarlo.
- Ver skill `documentar-cambios`.

## 6. Validar

Seguir `validar-cambios`: type-check (`npx tsc --noEmit`), ESLint de los archivos tocados
(`npx eslint <archivos> --rule "prettier/prettier: off"`), `npm test`, `npm run build:pages`, y la
prueba manual contra la API (local en `localhost:3000` o Render): alta, edición, baja, error de
validación y error 409 al borrar con datos asociados. Luego 360/768/1920, claro/oscuro y teclado
(`TESTING_GUIA.md`).

Si el backend todavía no tiene el endpoint, la pantalla no se puede probar: dejarlo escrito como
pendiente, no como hecho.
