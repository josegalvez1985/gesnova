# Accesibilidad en GESNOVA

## Principios WCAG 2.1 AA implementados

GESNOVA debe ser usable por:
- Navegación **keyboard-only** (sin mouse)
- Lectores de pantalla (NVDA, JAWS, VoiceOver)
- Usuarios con visión baja (contraste, zoom)
- Usuarios con motor fino limitado (grandes touch targets)

## 1. Foco Visible

### Regla: Anillo de 2px, offset 2px, contraste ≥3:1

```tsx
// Antes (problema)
focus-visible:ring-1 focus-visible:ring-ring/30  // 1px, 30% opacidad → invisible

// Después (correcto)
focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
```

**Dónde cambiar:**
- `src/components/ui/button.tsx`
- `src/components/ui/input.tsx`
- `src/components/app/CrudPage.tsx` (selectores, filtros, buscador)
- `src/components/app/AppShell.tsx` (todos los botones del header)

**Testing:**
```
Tablar por toda la página. Debe verse un anillo de al menos 2px 
con contraste evidente, en tema claro y oscuro.
```

### Color del anillo

Usar `--ring` del tema (oklch(0.56 0.22 262) = azul oscuro). Tiene ≥4.5:1 contraste contra fondo blanco y sobre gris claro.

## 2. Labels y aria-labels

### Regla: Todo control interactivo tiene nombre accesible

```tsx
// Botón con ícono → aria-label
<button aria-label="Cambiar a modo oscuro">
  <Moon className="size-5" />
</button>

// Campo de búsqueda → <label> o aria-label
<input aria-label="Buscar registros" placeholder="Buscar…" />

// Disparador de menú contextual → nombre con contexto
<button aria-label={`Acciones de ${cliente.nombre}`}>
  <MoreHorizontal />
</button>

// Botones de paginación → nombres distintos
<button aria-label="Página anterior"><ChevronLeft /></button>
<button aria-label="Página siguiente"><ChevronRight /></button>
```

**Dónde cambiar:**
- `src/components/app/CrudPage.tsx` — menú de acciones de cada fila (`DropdownMenuTrigger`)
- `src/components/app/AppShell.tsx` — botones del header (tema, usuario, menú)

**Testing:**
```
Usar DevTools → Accesibilidad → Árbol de accesibilidad
o inspector del lector de pantalla. Cada botón debe tener nombre único.
```

### aria-label vs <label>

| Elemento | Usar |
|---|---|
| `<input>` en un formulario | `<label htmlFor="id">` |
| Botón solo con ícono | `aria-label` |
| Icono decorativo | `aria-hidden="true"` |
| Valor de <select> | `aria-label` |

## 3. Estados y Cambios

### aria-pressed (filtros)

```tsx
<button aria-pressed={isActive}>Filtro</button>
```

Anuncia "activado" o "desactivado" al lector.

**Dónde:** `src/components/app/CrudPage.tsx` (botones de filtro).

### aria-invalid y aria-describedby (formularios)

```tsx
<input
  id="email"
  aria-invalid={!!errors.email}
  aria-describedby={errors.email ? "email-error" : undefined}
/>
{errors.email && <p id="email-error" className="text-xs text-destructive">{errors.email}</p>}
```

Vincula el error al campo. El lector anuncia "inválido" y lee el mensaje.

**Dónde:** `src/components/app/CrudPage.tsx` (`EntityForm`). En las rutas con formularios propios
(`login.tsx`, `registro.tsx`, `configuracion.tsx`) se usa el mismo patrón.

### aria-live (cambios en la página)

```tsx
<span aria-live="polite">{rows.length} registros</span>
```

Cuando el usuario filtra, el lector anuncia el nuevo conteo sin tabular.

**Dónde:** `src/components/app/CrudPage.tsx` (contador de registros, `aria-live="polite"`).

## 4. Contrastes

### Requisitos WCAG 2.1 AA

| Elemento | Mínimo |
|---|---|
| Texto normal | 4.5:1 |
| Texto grande (≥18px o ≥14px bold) | 3:1 |
| UI components (bordes, íconos) | 3:1 |

### Colores en GESNOVA (oklch)

**Light theme:**
- `--destructive` (rojo): `oklch(.6 .22 25)` → 4:1 sobre blanco ⚠️ MARGINALMENTE BAJO
  - **Solución:** aumentar tamaño de texto en errores a `text-sm` mínimo, o aumentar contraste
- `--primary` (azul): `oklch(.56 .22 262)` → 4.6:1 ✅
- `--muted-foreground`: `oklch(.52 .025 262)` → 7.5:1 ✅

**Dark theme:**
- `--destructive` (rojo claro): `oklch(.66 .2 25)` → 4.8:1 ✅
- `--primary` (azul): `oklch(.64 .2 262)` → 5.2:1 ✅
- `--muted-foreground`: `oklch(.68 .025 262)` → 6.8:1 ✅

**Verificar:**
```
1. Instalar: WebAIM Contrast Checker (Chrome extension)
2. Revisar: Erroresmessages, links, badges
3. Si < 4.5:1: aumentar luminancia (L) del texto o bajar del fondo
```

## 5. Tablas y Listas

### Tabla con caption y headers claros

```tsx
<table>
  <caption className="sr-only">Lista de clientes</caption>
  <thead>
    <tr>
      <th>Nombre</th>
      <th>Email</th>
      <th className="text-center">Acciones</th>
    </tr>
  </thead>
</table>
```

**Dónde:** `src/components/app/CrudPage.tsx` (tabla en `md:` con `<caption>`). El dashboard
(`src/routes/index.tsx`, tabla de "Últimas órdenes") también tiene caption.

### Tarjetas con estructura clara

Bajo `md:`, las tarjetas de CrudPage muestran:
1. Título (con contexto)
2. 2-3 datos clave
3. Botón de acciones

El lector anuncia el contenido en orden lógico.

## 6. Navegación por Teclado

### Tab order natural

HTML estándar → tab order automático. No cambiar con `tabindex` a menos que sea necesario.

**Malo:**
```tsx
<div tabindex="0">...</div>  // Div no es interactivo, crea confusión
```

**Bueno:**
```tsx
<button>...</button>  // Orden natural de Tab
<a href="...">...</a>
<input />
```

### Traps de teclado (diálogos)

Los diálogos de Radix ya manejan esto:
- Tab dentro del diálogo → queda atrapado
- Esc → cierra el diálogo
- Foco inicial → primer campo o botón "primario"

**Verificar:** Abrir un diálogo, tabular varias veces, confirmar que el foco no sale.

## 7. Iconos y Elementos Decorativos

### Íconos importantes → aria-label

```tsx
<Search className="size-4" aria-label="Buscar" />  // Si es el ícono de un botón
```

### Íconos decorativos → aria-hidden

```tsx
<Inbox className="mx-auto mb-2 size-8 opacity-40" aria-hidden="true" />
```

### Spans/divs vacíos

```tsx
<span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive" aria-hidden="true" />
// Ejemplo genérico de punto de aviso. No tiene texto, se oculta del lector.
// (El header actual no tiene notificaciones.)
```

## 7.1 Formularios de acceso (login y registro)

Implementados en `src/routes/login.tsx` y `src/routes/registro.tsx`:

- Cada campo tiene `<Label htmlFor>` visible. El login usa `autoComplete="username"` y
  `current-password`; el registro usa `new-password`.
- Errores de validación: `aria-invalid` + `aria-describedby` apuntando al texto del error. Al
  enviar con errores, el foco va al primer campo marcado.
- Errores del servidor (credenciales, bloqueo, etc.): se muestran en un bloque con
  `role="alert"`. En el registro, si el mensaje corresponde a un campo (RUC, usuario, correo,
  contraseña), se marca ese campo con su error en lugar del bloque general.
- Contraseña: el botón de mostrar/ocultar tiene `aria-label` que cambia ("Mostrar contraseña" /
  "Ocultar contraseña") y `aria-pressed`. La ayuda del registro ("Entre 8 y 100 caracteres…") está
  vinculada con `aria-describedby`.
- Registro: los grupos están en `<fieldset>` con `<legend>` ("Datos de la empresa", "Tu usuario
  administrador"). Los campos obligatorios llevan `aria-required`, y el asterisco es `aria-hidden`.
- "Mantener la sesión iniciada" es un `Checkbox` con `Label htmlFor`.

## 7.2 Diálogo de instalación en iOS

`src/components/app/InstalarApp.tsx`: en Safari de iPhone/iPad, el botón **Instalar app** abre un
`Dialog` de Radix con título y descripción. Radix atrapa el foco y cierra con `Esc`. El ícono de
compartir es decorativo (`aria-hidden`); el texto dice el paso completo.
Probalo con VoiceOver en iOS.

## 8. Checklist para Pull Requests

- [ ] Tabular por la página: ¿hay foco visible en todo?
- [ ] Lector de pantalla (NVDA/VoiceOver): ¿se entiende cada sección?
- [ ] DevTools Accesibilidad: ¿hay contrasts warnings?
- [ ] Zoom a 200%: ¿se ve bien el layout?
- [ ] Móvil: ¿los touch targets son ≥44px?
- [ ] Nuevos inputs: ¿tienen aria-invalid y aria-describedby si hay error?
- [ ] Nuevos botones: ¿tienen aria-label si son solo ícono?
- [ ] Nuevas tablas: ¿tienen caption y headers?

## 9. Herramientas de Testing

| Herramienta | Uso |
|---|---|
| **DevTools Accesibilidad** (Chrome F12) | Árbol de accesibilidad, contrast check |
| **WAVE** (WebAIM) | Problemas comunes, errores |
| **Lighthouse** (Chrome F12) | Auditoría completa, puntaje |
| **NVDA** (Windows) | Lector de pantalla open-source |
| **VoiceOver** (Mac/iOS) | Lector nativo de Apple |
| **Zoom** (Ctrl++/Cmd++) | Zoom a 200%, confirmación de layout |

## 10. Referencias

- [WCAG 2.1 Guía](https://www.w3.org/WAI/WCAG21/quickref/)
- [MDN: ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA)
- [WebAIM: Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Radix UI: Accesibilidad](https://www.radix-ui.com/docs/primitives/overview/accessibility)
- [Tailwind: sr-only](https://tailwindcss.com/docs/screen-readers)

---

## Mejoras pendientes

- [ ] Auditar contraste de `--destructive` en modo claro (4:1 → 4.5:1)
- [ ] Suprimir focus visible en modo no-focus-visible (`:not(:focus-visible)`)
- [ ] Agregar `skip-to-main` link (accesibilidad avanzada)
- [ ] Testing con NVDA en rutas principales
