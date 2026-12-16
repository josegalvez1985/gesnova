---
name: diagnosticar-error
description: Diagnóstico sistemático de un error en GESNOVA — ubicar si es la API (caída, dormida en Render, CORS, 401 sesión vencida, 403, 404 por endpoint no desplegado, catálogos vacíos en Neon), el service worker con una versión vieja, la ruta o las rutas de GitHub Pages, el tipado, el build o el SSR de TanStack Start — antes de corregir. Usar cuando Jose diga "no funciona", "da error", "no carga", "no se ve", "me saca del login", o pegue un error de consola, de tsc o del build.
---

# Diagnosticar un error

Primero ubicar la capa y tener evidencia de la causa; después corregir.

## 1. Reproducir

Pedir: pantalla o ruta, pasos, mensaje exacto (consola del navegador, pestaña Network o
terminal), URL de la API que se llamó, ancho de pantalla, claro u oscuro, si es la versión de
Pages o `npm run dev`. Si es posible, reproducirlo (`npm run dev`, `npm test`,
`npx tsc --noEmit`).

Para separar el front de la API, llamar al endpoint directamente, sin token:

```sh
curl -i https://gesnova-api.onrender.com/api/clientes
```

- `401` con `{ "error": ... }`: el endpoint existe y pide sesión.
- `404`: el endpoint no está desplegado (o la ruta está mal escrita).
- Sin respuesta o timeout: la API está caída o dormida (Render).

## 2. Mapa de síntomas

| Síntoma | Causa probable | Dónde mirar |
| --- | --- | --- |
| Las pantallas de datos dicen "No se pudo conectar con el servidor" | Status 0: API caída, dormida o sin red | `curl` de arriba. Render puede tardar en responder tras un tiempo sin uso (no verificado en el plan). Tocar **Reintentar** |
| En consola: "blocked by CORS policy" | El origen no está en el CORS del backend. Hoy acepta `https://josegalvez1985.github.io` y `http://localhost:8080`. Otro puerto o `127.0.0.1` no entra | `docs/guia-backend-cruds.md`, sección 2, punto 1 (backend) |
| GET y POST andan, PATCH o DELETE fallan por CORS | El preflight no autoriza `PATCH`/`DELETE` | Misma sección: métodos permitidos en el backend |
| Me saca al login con "Sesión vencida" | 401 en ruta privada: venció el token (8 h sin "Mantener la sesión", 30 días con ella), se cerró desde otro lugar o el usuario está suspendido | `src/lib/api.ts` (`limpiarSesion(mensaje)`); el mensaje del servidor se muestra en el login |
| Me saca al login al cargar la app | `validarSesion()` llama a `GET /auth/yo`; un 401 limpia la sesión, sin red se mantiene | `src/lib/auth.ts` |
| "No tenés permiso para esta acción" (403) | Rol sin permiso. Hoy casi no hay restricciones por rol: revisar el backend | `docs/guia-backend-cruds.md`, sección 1.9. Un 403 no cierra la sesión |
| Un error 404 en una pantalla | Endpoint no desplegado en el backend, o id de otra empresa | `curl` sin token (ver arriba). Si el endpoint existe, es el id |
| Un desplegable aparece vacío (categoría, técnico, cliente, rol) | No hay registros, o el catálogo no está cargado en Neon (`categorias`, `roles` no vienen en el script) | `docs/guia-backend-cruds.md`, sección 2, punto 3. No ejecutar seeds contra Neon sin aprobación de Jose |
| La lista muestra "Todavía no hay registros" | Estado vacío normal: la API respondió lista vacía | Comprobar con el `curl` autenticado o desde la pantalla de la API |
| Se ve una versión vieja después de un despliegue | Service worker con caché previa (`gesnova-v1`). Navegaciones: red primero, pero sin red sirve la última copia | `public/sw.js`, `src/lib/pwa.ts`. Probar en ventana privada, o DevTools → Application → Service Workers → Unregister y recargar |
| En Pages, recargar `/clientes` da 404 | Las rutas fijas tienen su propio `.html`; las que llevan parámetros dependen de `404.html` | `scripts/finish-pages.mjs`, `npm run build:pages` |
| En Pages, la página carga sin estilos o con 404 en `assets/` | `base` distinto de `/gesnova/` (build que no es `--mode pages`) | `vite.config.ts` (`base` según el modo), workflow `.github/workflows/deploy-pages.yml` |
| La app llama a otra API distinta de la esperada | `VITE_API_URL` definida en el build. En Pages sale de `vars.VITE_API_URL` del workflow; si no existe, la URL de Render | `src/lib/api.ts`, `.github/workflows/deploy-pages.yml` |
| Un monto aparece en guaraníes mientras carga | `useMoney()` usa PYG hasta que llega `GET /empresa` | `src/lib/queries.ts`, `src/lib/format.ts` |
| Error 500 en pantalla: "Ocurrió un error, intentá de nuevo" | Error inesperado en el backend (sin detalle al front) | Logs del servicio en Render. El front no tiene más detalle |
| Un borrado falla con "No se puede eliminar…" | Esperado: el registro tiene datos asociados (409) | Mensaje del servidor; pasar el registro a Inactivo o reasignar |
| Error de hidratación (SSR ≠ cliente) | Lectura de `localStorage`, `sessionStorage` o `window` durante el render | Moverla a `useEffect` (como `useSession`) |
| Ruta nueva da 404 en dev | `routeTree.gen.ts` no regenerado, o `createFileRoute("/x")` no coincide con el archivo | `npm run dev`; revisar el path |
| La página no aparece en el menú | Falta en `nav.ts` | `src/components/app/nav.ts` |
| Error TS "possibly undefined" al indexar | `noUncheckedIndexedAccess` | Manejar el `undefined`, no `!` a ciegas |
| Error TS con prop opcional `undefined` | `exactOptionalPropertyTypes` | Omitir la prop en vez de pasar `undefined` |
| Miles de errores `Delete ␍` en ESLint | CRLF en Windows sin `.gitattributes` | No es el bug; correr con `--rule "prettier/prettier: off"` |
| Scroll horizontal o botones chicos en móvil | Ancho fijo, tabla sin `hidden md:block`, falta `pointer-coarse:` | `RESPONSIVE.md` |
| Colores ilegibles en modo oscuro | Color fijo en vez de token | `src/styles.css`, tokens |
| Build falla en Nitro | Import de módulo de servidor desde el cliente (`importProtection`) | `vite.config.ts`, archivos bajo `server/` |

## 3. Aislar

- ¿Pasa en todas las pantallas con datos o solo en una? Si es en todas: API, sesión o
  `api.ts`. Si es en una: su configuración (`ruta`, `columns`, `fields`).
- ¿Pasa en la pestaña Network con la respuesta de la API? Si la respuesta es correcta y la
  pantalla falla, es el front.
- ¿Pasa con una ventana privada (sin caché ni service worker ni sesión guardada)?
- ¿Pasa en `npm run build:pages` y `npm run preview`? Dev contra producción.
- `git log -p <archivo>` para ver cuándo cambió.

## 4. Reportar

Causa (con evidencia: archivo:línea, URL, status y mensaje), corrección propuesta, qué otras
pantallas afecta y cómo verificarlo. Si la causa no está confirmada, decirlo. Lo que dependa del
backend o de Neon se reporta como pendiente para Jose o para `gesnova-nestjs-rest`.
