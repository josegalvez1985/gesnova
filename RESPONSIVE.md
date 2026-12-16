# Responsive Design en GESNOVA

## Principios

GESNOVA es un panel para técnicos en terreno (mobile-first) y en oficina (desktop). Las mejoras responsive aseguran usabilidad en 360px hasta 1920px.

### Breakpoints de Tailwind

```
sm: 640px   → tablets pequeñas
md: 768px   → tablets grandes, inicio de desktop
lg: 1024px  → desktop, sidebar fijo
xl: 1280px  → desktop grande
2xl: 1536px → ultra ancho
```

## Reglas implementadas

### 1. Touch Targets (44px mínimo en táctil)

Todos los botones, inputs y elementos interactivos usan `pointer-coarse:` para crecer en móvil/tablet:

```tsx
// Botones
pointer-coarse:min-h-11 pointer-coarse:w-11  // icon: 44×44px
pointer-coarse:h-11                           // default: 44px altura
pointer-coarse:h-10                           // size="sm": 40px

// Inputs y selects
pointer-coarse:min-h-11 pointer-coarse:text-base

// Pantallas táctiles: 44px. Escritorio: 36-40px densidad actual
```

**Dónde cambiar:**
- `src/components/ui/button.tsx` — variantes `size`
- `src/components/ui/input.tsx` — className base
- `src/components/app/CrudPage.tsx` — selectores

### 2. Tablas en móvil → Tarjetas

Bajo `md` (768px), las tablas se convierten automáticamente en tarjetas de colecciones:

```tsx
{/* Tabla en md+ */}
<div className="hidden md:block overflow-x-auto">
  <table>...</table>
</div>

{/* Tarjetas bajo md */}
<div className="md:hidden space-y-2 p-3">
  {items.map(item => (
    <div className="flex items-start gap-3 rounded-lg border p-3">
      {/* Contenido */}
    </div>
  ))}
</div>
```

**Ventajas:**
- ✅ Sin scroll horizontal necesario
- ✅ Acciones (editar, eliminar) siempre visibles
- ✅ Densidad adaptada al espacio disponible

**Dónde cambiar:**
- `src/components/app/CrudPage.tsx` — componente `CrudPage` (tabla en `md:`, tarjetas bajo `md`)

### 3. Diálogos móvil-aware

Formularios con estructura fija: cabecera, cuerpo scrollable, pie (Guardar siempre visible):

```tsx
<DialogContent className="flex max-h-[90dvh] flex-col gap-0">
  <DialogHeader className="border-b px-6 py-4">...</DialogHeader>
  <div className="flex-1 overflow-y-auto">
    {/* Campos del formulario */}
  </div>
  <DialogFooter className="border-t px-6 py-4">
    <Button>Guardar</Button>
  </DialogFooter>
</DialogContent>
```

**Por qué `90dvh`:**
- `vh` incluye barra del navegador (problema en iOS/Android)
- `dvh` (dynamic viewport height) descuenta barra y teclado virtual
- Resultado: diálogo siempre cabe sin scroll en pantalla

**Dónde cambiar:**
- `src/components/app/CrudPage.tsx` — `EntityForm` (diálogo de alta y edición); `InstalarApp.tsx` (diálogo de iOS)

### 4. Padding escalado

Header y contenido alinhados:

```css
/* Header */
px-4 md:px-6 lg:px-8

/* Contenido principal */
p-4 md:p-6 lg:p-8
```

Garantiza que el logo, el buscador y el título de la página quedan alineados verticalmente.

### 5. Filtros y búsqueda responsive

Filtros en fila, con wrap automático:

```tsx
<div className="flex flex-wrap gap-1">
  {["Todos", ...opciones].map(o => (
    <button
      className="rounded-md px-2.5 py-1.5 text-xs font-medium 
                 pointer-coarse:py-2.5 pointer-coarse:px-3 pointer-coarse:text-sm"
    >
      {o}
    </button>
  ))}
</div>
```

**En móvil:** botones se apilan si no caben; sin scroll horizontal.

### 6. Pantallas de acceso (login y registro)

- Layout dividido (`src/components/app/AuthLayout.tsx`): el panel de marca se oculta por debajo
  de `lg`; en móvil solo queda el formulario, centrado, con `px-4`.
- Los campos usan `h-10` y `pointer-coarse:min-h-11`; los selects nativos usan
  `pointer-coarse:text-base` para que iOS no haga zoom al enfocarlos.
- Registro: el formulario ocupa `max-w-lg` y los campos van en `sm:grid-cols-2`; nombre de
  empresa y contraseña ocupan las dos columnas (`sm:col-span-2`).
- El botón **Instalar app** de login ocupa el ancho completo (`w-full`).

### 7. Estados de carga, error y vacío en listas

- `CrudPage` muestra skeleton mientras carga, un bloque con **Reintentar** si la API falla, y un
  mensaje que dice qué hacer cuando no hay registros. En móvil, el estado vacío también se muestra
  como bloque centrado (no como fila de tabla).
- Dashboard y Reportes conservan los datos anteriores mientras cargan el nuevo período
  (`keepPreviousData`) y los atenúan con `opacity-60`. El Calendario conserva el mes anterior
  mientras carga el nuevo (`keepPreviousData`, sin atenuado).

## Checklist para nuevas pantallas

- [ ] ¿Hay una tabla? → Implementar vista de tarjetas bajo `md:`
- [ ] ¿Hay botones/inputs? → Usar `pointer-coarse:` para crecer en táctil
- [ ] ¿Hay un formulario? → Estructura fija cabecera/cuerpo/pie en diálogos
- [ ] ¿El padding es consistente? → `px-4 md:px-6 lg:px-8` en headers y contenido
- [ ] ¿Se prueba en 360px? → DevTools mobile emulation o iPhone real
- [ ] ¿Se prueba en 2560px? → Escritorio ultra-ancho, sin monstruos de ancho

## Testing

### DevTools (Chrome)

```
F12 → Device Toolbar (Ctrl+Shift+M) 
→ Dimensiones: 360px (iPhone SE), 768px (iPad), 1920px (Desktop)
→ Verificar: scroll horizontal, touch targets, layout shift
```

### Reales

- **iPhone 12 mini:** 360px ancho
- **iPad:** 768px ancho
- **Laptop:** 1920px ancho

## Problemas conocidos y soluciones

| Problema | Causa | Solución |
|---|---|---|
| Tabla ilegible en 480px | Muchas columnas | Ir a tarjetas, mostrar solo 3-4 datos |
| Botón "Guardar" oculto en iOS | `max-h-[90vh]` + teclado virtual | Cambiar a `max-h-[90dvh]` |
| Zoom al tocar input en iOS | Font < 16px | Usar `pointer-coarse:text-base` |
| Input pequeño en móvil | No usa `pointer-coarse:` | Revisar className del input |
| Touch targets < 44px | Falta `pointer-coarse:` | Agregar `pointer-coarse:min-h-11` |

## Performance relacionado

Responsive no es solo CSS. También impacta carga:

- **Imágenes:** Usar srcset para densidad de píxeles
- **Lazy-loading:** Tarjetas en móvil son más livianas que tablas grandes
- **Scroll infinito:** En lugar de paginación, considerar para móvil (menos clics)
- **CSS dinámico:** No duplicar toda la tabla en HTML. Vue/React renderiza condicional.

## Referencias

- [Tailwind Responsive](https://tailwindcss.com/docs/responsive-design)
- [MDN: Responsive Images](https://developer.mozilla.org/en-US/docs/Learn/HTML/Multimedia_and_embedding/Responsive_images)
- [CSS viewport units](https://caniuse.com/viewport-relative-length-units)
- [WCAG: Touch Target Size](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html)
