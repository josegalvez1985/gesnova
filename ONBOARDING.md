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
# Deberías ver la pantalla de ingreso (con ORDS real: ver "Levantarlo contra ORDS")

# 4. Verificar que funciona
npm run build  # Debe terminar sin errores
npm run lint   # Tiene errores previos de prettier: ver README, sección Estado actual
```

---

### Levantarlo contra ORDS

`npm run dev` usa la API real de ORDS: la URL sale de `ORDS_URL` o, si no está definida, de `https://oracleapex.com/ords/gesnova/api`. **No hay ambiente de prueba.** Lo que se crea, edita o borra queda en la base real. Esto cambia cuando el front se conecte a Neon (ver [PENDIENTES.md](PENDIENTES.md)). Probá con datos que puedas borrar, y no cambies el rol ni suspendas la cuenta que estás usando.

Si `database/gesnova_api.sql` todavía no se reejecutó en APEX, editar antes las 3 constantes de `PKG_CORREO` y reejecutarlo para probar (no borra datos). Con los datos iniciales, la provisoria de `admin` se genera con `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;`. Detalles en [docs/api.md](docs/api.md), sección 7, y en [TESTING_GUIA.md](TESTING_GUIA.md), sección "Login y sesión contra la API".

### Publicación en GitHub Pages

`npm run build:pages` ejecuta `vite build --mode pages` y después [scripts/finish-pages.mjs](scripts/finish-pages.mjs). En modo `pages` ([vite.config.ts](vite.config.ts)) la base es `/gesnova/`, TanStack Start corre como SPA con el shell prerenderizado y sin nitro. La salida queda en `dist-pages/`: `index.html`, `404.html` (copia de `index.html`: GitHub Pages responde 404 para las rutas internas, y la app carga igual) y `.nojekyll`.

- **URL:** https://josegalvez1985.github.io/gesnova/
- **Workflow:** [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) corre en cada push a `main` y a mano (`workflow_dispatch`). Usa Node 22, `npm ci`, `npm run build:pages` con `VITE_API_BASE=https://oracleapex.com/ords/gesnova/api` y las acciones oficiales de Pages. Requisito único en GitHub: **Settings → Pages → Source: GitHub Actions**.
- **Build normal:** `npm run build` y `npm run dev` no cambiaron. `npm run build` sigue generando el worker de Cloudflare (nitro, preset `cloudflare-module`) en `.output`.
- **Sin proxy:** en Pages el navegador llama a ORDS directo, por eso ORDS tiene CORS ([docs/api.md](docs/api.md), sección 9).
- **Pantalla vacía al cargar:** el Gate de [src/routes/__root.tsx](src/routes/__root.tsx) no muestra nada mientras la sesión es `undefined`. Así el primer render coincide con el shell prerenderizado (el de `/`) y se evita el error de hidratación React #418.

---

## 2️⃣ Primeros 30 minutos: Arquitectura

### Estructura de carpetas

```
gesnova/
├── src/
│   ├── routes/           # Páginas (file-based routing)
│   │   ├── login.tsx
│   │   ├── registro.tsx  → Alta de empresa (/registro)
│   │   ├── cambiar-clave.tsx → Contraseña definitiva y cambio de contraseña
│   │   ├── olvide-clave.tsx  → Olvidé mi contraseña (/olvide-clave, pública)
│   │   ├── perfil.tsx        → Mi perfil: datos de la cuenta y cambio de contraseña (/perfil)
│   │   ├── manual.tsx    → Manual de usuario (/manual)
│   │   ├── clientes.tsx  → Tablas/CRUD
│   │   ├── reportes.tsx  → Gráficos (Recharts)
│   │   └── ...
│   ├── components/
│   │   ├── ui/           # Componentes reutilizables (shadcn/ui)
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   └── app/          # Componentes específicos de GESNOVA
│   │       ├── AppShell.tsx    → Header + Sidebar
│   │       ├── CrudPage.tsx    → Tabla/Tarjetas (reutilizable)
│   │       ├── CambiarClaveForm.tsx → Formulario de contraseña, usado por cambiar-clave y perfil
│   │       └── ...
│   ├── lib/
│   │   ├── api.ts        → Cliente HTTP hacia la API (vía proxy /api/ords/*, o directo a ORDS con VITE_API_BASE en Pages)
│   │   ├── queries.ts    → Hooks de React Query (listas, detalle, consultas)
│   │   ├── auth.ts       → Sesión del servidor, sesión compartida entre pestañas y permisos por rol
│   │   ├── format.ts     → Formatos de fechas, montos y estados
│   │   ├── constantes.ts → Opciones y constantes compartidas, y el correo de soporte (`CORREO_SOPORTE`, `mailtoSoporte`)
│   │   └── utils.ts
│   ├── routes/api/ords/$.ts → Proxy del mismo origen hacia ORDS (ORDS_URL)
│   └── styles.css        → Tokens de Tailwind
├── RESPONSIVE.md         → Guía mobile-first
├── ACCESIBILIDAD.md      → Guía WCAG 2.1 AA
├── PERFORMANCE.md        → Guía de optimizaciones
├── TESTING_GUIA.md       → Guía de testing (manual + automatizado)
└── README.md
```

### Tech Stack

| Tecnología | Versión | Propósito |
|---|---|---|
| **React** | 19 | UI framework |
| **TanStack Start** | 1.168 | Full-stack + SSR |
| **TanStack Router** | 1.170 | Routing file-based |
| **Tailwind CSS** | 4 | Utility-first CSS |
| **shadcn/ui** | Latest | Componentes Radix pre-estilizados |
| **React Hook Form** | 7.71 | Formularios |
| **Oracle (APEX + ORDS)** | Autonomous Database | Base de datos y API REST hoy (la API está publicada en ORDS, sin prueba en vivo). Destino: PostgreSQL en Neon, cargado el 15/12/2026 pero sin conectar al front |
| **Recharts** | 2.15 | Gráficos (lazy-loaded) |

### Qué es cada cosa

- **`CrudPage`** — Tabla o tarjetas, con formulario y acciones, para un recurso de la API. Recibe `resource` (por ejemplo `clientes`), `columns`, `fields`, `searchKeys` y `filterKey`. Con la prop `admin` solo escribe el Administrador. Los datos salen de `useCrud` en `src/lib/queries.ts`.
- **`api.ts`, `queries.ts`, `auth.ts`** — El navegador llama solo a `/api/ords/*`, que reenvía a ORDS por `src/routes/api/ords/$.ts`. `api.ts` agrega el token de sesión, `queries.ts` tiene los hooks de React Query, y `auth.ts` guarda la sesión: `usePermisos()` dice qué puede hacer el rol. Entre pestañas, `auth.ts` usa un `BroadcastChannel` (`gesnova:session`): una pestaña nueva pide la sesión a las abiertas y espera hasta ~300 ms; login, logout y cambios de usuario se propagan, y lo recibido se valida (forma y vencimiento). Sin "Mantener la sesión iniciada" la sesión sigue en `sessionStorage`, como antes.
- **`AppShell`** — Header + Sidebar. Maneja tema, notificaciones, usuario.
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

// ✅ Bueno: Solo en /reportes (code-split automático)
// En src/routes/reportes.tsx → Vite lo descarga bajo demanda
import { AreaChart } from "recharts";

// Verificar bundle
npm run build
# Buscar: "Some chunks > 500 kB" → revisar qué es
```

**Ver:** `PERFORMANCE.md` para bundle, checklist.

### 4. Formularios (React Hook Form + Zod)

```tsx
import { useForm } from "react-hook-form";

function MiFormulario() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { email: "", name: "" }
  });

  return (
    <form onSubmit={handleSubmit((data) => console.log(data))}>
      <input
        {...register("email", { required: "Email obligatorio" })}
        aria-invalid={!!errors.email}
        aria-describedby={errors.email ? "email-error" : undefined}
      />
      {errors.email && (
        <p id="email-error" className="text-xs text-destructive">
          {errors.email.message}
        </p>
      )}
      <button type="submit">Guardar</button>
    </form>
  );
}
```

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

```typescript
// src/routes/clientes.tsx
import { createFileRoute } from "@tanstack/react-router";
import { CrudPage } from "@/components/app/CrudPage";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/clientes")({
  head: () => seo("Clientes", "Gestión de clientes en GESNOVA."),
  component: () => (
    <CrudPage
      resource="clientes"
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

### Agregar una pantalla o un módulo

- **Un CRUD** (tabla con alta, edición y baja): copiar `src/routes/clientes.tsx` y ajustar `resource`, `columns` y `fields`.
- **Un módulo nuevo** (tabla, paquete PL/SQL y ruta ORDS), o una pantalla que no encaja en `CrudPage`: seguir la skill `modulo-nuevo` (`.claude/skills/modulo-nuevo/SKILL.md`). Cada endpoint nuevo se documenta en [docs/api.md](docs/api.md) y en el encabezado de `database/gesnova_api.sql`.
- Un cambio en tablas, columnas o claves se documenta en [docs/base-de-datos.md](docs/base-de-datos.md).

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

### "El ingreso responde 401"

```
1. "Usuario o contraseña incorrectos": revisar usuario y clave. Una clave de más de 100 caracteres también responde 401.
2. "Ingreso bloqueado...": 5 intentos fallidos bloquean 15 minutos. Para desbloquear, en SQL Commands de APEX:
   UPDATE USUARIOS SET INTENTOS_FALLIDOS = 0, BLOQUEADO_HASTA = NULL WHERE LOWER(USERNAME) = '<usuario>';
   COMMIT;
3. Sin contraseña para entrar: BEGIN PKG_AUTH.CLAVE_INICIAL('<usuario>'); END;
   Imprime la provisoria (24 horas) con DBMS_OUTPUT. Es una herramienta manual de la base, no pasa por la API ni por el correo.
```

Detalles del bloqueo y de la provisoria en [docs/api.md](docs/api.md), sección 2.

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
| "¿React Hook Form?" | https://react-hook-form.com |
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
R: En la API de Oracle/ORDS, documentada en [docs/api.md](docs/api.md). El front la consume por el proxy `/api/ords/*` (`src/routes/api/ords/$.ts`) y las pantallas leen con los hooks de `src/lib/queries.ts`. Ya no hay datos de prueba: se eliminaron `src/data/mock.ts` y `src/lib/store.ts` (10/12/2026). La API está publicada en ORDS, pero todavía no se probó en vivo.

**P: ¿Cómo agrego un campo a un formulario?**  
R: Agregar la columna a la tabla (`database/gesnova_oracle.sql`) y al paquete del recurso en `database/gesnova_api.sql` (funciones `DATOS` y `APLICAR`). Después, agregar la entrada a `columns` y `fields` en la ruta.

**P: ¿Cómo hago lazy-load de una librería grande?**  
R: Vite ya lo hace por ruta. Si es dentro de una ruta, usar `React.lazy()` + `<Suspense>`.

**P: ¿Cómo sé si mi PR está bien?**  
R: Seguir checklist en TESTING_GUIA.md. Si pasa todos, está bien.

**P: ¿Puedo usar `any` en TypeScript?**  
R: No conviene. Tipar con `Row` de `src/lib/api.ts` o con un tipo propio.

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
