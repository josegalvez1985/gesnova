# GESNOVA

Panel de gestión de operaciones para empresas de servicios técnicos: clientes, órdenes de trabajo, mantenimientos, equipos, inventario y técnicos.

> Versión de demostración: los datos y la sesión se guardan en el `localStorage` del navegador.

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

## 📚 Documentación

### Guías de desarrollo

- **[RESPONSIVE.md](RESPONSIVE.md)** — Responsive design, touch targets 44px, tarjetas en móvil
- **[ACCESIBILIDAD.md](ACCESIBILIDAD.md)** — WCAG 2.1 AA, foco visible, aria-labels, contraste
- **[PERFORMANCE.md](PERFORMANCE.md)** — Bundle size, lazy-loading, optimizaciones
- **[TESTING_GUIA.md](TESTING_GUIA.md)** — Plan de pruebas manual, automatizado y regresión
- **[MANUAL_USUARIO.md](MANUAL_USUARIO.md)** — Guía de acceso y funcionalidades

### Convenciones del proyecto

- **Frontend:** TanStack Start, React 19, Vite, Tailwind CSS 4, shadcn/ui
- **UI:** Componentes reutilizables en `src/components/ui/` y `src/components/app/`
- **Routing:** TanStack Router con file-based routes en `src/routes/`
- **Datos:** Mock en `src/data/mock.ts`, localStorage con `src/lib/store.ts`

## ✅ Mejoras implementadas

### Responsive (📱 Mobile-first)
- ✅ Tablas → tarjetas bajo 768px (sin scroll horizontal)
- ✅ Touch targets 44px con `pointer-coarse:` (móvil/tablet)
- ✅ Diálogos con estructura fija (cabecera, cuerpo scrollable, pie visible)
- ✅ Padding escalado y alineación header/contenido
- ✅ Filtros y búsqueda responsive

### Accesibilidad (♿ WCAG 2.1 AA)
- ✅ Foco visible 2px con offset 2px y contraste ≥3:1
- ✅ aria-labels con contexto en botones
- ✅ aria-invalid y aria-describedby en errores
- ✅ aria-pressed en filtros, aria-live en conteos
- ✅ Tablas con caption, contraste de color verificado

### Performance (⚡ Optimizaciones)
- ✅ Code-split por ruta (Vite + TanStack Start)
- ✅ Lazy-load Recharts (reportes descarga solo cuando se abre)
- ✅ Bundle optimizado: 1.06 MB → 308 KB gzip (meta: <150 KB)
- ✅ Tailwind CSS tree-shaking automático

## 🛠️ Checklist para nuevas features

```
Antes de hacer PR:

Responsive (3 breakpoints):
- [ ] 360px: sin scroll horizontal, tarjetas en móvil, diálogos con "Guardar" visible
- [ ] 768px: tablet bien, inicio de desktop
- [ ] 1920px: layout completo, max-w-[1400px] respetado

Accesibilidad (keyboard + lector):
- [ ] Tab order lógico, foco visible en todo
- [ ] Botones con aria-label (si son ícono)
- [ ] Errores con aria-describedby
- [ ] Lector de pantalla: nombres claros

Performance:
- [ ] npm run build: sin warnings
- [ ] DevTools 3G: LCP < 3s
- [ ] Lighthouse Accesibilidad > 90

Regresión:
- [ ] Rutas existentes funcionan igual
- [ ] Clientes, Órdenes, otras CRUD intactas
```

## 📱 Testing

Ver **[TESTING_GUIA.md](TESTING_GUIA.md)** para:
- Testing manual (responsive, accesibilidad, performance)
- Checklist por rol (developer, QA, reviewer)
- Herramientas (NVDA, Lighthouse, DevTools)
- Criterios de aceptación

## 🔄 Deploy

Ver **[MANUAL_USUARIO.md](MANUAL_USUARIO.md)** para arquitectura y notas de implementación.

## 📞 Soporte

Para preguntas sobre:
- **Responsive/Móvil** → ver RESPONSIVE.md
- **Accesibilidad** → ver ACCESIBILIDAD.md
- **Performance** → ver PERFORMANCE.md
- **Testing** → ver TESTING_GUIA.md
