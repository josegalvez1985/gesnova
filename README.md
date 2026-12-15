# GESNOVA

Panel de gestión de operaciones para empresas de servicios técnicos: clientes, órdenes de trabajo, mantenimientos, equipos, inventario y técnicos.

## 📌 Estado actual

Jose, 04/12/2026. Actualizado por Jose, 10/12/2026 y 15/12/2026 (estado al 15/12/2026: migración a Neon).

- **Frontend:** consume la API de ORDS a través de un proxy del mismo origen (`src/routes/api/ords/$.ts`, ruta `/api/ords/*`). El cliente está en `src/lib/api.ts` y las consultas en `src/lib/queries.ts`. Se eliminaron `src/data/mock.ts` y `src/lib/store.ts`: ya no hay datos de demostración. La sesión la da el servidor y se guarda en `sessionStorage`, o en `localStorage` con "Mantener la sesión iniciada". Las pestañas la comparten por `BroadcastChannel`. En Pages el front llama a ORDS directo, así que ORDS tiene CORS para ese origen y localhost ([docs/api.md](docs/api.md), sección 9).
- **Base de datos (15/12/2026):** el backend sale de Oracle + ORDS en [oracleapex.com](https://oracleapex.com). Ese servicio es gratuito de evaluación: prohíbe datos de producción, borra el workspace a los 60 días sin actividad y no tiene backups. El destino es **PostgreSQL en Neon** (proyecto `gesnova`, región AWS São Paulo `aws-sa-east-1`). Descartados: Firestore, Firebase (incluido SQL Connect y Cloud SQL), Supabase y OCI. Firebase además quedó bloqueado porque el FortiGate de la red intercepta TLS en el puerto 3307; Neon funciona desde esa red.
  - El esquema [database/gesnova_postgres.sql](database/gesnova_postgres.sql) ya está cargado en Neon y verificado por MCP: 19 tablas, 6 vistas, 19 PK, 30 FK, 31 índices y el trigger `trg_ot_fecha_cierre`, todo en el esquema `gesnova`; nada en `public`; 0 filas.
  - **El front todavía no está conectado a Neon.** `src/lib/api.ts`, el proxy `src/routes/api/ords/$.ts` (`ORDS_URL`) y `VITE_API_BASE` en `.github/workflows/deploy-pages.yml` siguen apuntando a ORDS.
  - Datos: según el dueño, todavía no hay datos para migrar. El primer administrador se creará desde `/registro` cuando el backend nuevo esté listo.
  - Plan Free de Neon: 100 CU-horas por mes por proyecto, 1 GB, se suspende a los 5 min sin uso, 6 h de historia y sin SLA. No consultar la base periódicamente para mantenerla despierta: gasta CU-horas.
  - Ver [docs/base-de-datos.md](docs/base-de-datos.md) y la migración en [PENDIENTES.md](PENDIENTES.md).
- **MCP de Neon para Claude Code:** `.mcp.json` en la raíz apunta a `https://mcp.neon.tech/mcp?readonly=true` (solo lectura, OAuth, sin claves en el repo). Se replica con el push, pero cada máquina debe autorizarlo: en Claude Code, `/mcp` → neon → Authenticate, dejando destildado "Allow writes". Por eso se usa `.mcp.json` y no `claude mcp add`, que no está disponible si solo se usa la extensión de VS Code.
- **Cadenas de conexión:** nunca en el repo ni en el chat. Si hacen falta, van en `.env.local` (ignorado por `*.local`); `.env` no está ignorado.
- **Backend (API REST en ORDS, vigente hasta la migración a Neon):** publicada en ORDS, con el alias `gesnova` y el módulo `gesnova.api` (base `/api/`). Catálogos: OpenAPI en `https://oracleapex.com/ords/gesnova/open-api-catalog/api/` (79 endpoints al reejecutar `gesnova_api.sql`; 77 publicados hasta ahora) y metadatos en `https://oracleapex.com/ords/gesnova/metadata-catalog/` (20 recursos con GET). Ver [docs/api.md](docs/api.md).
- **Contraseñas por correo (10/12/2026):** ninguna contraseña se muestra en pantalla ni viaja en una respuesta HTTP. Las provisorias llegan por correo con `APEX_MAIL` (paquete `PKG_CORREO`) al crear un usuario, al restablecerlo, al registrar una empresa y en "Olvidé mi contraseña". En el primer ingreso con provisoria, la persona define su contraseña.
- **Alta de empresas (10/12/2026):** `/registro` y `POST auth/registro` crean una empresa nueva sin contraseña. Quien se registra queda como Administrador y recibe la provisoria por correo; no inicia sesión. Desde Usuarios da de alta a los de su empresa.
- **Olvidé mi contraseña y Mi perfil (10/12/2026):** `/olvide-clave` y `POST auth/olvide` envían una contraseña temporal de 1 hora; la contraseña actual sigue valiendo hasta que se usa la temporal. `/perfil` ("Mi perfil" en el menú) muestra los datos de la cuenta y el cambio de contraseña.
- **Ayuda y sugerencias (10/12/2026):** el enlace "Escribinos" de `/login` y el panel de `/perfil` abren el correo con `mailto:` hacia `CORREO_SOPORTE` (`src/lib/constantes.ts`), con asunto `[GESNOVA] <motivo>` y una plantilla por motivo. Sin backend: no usa `APEX_MAIL`, así que no suma envíos al cupo compartido. Escrito y verificado con `tsc` y `npm test`; sin probar en el navegador.
- **Estado de la entrega:** escrito y verificado con `tsc` y `npm test` 14/14. No se ejecutó en APEX y no se probó contra ORDS ni en el navegador. Para tenerlo en la base, editar las 3 constantes de `PKG_CORREO` y reejecutar [database/gesnova_api.sql](database/gesnova_api.sql) en APEX: no borra datos, y `gesnova_oracle.sql` no cambia. Riesgos abiertos (correo, sin confirmación de correo en el alta, sin límite por IP): ver [docs/api.md](docs/api.md), sección 9.
- **Sin probar en vivo:** desde el entorno de desarrollo no se llamó al servidor real. Falta confirmar que los errores lleguen con su status (401, 403…) y no como 200; que funcionen el login y el CRUD de punta a punta; si ya se corrió `PKG_AUTH.CLAVE_INICIAL('admin')`; si el correo llega desde ORDS (`APEX_UTIL.SET_WORKSPACE`); y si ORDS acepta los parámetros de `reportes/calendario` y `reportes/resumen` como query string.
- **Publicación en GitHub Pages (10/12/2026):** `npm run build:pages` genera un sitio estático en `dist-pages/`, publicado en https://josegalvez1985.github.io/gesnova/ por [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) en cada push a `main`. El build normal no cambió. Requisito en GitHub: Settings → Pages → Source: GitHub Actions. Detalles en [ONBOARDING.md](ONBOARDING.md#publicación-en-github-pages). Pendiente de confirmar: el primer despliegue del workflow y el ingreso desde la URL pública contra ORDS.
- **Validación del front (10/12/2026):** `npx tsc --noEmit` sin errores, `npm test` 14/14 y `npm run build` OK. ESLint marca cerca de 1.700 errores `prettier/prettier`, en su mayoría previos al cambio.

### Pasos pendientes

Jose, 10/12/2026. Son pasos del backend Oracle, vigente hasta la migración a Neon (pendientes de la migración en [PENDIENTES.md](PENDIENTES.md)). Hasta hacer el primero, `/registro` y "Olvidé mi contraseña" no funcionan contra la base real:

1. **Editar las 3 constantes de `PKG_CORREO`** en `database/gesnova_api.sql`: `c_workspace`, `c_remitente` y `c_url_sitio`. Con los valores de ejemplo, ningún correo sale y el alta de usuarios, el restablecimiento y el registro responden 503. Cada reejecución vuelve a poner los valores del archivo, así que hay que dejarlas editadas en el archivo local.
2. **Correr una vez `database/migracion_2026-12-10_correo.sql` y después reejecutar `database/gesnova_api.sql` en APEX.** Ninguno borra datos; sin la migración, `gesnova_api.sql` no compila. La migración termina mostrando `TABLA` = 1, `INDICES` = 3, `COLUMNAS` = 2 y `RESTRICCION` = 1. `DBMS_CRYPTO_DIRECTO` tiene que dar más de 0: si da 0, el login y el registro responden 500. Si `gesnova_api.sql` termina bien, su última consulta muestra 34 objetos válidos, 0 inválidos y 79 endpoints. Hasta hacerlo, `POST /api/ords/auth/registro` y `auth/olvide` responden 404: es este paso pendiente, no un error del front ([docs/api.md](docs/api.md), sección 7).
3. **Probar el correo.** Ejecutar el bloque comentado al final de `gesnova_api.sql` (`APEX_MAIL`). Después, un pedido a `auth/olvide` o `auth/registro` confirma que el correo sale desde ORDS.
4. **Primer administrador, si usás los datos iniciales.** Con el seed de `database/gesnova_oracle.sql`, generá la provisoria del usuario `admin` con `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;`. La provisoria se imprime con `DBMS_OUTPUT`, que es la única excepción a "no se muestra en pantalla".
5. **Probar el registro, "Olvidé mi contraseña" y el ingreso contra ORDS.** Seguir [TESTING_GUIA.md](TESTING_GUIA.md), secciones "Login y sesión contra la API", "Registro de empresa", "Olvidé mi contraseña y Mi perfil" y "Ayuda y sugerencias".
6. **Dirección de soporte.** `CORREO_SOPORTE` en `src/lib/constantes.ts` es `jose.jgalvez@gmail.com` (definida por Jose, 10/12/2026). La usan el enlace de ingreso y el panel de Mi perfil.
7. **Riesgos del correo de contraseñas.** Revisión del 10/12/2026. Corregidos el mismo día (sin probar contra ORDS): límites de envío en la base, temporal de olvido separada de la provisoria, validación del correo al editar, aleatorio sin respaldo débil y texto de la bitácora. Siguen abiertos los correos sin verificar como canal de recuperación y los de gravedad baja. Lista en [docs/api.md](docs/api.md), sección 9.

## 🚀 Inicio rápido

Requiere Node.js. `package.json` no declara una versión mínima.

```sh
npm install
npm run dev
```

La aplicación queda disponible en `http://localhost:8080`. Sigue apuntando a ORDS hasta conectar el front a Neon.

Variable de servidor opcional: `ORDS_URL`, la base de la API que usa el proxy `/api/ords/*`. Si no se define, vale `https://oracleapex.com/ords/gesnova/api`. Se lee solo en el servidor (`src/routes/api/ords/$.ts`) y no llega al navegador. No hay ambiente de prueba: `npm run dev` escribe en la API real, así que probá con datos que puedas borrar.

Variable de build opcional: `VITE_API_BASE`, la base de ORDS que usa el navegador cuando no hay proxy. Sin definir, vale `/api/ords`. La define el workflow de Pages.

## 🧭 Primeros pasos

Quien administra la empresa se registra en `/registro`, completa **Configuración**, carga sucursales y usuarios, y después técnicos, clientes, equipos y órdenes. Los pasos, con los campos obligatorios de cada pantalla, están en [MANUAL_USUARIO.md](MANUAL_USUARIO.md). La misma guía está en la app: pantalla **Manual de usuario** (`/manual`), en Administración.

## 📋 Scripts

| Comando           | Descripción                     |
| ----------------- | ------------------------------- |
| `npm run dev`     | Servidor de desarrollo          |
| `npm run build`   | Compilación de producción       |
| `npm run preview` | Vista previa de la compilación  |
| `npm run build:pages` | Sitio estático para GitHub Pages (`dist-pages/`) |
| `npm run lint`    | Análisis estático con ESLint    |
| `npm test`        | Tests con Vitest                |

## 🎯 Modelo de negocio: SaaS Multi-Tenant

```
Una empresa se registra en GESNOVA
  ├─ Gestiona sus propios usuarios
  ├─ Gestiona sus propios clientes (a quienes les brinda servicio)
  ├─ Gestiona sus órdenes de trabajo
  ├─ Gestiona sus técnicos, equipos, inventario
  └─ Los datos están completamente aislados de otras empresas

Otra empresa se registra
  ├─ Sus datos son completamente separados
  ├─ NUNCA ve datos de la primera empresa
  └─ [Sistema repetido para N empresas]

Seguridad: Garantizada a nivel de BD + API
```

**Ver:** [MULTITENANT_VERIFICACION.md](MULTITENANT_VERIFICACION.md) — Verificación de isolación en schema SQL

---

## 👨‍💻 Para nuevos developers

**Lee en este orden:**

1. **[ONBOARDING.md](ONBOARDING.md)** (1-2 horas)
   - Setup, arquitectura, tech stack
   - Convenciones: mobile-first, accesibilidad, performance
   - Patrones comunes: CRUD, componentes, debugging
   - FAQ y referencias rápidas

2. **[TESTING_GUIA.md](TESTING_GUIA.md)** (antes de hacer PR)
   - Checklist por breakpoint (360px, 768px, 1920px)
   - Accesibilidad: tab order, NVDA
   - Performance: DevTools 3G, Lighthouse
   - Criterios de aceptación

---

## 📚 Documentación técnica

### Guías de desarrollo

- **[ONBOARDING.md](ONBOARDING.md)** — Arquitectura, cómo levantar el proyecto contra ORDS, publicación en GitHub Pages y cómo agregar una pantalla o un módulo
- **[RESPONSIVE.md](RESPONSIVE.md)** — Mobile-first, breakpoints, touch targets 44px, tarjetas en móvil, diálogos, testing
- **[ACCESIBILIDAD.md](ACCESIBILIDAD.md)** — WCAG 2.1 AA, foco visible, aria-labels, aria-invalid, contraste, herramientas
- **[PERFORMANCE.md](PERFORMANCE.md)** — Bundle size, lazy-loading, code-split, checklist, monitoreo
- **[TESTING_GUIA.md](TESTING_GUIA.md)** — Plan manual (3 breakpoints), accesibilidad (keyboard+lector), checklist QA
- **[MEJORAS_RESUMEN.md](MEJORAS_RESUMEN.md)** — Qué cambió, por qué, impacto (para stakeholders)
- **[DATABASE_AUDIT.md](DATABASE_AUDIT.md)** — Auditoría schema SQL vs frontend, tablas que faltan (nada), plan de integración
- **[MULTITENANT_VERIFICACION.md](MULTITENANT_VERIFICACION.md)** — Verificación: Schema es 100% multi-tenant, isolación garantizada a nivel BD
- **[docs/base-de-datos.md](docs/base-de-datos.md)** — Modelo de datos (Oracle hoy, PostgreSQL en Neon como destino): tablas, vistas, claves foráneas, instalación
- **[docs/api.md](docs/api.md)** — API REST en ORDS: URL base, login, permisos por rol, endpoints y claves JSON (publicada en ORDS; sin prueba en vivo de punta a punta)
- **[FIREBASE_DATACONNECT_SETUP.md](FIREBASE_DATACONNECT_SETUP.md)** — **Descartado.** Firebase Data Connect no es el camino de la base; se conserva como historia
- **[MANUAL_USUARIO.md](MANUAL_USUARIO.md)** — Manual de usuario: primeros pasos, roles, módulos, contraseñas y preguntas frecuentes. Es el mismo contenido de la pantalla Manual de usuario (`/manual`); las notas de implementación están al final

### Convenciones del proyecto

- **Frontend:** TanStack Start, React 19, Vite, Tailwind CSS 4, shadcn/ui
- **UI:** Componentes reutilizables en `src/components/ui/` y `src/components/app/`
- **Routing:** TanStack Router con file-based routes en `src/routes/`
- **Datos:** API de ORDS por el proxy `/api/ords/*` (`src/routes/api/ords/$.ts`). Cliente en `src/lib/api.ts` y consultas con React Query en `src/lib/queries.ts`. Ya no hay mock: los datos vienen de la API. Lo único que se guarda en el navegador es la sesión (`sessionStorage`, o `localStorage` con "Mantener la sesión iniciada").

---

## ✅ Mejoras implementadas (v1.0)

**Fecha:** 26 de noviembre de 2026 | **Commit:** `b1d541c`

### Responsive (📱 Mobile-first)
- ✅ Tablas → tarjetas bajo 768px (sin scroll horizontal)
- ✅ Touch targets 44px con `pointer-coarse:` (móvil/tablet)
- ✅ Diálogos con estructura fija (cabecera, cuerpo scrollable, pie visible)
- ✅ Padding escalado y alineación header/contenido
- ✅ Filtros y búsqueda responsive
- ✅ Probado: 360px, 768px, 1920px

### Accesibilidad (♿ WCAG 2.1 AA)
- ✅ Foco visible 2px con offset 2px y contraste ≥3:1
- ✅ aria-labels con contexto en botones
- ✅ aria-invalid y aria-describedby en errores
- ✅ aria-pressed en filtros, aria-live en conteos
- ✅ Tablas con caption, contraste de color verificado
- ✅ Probado: keyboard navigation, NVDA lector de pantalla

### Performance (⚡ Optimizaciones)
- ✅ Code-split por ruta (Vite + TanStack Start automático)
- ✅ Lazy-load Recharts (reportes descarga solo cuando se abre)
- ✅ Bundle: 1.06 MB → 308 KB gzip (oportunidades futuras: -30 KB con Lodash)
- ✅ Build time: 438ms sin warnings

### 📖 Documentación
- ✅ RESPONSIVE.md — Breakpoints, touch targets, tarjetas, testing
- ✅ ACCESIBILIDAD.md — WCAG 2.1 AA, foco, aria-*, herramientas
- ✅ PERFORMANCE.md — Bundle, lazy-load, checklist
- ✅ TESTING_GUIA.md — Manual, automatizado, QA workflow
- ✅ ONBOARDING.md — Setup, arquitectura, convenciones, patrones
- ✅ MEJORAS_RESUMEN.md — Ejecutivo para stakeholders

---

## 🛠️ Checklist para nuevas features

**Antes de hacer PR, seguir:**

### Responsive (3 breakpoints)
- [ ] 360px: sin scroll horizontal, tarjetas en móvil, diálogos con "Guardar" visible
- [ ] 768px: tablet bien, responsive correcto
- [ ] 1920px: layout completo, max-w-[1400px] respetado

### Accesibilidad (keyboard + lector)
- [ ] Tab order lógico, foco visible (anillo 2px) en todo
- [ ] Botones con aria-label (si son solo ícono)
- [ ] Errores con aria-describedby vinculados
- [ ] Lector de pantalla: nombres claros, tablas con caption

### Performance
- [ ] `npm run build`: sin warnings sobre chunk size
- [ ] DevTools 3G: LCP < 3s
- [ ] Lighthouse Accesibilidad > 90

### Regresión
- [ ] Rutas existentes (Clientes, Órdenes, etc.) funcionan igual
- [ ] No se rompió nada que antes funcionaba
- [ ] Build pasa sin errores

**Más detalles:** Ver [TESTING_GUIA.md](TESTING_GUIA.md)

---

## 📱 Testing

| Qué | Dónde |
|---|---|
| **Testing manual** | [TESTING_GUIA.md](TESTING_GUIA.md) — 360px, 768px, 1920px |
| **Accesibilidad** | [TESTING_GUIA.md](TESTING_GUIA.md) — Tab order, NVDA, DevTools |
| **Performance** | [TESTING_GUIA.md](TESTING_GUIA.md) — DevTools 3G, Lighthouse |
| **Checklist QA** | [TESTING_GUIA.md](TESTING_GUIA.md) — Por rol (dev, QA, reviewer) |
| **Criterios aceptación** | [TESTING_GUIA.md](TESTING_GUIA.md) — Feature completada cuando... |

---

## 🔧 Convenciones

### Responsive Design (mobile-first)
```tsx
// ✅ Bueno: Móvil es default, crecer en desktop
<div className="w-full md:w-1/2 lg:w-1/3">

// Touch targets en móvil/tablet
<button className="h-9 pointer-coarse:h-11">
```
Más: [RESPONSIVE.md](RESPONSIVE.md)

### Accesibilidad
```tsx
// ✅ Bueno: Foco visible + aria-label
<button 
  aria-label="Cambiar a modo oscuro"
  className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
>

// ✅ Bueno: Errores vinculados
<input aria-invalid={!!error} aria-describedby={error ? "email-error" : undefined} />
{error && <p id="email-error">{error}</p>}
```
Más: [ACCESIBILIDAD.md](ACCESIBILIDAD.md)

### Performance
```tsx
// ✅ Vite code-split automático por ruta
// Recharts se carga solo en /reportes, no en cada página
```
Más: [PERFORMANCE.md](PERFORMANCE.md)

---

## 📞 Soporte rápido

| Pregunta | Respuesta |
|---|---|
| "¿Cómo empiezo?" | Lee [ONBOARDING.md](ONBOARDING.md) (1-2 horas) |
| "¿Cómo hago responsive?" | [RESPONSIVE.md](RESPONSIVE.md) + [TESTING_GUIA.md](TESTING_GUIA.md) |
| "¿Cómo hago accesible?" | [ACCESIBILIDAD.md](ACCESIBILIDAD.md) + tab order |
| "¿Cómo optimizo performance?" | [PERFORMANCE.md](PERFORMANCE.md) |
| "¿Antes de PR qué reviso?" | [TESTING_GUIA.md](TESTING_GUIA.md) checklist |
| "¿Código ejemplo?" | [ONBOARDING.md](ONBOARDING.md) sección "Patrones comunes" |
| "¿Qué cambió recientemente?" | [MEJORAS_RESUMEN.md](MEJORAS_RESUMEN.md) |

---

## 📊 Stack

| Tecnología | Versión | Uso |
|---|---|---|
| React | 19 | UI framework |
| TanStack Start | 1.168 | Full-stack + SSR |
| TanStack Router | 1.170 | Routing file-based |
| Tailwind CSS | 4 | Utility-first CSS |
| shadcn/ui | Latest | Componentes Radix pre-estilizados |
| React Hook Form | 7.71 | Formularios |
| Recharts | 2.15 | Gráficos (lazy-loaded) |
| Oracle (APEX + ORDS) hoy; PostgreSQL en Neon como destino | Autonomous Database / Neon (`aws-sa-east-1`) | Base de datos y API REST (API publicada en ORDS, sin prueba en vivo; Neon cargado, sin conectar al front) |

---

## 🚀 Deploy

Dos salidas de build. `npm run build` genera el worker de Cloudflare en `.output` (nitro, preset `cloudflare-module`); el repo no tiene workflow para ese despliegue. `npm run build:pages` genera el sitio de GitHub Pages, que publica [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml). Detalles en [ONBOARDING.md](ONBOARDING.md#publicación-en-github-pages). La arquitectura está en [ONBOARDING.md](ONBOARDING.md), y el acceso y las notas de implementación, en [MANUAL_USUARIO.md](MANUAL_USUARIO.md).

---

**Última actualización:** 15/12/2026 (Jose) | [Ver cambios](MEJORAS_RESUMEN.md)
