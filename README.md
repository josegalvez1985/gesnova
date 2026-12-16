# GESNOVA

Panel de gestión de operaciones para empresas de servicios técnicos: clientes, órdenes de trabajo, mantenimientos, equipos, inventario y técnicos.

> Estado (16/12/2026): la app ya no es una demo. Los datos vienen de la API REST del backend
> NestJS (repo `gesnova-nestjs-rest`, PostgreSQL en Neon). Detalle en [CLAUDE.md](CLAUDE.md).

**Funcionalidades:** login y registro de empresa, ABM de clientes, técnicos, servicios, órdenes de
trabajo (número automático por empresa), equipos e inventario (código automático por empresa),
mantenimientos, actividades, sucursales y configuración de la empresa; usuarios y roles (solo
Administrador: alta, edición, suspensión, restablecer contraseña); cambio de la propia contraseña
(Configuración, todos los roles); dashboard, calendario y reportes; instalación como app (PWA); y
reporte por correo (`abrirReporte`, a `BRAND.contacto` en `src/lib/brand.ts`) en el login y en
Configuración → Soporte. Uso paso a paso en
[MANUAL_USUARIO.md](MANUAL_USUARIO.md).

## 🚀 Inicio rápido

Requiere Node.js. La versión mínima no está fijada en `package.json`; el workflow de despliegue usa Node 22.

```sh
npm install
npm run dev
```

La aplicación queda disponible en `http://localhost:8080`. Para ver datos reales hace falta el
backend en `http://localhost:3000/api` (repo `gesnova-nestjs-rest`). Si no está, las pantallas
muestran el error de conexión con "Reintentar".

## 📋 Scripts

| Comando                | Descripción                                                        |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run dev`          | Servidor de desarrollo (puerto 8080)                               |
| `npm run build`        | Compilación de producción (Nitro, preset `cloudflare-module`)      |
| `npm run build:pages`  | Build para GitHub Pages (`dist-pages/`, base `/gesnova/`)          |
| `npm run build:dev`    | Build con React en modo desarrollo                                 |
| `npm run preview`      | Vista previa de la compilación                                     |
| `npm run lint`         | Análisis estático con ESLint (`eslint .`)                          |
| `npm run format`       | Prettier sobre todo el repo                                        |
| `npm test`             | Tests con Vitest (una corrida)                                     |
| `npm run test:watch`   | Tests con Vitest en modo observación                               |

Variable de entorno: `VITE_API_URL` apunta a la API. Si no está definida, en producción se usa
`https://gesnova-api.onrender.com/api` y en desarrollo `http://localhost:3000/api` (`src/lib/api.ts`).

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

- **[RESPONSIVE.md](RESPONSIVE.md)** — Mobile-first, breakpoints, touch targets 44px, tarjetas en móvil, diálogos, testing
- **[ACCESIBILIDAD.md](ACCESIBILIDAD.md)** — WCAG 2.1 AA, foco visible, aria-labels, aria-invalid, contraste, herramientas
- **[PERFORMANCE.md](PERFORMANCE.md)** — Bundle size, lazy-loading, code-split, checklist, monitoreo
- **[TESTING_GUIA.md](TESTING_GUIA.md)** — Plan manual (3 breakpoints), accesibilidad (keyboard+lector), checklist QA
- **[DATABASE_AUDIT.md](DATABASE_AUDIT.md)** — Mapeo rutas del front → tablas SQL (histórico; ver su encabezado)
- **[docs/base-de-datos.md](docs/base-de-datos.md)** — Diseño de la base (18 tablas, 6 vistas) y decisiones
- **[docs/guia-backend-cruds.md](docs/guia-backend-cruds.md)** — Contrato y pendientes de los CRUD para el backend
- **[MULTITENANT_VERIFICACION.md](MULTITENANT_VERIFICACION.md)** — Verificación del aislamiento por empresa (`EMPRESA_ID`) en el esquema SQL
- **[MANUAL_USUARIO.md](MANUAL_USUARIO.md)** — Manual para los administradores de la empresa: cómo usar cada pantalla
- Backend (otro repo): `gesnova-nestjs-rest/docs/integracion-frontend.md` — contrato completo de la API

### Convenciones del proyecto

- **Frontend:** TanStack Start, React 19, Vite, Tailwind CSS 4, shadcn/ui, React Query
- **UI:** Componentes reutilizables en `src/components/ui/` y `src/components/app/`
- **Routing:** TanStack Router con file-based routes en `src/routes/`
- **Datos:** API REST del backend. Cliente en `src/lib/api.ts`; React Query en `src/lib/queries.ts`

---

## ✅ Mejoras implementadas (v1.0, histórico)

**Fecha:** 26 de noviembre de 2026 | **Commit:** `b1d541c`. Medidas antes de conectar la API:
las cifras de bundle son de esa fecha y no se volvieron a medir.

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
// Recharts se carga solo en Dashboard y Reportes, no en cada página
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
| "¿Cómo se usa la app?" | [MANUAL_USUARIO.md](MANUAL_USUARIO.md) |
| "¿Sugerencias o errores?" | "Reportar un problema o sugerencia" (login) y Configuración → Soporte |

---

## 📊 Stack

| Tecnología | Versión | Uso |
|---|---|---|
| React | 19 | UI framework |
| TanStack Start | 1.168 | Full-stack + SSR |
| TanStack Router | 1.170 | Routing file-based |
| Tailwind CSS | 4 | Utility-first CSS |
| shadcn/ui (Radix) | — | 14 componentes en `src/components/ui/` (lista en ONBOARDING.md) |
| Formularios | — | Sin librería: `EntityForm` de `CrudPage` y `useState` con validación manual |
| React Query | 5 | Datos de la API (caché, reintentos) |
| Sonner | 2 | Avisos (toasts) |
| Recharts | 2.15 | Gráficos (Dashboard y Reportes) |
| Vitest | 4 | Tests (`npm test`) |

---

## 🚀 Deploy

- **GitHub Pages:** `.github/workflows/deploy-pages.yml` corre en cada push a `main`
  (`npm run build:pages`). URL: `https://josegalvez1985.github.io/gesnova/`. Requiere
  Settings → Pages → Source = GitHub Actions.
- **Variable opcional:** `vars.VITE_API_URL` en GitHub Actions. Si no existe, usa
  `https://gesnova-api.onrender.com/api`.
- **Backend:** Render (`gesnova-api.onrender.com`), repo `gesnova-nestjs-rest`. Su CORS acepta
  `https://josegalvez1985.github.io` y `http://localhost:8080`.
- El workflow solo builda y publica: no corre lint ni tests.
- `npm run build` (Nitro, preset `cloudflare-module`) no es el build de Pages; no se usa en el despliegue.
- Si la app no carga datos, ver [diagnosticar-error](.claude/skills/diagnosticar-error/SKILL.md) (API dormida o caída, CORS, sesión vencida).

---

**Última actualización:** 16 de diciembre de 2026
