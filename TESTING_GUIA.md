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

[ ] ¿Buscador entra sin truncarse?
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
    → Logo, buscador, botones alineados horizontalmente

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

### Login y sesión contra la API

Pedido por Jose, 10/12/2026. Requiere la API publicada en ORDS y, la primera vez, `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;` ejecutado (ver [docs/api.md](docs/api.md), sección 7). **Estas pruebas no se corrieron todavía contra el servidor real:** son el plan para hacerlo.

1. **Primer ingreso del admin y cambio obligatorio.** Ingresar con `admin` y la provisoria que imprime `PKG_AUTH.CLAVE_INICIAL` (por `DBMS_OUTPUT`). Esperado: se abre `/cambiar-clave` ("Definí tu contraseña") y no se cargan datos hasta definir una nueva (8 a 100 caracteres, con letras y números). Después, la provisoria vieja responde `401`.
2. **Alta de usuario y provisoria mostrada una sola vez.** En Usuarios, crear un usuario. Esperado: aparece la clave provisoria con el botón Copiar. Al cerrar el diálogo no vuelve a mostrarse: para verla otra vez hay que restablecerla.
3. **Restablecer contraseña.** En Usuarios, la acción "Restablecer contraseña" sobre otro usuario. Esperado: aparece una provisoria nueva; la contraseña anterior ya no sirve y las sesiones de ese usuario se cierran (su próximo pedido responde `401`).
4. **Rol Solo lectura sin botones de escritura.** Ingresar con un usuario de rol "Solo lectura". Esperado: en las pantallas CRUD no aparecen Nuevo, Editar ni Eliminar. En Usuarios no aparecen Nuevo, Editar, Eliminar ni Restablecer contraseña para ningún rol que no sea Administrador. En Configuración, los campos quedan deshabilitados con el aviso "Solo el Administrador puede modificar los datos de la empresa.".
5. **Sesión vencida lleva a /login.** Para probarlo sin esperar 8 horas, editar el token guardado (clave `gesnova:session`, en DevTools → Application) y recargar. Esperado: el siguiente pedido responde `401`, la sesión se cierra y se vuelve a `/login`.
6. **Mantener la sesión iniciada.** Ingresar con la casilla marcada y revisar en DevTools que la sesión esté en `localStorage`; cerrar el navegador y volver: sigue dentro (30 días). Sin la casilla, la sesión está en `sessionStorage` y se pierde al cerrar la pestaña. En ningún caso se guarda la contraseña.
7. **Borrado con 409.** Intentar borrar un cliente con órdenes o equipos asociados. Esperado: la API responde `409`, el front muestra su mensaje y el registro sigue en la lista.

### Registro de empresa

Pedido por Jose, 10/12/2026. Requiere la API con `auth/registro` reejecutada en APEX (ver [docs/api.md](docs/api.md), sección 7). **Estas pruebas no se corrieron todavía, ni en el navegador ni contra ORDS.**

1. **Enlaces entre login y registro.** Sin sesión, en `/login` el enlace "Registrala" lleva a `/registro`, y el enlace de `/registro` lleva a `/login`. Esperado: ambos funcionan sin pedir ingreso.
2. **Redirección si ya hay sesión.** Con sesión iniciada, abrir `/registro`. Esperado: vuelve a `/` y no se muestra el formulario.
3. **Validaciones por campo.** Enviar vacío. Esperado: cada obligatorio muestra su mensaje junto al campo, el foco va al primero y no sale ningún pedido a `auth/registro` (DevTools → Network). Después probar: correo `ana@` (debe pedir un correo válido), usuario con espacios o con `@`, contraseña solo con letras, y "Repetir" distinto de la contraseña.
4. **409 marcado en el campo.** Requiere aprobación de Jose antes de ejecutarla, porque escribe datos reales (la prueba 5 crea la empresa). Repetir con el RUC de la prueba 5. Esperado: `409` con el mensaje "Ya existe una empresa con ese RUC" debajo del campo RUC, con el foco en ese campo. Lo mismo con un usuario o un correo ya usados, en su campo. Un 409 genérico (por ejemplo, dos envíos a la vez) queda como mensaje general, no en un campo.
5. **Registro válido → dashboard como Administrador.** Requiere aprobación de Jose (escribe datos reales). Completar los dos grupos con datos de prueba y tocar **Registrar empresa**. Esperado: aparece "Empresa registrada", se abre `/` y el menú muestra el rol Administrador. Después, en Usuarios, crear un usuario y ver la provisoria (prueba 2).
6. **Mantener la sesión iniciada en el registro.** Marcada: la sesión queda en `localStorage` y sigue al cerrar el navegador (30 días). Sin marcar: queda en `sessionStorage` y se pierde al cerrar la pestaña. En ningún caso se guarda la contraseña.
7. **Responsive y tema.** Revisar `/registro` a 360px, 768px y 1920px, en claro y oscuro. Esperado: los campos y el botón se ven sin scroll horizontal, los mensajes de error no quedan tapados y el botón "Registrar empresa" tiene área táctil suficiente (checklist de la sección 1).
8. **Servidor caído.** En DevTools → Network, marcar Offline y tocar **Registrar empresa**. Esperado: aparece un mensaje general (no en un campo), los datos del formulario se conservan y el botón vuelve a estar habilitado.

---

### Manual de usuario (/manual)

Pedido por Jose, 10/12/2026. La pantalla está en desarrollo: `src/routes/manual.tsx` existe, pero estas pruebas no se corrieron todavía. El texto de referencia es [MANUAL_USUARIO.md](MANUAL_USUARIO.md).

1. **Acceso desde el menú.** Ingresar con cualquier rol y abrir Administración → Manual de usuario. Esperado: se abre `/manual` con el título "Manual de usuario".
2. **Índice con anclas.** En "En esta página", tocar cada enlace. Esperado: la página baja a esa sección y el encabezado queda visible, sin que lo tape la barra superior.
3. **Acordeones con teclado.** Con Tab, llegar a cada encabezado de "Guía por módulo" y de "Preguntas frecuentes". Enter o Espacio lo abre y lo cierra. Esperado: el foco se ve (anillo de 2 px) y `aria-expanded` cambia en DevTools.
4. **360px sin scroll horizontal.** DevTools en 360px. Esperado: los pasos, las tarjetas y los acordeones se ajustan al ancho, sin scroll horizontal. Repetir en 768px y 1920px (checklist de la sección 1).
5. **Roles en tabla y en tarjetas.** Por encima de 768px se ve la tabla de roles, con su caption; por debajo, las tarjetas. Esperado: en ambos casos se leen los permisos de cada rol, con Sí o No.
6. **Claro y oscuro.** Cambiar el tema en ambos. Esperado: texto, enlaces y foco con contraste suficiente (ver [ACCESIBILIDAD.md](ACCESIBILIDAD.md)).
7. **Contenido igual a la guía.** Comparar pasos, roles y preguntas con [MANUAL_USUARIO.md](MANUAL_USUARIO.md). Esperado: coinciden. Si cambia uno, cambiar el otro.

---

## 2. Testing Automatizado (Vitest)

Archivo de ejemplo: `src/test/app-routing.test.tsx`

### Qué testear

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
| **Header** | Tema, notificaciones, usuario | 360, 1920 |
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

Agregar a `.github/workflows/` si existe:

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
- [ ] npm run lint → sin errores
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
