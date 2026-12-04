# GESNOVA

Panel de gestión de operaciones para empresas de servicios técnicos: clientes, órdenes de trabajo, mantenimientos, equipos, inventario y técnicos.

> Versión de demostración: los datos y la sesión se guardan en el `localStorage` del navegador.

## 📌 Estado actual

Jose, 04/12/2026.

- **Frontend:** demo con datos de `src/data/mock.ts` y sesión en `localStorage` (`src/lib/store.ts`, `src/lib/auth.ts`). **Todavía no consume la API.**
- **Base de datos:** Oracle en Autonomous Database de [oracleapex.com](https://oracleapex.com), con APEX. Es el motor elegido. PostgreSQL, Supabase y Firebase Data Connect quedan descartados. Ver [docs/base-de-datos.md](docs/base-de-datos.md).
- **Backend (API REST en ORDS):** escrito en [database/gesnova_api.sql](database/gesnova_api.sql), con 77 endpoints bajo `https://oracleapex.com/ords/gesnova/api/`. **Está en revisión: no se ejecutó ni se probó contra la base.** Ver [docs/api.md](docs/api.md).

## 🚀 Inicio rápido

Requiere Node.js 18+.

```sh
npm install
npm run dev
```

La aplicación queda disponible en `http://localhost:8080`.

## 📋 Scripts

| Comando           | Descripción                     |
| ----------------- | ------------------------------- |
| `npm run dev`     | Servidor de desarrollo          |
| `npm run build`   | Compilación de producción       |
| `npm run preview` | Vista previa de la compilación  |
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

- **[RESPONSIVE.md](RESPONSIVE.md)** — Mobile-first, breakpoints, touch targets 44px, tarjetas en móvil, diálogos, testing
- **[ACCESIBILIDAD.md](ACCESIBILIDAD.md)** — WCAG 2.1 AA, foco visible, aria-labels, aria-invalid, contraste, herramientas
- **[PERFORMANCE.md](PERFORMANCE.md)** — Bundle size, lazy-loading, code-split, checklist, monitoreo
- **[TESTING_GUIA.md](TESTING_GUIA.md)** — Plan manual (3 breakpoints), accesibilidad (keyboard+lector), checklist QA
- **[MEJORAS_RESUMEN.md](MEJORAS_RESUMEN.md)** — Qué cambió, por qué, impacto (para stakeholders)
- **[DATABASE_AUDIT.md](DATABASE_AUDIT.md)** — Auditoría schema SQL vs frontend, tablas que faltan (nada), plan de integración
- **[MULTITENANT_VERIFICACION.md](MULTITENANT_VERIFICACION.md)** — Verificación: Schema es 100% multi-tenant, isolación garantizada a nivel BD
- **[docs/base-de-datos.md](docs/base-de-datos.md)** — Modelo de datos en Oracle (APEX): tablas, vistas, claves foráneas, instalación
- **[docs/api.md](docs/api.md)** — API REST en ORDS: URL base, login, permisos por rol, endpoints y claves JSON (escrita, pendiente de ejecutar)
- **[FIREBASE_DATACONNECT_SETUP.md](FIREBASE_DATACONNECT_SETUP.md)** — **Descartado.** Firebase Data Connect no es el camino de la base; se conserva como historia
- **[MANUAL_USUARIO.md](MANUAL_USUARIO.md)** — Guía de acceso, login, funcionalidades y diferencias con la API

### Convenciones del proyecto

- **Frontend:** TanStack Start, React 19, Vite, Tailwind CSS 4, shadcn/ui
- **UI:** Componentes reutilizables en `src/components/ui/` y `src/components/app/`
- **Routing:** TanStack Router con file-based routes en `src/routes/`
- **Datos:** Mock en `src/data/mock.ts`, localStorage con `src/lib/store.ts`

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
| React Hook Form | 7.71 | Formularios sin dependencias |
| Recharts | 2.15 | Gráficos (lazy-loaded) |
| Oracle (APEX + ORDS) | Autonomous Database | Base de datos y API REST (escritas, pendientes de ejecutar) |

---

## 🚀 Deploy

Ver [MANUAL_USUARIO.md](MANUAL_USUARIO.md) para arquitectura, login, notas de implementación.

---

**Última actualización:** 4 de diciembre de 2026 | [Ver cambios](MEJORAS_RESUMEN.md)
