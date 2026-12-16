# Guía de Testing: Responsive, Accesibilidad y Performance

## Overview

Después de implementar las mejoras responsive, accesibilidad y performance, se necesita un plan de pruebas reproducible para futuros cambios.

## 1. Testing Manual (el más importante)

### Responsive: Checklist por breakpoint

Usar DevTools → Device Toolbar (Ctrl+Shift+M)

#### 360px (iPhone SE / Móvil pequeño)

```
Página: Clientes (o cualquier CrudPage)

[ ] ¿Tabla convierte a tarjetas? 
    → No debe haber scroll horizontal
    → Botón "Acciones" visible en cada tarjeta

[ ] ¿Header entra sin truncarse? (menú, tema, usuario)
    → No debe haber scroll horizontal en header

[ ] ¿Botones tienen touch target ≥44px?
    → Click en Editar, Eliminar, etc. → debe ser fácil

[ ] ¿Formulario en diálogo cabe?
    → Abrir "Nuevo" → Botón "Guardar" visible
    → Con teclado virtual abierto → "Guardar" aún visible
    → Cambiar a portrait/landscape → sin movimiento

[ ] ¿Filtros wrappean?
    → "Todos", "Activo", "Inactivo" se apilan si no caben

[ ] ¿Sin errores de consola?
    → F12 → Console → no debe haber rojo
```

#### 768px (iPad / Tablet)

```
[ ] ¿Tabla sigue siendo tarjetas o vuelve a tabla?
    → Si es tabla: ¿sin scroll horizontal?

[ ] ¿Header está bien alineado?
    → Menú, tema y usuario alineados horizontalmente

[ ] ¿Sidebar visible?
    → lg:flex en Tailwind → sidebar debe aparecer en 1024px
    → En 768px: solo hamburger
```

#### 1024px+ (Desktop)

```
[ ] ¿Tabla en su forma completa?
    → Columnas legibles
    → Sin truncamiento

[ ] ¿Sidebar fijo a la izquierda?

[ ] ¿Max-width [1400px] respetado?
    → En 1920px ancho: contenido no debe ocupar más de 1400px

[ ] ¿Padding consistente?
    → logo, título de página, contenido alineados a izquierda
```

---

### Accesibilidad: Checklist de Navegación

#### Tab Order (teclado)

```
Página abierta → Presionar TAB varias veces

[ ] ¿Hay foco visible en CADA elemento interactivo?
    → Anillo de al menos 2px, claramente visible

[ ] ¿El orden es lógico?
    → Arriba-abajo, izquierda-derecha, dentro de diálogos

[ ] ¿No hay traps?
    → Si abro un diálogo y tabulo 50 veces, no quedo fuera

[ ] ¿Esc cierra diálogos?

[ ] ¿Enter en un campo de búsqueda hace algo?
    (Hoy: no hace nada, pero no debe errarse)
```

#### Lector de Pantalla (NVDA en Windows)

Descargar NVDA gratis: https://www.nvaccess.org/

```
1. Instalar y abrir NVDA
2. Abrir GESNOVA en Firefox (mejor soporte)
3. NVDA + Home → leer desde el inicio
4. NVDA + Down → siguiente elemento

[ ] ¿Se anuncia el título de la página?

[ ] ¿Se anuncia cada sección (Clientes, Órdenes)?

[ ] ¿Los botones se anuncian con nombre?
    → "Cambiar a modo oscuro" (no solo "botón")

[ ] ¿La tabla tiene caption?
    → "Lista de clientes"

[ ] ¿Los errores se anuncian?
    → Completar mal un campo → "Email inválido"

[ ] ¿Se anuncia el filtro activo?
    → "Filtro Activo, activado"
```

#### DevTools Accesibilidad

```
F12 → Accessibility tab

[ ] ¿Árbol de accesibilidad tiene estructura?
    → <main>, <form>, <table> con nombres

[ ] ¿Hay "⚠️ Accessibility Issues"?
    → Si sí: revisar y corregir

[ ] ¿Contraste en Lighthouse ≥ AA?
    → F12 → Lighthouse → genera reporte
    → "Accessibility" score ≥ 90
```

---

### Performance: Medición

#### DevTools Network (Slow 3G)

```
F12 → Network tab → Throttling: "Slow 3G"

Recargar la página

[ ] Time to First Byte (TTFB): < 1s
[ ] First Contentful Paint (FCP): < 3s
[ ] Largest Contentful Paint (LCP): < 3s
[ ] Total Page Load: < 5s
[ ] No "red" (errores en red)
```

#### Bundle Size

```bash
npm run build

Buscar en output:
- "Some chunks are larger than 500 kB" → revisar qué es
- Comparar tamaños de /reportes vs /clientes
  → /reportes debe ser más pesado (recharts)
```

#### Lighthouse

```
F12 → Lighthouse → Analyze page load

Métricas a revisar:
- Performance: > 50 (70+ es bueno)
- Accessibility: > 90
- Best Practices: > 80
- SEO: > 90

Oportunidades típicas:
- "Remove unused CSS/JS"
- "Defer offscreen images"
- "Minify JS/CSS"
```

---

### Flujos principales contra la API (prueba manual, 16/12/2026)

Con `npm run dev` y el backend corriendo en `http://localhost:3000/api` (o contra Render):

- [ ] **Registro:** crear una empresa nueva. Probar un RUC, usuario y correo ya usados (deben
      marcar el campo). Al terminar, vuelve al ingreso con el correo cargado.
- [ ] **Login:** con usuario y con correo. Contraseña mal 5 veces: aparece el bloqueo de 15 minutos.
- [ ] **Sesión:** "Mantener la sesión" guarda la sesión en `localStorage`; sin marcarlo, en
      `sessionStorage`. Cerrar sesión vuelve al ingreso.
- [ ] **Sesión vencida o cerrada en el servidor:** la siguiente llamada vuelve al ingreso con el
      motivo del servidor.
- [ ] **CRUD (clientes, órdenes, inventario):** alta, edición (en el `PATCH` solo viajan los campos
      cambiados; sin cambios aparece "No hay cambios para guardar"), baja con confirmación.
- [ ] **Baja con datos asociados:** un cliente con equipos u órdenes no se borra y muestra el
      mensaje del servidor.
- [ ] **Orden de trabajo:** el número se genera solo; cambiar el estado desde el detalle; "Avanzar"
      no aparece en Cancelada.
- [ ] **Configuración:** guardar cambios; el monto se muestra en la moneda nueva.
- [ ] **Errores de red:** apagar la API (o usar DevTools → Offline): las pantallas muestran el error
      y **Reintentar**.

### Códigos y números automáticos (prueba manual)

Requiere la tabla `gesnova.contadores` en Neon (sin ella, las altas dan 500).

- [ ] Alta de producto y de equipo: el formulario no pide "Código"; el aviso dice "(código N)" y la
      lista lo muestra. El body del `POST` no trae `codigo` (DevTools → Network).
- [ ] Alta de orden: aparece `<prefijo>-<n>` y `n` sube de a uno.
- [ ] Editar producto y equipo: el `PATCH` no envía `codigo` y responde 200.
- [ ] Borrar el último registro: el alta siguiente no reutiliza su código.
- [ ] Otra empresa tiene su propia numeración.
- [ ] La búsqueda por código en Inventario y Equipos funciona, y el selector de equipos en
      Mantenimiento muestra "nombre · código".

### Usuarios y cambio de contraseña (prueba manual)

Requiere el backend con `/usuarios` y `PATCH /auth/clave` desplegado (o local).

- [ ] **Crear técnico:** como Administrador, en Usuarios, **Nuevo usuario** con contraseña
      `Gesnova2026` y rol Técnico. Aparece en la lista como Activo, con último acceso "Nunca".
- [ ] **Entrar como él** (otro navegador o ventana privada). En el menú no aparece "Usuarios y
      permisos"; entrando por `/usuarios` se ve "No tenés permiso para ver esta pantalla".
- [ ] **Cambiar la clave:** Configuración → Cambiar mi contraseña. Aparece "Contraseña
      actualizada", el formulario se limpia y la sesión sigue abierta.
- [ ] **Sesión en otro navegador:** con ese mismo usuario abierto en un segundo navegador, la
      siguiente acción allí vuelve al ingreso (el cambio de clave cierra las demás sesiones).
- [ ] **Clave actual incorrecta:** error en el campo, sin cerrar la sesión. 5 intentos: mensaje de
      bloqueo de 15 minutos en el formulario (la sesión sigue).
- [ ] **Misma clave:** "La nueva clave debe ser distinta de la actual". Clave sin números o de menos
      de 8: error de validación. Confirmación distinta: error local, no se llama a la API.
- [ ] **Restablecer:** como Administrador, **Restablecer contraseña** del técnico: toast
      "Contraseña restablecida. Comunicásela al usuario."; sus sesiones caen y entra con la nueva.
- [ ] **Suspender / Reactivar:** Suspender pide confirmación; el técnico no puede ingresar
      ("Tu cuenta está suspendida") y su sesión abierta cae. Reactivar le devuelve el acceso.
- [ ] **Administrador sobre sí mismo:** el rol está deshabilitado en su edición y no aparece
      "Suspender" en su fila; sí puede restablecer su propia clave. Si cambia su nombre, el header
      se actualiza.
- [ ] **Solo lectura:** crear un usuario con ese rol. No ve Usuarios; en las demás pantallas no
      aparecen "Nuevo", "Editar" ni "Eliminar"; en Configuración los datos de la empresa están en
      lectura sin **Guardar**; pero **Cambiar mi contraseña** funciona.
- [ ] **Duplicado:** crear otro usuario con el mismo usuario o correo: "El usuario o el email ya
      está en uso" (409) y el formulario sigue abierto.
- [ ] 360 / 768 / 1920 px, claro y oscuro, teclado (Tab, Esc en los diálogos) en la lista y en los
      diálogos de Restablecer y Suspender.

### Soporte por correo (prueba manual)

- [ ] En el login, **Reportar un problema o sugerencia** abre el correo con asunto
      `[Gesnova] Mensaje` y cuerpo con "Usuario: (sin iniciar sesión)".
- [ ] En Configuración → Soporte, elegir Error / Mejora / Mensaje y **Reportar por correo**: el
      asunto es `[Gesnova] <tipo>` y el cuerpo trae pantalla, usuario, empresa y navegador. La
      dirección se puede seleccionar como texto.

### Instalación y PWA (prueba manual)

- [ ] El service worker solo corre en producción: probar con build (`npm run build` o
      `npm run build:pages`) y no con `npm run dev`.
- [ ] Chrome/Edge (escritorio y Android): **Instalar app** aparece cuando el navegador lo ofrece y
      abre la app en su propia ventana.
- [ ] Safari (iPhone/iPad): **Instalar app** abre el diálogo con los pasos "Compartir" →
      "Agregar a pantalla de inicio".
- [ ] Sin conexión y sin copia guardada de la página: muestra "Sin conexión". Si la app ya se abrió
      antes, carga la copia guardada y las pantallas muestran el error de conexión. En ningún caso
      se guardan datos de la API.

---

## 2. Testing Automatizado (Vitest)

Archivo de ejemplo: `src/test/app-routing.test.tsx`

### Tests que existen hoy

Se corren con `npm test` (una corrida) o `npm run test:watch`. Conteo hecho leyendo el código
(4 archivos, 15 casos), sin correr: la última corrida no está verificada.

| Archivo | Qué cubre | Casos |
| --- | --- | --- |
| `src/lib/api.test.ts` | `api()`: 403 no cierra sesión; 401 en ruta privada la cierra con el mensaje; 401 en logout la limpia sin mensaje; 401 en login no toca la sesión; 404 y 500 muestran el mensaje del cuerpo; cuerpo vacío usa el mensaje genérico | 7 |
| `src/lib/crud-body.test.ts` | `armarCuerpo`: al crear omite opcionales vacíos y convierte tipos; al editar envía solo lo cambiado y manda `null` si se vacía un nullable; sin cambios, cuerpo vacío | 3 |
| `src/components/app/CrudPage.test.tsx` | `CrudPage` con API mockeada: lista lo que devuelve la API; error con Reintentar; alta con POST solo con los campos del formulario; el mensaje del backend se muestra y el formulario queda abierto | 4 |
| `src/test/app-routing.test.tsx` | La ruta `/` existe (no cae en 404) | 1 |

Los tests que tocan la API mockean `fetch` con `vi.stubGlobal` y limpian `localStorage` y
`sessionStorage` en cada caso. No hay tests de login, registro ni del service worker.

### Qué testear (ejemplo ilustrativo)

El ejemplo de abajo usa `jest`; el repo usa Vitest (`vi.stubGlobal`, `vi.fn`). Sirve como idea de
qué probar, no como código para copiar.

```typescript
describe("CrudPage Responsive", () => {
  it("should render cards on mobile", () => {
    // Mock window.matchMedia para simular 360px
    window.matchMedia = jest.fn().mockImplementation(query => ({
      matches: query === "(max-width: 768px)",
      media: query,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }));

    const { container } = render(<CrudPage {...props} />);
    
    // Verificar que la tabla está hidden
    expect(container.querySelector(".hidden.md\\:block")).toBeInTheDocument();
    
    // Verificar que las tarjetas están visibles
    expect(container.querySelector(".md\\:hidden")).toBeVisible();
  });
});
```

**Limitaciones:** Vitest testea componentes, no layout responsivo real. Siempre validar en DevTools.

---

## 3. Plan de Pruebas por Rol

### QA Engineer (antes de PR)

**Tiempo:** 15-30 min

```
1. Responsive check (3 breakpoints)
2. Accesibilidad: Tab order + NVDA en main flows
3. Performance: DevTools Network (3G)
4. No errores en consola
5. Build pasa sin warnings
```

Crear issue si falla alguno.

### Code Reviewer (después de PR)

```
1. Leer cambios en CrudPage.tsx, AppShell.tsx, ui/button.tsx, ui/input.tsx
2. Revisar que pointer-coarse: está en todos los targets interactivos
3. Revisar que aria-labels tiene contexto ("Acciones de {nombre}")
4. Revisar estructura de diálogo (cabecera/cuerpo/pie fijo)
5. Comprobar que build pasa
```

### Developer (antes de hacer PR)

```
1. npm run build → sin warnings
2. Probar en DevTools 360px y 1920px
3. Tabular por la página → foco visible everywhere
4. Abrir un diálogo → botón "Guardar" siempre visible
5. Leer RESPONSIVE.md, ACCESIBILIDAD.md → checklist
```

---

## 4. Regresión: Qué NO romper

Después de cada cambio, verificar que:

| Área | Qué probar | Breakpoints |
|---|---|---|
| **Tablas (CrudPage)** | Editar, eliminar, paginar | 360, 768, 1920 |
| **Formularios** | Validación, campos requeridos | 360 (con teclado virtual), 1920 |
| **Header** | Tema, usuario (Instalar app, cerrar sesión) | 360, 1920 |
| **Sidebar** | Colapsar, navegar | 768, 1024, 1920 |
| **Móvil** | No scroll horizontal, touch targets | 360, 480, 640 |

---

## 5. Herramientas Recomendadas

| Herramienta | Instalar | Uso |
|---|---|---|
| **NVDA** | https://www.nvaccess.org/ | Lector de pantalla Windows |
| **VoiceOver** | ⌘ Cmd + F5 | Lector nativo Mac |
| **WebAIM** | Chrome extension | Contrast checker |
| **Lighthouse** | Chrome built-in | Performance audit |
| **Device Toolbar** | Chrome F12 | Emulación de responsive |

---

## 6. Integración Continua (CI)

Hoy existe solo `.github/workflows/deploy-pages.yml`: en cada push a `main` corre `npm ci`,
`npm run build:pages` y publica en GitHub Pages. **No corre lint, type-check ni tests.** Para
agregarlos, sumar un job antes del deploy (propuesta, no implementada; requiere resolver antes el
estado de Prettier y CRLF, ver `CLAUDE.md`):

```yaml
- name: Build Check
  run: npm run build

- name: Lint Check
  run: npm run lint

- name: Type Check
  run: npx tsc --noEmit

# En el futuro:
# - name: Lighthouse CI
#   uses: GoogleChrome/lighthouse-ci-action
```

---

## 7. Checklist Final antes de PR

- [ ] npm run build → sin errores ni warnings
- [ ] npm run build:pages → sin errores (es el build que se publica en GitHub Pages)
- [ ] npm test → sin fallos
- [ ] npm run lint → sin errores (en Windows, con `--rule "prettier/prettier: off"`; ver CLAUDE.md)
- [ ] Probado en 360px (tabla/tarjetas, diálogos, touch targets)
- [ ] Probado en 1920px (tabla, padding, max-width)
- [ ] Tab order lógico → foco visible en todo
- [ ] Lector de pantalla: nombres de botones, tablas con caption
- [ ] DevTools Accesibilidad: Lighthouse Accessibility > 90
- [ ] Network 3G: LCP < 3s
- [ ] No hay regresión en rutas existentes (clientes, órdenes, etc.)
- [ ] RESPONSIVE.md, ACCESIBILIDAD.md, PERFORMANCE.md leídas y aplicadas
- [ ] Nuevas dependencias: revisar size en bundlephobia.com

---

## 8. Criterios de Aceptación por Feature

### Ejemplo: "Mejorar responsive de CrudPage"

```
✅ HECHO cuando:

1. Tabla → tarjetas bajo md (768px)
   - Sin scroll horizontal en 360px
   - Acciones (editar, eliminar) siempre visibles
   - Título y 2-3 datos principales mostrados
   - Touch targets ≥ 44px

2. Diálogo con formulario
   - max-h-[90dvh] (descuenta barra y teclado)
   - Cabecera, cuerpo scrollable, pie fijo
   - Botón "Guardar" siempre visible
   - En 360px: sin necesidad de scroll para guardar

3. Accesibilidad
   - Foco visible en todo (anillo 2px)
   - aria-labels con contexto en botones
   - aria-invalid y aria-describedby en errores
   - Lector de pantalla: nombres claros

4. No hay regresión
   - Clientes, Órdenes, otras rutas funcionan igual
   - Touch targets en header/sidebar ≥ 44px
   - Responsive en 360, 768, 1920px
```

---

## Resumen

| Tipo | Frecuencia | Tiempo | Rol |
|---|---|---|---|
| Manual (360px + Tab + Consola) | Cada PR | 10 min | Dev |
| Accesibilidad (NVDA) | Cada feature importante | 15 min | QA |
| Performance (DevTools 3G) | Cada PR | 5 min | Dev |
| Lighthouse | 1x por sprint | 10 min | Dev/QA |
| Regresión (rutas clave) | Cada PR | 10 min | QA |

**Total:** ~40 minutos para validar una PR bien hecha.

Usar este documento para:
1. ✅ Entrenar nuevos developers
2. ✅ Crear checklist en cada PR
3. ✅ Automatizar lo posible (lint, build, type-check)
4. ✅ Escalar a más pantallas sin perder quality
