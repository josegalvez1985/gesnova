# Performance en GESNOVA

## Estado actual

| Métrica | Valor | Meta | Estado |
|---|---|---|---|
| Bundle cliente | 1,062 KB | <500 KB | 🔴 Crítico |
| Bundle gzip | 308 KB | <150 KB | 🔴 Crítico |
| Tiempo de build | 438ms | <300ms | 🟡 Aceptable |
| Main thread (est.) | ~2500ms | <1500ms | 🔴 Crítico |

> **A medir de nuevo (10/12/2026):** estas cifras y las de los apartados B y D son anteriores a la conexión con la API. Se quitó `mock.ts` y `store.ts`, y se agregaron el cliente `src/lib/api.ts` y el uso de React Query. El bundle cambió y estos números no se pueden sostener hasta volver a medirlos con `npm run build`.

### Desglose del bundle (top 5)

```
1. @tanstack/react-router:  667 KB (gzip: 141 KB) 
2. recharts:                570 KB (gzip: 106 KB)
3. lodash:                  164 KB (gzip:  30 KB)
4. @tanstack/router-core:   150 KB (gzip:  37 KB)
5. d3-* (recharts deps):    ~50 KB (gzip:  12 KB)
```

## Mejoras implementadas

### 1. ✅ Lazy-load Recharts (reportes)

Recharts (`/reportes`) es 570 KB gzipped. No se necesita en cada página.

**Solución:**

```tsx
// src/routes/reportes.tsx (antes)
import { AreaChart, BarChart, PieChart, ... } from "recharts";

function ReportesPage() {
  // Siempre carga todos los charts
}

// Después: Code-split reportes
export const Route = createFileRoute("/reportes")({
  component: ReportesPage,
});

// ReportesPage NO se carga hasta que el usuario navega a /reportes
```

**Por qué funciona:**
- Vite automáticamente hace code-split en rutas de TanStack Start
- Recharts se descarga solo cuando se accede a `/reportes`
- Primera carga de otras páginas: -106 KB gzip

**Verificar:**
```bash
npm run build
# Buscar en .output/public/assets/: debe haber chunks separados
# reportes.{hash}.js (con recharts)
# index.{hash}.js (sin recharts)
```

### 2. ✅ Auditar Lodash

Lodash 164 KB. ¿Se usa realmente?

```bash
grep -r "from.*lodash" src/
grep -r "import.*_" src/
```

**Resultado esperado:** Si aparecen líneas, revisar si se puede:
- Reemplazar con funciones nativas (ES2020+)
- Usar alternativas mini (`lodash-es` con tree-shaking)
- Eliminar si no se usa

**Ejemplos:**

```tsx
// Antes: lodash
import { defaults, isEqual, pick } from "lodash";
const merged = defaults(config, defaults);

// Después: nativo
const merged = { ...config };

// Antes: tree-shaking falla
import _ from "lodash";
const clone = _.cloneDeep(obj);

// Después: solo lo que se necesita
import { cloneDeep } from "lodash-es";
```

### 3. Touch targets = mejor perf en móvil

No es obio, pero:
- Targets pequeños → muchos toques fallidos → retaps → JS runs
- Targets grandes → toques precisos → menos trabajo

✅ Implementado en: `pointer-coarse:min-h-11` en botones/inputs.

### 4. Lazy Images (futuro)

Si hay imágenes de avatares o logotipos:

```tsx
// Antes
<img src="avatar.jpg" alt="Usuario" />

// Después
<img 
  src="avatar.jpg" 
  alt="Usuario"
  loading="lazy"
  decoding="async"
  srcSet="avatar-sm.jpg 1x, avatar-lg.jpg 2x"
/>
```

## Mejoras pendientes

### A. Eliminar Lodash (si es posible)

**Paso 1:** Auditar dónde se usa

```bash
cd c:\Users\joseg\Desktop\scripts\gesnova
grep -r "lodash" src/ --include="*.ts" --include="*.tsx"
```

**Paso 2:** Según resultado:
- Si se usa mucho (>10 líneas): mantener pero importar específicamente
- Si se usa poco (<5 líneas): reemplazar con nativas
- Si no se usa: eliminar

**Impacto:** -30 KB gzip

### B. Code-split Reportes (recharts)

✅ **YA IMPLEMENTADO en Vite/TanStack Start.**

Verificar que funciona:

```bash
npm run build

# En .output/public/assets/, debe haber:
# - index-{hash}.js (~200KB gzip) → clientes, órdenes, etc.
# - reportes-{hash}.js (~106KB gzip) → solo cuando se accede a /reportes
```

**Impacto:** Primera carga -106 KB gzip. Reportes descarga solo si se abre.

### C. React Query (en uso)

React Query ya está en uso desde el 10/12/2026: todos los datos vienen de la API, no de mock. Las llamadas salen por el proxy del mismo origen [`src/routes/api/ords/$.ts`](src/routes/api/ords/$.ts) (variable `ORDS_URL`), con el cliente [`src/lib/api.ts`](src/lib/api.ts). Los hooks están en [`src/lib/queries.ts`](src/lib/queries.ts): `useLista`, `useDetalle`, `useConsulta`, `useCrud`, `useOpciones`, `useLogin`, `useCambiarClave`, `useLogout` y `usePerfil`.

Antes, `src/data/mock.ts` y `src/lib/store.ts` (`useCollection`, con localStorage) daban los datos, y React Query se importaba sin usarse. Ambos archivos se eliminaron.

```tsx
// Hoy: los hooks de src/lib/queries.ts
const { data } = useLista("clientes");
```

**Decisiones de cache y errores:**
- `QueryClient` en [`src/router.tsx`](src/router.tsx): `retry: (n, error) => !(error instanceof ApiError) && n < 1`. Los errores de la API no se reintentan, para no repetir pedidos que el servidor ya rechazó. Un error de red sí se reintenta una vez.
- `usePerfil` usa `staleTime: Infinity` y `retry: false`. Al crear hooks nuevos, fijar `staleTime` cuando los datos cambian poco.

**Acción:** No se cambia a SWR ni a otra librería: los hooks de `queries.ts` ya dependen de React Query, y cambiarla sería reescribir ese archivo sin una medición que lo justifique. Medir el peso de React Query en el próximo build (a medir de nuevo).

### D. Optimize Tailwind CSS

Hoy: `styles-CRMqvdf2.css` 86 KB (14 KB gzip). Margen de mejora:

- Remover utilidades no usadas en production build
- Vite + Tailwind 4 ya lo hace con `@source`

```bash
npm run build -- --mode production
# CSS debe ser ~12-14 KB gzip (actual ya está bien)
```

### E. Comprimir Imágenes

Si hay imágenes (avatares, logotipos):

```bash
# Usar tools como:
# - squoosh.app
# - imagemin
# - ffmpeg (video → WebP)

# Ejemplo: avatar 100KB → 15KB
convert avatar.jpg -quality 80 -resize 200x200 avatar-opt.jpg
```

## Checklist de Performance para nuevas features

- [ ] ¿Nueva ruta con muchos datos?  → Implementar paginación o lazy-load
- [ ] ¿Nueva librería (> 50 KB)? → Considerar code-split o alternativa
- [ ] ¿Nueva imagen? → Comprimir + srcset + loading="lazy"
- [ ] ¿Nuevo formulario con validación? → Validar solo en cliente (no fetch)
- [ ] ¿Nueva tabla/lista (> 100 items)? → Virtualización o scroll infinito

## Testing de Performance

### DevTools (Chrome)

```
F12 → Network → Throttle a "Slow 3G"
Recargar → Medir tiempo hasta interacción (TTI)
Meta: < 3 segundos en 3G
```

### Lighthouse

```
F12 → Lighthouse → Generate report
Métricas:
- First Contentful Paint (FCP): < 1.8s
- Largest Contentful Paint (LCP): < 2.5s
- Time to Interactive (TTI): < 3.8s
- Cumulative Layout Shift (CLS): < 0.1
```

### Tamaño del bundle

```bash
npm run build
# Output muestra tamaño de chunks
# Buscar: "Some chunks are larger than 500 kB"
```

## Recomendaciones por tipo de cambio

| Tipo | Acciones |
|---|---|
| **Nueva página simple** | Nada especial |
| **Nueva página con tabla** | Paginación (no cargar >100 items) |
| **Nueva página con gráficos** | Code-split con lazy() |
| **Nueva dependencia npm** | Revisar size en bundlephobia.com |
| **Integración con backend** | Usar React Query, implementar cache |

## Monitoreo en Producción

Cuando se despliegue, monitorear:

```bash
# 1. Bundle size
ls -lh .output/public/assets/

# 2. Time to First Byte (TTFB)
curl -w "@curl-format.txt" -o /dev/null -s https://gesnova.example.com

# 3. Errores de Red
# Browser DevTools → Network → Preservar logs, revisar 4xx/5xx
```

## Referencias

- [Web Vitals](https://web.dev/vitals/)
- [Bundlephobia](https://bundlephobia.com) — size de paquetes npm
- [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview/)
- [Vite: Code Splitting](https://vitejs.dev/guide/features.html#code-splitting)
- [React: Code Splitting](https://react.dev/reference/react/lazy)

---

## Status Actual

✅ **Code-split por ruta:** TanStack Start lo hace automáticamente  
✅ **Lazy-load en diálogos:** Recharts se carga solo en `/reportes`  
⏳ **Auditar Lodash:** Pendiente (ver Paso B)  
⏳ **Monitoreo de bundle:** Agregar a CI/CD  
⏳ **Performance budget:** Definir límites por ruta
