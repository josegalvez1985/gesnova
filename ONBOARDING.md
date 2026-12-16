# 🎓 Onboarding: Guía para Nuevos Developers

Bienvenido a GESNOVA. Este documento te ayudará a entender la arquitectura, las mejores prácticas y cómo contribuir.

---

## 1️⃣ Primeros 15 minutos: Setup

```bash
# 1. Clonar y instalar
git clone <repo>
cd gesnova
npm install

# 2. Levantar dev server
npm run dev

# 3. Abrir en navegador
# http://localhost:8080
# Deberías ver el login. Para entrar hace falta el backend (gesnova-nestjs-rest) en
# http://localhost:3000/api y una cuenta: se crea en /registro (empresa + administrador).

# 4. Verificar que funciona
npm run build        # Build de Nitro (preset cloudflare-module)
npm run build:pages  # Build de GitHub Pages (dist-pages/, base /gesnova/): es el que se despliega
npm run lint         # En Windows da miles de "Delete ␍" (CRLF); ver CLAUDE.md, "Estado conocido",
                     # o usar: npx eslint <archivos> --rule "prettier/prettier: off"
npm test             # Vitest
```

---

## 2️⃣ Primeros 30 minutos: Arquitectura

### Estructura de carpetas

```
gesnova/
├── src/
│   ├── routes/           # Páginas (file-based routing)
│   │   ├── login.tsx
│   │   ├── clientes.tsx  → Tablas/CRUD
│   │   ├── reportes.tsx  → Gráficos (Recharts)
│   │   └── ...
│   ├── components/
│   │   ├── ui/           # Primitivas shadcn/Radix: alert-dialog, button, checkbox, dialog,
│   │   │                 # dropdown-menu, input, label, separator, sheet, skeleton, sonner,
│   │   │                 # textarea, toggle, tooltip
│   │   └── app/          # Componentes específicos de GESNOVA
│   │       ├── AppShell.tsx     → Header + sidebar + menú de usuario
│   │       ├── CrudPage.tsx     → Listado, búsqueda, filtro, alta/edición/baja (EntityForm)
│   │       ├── AuthLayout.tsx   → Pantalla dividida de login y registro
│   │       ├── InstalarApp.tsx  → Botón "Instalar app" y diálogo de iOS
│   │       ├── PageHeader.tsx, StatusBadge.tsx, nav.ts (menú lateral)
│   ├── lib/
│   │   ├── api.ts        → Cliente HTTP de la API (sesión, errores)
│   │   ├── auth.ts       → Login, logout y validación de sesión
│   │   ├── queries.ts    → React Query: useRecurso, useApiQuery, useMutaciones, useEmpresa
│   │   ├── crud-body.ts  → Arma el cuerpo de POST/PATCH
│   │   ├── format.ts     → Montos y fechas
│   │   ├── pwa.ts        → Instalar la app y registrar el service worker
│   │   ├── seo.ts, brand.ts, utils.ts
│   └── styles.css        → Tokens de Tailwind
├── public/               → manifest.webmanifest, sw.js, iconos
├── scripts/              → finish-pages.mjs (GitHub Pages), generar-iconos.mjs
├── .github/workflows/    → deploy-pages.yml (GitHub Pages)
├── RESPONSIVE.md         → Guía mobile-first
├── ACCESIBILIDAD.md      → Guía WCAG 2.1 AA
├── PERFORMANCE.md        → Guía de optimizaciones
├── TESTING_GUIA.md       → Guía de testing (manual + automatizado)
└── README.md

El backend no está en este repo: es `gesnova-nestjs-rest` (NestJS + PostgreSQL en Neon).
```

### Tech Stack

| Tecnología | Versión | Propósito |
|---|---|---|
| **React** | 19 | UI framework |
| **TanStack Start** | 1.168 | Full-stack + SSR |
| **TanStack Router** | 1.170 | Routing file-based |
| **Tailwind CSS** | 4 | Utility-first CSS |
| **shadcn/ui** | Latest | Componentes Radix pre-estilizados |
| **Formularios** | — | Sin librería: `EntityForm` (CrudPage) o `useState` + validación manual |
| **Recharts** | 2.15 | Gráficos (lazy-loaded) |
| **Vitest** | 4 | Tests unitarios y de componentes |

### Qué es cada cosa

- **`CrudPage`** — Componente reutilizable para tablas/tarjetas. Recibe columnas, campos, acciones.
- **`AppShell`** — Header + Sidebar. Maneja tema, usuario y menú. No hay buscador global ni
  notificaciones en el header (se quitaron hasta que existan).
- **`src/lib/api.ts`** — Único punto de entrada a la API. `api<T>(ruta, { method, body })`
  manda el token en `X-Gesnova-Token`; un 401 en una ruta privada cierra la sesión; un 403 no.
- **Rutas (routes/)** — Cada archivo = una página. Importa CrudPage, pasa config.
- **UI Components** — Botones, inputs, diálogos. Todos heredan foco visible + touch targets.

---

## 3️⃣ Primeros 60 minutos: Convenciones

### 1. Responsive Design

**Regla:** Mobile-first. Desktop es el default, agregar `md:` y `lg:` para crecer.

```tsx
// ❌ Malo: Desktop-first
<div className="w-full md:w-1/2">

// ✅ Bueno: Mobile-first
<div className="w-full md:w-1/2">  // 100% móvil, 50% desde md

// Touch targets
<button className="h-9 pointer-coarse:h-11">
  {/* 36px desktop, 44px móvil */}
</button>
```

**Breakpoints:**
- `sm: 640px` → Móvil grande
- `md: 768px` → Tablet
- `lg: 1024px` → Desktop (sidebar fijo)
- `xl: 1280px` → Desktop grande

**Ver:** `RESPONSIVE.md` antes de crear tabla/diálogo.

### 2. Accesibilidad (Keyboard + Lector)

**Regla:** Foco visible + nombres accesibles siempre.

```tsx
// ❌ Malo: Botón sin nombre
<button><Menu /></button>

// ✅ Bueno: aria-label
<button aria-label="Abrir menú"><Menu /></button>

// ❌ Malo: Foco invisible
focus:ring-1 focus:ring-ring/30

// ✅ Bueno: Foco 2px + offset
focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2

// ❌ Malo: Input sin etiqueta
<input placeholder="Email" />

// ✅ Bueno: Label o aria-label
<label htmlFor="email">Email</label>
<input id="email" />

// O si no hay label:
<input aria-label="Email" placeholder="Ingresá tu email" />
```

**Ver:** `ACCESIBILIDAD.md` para contraste, aria-*, checklist.

### 3. Performance

**Regla:** Lazy-load librerías grandes, tree-shake el resto.

```tsx
// ❌ Malo: Importar recharts siempre
import { AreaChart } from "recharts";  // 570 KB

// ✅ Bueno: solo en las rutas que lo usan (Dashboard y Reportes), code-split automático por ruta
// En src/routes/reportes.tsx → Vite lo descarga bajo demanda
import { AreaChart } from "recharts";

// Verificar bundle
npm run build
# Buscar: "Some chunks > 500 kB" → revisar qué es
```

**Ver:** `PERFORMANCE.md` para bundle, checklist.

### 4. Formularios

No hay librería de formularios. Los ABM usan el formulario genérico de `CrudPage` (`fields`).
Los formularios propios (login, registro, configuración) usan `useState` y validación manual:
ver `src/routes/registro.tsx` como ejemplo (errores por campo con `aria-invalid` +
`aria-describedby`, foco al primer error, mensaje del backend como respaldo).

---

## 4️⃣ Antes de hacer tu primer PR

### Checklist de Developer

- [ ] Leíste `RESPONSIVE.md` (mobile-first, breakpoints, touch targets)
- [ ] Leíste `ACCESIBILIDAD.md` (foco visible, aria-labels, contraste)
- [ ] Tu código:
  - [ ] `npm run build` → sin errores ni warnings
  - [ ] `npm run lint` → sin errores
  - [ ] Probado en 360px (DevTools) → sin scroll horizontal, diálogos OK
  - [ ] Probado en 1920px → layout no se rompe
  - [ ] Tabular por la página → foco visible en todo

### Checklist de Testing

Seguir `TESTING_GUIA.md`:

```
Responsive:
- [ ] 360px: Acciones visibles, sin scroll, Guardar visible (si hay diálogo)
- [ ] 768px: Responsive bien
- [ ] 1920px: Tabla completa, padding alineado

Accesibilidad:
- [ ] Tab order lógico, foco visible (anillo 2px) en todo
- [ ] Botones solo-ícono tienen aria-label
- [ ] Errores vinculados con aria-describedby
- [ ] DevTools Accesibilidad: sin ⚠️

Performance:
- [ ] npm run build: sin warnings sobre chunk size
- [ ] DevTools 3G: LCP < 3s
- [ ] Lighthouse Accessibility > 90

No hay regresión:
- [ ] Clientes, Órdenes, otras CRUD intactas
- [ ] No se rompió nada que antes funcionaba
```

---

## 5️⃣ Patrones Comunes

### Crear una página CRUD (Clientes, Órdenes, etc.)

Orden de trabajo: 1) el endpoint existe en el backend (`gesnova-nestjs-rest`, ver
`docs/integracion-frontend.md` y `docs/guia-backend-cruds.md`); 2) la ruta en `src/routes/`;
3) el ítem en `src/components/app/nav.ts`; 4) la documentación (ver `CLAUDE.md`).

```typescript
// src/routes/clientes.tsx
import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/clientes")({
  head: () => seo("Clientes", "Gestión de clientes en GESNOVA."),
  component: () => (
    <CrudPage
      ruta="/clientes"
      title="Clientes"
      entity="cliente"
      description="Empresas y particulares que contratan tus servicios."
      searchKeys={["nombre", "email"]}
      filterKey="estado"
      filterOptions={["Activo", "Inactivo"]}
      columns={[
        { key: "nombre", label: "Nombre", className: "font-medium" },
        { key: "email", label: "Email" },
        { key: "estado", label: "Estado", badge: true },
      ]}
      fields={[
        { key: "nombre", label: "Nombre", required: true },
        { key: "email", label: "Email", type: "email", required: true },
        { key: "estado", label: "Estado", type: "select", options: ["Activo", "Inactivo"] },
      ]}
    />
  ),
});
```

`CrudPage` trae los datos con `useRecurso("/clientes")` (lista, alta, edición y baja con React
Query). Un select con datos de otra lista usa `optionsFrom: { ruta: "/tecnicos", label: "nombre" }`
y guarda el `id`.

### Crear un componente custom con Accesibilidad

```tsx
function MiComponente() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Botón: si es solo ícono, aria-label */}
      <button
        aria-label="Abrir opciones"
        onClick={() => setOpen(!open)}
        className="rounded-md p-2 hover:bg-muted pointer-coarse:min-h-11 pointer-coarse:w-11"
      >
        <Menu className="size-5" />
      </button>

      {/* Formulario: inputs con labels y aria-* */}
      {open && (
        <form onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            className="h-9 pointer-coarse:min-h-11 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-invalid={!!error}
            aria-describedby={error ? "email-error" : undefined}
          />
          {error && <p id="email-error" className="text-xs text-destructive">{error}</p>}
        </form>
      )}
    </>
  );
}
```

---

## 6️⃣ Debugging

### "No funciona en móvil pero sí en desktop"

```
1. DevTools F12 → Device Toolbar (Ctrl+Shift+M)
2. Emular 360px
3. Revisar:
   - ¿Hay scroll horizontal? → Problema responsive
   - ¿Se ven los botones? → Problema touch targets
   - ¿El diálogo se corta? → Problema max-h-[90dvh]
4. Ver RESPONSIVE.md sección "Problemas conocidos"
```

### "NVDA no lee mi botón"

```
1. Descargar NVDA: https://www.nvaccess.org/
2. Verificar: ¿Tiene aria-label?
   <button aria-label="Acción">...</button>
3. Si es un dropdown/menú, revisar aria-haspopup, aria-expanded
4. Ver ACCESIBILIDAD.md sección "aria-labels y nombres accesibles"
```

### "Bundle muy grande"

```
npm run build
# Buscar: "Some chunks are larger than 500 kB"
# Verificar: ¿Qué está en ese chunk?
# Revisar: PERFORMANCE.md sección "Desglose del bundle"
```

---

## 🔗 Referencias rápidas

| Necesidad | Ver |
|---|---|
| "¿Cómo hago responsive?" | RESPONSIVE.md |
| "¿Cómo hago accessible?" | ACCESIBILIDAD.md |
| "¿Cómo optimizo performance?" | PERFORMANCE.md |
| "¿Cómo testeo?" | TESTING_GUIA.md |
| "¿Cómo hago un PR?" | TESTING_GUIA.md → Checklist PR |
| "¿Tailwind?" | https://tailwindcss.com |
| "¿shadcn/ui?" | https://ui.shadcn.com |
| "¿TanStack Router?" | https://tanstack.com/router |

---

## 🚀 Tu primer commit

```bash
# 1. Crea rama
git checkout -b feat/algo-nuevo

# 2. Hazlo
# Implementa tu feature

# 3. Verifica
npm run build
npm run lint
# Testea en DevTools 360px + 1920px
# Tabula → foco visible

# 4. Commit
git add .
git commit -m "Descripción clara del cambio"

# 5. Push
git push origin feat/algo-nuevo

# 6. PR
# Ir a GitHub, crear PR, agregar checklist de TESTING_GUIA.md
```

---

## ❓ Preguntas frecuentes

**P: ¿Dónde están los datos?**  
R: En la base (PostgreSQL en Neon), detrás de la API del backend NestJS. El front no tiene datos de ejemplo.

**P: ¿Cómo agrego un campo a un formulario?**  
R: Primero el campo en el backend (DTO y columna). Después agregarlo a `fields` y a `columns` en la ruta. Si el backend no lo devuelve, el campo aparece vacío.

**P: ¿Cómo hago lazy-load de una librería grande?**  
R: Vite ya lo hace por ruta. Si es dentro de una ruta, usar `React.lazy()` + `<Suspense>`.

**P: ¿Cómo sé si mi PR está bien?**  
R: Seguir checklist en TESTING_GUIA.md. Si pasa todos, está bien.

**P: ¿Puedo usar `any` en TypeScript?**  
R: No. Revisar lint con `npm run lint` — lo va a rechazar.

**P: ¿Dónde aprendo más de Tailwind?**  
R: https://tailwindcss.com + revisar código existente.

---

## 📞 Soporte

- **Responsive/Móvil:** Ver `RESPONSIVE.md`
- **Accesibilidad:** Ver `ACCESIBILIDAD.md`
- **Performance:** Ver `PERFORMANCE.md`
- **Testing:** Ver `TESTING_GUIA.md`
- **Código existente:** Revisar `src/routes/clientes.tsx` como ejemplo
- **Componentes UI:** Revisar `src/components/app/CrudPage.tsx`

---

**¡Bienvenido! 🎉**

Lee `README.md` para más contexto, luego elige una tarea pequeña y hace un PR.

Recuerda: **Mobile-first → Accesibilidad → Performance → Testing antes de PR.**
