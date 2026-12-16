---
name: modulo-nuevo
description: Proceso de punta a punta para agregar un módulo o pantalla nueva a GESNOVA — datos de ejemplo, ruta con CrudPage, menú, tabla en los dos scripts SQL, documentación y validación. Usar cuando se pida "un módulo nuevo", "una pantalla para X", "agregar gastos/sucursales/…" o pasar al front una tabla que solo existe en la base.
---

# Módulo nuevo

Antes de empezar, confirmar con Jose: nombre, campos, estados posibles, si necesita
detalle (`/<ruta>/$id`) y si hay relaciones con otros módulos.

## 1. Datos de ejemplo — `src/data/mock.ts`

- Exportar un array con `id` de texto con prefijo propio (`"g1"`, `"g2"`…), como el resto.
- Usar los helpers `pick` y `day` y los nombres/empresas/ciudades ya definidos.
- Estados como lista cerrada; si se reusan en varias pantallas, exportarlos
  (`export const ESTADOS_X = [...]`), como `ESTADOS_OT`.
- 8–20 filas realistas para Paraguay (ciudades, `+595`, montos en guaraníes).

## 2. Ruta — `src/routes/<ruta>.tsx`

- Copiar la forma de `clientes.tsx`: `createFileRoute`, `head: () => seo(...)`, `CrudPage`.
- `storeKey` nuevo y único (es la clave `gesnova:<storeKey>` en `localStorage`).
- `filterOptions` y `options` de los `select` = exactamente los valores del `CHECK` SQL.
- Si hace falta detalle: `<ruta>.index.tsx` + `<ruta>.$id.tsx` (ver `ordenes.*`).
- El plugin regenera `routeTree.gen.ts` al correr `npm run dev` o `npm run build`.

## 3. Menú — `src/components/app/nav.ts`

Agregar el ítem en el grupo que corresponda (Principal, Gestión, Organización,
Administración) con un ícono de lucide que no esté usado.

## 4. Base de datos (si el módulo es una entidad nueva)

Seguir la skill `base-de-datos`: tabla con `EMPRESA_ID`, PK identity, FK con índice,
`CHECK` de estados, en **los dos** scripts, y actualizar la verificación final y
`docs/base-de-datos.md`. Si la tabla ya existe (p. ej. `gastos`, `sucursales`), verificar
que los campos del front coincidan con las columnas.

## 5. Documentación

- `DATABASE_AUDIT.md` → fila en el mapeo Rutas → Tablas.
- `MANUAL_USUARIO.md` si el usuario final necesita saber usarlo.
- Ver skill `documentar-cambios`.

## 6. Validar

Skill `validar-cambios`: type-check, ESLint de los archivos tocados, `npm test`, y la
lista de prueba manual (360/768/1920, claro/oscuro, teclado). Recordar a Jose que borre
`gesnova:<storeKey>` si ya había probado una versión anterior.
