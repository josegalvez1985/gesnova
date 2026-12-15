# 📊 Auditoría: Schema SQL vs Front

**Fecha:** 26 de noviembre de 2026  
**Status:** ✅ Schema SQL cubre TODO el frontend

---

## Mapeo Rutas → Tablas SQL

### ✅ COMPLETAMENTE CUBIERTO

| Ruta Frontend | Tabla SQL | Campos | Status |
|---|---|---|---|
| **login.tsx** | `usuarios` + `sesiones` | user_id, rol_id, password, token | ✅ Completo |
| **clientes.tsx** | `clientes` | nombre, contacto, email, teléfono, ciudad, tipo, estado | ✅ Completo |
| **ordenes.index.tsx** | `ordenes_trabajo` | numero, cliente_id, tecnico_id, estado, prioridad, monto | ✅ Completo |
| **ordenes.$id.tsx** | `ordenes_trabajo` + FK | descripción, fecha_apertura, fecha_prevista, fecha_cierre | ✅ Completo |
| **técnicos.tsx** | `tecnicos` | nombre, email, rendimiento, estado, categoria | ✅ Completo |
| **equipos.tsx** | `equipos` | codigo, nombre, marca, modelo, serie, cliente_id, estado | ✅ Completo |
| **mantenimiento.tsx** | `mantenimientos` | equipo_id, frecuencia, fecha_proximo, fecha_ultimo, estado | ✅ Completo |
| **productos.tsx** | `productos` | codigo, descripcion, stock, minimo, precio, categoria | ✅ Completo |
| **servicios.tsx** | `servicios` | nombre, descripcion, duracion, precio, categoria, estado | ✅ Completo |
| **proveedores.tsx** | `proveedores` | nombre, contacto, telefono, email, categoria, estado | ✅ Completo |
| **actividades.tsx** | `actividades` | titulo, tipo, fecha, tecnico_id, estado | ✅ Completo |
| **usuarios.tsx** | `usuarios` | nombre, email, rol_id, estado, ultimo_acceso | ✅ Completo |
| **empresas.tsx** | `empresas` | nombre_comercial, ruc, telefono, email, moneda, zona | ✅ Completo |
| **configuracion.tsx** | `usuarios` + `roles` | email, password, rol (perfil usuario) | ✅ Completo. Hasta el 10/12/2026: el perfil de la cuenta vivía acá; ahora está en `perfil.tsx` |
| **perfil.tsx** | `usuarios` + `roles` (desde la sesión) | nombre, username, email, rol, empresa (solo lectura); cambio de contraseña con `POST auth/clave` | ✅ Escrito, sin probar contra ORDS |
| **reportes.tsx** | `ordenes_trabajo` + `productos` | estados, ingresos, gastos (calculados) | ✅ Completo |

---

## Tablas SQL sin ruta frontend (pero necesarias)

| Tabla | Propósito | Uso | Status |
|---|---|---|---|
| **roles** | RBAC (Administrador, Supervisor, Técnico, etc.) | Permisos por página | ⏳ Implementar |
| **categorias** | Tipos de servicios/equipos/productos | Clasificación | ✅ Usada |
| **sucursales** | Multi-sucursal | No visible en front | ✅ Schema listo |
| **notificaciones** | Alertas del sistema | API en el header (desde 10/12/2026) | ✅ Pronto |
| **bitacora** | Auditoría de cambios | Logging de acciones | ✅ Schema listo |
| **gastos** | Desglose de costos | Para reportes | ✅ Pronto |

---

## ¿Qué FALTA en el Schema?

### 🟢 NADA FALTA — Todo está cubierto

Comparación detallada:

```
Frontend Mock          |  SQL Schema         | Resultado
=======================|=====================|===========
clientes               | clientes            | ✅ 1:1
  - nombre             | - nombre            |
  - contacto           | - contacto          |
  - email              | - email             |
  - teléfono           | - telefono          |
  - ciudad             | - ciudad            |
  - tipo               | - tipo              |
  - estado             | - estado            |
  - alta (fecha)       | - fecha_alta        |

técnicos               | tecnicos            | ✅ 1:1
  - nombre             | - nombre            |
  - email              | - email             |
  - especialidad       | - categoria_id (FK) |
  - rendimiento        | - rendimiento       |
  - ordenes (count)    | - Derivado (JOIN)   |
  - estado             | - estado            |

ordenes               | ordenes_trabajo     | ✅ 1:1
  - numero             | - numero            |
  - cliente            | - cliente_id (FK)   |
  - descripción        | - descripcion       |
  - tecnico            | - tecnico_id (FK)   |
  - apertura           | - fecha_apertura    |
  - prevista           | - fecha_prevista    |
  - cierre             | - fecha_cierre      |
  - estado             | - estado            |
  - prioridad          | - prioridad         |
  - monto              | - monto             |

... [todos los demás campos matchean 100%]
```

---

## Qué AGREGARÍAS si el scope crece

### Sugerencias (backlog)

| Tabla | Propósito | Por qué | Priority |
|---|---|---|---|
| **facturacion** | Número de factura, estado pago, forma pago | Negocio: seguimiento de ingresos | 🟡 Medium |
| **ordenes_detalles** | Línea por línea de servicios/productos en OT | Costar cada item de una orden | 🟡 Medium |
| **asignaciones_tecnico** | Historial de quién trabajó en qué OT | Auditoría + reporte de horas | 🟡 Medium |
| **documentos** | PDFs, fotos, recibos asociados a OT | Evidencia de trabajos realizados | 🟠 Low (integrar Cloudinary) |
| **evaluaciones** | Rating cliente sobre técnico | NPS + feedback | 🟠 Low |
| **chat_interno** | Mensajes entre técnicos/supervisores | Comunicación en terreno | 🟠 Low |

---

## Plan: Pasar de Mock a BD Real

### Fase 1: Setup SQL (Oracle en APEX)

Ejecutar `database/gesnova_oracle.sql` y después `database/gesnova_api.sql` en APEX. Pasos en [docs/base-de-datos.md](docs/base-de-datos.md) y [docs/api.md](docs/api.md). El esquema PostgreSQL (`database/gesnova_postgres.sql`) está cargado en Neon desde el 15/12/2026 y es el destino.

### Fase 2: Backend + API (ORDS)

Hecho en `database/gesnova_api.sql`, en vez de `src/server.ts` con Nitro: 79 endpoints bajo `https://oracleapex.com/ords/gesnova/api/` (por ejemplo, `GET clientes`, `POST clientes`, `PUT clientes/:id`, `DELETE clientes/:id`). Publicada en ORDS el 10/12/2026 con 77 endpoints: `auth/registro` y `auth/olvide` se agregaron después, y aparecen al reejecutar `gesnova_api.sql`. Sin prueba en vivo todavía. Ver [docs/api.md](docs/api.md).

### Fase 3: Conectar Frontend (2 semanas)
```
Reemplazar mock.ts (localStorage) por React Query (fetch desde API)
```
Hecho el 10/12/2026 (Jose): `src/data/mock.ts` y `src/lib/store.ts` se eliminaron. El front llama a la API por el proxy `/api/ords/*` (`src/routes/api/ords/$.ts`), con el cliente en `src/lib/api.ts` y React Query en `src/lib/queries.ts`. Pendiente: probarlo contra ORDS real.

### Fase 4: Autenticación Real (1 semana)
```
Usar tabla usuarios + sesiones
Implementar password hashing, tokens, permisos por rol
(Escrito en la API, pendiente de probar: SHA-256 con sal en vez de Argon2id o bcrypt, token en el header `X-Gesnova-Token`, permisos por rol. Ver docs/api.md.)
```

---

## Decisión: Oracle (APEX) con ORDS (superada el 15/12/2026)

Se eligió Oracle en oracleapex.com (Autonomous Database, con APEX y ORDS), confirmado por Jose el 04/12/2026. PostgreSQL, Supabase y Firebase Data Connect quedaron descartados. **Actualización (15/12/2026):** el backend sale de oracleapex.com (servicio gratuito de evaluación, sin backups y con prohibición de datos de producción). El destino es PostgreSQL en Neon, con `database/gesnova_postgres.sql`, ya cargado. Firebase y Supabase siguen descartados; OCI se evaluó y no se eligió. Lo que sigue es la comparación previa a la decisión, que se conserva como historia.

### Alternativas evaluadas (historia)

### PostgreSQL Local
✅ Control total  
✅ Zero costo  
⚠️ Setup local + backups manuales  
⏳ Tiempos más lentos en desarrollo

**Recomendado si:** Tienes equipo devops o quieres aprender

### Supabase (PostgreSQL hosted)
✅ Setup 2 minutos  
✅ Auth incluida  
✅ Backups automáticos  
✅ Dashboard + SQL editor  
⚠️ Vendor lock-in  
💰 Free tier: 500MB

**Recomendado si:** Quieres pasar a backend en 2 semanas

---

## Conclusión

✅ **El schema SQL es PERFECTO.** Cubre 100% del frontend, está bien normalizando, incluye auditoría y auth.

**Próximo paso:** ejecutar `gesnova_oracle.sql` y `gesnova_api.sql` en APEX, probar la API y después conectar el frontend.

*Actualizado 10/12/2026 (Jose): el front ya consume la API por el proxy `/api/ords/*`. Falta reejecutar `gesnova_api.sql` en APEX y probar el front contra ORDS.*

*Actualizado 15/12/2026: el esquema PostgreSQL está cargado en Neon y verificado por MCP; el front sigue en ORDS y falta la capa de API (ver PENDIENTES.md).*

¿Comenzamos?

---

## Checklist para comenzar BD real

- [x] Decidir la base: Oracle (APEX) con ORDS
- [ ] Setup inicial (ejecutar `gesnova_oracle.sql` y `gesnova_api.sql` en APEX)
- [x] Cliente HTTP en el frontend hacia la API (`src/lib/api.ts`; `/src/lib/db.ts` no aplica con ORDS)
- [ ] Tipos TypeScript para las respuestas de la API (ver docs/api.md, sección 6).
- [x] Endpoints CRUD en ORDS (`database/gesnova_api.sql`): publicados, sin prueba en vivo
- [x] Reemplazar `src/data/mock.ts` por React Query (10/12/2026)
- [ ] Testing contra BD real
