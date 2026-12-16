# GESNOVA: guía para implementar los CRUDs en el backend

Esta guía es autosuficiente: quien implementa el backend (NestJS + PostgreSQL en Neon) no necesita ver el repo del front. Define el contrato REST de cada módulo, las validaciones, los errores y el orden de trabajo. Complementa la guía de integración de auth que ya existe (registro, login, `GET /auth/yo`, logout), que no se repite acá.

**Fuentes usadas para armarla** (todas del repo del front): `database/gesnova_postgres.sql` (18 tablas, 6 vistas), `docs/base-de-datos.md`, `src/data/mock.ts` (borrado el 16/12/2026; era la fuente de los datos de ejemplo) y cada pantalla de `src/routes/`. Lo que no se pudo deducir de ahí está marcado como **Decisión pendiente** (sección 7). Las decisiones ya tomadas (16/12/2026) están en la sección 7, subsección «Decisiones tomadas». Las discrepancias entre el esquema y el front están en la sección 6.

Estado de partida del backend (lo que ya existe): prefijo `/api`, auth con token opaco en `X-Gesnova-Token`, sesiones en tabla, errores `{ "error": "..." }` con 400/401/409, rechazo de campos extra en el body (400 `El campo "<x>" no está permitido`). Todavía no hay roles aplicados y el 404, el JSON malformado y el 500 salen en formato Nest (`statusCode`).

---

## 1. Reglas comunes a todos los CRUDs

### 1.1 Autenticación y empresa (multi-tenant)

- **Todos** los endpoints de esta guía exigen sesión válida (`X-Gesnova-Token`). Sin token, vencido, revocado o usuario suspendido: `401 { "error": "..." }` (ya lo resuelve el guard de auth). Además, con sesión válida rigen las restricciones de usuario sin rol y de cambio de clave pendiente (1.9).
- `empresa_id` **sale siempre de la sesión del servidor**. Nunca del body, de la query ni de un header. Como el backend ya rechaza campos extra, un `empresa_id` en el body da 400 (`El campo "empresa_id" no está permitido`): es una prueba obligatoria.
- **Toda** consulta filtra por `empresa_id`: `SELECT ... WHERE id = $1 AND empresa_id = $2`, `UPDATE ... WHERE id = $1 AND empresa_id = $2 RETURNING ...`, `DELETE ... WHERE id = $1 AND empresa_id = $2`. Si no afecta ninguna fila: **404**, no 403 (no se revela que el id existe en otra empresa).
- Las vistas (`v_ordenes`, `v_tecnicos`, etc.) **no filtran solas**: exponen la columna `empresa_id` y siempre hay que agregar `WHERE empresa_id = $1`.
- **Las FK del esquema no garantizan la misma empresa.** Por ejemplo, `ordenes_trabajo.cliente_id` apunta a `clientes(cliente_id)` y la base aceptaría un cliente de otra empresa. Por eso, cada FK que llega en el body (`cliente_id`, `tecnico_id`, `equipo_id`, `usuario_id`, `responsable_id`) se valida con `SELECT 1 FROM <tabla> WHERE id = $1 AND empresa_id = $2`. Si no existe o es de otra empresa: `400 { "error": "El cliente indicado no existe" }` (mismo mensaje en ambos casos, para no filtrar información).
- `categorias` y `roles` son catálogos globales (sin `empresa_id`): se validan solo por existencia.
- Sugerencia de estructura: un decorador `@EmpresaId()` que lee `request.usuario.empresa_id` (puesto por el guard) y repositorios cuyos métodos reciben `empresaId` como primer parámetro obligatorio, de modo que no se pueda escribir una consulta sin él.

### 1.2 Rutas y verbos

| Operación | Ruta | Éxito | Respuesta |
|---|---|---|---|
| Listar | `GET /recurso` | 200 | Array con todo lo de la empresa |
| Detalle | `GET /recurso/:id` | 200 | Objeto |
| Crear | `POST /recurso` | 201 | El objeto creado (misma forma que el detalle) |
| Editar | `PATCH /recurso/:id` | 200 | El objeto actualizado completo |
| Eliminar | `DELETE /recurso/:id` | 204 | Sin cuerpo |

- No se usa `PUT`. `PATCH` es parcial: solo se actualizan los campos enviados; un body vacío (`{}`) da `400 { "error": "No hay campos para actualizar" }`.
- Tras un `POST`/`PATCH`, devolver el objeto **con los joins** (por ejemplo `cliente` en una orden), releyéndolo de la vista o con el mismo `SELECT` del detalle, para que la pantalla no necesite otra llamada.
- `:id` es un entero positivo. Si no lo es: `400 { "error": "El id no es válido" }`.

### 1.3 Códigos y formato de error

| Código | Cuándo | Cuerpo |
|---|---|---|
| 200 / 201 / 204 | Éxito | Ver 1.2 |
| 400 | Campo faltante, tipo inválido, valor fuera de rango o de la lista permitida, campo no permitido, FK inexistente o de otra empresa, id inválido | `{ "error": "..." }` |
| 401 | Sin sesión, vencida, revocada o usuario suspendido | `{ "error": "..." }` |
| 403 | Rol sin permiso, usuario sin rol o con cambio de clave pendiente (ver 1.9) | `{ "error": "..." }` con el mensaje de 1.9 |
| 404 | El id no existe **en la empresa de la sesión** | `{ "error": "No se encontró el registro" }` |
| 409 | Duplicado (código, número, username, email, RUC) o registro referenciado al borrar | `{ "error": "..." }` |
| 500 | Error inesperado | `{ "error": "Ocurrió un error, intentá de nuevo" }` (sin detalles internos) |

- Un solo mensaje por respuesta, en español, con el nombre del campo entre comillas: `El campo "nombre" es obligatorio`, `El campo "precio" debe ser un número mayor o igual a 0`, `El campo "estado" debe ser uno de: Activo, Inactivo`.
- **Pendiente de unificar** (ya anotado en el backend): 404, JSON malformado y 500 todavía salen en formato Nest. Hay que hacerlo antes de los CRUDs (paso 0), porque el cliente del front solo muestra el mensaje del backend si el cuerpo es `{ "error": string }` sin `statusCode`. Del lado del front ya está hecho (16/12/2026): `src/lib/api.ts` muestra el `error` de cualquier status; del lado del backend, el formato sigue pendiente.
- Nunca devolver el mensaje crudo de PostgreSQL ni el stack.

### 1.4 Body

- Se rechazan los campos extra con 400 (ya implementado: `forbidNonWhitelisted`). Cada DTO lista exactamente los campos de su módulo; los de solo lectura (`id`, `creado_en`, `fecha_cierre`, `*_nombre`, etc.) **no** están en el DTO, así que enviarlos da 400.
- **Trim** a todos los strings. Un string opcional que queda vacío se guarda como `NULL` (PostgreSQL no lo hace solo, a diferencia de Oracle). Una fecha vacía es `null`, nunca `''` (en PostgreSQL falla).
- Un campo obligatorio vacío tras el trim: `400 El campo "x" es obligatorio`.
- Largos máximos = los `VARCHAR(n)` del esquema (están en cada tabla de campos). Excederlos: 400, no dejar que falle la base.
- Los selects de estado/tipo se validan contra la lista exacta (con tildes y mayúsculas) y se rechaza cualquier otro valor con 400. Son los mismos valores de los `CHECK`.

### 1.5 Tipos

- **Nombres**: `snake_case`, iguales a la columna de la base, **excepto la PK, que siempre se expone como `id`** (el front trabaja con `id`; `cliente_id` de la tabla `clientes` sale como `id`). Las FK conservan su nombre (`cliente_id`, `tecnico_id`, ...) y se acompañan del nombre legible (`cliente`, `tecnico`) en las respuestas.
- **Ids numéricos** (`BIGINT` → número JSON). El front hoy usa ids de texto (`"c1"`); al migrar, usa el número tal cual como clave y lo convierte con `String(id)` donde necesita string (parámetros de ruta) y con `Number(id)` al enviar FK. El backend no debe aceptar ni devolver ids de texto. Ojo: el driver `pg` devuelve `BIGINT` como string; convertir a número en la capa de salida.
- **Montos y cantidades** (`NUMERIC`) se envían y se devuelven como **número JSON**, no como string. Ojo: `pg` devuelve `NUMERIC` como string; convertir con `Number()` en la salida (los montos de este sistema caben en el rango seguro de un double). Rangos: `NUMERIC(15,2)` hasta 9 999 999 999 999,99; `NUMERIC(12,2)` hasta 9 999 999 999,99. Se aceptan hasta 2 decimales.
- **Fechas `DATE`**: string `YYYY-MM-DD`, validado como fecha real (no `2026-02-31`). **Marcas de tiempo** (`creado_en`, `ultimo_acceso`): ISO 8601 en UTC (`2026-11-27T14:03:00.000Z`).
- **"Hoy"**: usar la zona horaria de la empresa (`empresas.zona_horaria`), no la del servidor (Neon corre en UTC): `(now() AT TIME ZONE zona)::date`. Aplica a defaults de fecha y a "atrasado". Hoy las vistas usan `CURRENT_DATE` (UTC); el cambio a la zona de la empresa está decidido (sección 7, decisión 9 y D15).

### 1.6 Listas: todo, sin paginar (v1)

`GET /recurso` devuelve **todas las filas de la empresa**. Motivo: el front (`CrudPage`) busca, filtra y pagina en el cliente, y los volúmenes de una PyME de servicios técnicos son bajos; paginar en el servidor obligaría a rehacer la UI. Orden por defecto: `id DESC` (el front inserta lo nuevo arriba), salvo donde se indique otro.

Opcionales (no son necesarios para la v1, implementarlos solo si no cuestan): `?estado=<valor>` (mismo filtro que `filterKey`) y `?q=<texto>` (búsqueda `ILIKE` sobre los campos de búsqueda del módulo). Si más adelante una tabla supera unos miles de filas, agregar `?limite=&desde=` y devolver `{ items, total }`: eso rompe el contrato, así que se coordina con el front.

### 1.7 Bajas (DELETE)

El esquema solo tiene columna de estado en algunas tablas y la baja del front (`remove`) es física. Decisión:

- **Borrado físico** en todos los módulos (`DELETE FROM ... WHERE id AND empresa_id`), **excepto `usuarios`, que no se borra** (se suspende, sección 4.12). Para "dar de baja sin perder historial" el usuario ya tiene el estado `Inactivo`/`Cerrada`/`Suspendido`/`Cancelada` editable.
- Las FK del esquema son `RESTRICT` por defecto: si el registro está referenciado, PostgreSQL falla con código `23503`. El backend **lo captura y responde 409** con un mensaje que dice qué hacer, por ejemplo `No se puede eliminar el cliente porque tiene equipos u órdenes asociados. Pasalo a Inactivo.`. No se hace un chequeo previo con COUNT (hay carrera); se intenta borrar y se mapea el error `23503`.
- Excepciones del esquema que **no** dan 409: al borrar un técnico, sus órdenes y mantenimientos quedan con `tecnico_id = NULL` (la orden pasa a "Sin asignar"); al borrar un equipo se borran **en cascada** sus mantenimientos.
- El mensaje de cada 409 está en la sección del módulo.

### 1.8 Bitácora

La tabla `bitacora` (`empresa_id`, `usuario_id`, `descripcion` ≤300, `tono`) alimenta "Actividad reciente" del dashboard. Registrar una fila **en la misma transacción** que el cambio, con el `usuario_id` de la sesión:

| Evento | `descripcion` (ejemplo) | `tono` |
|---|---|---|
| Alta de cliente, equipo, producto, etc. | `creó el cliente Torre Mirador` | `primary` |
| Orden pasa a `Completada` | `completó la orden OT-2471` | `success` |
| Producto queda con stock ≤ mínimo | `alerta: stock bajo de Termostato digital` (con `usuario_id = NULL` = "Sistema") | `warning` |
| Cambio de fecha de un mantenimiento | `reprogramó el mantenimiento EQ-104` | `teal` |

La descripción va **sin el nombre del usuario** (el dashboard lo une: "Sofía Fernández completó la orden OT-2471"). Mínimo para la v1: altas y bajas de clientes, órdenes y equipos, y el cambio a `Completada`. El resto de las ediciones es opcional. `tono` solo admite `success`, `primary`, `warning`, `teal`. El texto no debe incluir datos sensibles (claves, tokens).

### 1.9 Roles, usuario sin rol y cambio de clave

Hoy el rol viene en el perfil pero no restringe. El cierre natural de esta etapa es validarlo en el servidor (un botón oculto en el front no es control). **Propuesta** para aplicar con un guard `@Roles(...)`:

| Rol | Permisos propuestos |
|---|---|
| Administrador | Todo, incluidos `usuarios` y `empresa` (PATCH) |
| Supervisor | CRUD de todo lo operativo; sin `usuarios` ni `empresa` |
| Administrativo | CRUD de clientes, proveedores, servicios, productos, órdenes; solo lectura del resto |
| Técnico | Lectura de todo; escritura en órdenes, mantenimientos y actividades |
| Solo lectura | Solo `GET` |

La matriz completa sigue **pendiente** (decisión pendiente 1). Lo ya decidido (16/12/2026):

- **Asignación de roles**: los asigna un Administrador de la empresa con `PATCH /usuarios/:id` (4.12). Solo Administradores crean usuarios, asignan roles, suspenden y restablecen claves.
- **Usuario sin rol**: puede iniciar sesión, pero todas las rutas salvo `GET /auth/yo`, `POST /auth/logout` y `POST /auth/cambiar-clave` responden:
  ```json
  { "error": "Tu usuario todavía no tiene un rol asignado. Pedile a un administrador de tu empresa que te lo asigne." }
  ```
- **Cambio de clave pendiente** (`usuario.cambiar_clave = true`, ver 4.12): las mismas tres rutas quedan abiertas; cualquier otra responde `403 { "error": "Tenés que cambiar tu contraseña antes de continuar" }`.
- **Orden de comprobación** (propuesta, **pendiente 23**): 401 (sesión) → cambio de clave pendiente → sin rol → permiso del rol. Así, quien tiene una clave provisoria ve primero el pedido de cambiarla.
- **Último Administrador**: un administrador no puede quitarse a sí mismo el rol de Administrador si es el último activo de la empresa: `409`.
- El rol se lee de la base en cada request, no del token.

Mínimo viable si no se decide la matriz: `usuarios` y `PATCH /empresa` solo para Administrador, y rol `Solo lectura` sin escritura. Rechazo: `403 { "error": "No tenés permiso para esta acción" }`.

---

## 2. Paso 0: prerrequisitos (antes del primer CRUD)

1. **CORS**: `http://localhost:8080` y `https://josegalvez1985.github.io` deben estar en `CORS_ORIGINS` (según la documentación del backend, 16/12/2026, ya están en `render.yaml`; no verificado en el código de esta revisión). Headers permitidos: `Content-Type` y `X-Gesnova-Token`. **Métodos permitidos**: `GET, POST, PATCH, DELETE, OPTIONS`: `PATCH` y `DELETE` no son "simples" para el navegador y requieren que el preflight los autorice. Es el error clásico de "anda el POST y falla el PATCH".
2. **Filtro global de excepciones**: todo error (400, 401, 403, 404, 409, 500, JSON malformado) sale como `{ "error": "..." }`, sin `statusCode`. Un solo filtro que traduzca `HttpException`, errores de `ValidationPipe` y errores de `pg` (`23503` → 409 en borrado/FK, `23505` → 409 duplicado, `23514` → 400, `22P02`/`22007` → 400).
3. **Catálogos sembrados**: `roles` y `categorias` no tienen `empresa_id` y el script de la base **no** carga datos. Verificar si ya están (el registro necesita el rol Administrador). Valores exactos:
   - `roles`: `Administrador`, `Supervisor`, `Técnico`, `Administrativo`, `Solo lectura`.
   - `categorias` (una sola lista compartida por técnicos, servicios, equipos y proveedores): `Climatización`, `Electricidad`, `Refrigeración`, `Redes`, `Plomería`, `Ascensores`, `Consultoría`, `Ferretería`.
   - Cargarlos con un script idempotente (`INSERT ... ON CONFLICT (nombre) DO NOTHING`). **No ejecutarlo contra Neon sin aprobación de Jose.** Cambios de esquema se coordinan con el database-architect; esta guía no los requiere.
4. **Numéricos**: configurar el parseo de `BIGINT` y `NUMERIC` (ver 1.5) en un solo lugar.
5. **Helper de traducción de errores de `pg`** (ver paso 2) y **helper de bitácora** (ver 1.8), reutilizables por todos los módulos.
6. **Tests de aislamiento** como plantilla: un test e2e parametrizable por recurso (sección 8) para no reescribirlo en cada módulo.
7. **Guard de estado del usuario** (1.9): sin rol y con `cambiar_clave = true` se responde 403 con los mensajes fijos, salvo en `/auth/yo`, `/auth/logout` y `/auth/cambiar-clave`. Va en el guard de auth, después de validar la sesión (un usuario suspendido sigue dando 401).
8. **Cambios de esquema** (pendiente 17; se proponen, no se aplican desde el backend): `usuarios.rol_id` admite NULL (D16); se agrega `usuarios.cambiar_clave` (D17) y `empresas.ot_ultimo_numero` (4.9); y la zona horaria de la empresa en `v_mantenimientos` y en el trigger (D15). Los dos scripts (postgres y oracle) se cambian juntos. No cambian los conteos de la verificación final (18 tablas, 6 vistas): no se crean tablas.
9. **Correo: PENDIENTE, no elegido.** El envío de la clave provisoria (4.12) necesita un proveedor (SMTP, Resend u otro) y una plantilla, y hoy ninguno está decidido (pendiente 16). No se agrega dependencia ni se implementa envío sin aprobación de Jose. Mientras esté pendiente, el alta y el restablecer pueden implementarse, pero el backend responde `correo_enviado: false` y no expone la clave provisoria por otro medio; el módulo 12 no puede cerrarse.

---

## 3. Orden de implementación

De menos a más dependencias. Un módulo por vez; cada uno se cierra con sus pruebas (sección 8) antes de pasar al siguiente.

| # | Módulo | Ruta base | Tabla / vista | Depende de |
|---|---|---|---|---|
| 0 | Catálogos | `GET /roles`, `GET /categorias` | `roles`, `categorias` | seeds |
| 1 | Empresa (configuración) | `GET/PATCH /empresa` | `empresas` | auth |
| 2 | Sucursales | `/sucursales` | `sucursales` | usuarios (opcional) |
| 3 | Clientes | `/clientes` | `clientes` | - |
| 4 | Proveedores | `/proveedores` | `proveedores` | categorias |
| 5 | Servicios | `/servicios` | `servicios` | categorias |
| 6 | Técnicos | `/tecnicos` | `tecnicos`, `v_tecnicos` | categorias, usuarios (opcional) |
| 7 | Productos (inventario) | `/productos` | `productos`, `v_inventario` | - |
| 8 | Equipos | `/equipos` | `equipos` | clientes, categorias |
| 9 | Órdenes de trabajo | `/ordenes` | `ordenes_trabajo`, `v_ordenes` | clientes, técnicos, cambio de esquema (paso 8) |
| 10 | Mantenimientos | `/mantenimientos` | `mantenimientos`, `v_mantenimientos` | equipos, técnicos |
| 11 | Actividades | `/actividades` | `actividades` | técnicos |
| 12 | Usuarios | `/usuarios` | `usuarios`, `sesiones` | roles, cambio de esquema (paso 8), proveedor de correo (pendiente 16) |
| 13 | Lecturas agregadas | `/dashboard`, `/calendario`, `/reportes` | vistas | todo lo anterior |
| 14 | Opcionales | `/gastos`, `/notificaciones` | `gastos`, `notificaciones` | decisión pendiente 7 |

El guard de 1.9 va en el paso 0, no en el módulo 12, para que ninguna ruta quede sin protección. Los cambios de esquema del paso 8 deben estar aprobados antes de los módulos 9 y 12.

**Nombres de ruta**: el front llama `inventario` a la pantalla de productos y `empresas` a la de sucursales; en la API se usan los nombres del dominio (`/productos`, `/sucursales`). La tabla `ordenes_trabajo` se expone como `/ordenes`.

---

## 4. Módulos

Convenciones de las tablas de campos: **Obl.** = obligatorio en `POST` (en `PATCH` todos son opcionales). "FK" implica validar empresa (1.1). Todos los módulos cumplen la sección 1; acá solo se detalla lo propio.

### 4.0 Catálogos: roles y categorías

`GET /roles` y `GET /categorias` (solo lectura, 200, cualquier usuario autenticado).

```json
[ { "id": 1, "nombre": "Administrador" }, { "id": 2, "nombre": "Supervisor" } ]
```

Sirven para llenar los selects: el front hoy guarda el nombre de la categoría/rol como texto y pasará a enviar `categoria_id` / `rol_id`. No hay alta ni edición de catálogos en la v1 (decisión pendiente 6). Orden: por `id`.

### 4.1 Empresa (configuración)

Pantalla Configuración. `GET /empresa` y `PATCH /empresa` (sin `:id`: es la empresa de la sesión). No hay `POST` (la empresa se crea en `/auth/registro`) ni `DELETE`. `PATCH` solo para Administrador (1.9).

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre_comercial` | string | No vacío si se envía, ≤150 |
| `razon_social` | string \| null | ≤150 (el front todavía no lo muestra) |
| `ruc` | string \| null | ≤30. **Único en todo el sistema** (`uq_empresas_ruc`): duplicado → 409 `Ya existe una empresa con ese RUC` |
| `telefono` | string \| null | ≤40 |
| `email` | string \| null | ≤150, formato email |
| `direccion` | string \| null | ≤250 |
| `moneda` | string | `PYG`, `USD`, `ARS` |
| `zona_horaria` | string | `America/Asuncion`, `America/Argentina/Buenos_Aires`, `America/Sao_Paulo` |
| `prefijo_ot` | string | 1 a 10 caracteres (ej. `OT-`). Es el prefijo del `numero` que genera el servidor para las órdenes (4.9); cambiarlo no renumera las existentes |
| `dias_alerta` | entero | 0 a 9999 (días de anticipación para alertar mantenimientos) |

Salida: los mismos campos más `id` y `creado_en`. El front hoy los llama `nombre`, `prefijoOT`, `diasAlerta`: la traducción la hace el front.

### 4.2 Sucursales

Pantalla "Sucursales" (ruta `empresas`). Tabla `sucursales`. Búsqueda en el front: nombre, ciudad, responsable, dirección. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `nombre` | string | Sí | ≤150 |
| `ciudad` | string | Sí | ≤100 |
| `direccion` | string \| null | No | ≤250 |
| `responsable_id` | entero \| null | No | FK a `usuarios` **de la misma empresa**. Antes el front guardaba el nombre como texto |
| `empleados` | entero | No (def. 0) | ≥ 0, ≤ 999 999 |
| `estado` | string | No (def. `Activa`) | `Activa`, `En apertura`, `Cerrada` |

Salida: `id`, `nombre`, `ciudad`, `direccion`, `responsable_id`, `responsable` (nombre del usuario, `null` si no hay), `empleados`, `estado`, `creado_en`. Se obtiene con `LEFT JOIN usuarios u ON u.usuario_id = s.responsable_id` (no hay vista).

```json
// POST /api/sucursales
{ "nombre": "Sucursal Este", "ciudad": "Ciudad del Este", "direccion": "Av. San Blas 1180", "responsable_id": 7, "empleados": 11, "estado": "Activa" }
// 201
{ "id": 2, "nombre": "Sucursal Este", "ciudad": "Ciudad del Este", "direccion": "Av. San Blas 1180", "responsable_id": 7, "responsable": "Diego Ruiz", "empleados": 11, "estado": "Activa", "creado_en": "2026-11-27T14:03:00.000Z" }
```

Errores: `400` `El responsable indicado no existe` (inexistente o de otra empresa). Duplicados: no hay restricción en el esquema. Baja: sin referencias, siempre borra. Alta/baja en bitácora: opcional.

### 4.3 Clientes

Tabla `clientes`. Búsqueda en el front: nombre, contacto, email, ciudad. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `nombre` | string | Sí | ≤150 (nombre o razón social) |
| `contacto` | string | Sí | ≤150 |
| `email` | string | Sí | ≤150, formato email |
| `telefono` | string \| null | No | ≤40 |
| `ciudad` | string \| null | No | ≤100 |
| `tipo` | string | No (def. `Empresa`) | `Empresa`, `Particular` |
| `estado` | string | No (def. `Activo`) | `Activo`, `Inactivo` |
| `fecha_alta` | date | No (def. hoy en la zona de la empresa) | `YYYY-MM-DD` (el front lo llama `alta`) |

Salida: `id`, `nombre`, `contacto`, `email`, `telefono`, `ciudad`, `tipo`, `estado`, `fecha_alta`, `creado_en`.

```json
// POST /api/clientes
{ "nombre": "Hotel Andino", "contacto": "Martín Ruiz", "email": "hotelandino@mail.com", "telefono": "+595 981000000", "ciudad": "Asunción", "tipo": "Empresa" }
// 201
{ "id": 18, "nombre": "Hotel Andino", "contacto": "Martín Ruiz", "email": "hotelandino@mail.com", "telefono": "+595 981000000", "ciudad": "Asunción", "tipo": "Empresa", "estado": "Activo", "fecha_alta": "2026-11-27", "creado_en": "2026-11-27T14:03:00.000Z" }
// 400
{ "error": "El campo \"email\" no tiene un formato válido" }
```

Duplicados: el esquema no define unicidad de clientes (ni por nombre ni por email); no inventarla (decisión pendiente 5). Baja: `DELETE` falla con 409 si tiene equipos u órdenes: `No se puede eliminar el cliente porque tiene equipos u órdenes asociados. Pasalo a Inactivo.`. Bitácora: alta (`creó el cliente <nombre>`).

### 4.4 Proveedores

Tabla `proveedores`. Búsqueda en el front: nombre, rubro, contacto, email. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `nombre` | string | Sí | ≤150 |
| `categoria_id` | entero | Sí | Existe en `categorias`. Es el **rubro** (el front lo llama `rubro` y hoy es texto) |
| `contacto` | string \| null | No | ≤150 |
| `telefono` | string \| null | No | ≤40 |
| `email` | string \| null | No | ≤150, formato email si viene |
| `estado` | string | No (def. `Activo`) | `Activo`, `Inactivo` |

Salida: `id`, `nombre`, `categoria_id`, `rubro` (nombre de la categoría), `contacto`, `telefono`, `email`, `estado`, `creado_en`.

Errores: `400 La categoría indicada no existe`. Baja: nadie referencia a proveedores; siempre borra.

### 4.5 Servicios

Tabla `servicios` (catálogo con precios). Búsqueda en el front: nombre, descripción, categoría. Filtro: `categoria`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `nombre` | string | Sí | ≤150 |
| `descripcion` | string \| null | No | ≤1000 |
| `categoria_id` | entero | Sí | Existe en `categorias` |
| `duracion` | string \| null | No | ≤30, texto libre (`2 h`, `1.5 h`); no se interpreta |
| `precio` | número | Sí | ≥ 0, 2 decimales |
| `estado` | string | No (def. `Activo`) | `Activo`, `Inactivo` |

Salida: `id`, `nombre`, `descripcion`, `categoria_id`, `categoria`, `duracion`, `precio`, `estado`, `creado_en`. El filtro del front por categoría usa el nombre, por eso se devuelve `categoria`. Baja: nadie referencia a servicios; siempre borra. (Las órdenes no tienen FK a servicios en el esquema.)

### 4.6 Técnicos

Tabla `tecnicos`; lectura desde `v_tecnicos`. Búsqueda en el front: nombre, especialidad, email. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `nombre` | string | Sí | ≤150 |
| `email` | string | Sí | ≤150, formato email |
| `categoria_id` | entero | Sí | Existe en `categorias`. Es la **especialidad** (el front la llama `especialidad`) |
| `usuario_id` | entero \| null | No | FK a `usuarios` de la misma empresa. Único: un usuario no puede estar vinculado a dos técnicos (`uq_tecnicos_usuario`) → 409 `Ese usuario ya está vinculado a otro técnico` |
| `rendimiento` | número | No (def. 0) | 0 a 100, 2 decimales |
| `estado` | string | No (def. `Disponible`) | `Disponible`, `En campo`, `Licencia` |

**Solo lectura**: `ordenes_activas` (cantidad de órdenes `Abierta`, `En progreso`, `En espera`; sale de `v_tecnicos`). Hoy el front la tiene como campo editable; pasa a no editable (enviarla da 400).

Salida (de `v_tecnicos`): `id`, `usuario_id`, `nombre`, `categoria_id`, `especialidad`, `email`, `rendimiento`, `estado`, `ordenes_activas` (número).

Baja: las órdenes y mantenimientos del técnico quedan en "Sin asignar" (`tecnico_id = NULL`); si tiene **actividades** falla con 409: `No se puede eliminar el técnico porque tiene actividades asignadas. Pasalo a Licencia o reasigná las actividades.`.

### 4.7 Productos (inventario)

Tabla `productos`; lectura desde `v_inventario`. La pantalla "Inventario" del front y el placeholder "Productos" usan este mismo módulo. Búsqueda en el front: descripción, código, categoría. Filtro: `categoria`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `codigo` | string | Sí | ≤30. **Único por empresa** (`uq_productos_codigo`) → 409 `Ya existe un producto con ese código` |
| `descripcion` | string | Sí | ≤250 (es el nombre del producto) |
| `categoria` | string | No (def. `Repuestos`) | `Repuestos`, `Insumos`, `Herramientas` (texto con `CHECK`, **no** FK a `categorias`) |
| `stock` | número | Sí | ≥ 0, 2 decimales |
| `minimo` | número | No (def. 0) | ≥ 0 |
| `precio` | número | Sí | ≥ 0, 2 decimales |

Salida (de `v_inventario`): `id`, `codigo`, `descripcion`, `categoria`, `stock`, `minimo`, `precio`, `alerta` (`Stock bajo` si `stock <= minimo`, si no `OK`; **solo lectura**).

```json
// POST /api/productos
{ "codigo": "PR-5030", "descripcion": "Termostato digital", "categoria": "Repuestos", "stock": 0, "minimo": 8, "precio": 210000 }
// 201
{ "id": 6, "codigo": "PR-5030", "descripcion": "Termostato digital", "categoria": "Repuestos", "stock": 0, "minimo": 8, "precio": 210000, "alerta": "Stock bajo" }
// 409
{ "error": "Ya existe un producto con ese código" }
```

Baja: nadie referencia a productos; siempre borra. Bitácora: si tras el alta o la edición queda `stock <= minimo`, registrar `alerta: stock bajo de <descripcion>` (tono `warning`, `usuario_id` nulo) solo cuando **cambia** de OK a Stock bajo, para no repetirlo en cada edición.

### 4.8 Equipos

Tabla `equipos`. Búsqueda en el front: nombre, código, cliente, serie, marca. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `codigo` | string | Sí | ≤30. **Único por empresa** (`uq_equipos_codigo`) → 409 `Ya existe un equipo con ese código` |
| `nombre` | string | Sí | ≤150 |
| `cliente_id` | entero | Sí | FK a `clientes` de la misma empresa (antes: texto libre `cliente`) |
| `categoria_id` | entero | Sí | Existe en `categorias` (antes: texto `categoria`) |
| `marca` | string \| null | No | ≤80 |
| `modelo` | string \| null | No | ≤80 |
| `serie` | string \| null | No | ≤80 |
| `estado` | string | No (def. `Operativo`) | `Operativo`, `En mantenimiento`, `Fuera de servicio` |

Salida: `id`, `codigo`, `nombre`, `cliente_id`, `cliente`, `categoria_id`, `categoria`, `marca`, `modelo`, `serie`, `estado`, `creado_en` (con `JOIN clientes` y `JOIN categorias`; no hay vista).

Errores: `400 El cliente indicado no existe`, `400 La categoría indicada no existe`. Baja: **borra en cascada los mantenimientos del equipo**; el front debe advertirlo antes. Falla con 409 solo si algún objeto futuro lo referencia (hoy ninguno más).

### 4.9 Órdenes de trabajo

Tabla `ordenes_trabajo`; lectura desde `v_ordenes`. Pantallas: listado y detalle (`ordenes.$id`), que también cambia el estado y elimina. Búsqueda en el front: número, cliente, descripción, técnico. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `cliente_id` | entero | Sí | FK a `clientes` de la misma empresa (antes: texto `cliente`) |
| `tecnico_id` | entero \| null | No | FK a `tecnicos` de la misma empresa; `null` = "Sin asignar" (antes: texto `tecnico`) |
| `descripcion` | string | Sí | ≤1000 |
| `fecha_apertura` | date | No (def. hoy en la zona de la empresa) | El front la llama `apertura` |
| `fecha_prevista` | date \| null | No | El front la llama `prevista`. Si hay ambas, `fecha_prevista >= fecha_apertura` → si no, 400 `La fecha prevista no puede ser anterior a la apertura` (regla de negocio, no está en la base) |
| `prioridad` | string | No (def. `Media`) | `Baja`, `Media`, `Alta`, `Urgente` |
| `estado` | string | No (def. `Abierta`) | `Abierta`, `En progreso`, `En espera`, `Completada`, `Cancelada` |
| `monto` | número | No (def. 0) | ≥ 0, 2 decimales |

**`numero` lo genera el servidor** (decisión tomada 16/12/2026, sección 7). No se envía en el `POST` (si viene, 400 `El campo "numero" no está permitido`) ni se edita en `PATCH`. Dentro de la misma transacción que el alta:

```sql
UPDATE empresas SET ot_ultimo_numero = ot_ultimo_numero + 1
WHERE empresa_id = $1
RETURNING ot_ultimo_numero;
-- numero = prefijo_ot || valor   (por ejemplo "OT-" || 2475 = "OT-2475", sin ceros a la izquierda)
```

Por qué así: la fila de `empresas` queda bloqueada hasta el `COMMIT`, así que las altas de una empresa se hacen de a una (aceptable para el volumen de una PyME), y si la transacción falla el contador vuelve atrás: **no quedan huecos**. Se descartó una `SEQUENCE` porque sus valores no se revierten (dejan huecos) y `MAX(...) + 1` porque con dos altas simultáneas repite número. Requiere la columna `empresas.ot_ultimo_numero BIGINT NOT NULL DEFAULT 0` (cambio de esquema en ambos scripts, pendiente 17). Al migrar, el valor inicial es el mayor correlativo ya existente en la empresa. `uq_ordenes_numero` queda como red de seguridad: si aun así chocara, 409.

**Solo lectura**: `numero` (lo genera el servidor, ver arriba) y `fecha_cierre`. La completa el trigger `trg_ot_fecha_cierre` al pasar a `Completada` (y la deja en `NULL` en cualquier otro estado). Enviarla da 400. El trigger se dispara solo si el `UPDATE` incluye la columna `estado`: el `PATCH` debe incluirla cuando el cliente la manda; no la incluyas en el `SET` si no cambió. No se usa `fecha_cierre` para nada más que `v_resumen_mensual` (ingresos por mes).

Salida (de `v_ordenes`): `id`, `numero`, `cliente_id`, `cliente`, `tecnico_id`, `tecnico` (`"Sin asignar"` si no hay), `descripcion`, `fecha_apertura`, `fecha_prevista`, `fecha_cierre`, `prioridad`, `estado`, `monto`. Orden del listado: `fecha_apertura DESC, id DESC`. Para saber si hay técnico, el front usa `tecnico_id`, no el texto `tecnico`.

```json
// POST /api/ordenes
{ "cliente_id": 5, "tecnico_id": 3, "descripcion": "Cambio de compresor cámara 2", "fecha_prevista": "2026-12-02", "prioridad": "Alta", "monto": 780000 }
// 201
{ "id": 25, "numero": "OT-2474", "cliente_id": 5, "cliente": "Frigorífico La Pampa", "tecnico_id": 3, "tecnico": "Diego Ruiz", "descripcion": "Cambio de compresor cámara 2", "fecha_apertura": "2026-11-27", "fecha_prevista": "2026-12-02", "fecha_cierre": null, "prioridad": "Alta", "estado": "Abierta", "monto": 780000 }

// PATCH /api/ordenes/25   (cambio de estado desde el detalle)
{ "estado": "Completada" }
// 200 -> fecha_cierre con la fecha de hoy
```

Transiciones: el front permite cualquier cambio de estado desde el detalle (botones) y un flujo lineal con "Avanzar estado"; la base no restringe. No validar transiciones en la v1 (decisión pendiente 3). Bitácora: alta (`creó la orden <numero>`) y cambio a `Completada` (`completó la orden <numero>`, tono `success`). Baja: nadie referencia a órdenes; siempre borra (el front pide confirmación).

### 4.10 Mantenimientos

Tabla `mantenimientos`; lectura desde `v_mantenimientos`. Búsqueda en el front: equipo, cliente, técnico. Filtro: `estado`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `equipo_id` | entero | Sí | FK a `equipos` de la misma empresa (antes: texto `equipo`) |
| `tecnico_id` | entero \| null | No | FK a `tecnicos` de la misma empresa |
| `frecuencia` | string | No (def. `Mensual`) | `Mensual`, `Trimestral`, `Semestral`, `Anual` |
| `fecha_proximo` | date | Sí | El front lo llama `proximo` |
| `fecha_ultimo` | date \| null | No | El front lo llama `ultimo` |
| `estado` | string | No (def. `Programado`) | `Programado`, `Vencido`, `Realizado` |

**No se acepta `cliente`**: el cliente se obtiene del equipo (el formulario actual lo pide, ver sección 6).

Salida (de `v_mantenimientos`): `id`, `equipo_id`, `equipo` (`"<nombre> · <codigo>"`), `cliente_id`, `cliente`, `tecnico_id`, `tecnico` (`null` si no hay, a diferencia de órdenes), `frecuencia`, `fecha_proximo`, `fecha_ultimo`, `estado`, `estado_actual`.

`estado_actual` es `Vencido` cuando `estado = 'Programado'` y `fecha_proximo < hoy`; si no, igual a `estado`. **Es lo que la pantalla debe mostrar y filtrar** (decisión pendiente 4). Orden del listado: `fecha_proximo ASC`.

Baja: nadie referencia a mantenimientos; siempre borra. Bitácora: opcional (`reprogramó el mantenimiento <equipo>`, tono `teal`, cuando cambia `fecha_proximo`). Qué pasa al marcar `Realizado` (actualizar `fecha_ultimo`, crear el siguiente) **no está en el esquema**: no implementarlo (decisión pendiente 8).

### 4.11 Actividades

Tabla `actividades`. Búsqueda en el front: título, responsable. Filtro: `tipo`.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `titulo` | string | Sí | ≤200 |
| `tecnico_id` | entero | Sí | FK a `tecnicos` de la misma empresa. Es el **responsable** (el front lo llama `responsable`, hoy texto) |
| `tipo` | string | No (def. `Visita`) | `Visita`, `Llamada`, `Administrativo`, `Reunión` |
| `fecha` | date | Sí | `YYYY-MM-DD` |
| `estado` | string | No (def. `Pendiente`) | `Pendiente`, `En curso`, `Completada` |

Salida: `id`, `titulo`, `tipo`, `tecnico_id`, `responsable` (nombre del técnico), `fecha`, `estado`, `creado_en` (con `JOIN tecnicos`; no hay vista). Orden del listado: `fecha DESC, id DESC`. Baja: nadie referencia a actividades; siempre borra.

### 4.12 Usuarios

Tablas `usuarios` y `sesiones`. Es el único módulo con reglas especiales; **solo Administrador** (1.9). El registro público (`POST /auth/registro`) sirve solo para crear una empresa nueva con su Administrador: **los demás usuarios no se autorregistran**, los da de alta un Administrador de la empresa. Búsqueda en el front: nombre, email, rol. Filtro: `rol`.

| Operación | Ruta | Detalle |
|---|---|---|
| Listar | `GET /usuarios` | De la empresa de la sesión |
| Detalle | `GET /usuarios/:id` | |
| Alta | `POST /usuarios` | Crea un usuario de la misma empresa, con clave provisoria por correo (el correo depende de la pendiente 16) |
| Restablecer clave | `POST /usuarios/:id/restablecer-clave` | Genera otra clave provisoria y vuelve a exigir el cambio (ver abajo) |
| Cambiar la propia clave | `POST /auth/cambiar-clave` | Cualquier usuario autenticado (ver abajo) |
| Editar | `PATCH /usuarios/:id` | Datos, rol y estado |
| Suspender / reactivar | `PATCH /usuarios/:id` con `estado` | Ver abajo |
| Borrar | *(no existe)* | Ver abajo |

Campos de entrada:

| Campo | Tipo | Obl. (POST) | Reglas |
|---|---|---|---|
| `nombre` | string | Sí | ≤150 |
| `username` | string | Sí | 3 a 50, sin espacios ni `@` (`ck_usuarios_username`). **Único en todo el sistema**, sin distinguir mayúsculas → 409 |
| `email` | string | Sí | ≤150, formato email. **Único en todo el sistema**, sin distinguir mayúsculas → 409 |
| `rol_id` | entero \| null | No | Existe en `roles` (el front hoy manda el nombre en `rol`). Si no viene o es `null`, el usuario queda **sin rol**: puede entrar, pero no operar hasta que un Administrador se lo asigne (1.9). En `PATCH`, `null` quita el rol |
| `estado` | string | No (def. `Activo`) | `Activo`, `Suspendido` |

- `empresa_id` lo pone el servidor desde la sesión (no se acepta). El alta de un usuario con otra empresa es imposible por construcción.
- **Clave provisoria** (decisión tomada 16/12/2026): el servidor genera una clave aleatoria (`crypto.randomBytes`, cumple la misma política que el registro), la guarda hasheada en `password_hash` con el mismo servicio que el registro, pone `cambiar_clave = true` y nunca la devuelve ni la loguea. Un `clave` en el body da 400 (`El campo "clave" no está permitido`).
- **Flujo del alta**: (1) validar el body y crear el usuario en una transacción; (2) después del commit, enviar el correo con usuario y clave provisoria (**envío pendiente 16**: el proveedor no está elegido; mientras tanto el backend no envía nada y responde `correo_enviado: false`, sin exponer la clave por otro medio); (3) responder `201`. El correo no va dentro de la transacción: si falla, el usuario queda creado y la respuesta trae `correo_enviado: false`. Propuesta (**pendiente 18**): el admin reintenta con `POST /usuarios/:id/restablecer-clave`, porque la provisoria no se puede recuperar. Mientras la pendiente 16 esté abierta, el usuario se crea pero nadie recibe su clave, así que no puede ingresar hasta resolverla. No se implementa ningún mecanismo alternativo que muestre la clave provisoria.
- **Primer ingreso**: el login responde normal, con `usuario.cambiar_clave: true`. Mientras esté en `true` rige la restricción de 1.9, hasta que se cambie la clave (ver «Cambio de clave», abajo). Las columnas `provisoria_hash` y `provisoria_vence_en` del esquema no se usan para esto (ver D17).
- **Nunca** devolver `password_hash`, `provisoria_hash`, `intentos_fallidos` ni `bloqueado_hasta`. El DTO de salida es una lista blanca explícita.

Salida: `id`, `nombre`, `username`, `email`, `rol_id` y `rol` (nombre; ambos `null` si no tiene rol), `estado`, `cambiar_clave` (booleano; el admin lo ve en el listado), `ultimo_acceso` (ISO o `null`; el front lo llama `ultimoAcceso`), `creado_en`. El `POST` agrega `correo_enviado` (booleano); es la única respuesta con ese campo.

```json
// POST /api/usuarios
{ "nombre": "Paula Medina", "username": "pmedina", "email": "paula@empresa.com", "rol_id": 4 }
// 201
{ "id": 12, "nombre": "Paula Medina", "username": "pmedina", "email": "paula@empresa.com", "rol_id": 4, "rol": "Administrativo", "estado": "Activo", "ultimo_acceso": null, "creado_en": "2026-11-27T14:03:00.000Z", "cambiar_clave": true, "correo_enviado": true }
// 409
{ "error": "El usuario o el email ya está en uso" }
```

**Suspensión**: al pasar `estado` a `Suspendido`, en **la misma transacción** se hace `DELETE FROM sesiones WHERE usuario_id = $1` (las sesiones activas mueren y el siguiente request del usuario da 401). Al reactivar (`Activo`), poner `intentos_fallidos = 0` y `bloqueado_hasta = NULL`.

**Protecciones** (409 con mensaje claro):

- Un administrador no puede suspenderse a sí mismo: `No podés suspender tu propio usuario`.
- Un administrador puede quitarse el rol de Administrador solo si hay otro Administrador activo. Si es el último: `No podés quitarte el rol de Administrador: sos el último administrador activo de la empresa` (texto propuesto, **pendiente 22**). Esta regla reemplaza la anterior, que bloqueaba cualquier cambio de rol propio.
- Con estas reglas la empresa no puede quedarse sin Administrador activo. Mensaje de referencia si llegara a ese estado: `La empresa debe tener al menos un administrador activo`.

**Sin `DELETE`**: un usuario tiene historial (bitácora, técnicos vinculados, sesiones) y se da de baja suspendiéndolo. El botón "Eliminar" del front para este módulo se reemplaza por "Suspender". (Decisión pendiente 11 si se quisiera borrado físico: las FK de `sucursales`, `tecnicos` y `bitacora` ya hacen `SET NULL`, pero se perdería la trazabilidad.)

Cambio de rol: tomar el rol desde la base en cada request (no cachearlo en el token), de modo que el cambio rija de inmediato. Cambiar la propia clave está en `POST /auth/cambiar-clave` (más abajo) y restablecer la de otra persona en `POST /usuarios/:id/restablecer-clave`; ambas son decisiones tomadas (sección 7).

#### Restablecer clave provisoria: `POST /usuarios/:id/restablecer-clave`

Solo Administrador. Sin body (un campo extra da 400). Genera otra clave provisoria, la guarda hasheada en `password_hash`, pone `cambiar_clave = true` y envía el correo después del commit, igual que el alta (envío pendiente 16). Propuesta (**pendiente 20**): en la misma transacción borra las sesiones del usuario (`DELETE FROM sesiones WHERE usuario_id = $1`), porque una clave restablecida no debe dejar abierta una sesión anterior.

```json
// POST /api/usuarios/12/restablecer-clave
// 200
{ "correo_enviado": true }
```

| Código | Cuándo | Cuerpo |
|---|---|---|
| 403 | Quien llama no es Administrador | `{ "error": "No tenés permiso para esta acción" }` |
| 404 | El usuario no existe en la empresa de la sesión | `{ "error": "No se encontró el registro" }` |
| 400 | Es el propio usuario (propuesto, **pendiente 22**): para eso está el cambio de clave | `{ "error": "Para cambiar tu propia clave usá la opción de cambio de clave" }` |

#### Cambio de clave: `POST /auth/cambiar-clave`

Lo usa cualquier usuario autenticado, también con `cambiar_clave = true` y sin rol (1.9). Es la única forma de salir del estado de clave provisoria.

| Campo | Tipo | Obl. | Reglas |
|---|---|---|---|
| `clave_actual` | string | Sí | Debe coincidir con la clave guardada |
| `clave_nueva` | string | Sí | 8 a 100 caracteres, con letras y números (mismo validador que `/auth/registro`). Distinta de `clave_actual` |

Efectos, en una transacción: `password_hash` = hash de `clave_nueva`; `cambiar_clave = false`; se borran las **demás** sesiones del usuario (`DELETE FROM sesiones WHERE usuario_id = $1 AND sesion_id <> $2`, con la sesión actual). Se mantiene la sesión actual (propuesta, **pendiente 19**), para no obligar a volver a entrar. Respuesta `204` sin cuerpo.

```json
// POST /api/auth/cambiar-clave
{ "clave_actual": "********", "clave_nueva": "********" }
// 204
// 400
{ "error": "La clave actual no es correcta" }
```

| Código | Cuándo | Cuerpo |
|---|---|---|
| 400 | Falta un campo o viene vacío | `{ "error": "El campo \"clave_actual\" es obligatorio" }` |
| 400 | `clave_nueva` fuera de la política | Mismo mensaje que `/auth/registro` |
| 400 | `clave_nueva` igual a `clave_actual` | `{ "error": "La nueva clave debe ser distinta de la actual" }` (propuesto, **pendiente 22**) |
| 400 | `clave_actual` no coincide | `{ "error": "La clave actual no es correcta" }` (propuesto, **pendiente 22**) |
| 401 | Sin sesión válida | `{ "error": "..." }` |

Por qué **400** y no 401 cuando la clave actual es incorrecta: el front cierra la sesión ante cualquier 401 (sección 9), y el usuario quedaría afuera por equivocarse al tipear. Un intento fallido cuenta contra `intentos_fallidos` igual que en el login (propuesta, **pendiente 21**).

### 4.13 Opcionales (sin pantalla definida)

**Gastos** (`gastos`): existe en el esquema y alimenta el gráfico de ingresos vs. gastos, pero el front **no tiene** pantalla de carga. Sin esto, la columna `gastos` de los reportes queda en 0. Si se decide implementarlo (decisión pendiente 7): `/gastos` con CRUD estándar, campos `fecha` (date, obligatoria), `concepto` (≤200, obligatorio), `monto` (≥ 0, obligatorio); salida `id`, `fecha`, `concepto`, `monto`, `creado_en`; baja física sin referencias.

**Notificaciones** (`notificaciones`: `mensaje` ≤300, `leida` 0/1, `usuario_id` nulo = para todos): el header del front tiene una campana, pero esta guía no pudo verificar qué muestra. Contrato sugerido si se hace: `GET /notificaciones` (las del usuario de la sesión o con `usuario_id` nulo, de su empresa) y `PATCH /notificaciones/:id` con `{ "leida": true }`, convirtiendo `leida` entre `0/1` y `false/true`.

---

## 5. Lecturas agregadas (dashboard, calendario, reportes)

Solo `GET`, autenticados, siempre filtrados por la empresa de la sesión. Se arman con las vistas; los montos siguen en la unidad de la moneda de la empresa (el gráfico del front los muestra en millones y divide en el cliente).

### 5.1 `GET /dashboard?periodo=30d`

`periodo`: `7d`, `30d` (def.), `90d`, `1y`. Acota **solo** `servicios_realizados` e `ingresos_periodo` (por `fecha_cierre` de órdenes `Completada`). Otro valor: 400.

```json
{
  "kpis": {
    "total_clientes": 18,
    "ot_pendientes": 9,
    "ot_atrasadas": 3,
    "mantenimientos_programados": 7,
    "servicios_realizados": 221,
    "ingresos_periodo": 142000000
  },
  "variacion": { "servicios_realizados": 12.5, "ingresos_periodo": 10.1, "total_clientes": 8.2 },
  "mensual": [ { "mes": "2026-05-01", "servicios": 142, "ingresos": 86000000, "gastos": 52000000 } ],
  "ordenes_por_estado": [ { "estado": "Abierta", "total": 4 }, { "estado": "En progreso", "total": 5 } ],
  "ultimas_ordenes": [ { "id": 24, "numero": "OT-2473", "cliente": "Café Aurora", "descripcion": "Reemplazo de disyuntor general", "tecnico": "Diego Ruiz", "prioridad": "Media", "estado": "Abierta" } ],
  "proximos_mantenimientos": [ { "id": 1, "equipo": "Split 18.000 BTU · EQ-100", "cliente": "Hotel Andino", "fecha_proximo": "2026-11-30", "estado_actual": "Programado" } ],
  "rendimiento_tecnicos": [ { "id": 3, "nombre": "Diego Ruiz", "rendimiento": 97 } ],
  "actividad_reciente": [ { "quien": "Sofía Fernández", "que": "completó la orden OT-2471", "tono": "success", "creado_en": "2026-11-27T13:51:00.000Z" } ],
  "tareas": { "total": 16, "completadas": 4, "pendientes": [ { "id": 3, "titulo": "Visita técnica — Hotel Andino", "fecha": "2026-11-30" } ] }
}
```

Origen y reglas de cada bloque:

| Bloque | Fuente |
|---|---|
| `total_clientes` | `COUNT(*)` de `clientes` de la empresa |
| `ot_pendientes` | Órdenes `Abierta`, `En progreso`, `En espera` |
| `ot_atrasadas` | Pendientes con `fecha_prevista < hoy`, donde `hoy = (now() AT TIME ZONE e.zona_horaria)::date` (zona de la empresa, D15) |
| `mantenimientos_programados` | `v_mantenimientos` con `estado = 'Programado'` (el front cuenta `estado === 'Programado'`; decidir si incluye los ya vencidos: pendiente 4) |
| `servicios_realizados`, `ingresos_periodo` | Órdenes `Completada` con `fecha_cierre` dentro del período; `COUNT(*)` y `SUM(monto)` |
| `variacion` | % de cambio contra el período anterior de igual largo; `null` si no hay base de comparación. Hoy el front los muestra fijos (decisión pendiente 12) |
| `mensual` | `v_resumen_mensual`, últimos 7 meses, orden `mes ASC`. `mes` es el primer día del mes |
| `ordenes_por_estado` | `GROUP BY estado`, **incluyendo los 5 estados con total 0** |
| `ultimas_ordenes` | `v_ordenes`, 6 más recientes |
| `proximos_mantenimientos` | `v_mantenimientos` con `estado_actual <> 'Realizado'`, por `fecha_proximo ASC`, 5 |
| `rendimiento_tecnicos` | `v_tecnicos` por `rendimiento DESC`, 6 |
| `actividad_reciente` | `bitacora` de la empresa, 5 más recientes; `quien` = `usuarios.nombre` o `"Sistema"` si `usuario_id` es nulo; `que` = `descripcion` |
| `tareas` | `actividades`: totales, completadas y las 4 pendientes (`estado <> 'Completada'`) más próximas |

Todas las fechas de "hoy" de esta sección (atrasadas, `estado_actual`, cierres) usan la zona de la empresa (`empresas.zona_horaria`), no UTC (D15). El saludo y el nombre de la empresa los toma el front de `GET /auth/yo`; no van acá.

### 5.2 `GET /calendario?desde=YYYY-MM-DD&hasta=YYYY-MM-DD`

Ambos parámetros obligatorios, `desde <= hasta`, rango máximo 62 días (si no, 400). Fuente: `v_calendario` filtrada por `empresa_id` y `fecha BETWEEN desde AND hasta`, orden `fecha ASC`.

```json
[ { "fecha": "2026-11-30", "titulo": "Split 18.000 BTU · EQ-100", "tipo": "Mantenimiento" },
  { "fecha": "2026-11-30", "titulo": "Visita técnica — Hotel Andino", "tipo": "Actividad" },
  { "fecha": "2026-12-02", "titulo": "OT-2474 · Frigorífico La Pampa", "tipo": "Orden" } ]
```

`tipo`: `Mantenimiento`, `Actividad`, `Orden` (el front lo usa como clave de color). La vista ya excluye las órdenes `Completada`/`Cancelada` y las sin `fecha_prevista`; incluye todos los mantenimientos y actividades, sea cual sea su estado (igual que el front actual). El front pedirá un mes por vez al navegar. El rango lo manda el front, así que la zona horaria no interviene: `v_calendario` no usa fecha de hoy y no cambia con D15.

### 5.3 `GET /reportes?meses=12`

`meses`: entero 1 a 24 (def. 12). Acota solo `ingresos_gastos`.

```json
{
  "kpis": { "ordenes_totales": 24, "completadas": 6, "tasa_completitud": 25, "facturado": 3450000, "ticket_promedio": 575000 },
  "ingresos_gastos": [ { "mes": "2026-11-01", "servicios": 6, "ingresos": 3450000, "gastos": 0 } ],
  "ordenes_por_estado": [ { "estado": "Completada", "total": 6 } ],
  "carga_por_tecnico": [ { "id": 3, "nombre": "Diego Ruiz", "ordenes_activas": 5, "rendimiento": 97 } ],
  "servicios_activos": [ { "id": 1, "nombre": "Mantenimiento preventivo A/A", "precio": 180000 } ]
}
```

| Bloque | Fuente |
|---|---|
| `kpis` | Sobre `ordenes_trabajo` de la empresa: total; completadas; `tasa_completitud` = `completadas / total * 100` redondeado a entero (0 si no hay órdenes); `facturado` = `SUM(monto)` de completadas; `ticket_promedio` = `facturado / completadas` redondeado (0 si no hay completadas) |
| `ingresos_gastos` | `v_resumen_mensual`, últimos `meses`, `mes ASC`. El mes sale de `fecha_cierre`, que el trigger fija con la zona de la empresa (D15) |
| `ordenes_por_estado` | Igual que en el dashboard (con los 5 estados) |
| `carga_por_tecnico` | `v_tecnicos` por `ordenes_activas DESC` |
| `servicios_activos` | `servicios` con `estado = 'Activo'` |

---

## 6. Diferencias a resolver

Contraste entre el esquema (`gesnova_postgres.sql`) y el front actual. La columna "Propuesta" es lo que asume esta guía; la corrección de pantallas la hace el front, el cambio de esquema (si lo hubiera) lo coordina el database-architect.

| # | Diferencia | Propuesta |
|---|---|---|
| D1 | **Texto libre vs FK.** El front guarda como texto: `cliente` (órdenes, equipos, mantenimientos), `tecnico` (órdenes, mantenimientos), `equipo` (mantenimientos), `responsable` (actividades, sucursales), `especialidad` (técnicos), `rubro` (proveedores), `categoria` (servicios, equipos), `rol` (usuarios). La base exige FK | La API recibe ids (`cliente_id`, ...) y devuelve también el nombre. El front cambia esos campos a selects que cargan las listas de cada módulo |
| D2 | **Nombres de campo.** Front → base: `alta` → `fecha_alta`; `apertura` → `fecha_apertura`; `prevista` → `fecha_prevista`; `proximo` → `fecha_proximo`; `ultimo` → `fecha_ultimo`; `ordenes` → `ordenes_activas`; `ultimoAcceso` → `ultimo_acceso`; `especialidad`/`rubro` → `categoria_id` | La API usa los de la base; el front hace el mapeo en una capa fina |
| D3 | **Categorías no coinciden entre pantallas.** Servicios acepta 7 (incluye `Consultoría`, no `Ferretería`); Equipos acepta 6 (sin `Consultoría` ni `Ferretería`); Técnicos acepta 6 (sin `Consultoría` ni `Ferretería`); Proveedores acepta 5 (incluye `Ferretería`, no `Plomería`, `Ascensores` ni `Consultoría`). La base tiene **una sola** tabla `categorias` | Sembrar las 8 y que la API valide solo existencia; cada pantalla sigue ofreciendo su subconjunto. Si se quiere restringir por módulo, hace falta una columna nueva (pendiente 6) |
| D4 | **`username` obligatorio en la base** (`usuarios.username`, único, ≥3, sin espacios ni `@`) pero el formulario de usuarios del front **no lo pide** | El front agrega el campo `username` al formulario de alta de usuarios |
| D5 | **Mantenimiento pide `cliente`** en el formulario, pero la base no lo guarda: sale del equipo | El front quita el campo y muestra el cliente del equipo elegido |
| D6 | **Técnicos: `ordenes` es editable** en el front; en la base es calculado (`v_tecnicos.ordenes_activas`) | Solo lectura; se quita del formulario |
| D7 | **Estado `Vencido` de mantenimiento**: es un valor permitido del `CHECK` (editable) y además la vista calcula `estado_actual` por fecha. El front trata `estado` como un único campo | El front muestra/filtra con `estado_actual`; ver pendiente 4 |
| D8 | **Órdenes: `fecha_cierre`** existe en la base y no en el front | Solo lectura (trigger). El front no la envía; puede mostrarla |
| D9 | **Órdenes: `tecnico` vacío**: el front usa `""`/`undefined`, la vista devuelve el texto `"Sin asignar"` | Se usa `tecnico_id` (`null`) como fuente de verdad |
| D10 | **Número de orden**: el front lo tipea; la base lo exige único por empresa y la empresa tiene `prefijo_ot`. (El código de producto sigue tipeándose: sin cambio) | Resuelto (decisión 2): lo genera el servidor (4.9). El front deja de enviarlo y de editarlo |
| D11 | **Sucursales: `responsable`** es texto en el front (`Lucía Benítez`) y FK a `usuarios` en la base (el responsable debe ser un usuario del sistema) | Select de usuarios; se permite `null` |
| D12 | **Dashboard con valores fijos**: `servicios_realizados` (221), `ingresos` (142 000 000), variaciones y sparklines están escritos a mano en `index.tsx`; el selector de período (7d/30d/90d/1y) no filtra nada; `monthly` usa etiquetas (`May`, `Jun`) y la vista devuelve fechas | El endpoint `/dashboard` los calcula; el front formatea el mes. Sparklines: pendiente 12 |
| D13 | **Ids**: texto (`c1`, UUID corto) en el front, `BIGINT` en la base | Ver 1.5 |
| D14 | **`v_mantenimientos` devuelve `tecnico` nulo** sin asignar, mientras `v_ordenes` devuelve `"Sin asignar"` | Se respeta cada vista; el front muestra `—` o `Sin asignar` según el módulo |
| D15 | **Fechas "hoy" en UTC**: `CURRENT_DATE` en `v_mantenimientos` (`estado_actual`) y en el trigger `fn_ot_fecha_cierre`; `DEFAULT CURRENT_DATE` en `clientes.fecha_alta` y `ordenes_trabajo.fecha_apertura`. La empresa define `zona_horaria` (en Oracle, `TRUNC(SYSDATE)` tiene el mismo problema) | Decidido (decisión 9). Cambio en ambos scripts. En `v_mantenimientos`: unir `empresas` (alias `emp` por `m.empresa_id`) y usar `(now() AT TIME ZONE emp.zona_horaria)::date` en lugar de `CURRENT_DATE`. En el trigger: `NEW.fecha_cierre := COALESCE(NEW.fecha_cierre, (now() AT TIME ZONE (SELECT zona_horaria FROM empresas WHERE empresa_id = NEW.empresa_id))::date)`. Oracle: `TRUNC(CAST(SYSTIMESTAMP AT TIME ZONE emp.ZONA_HORARIA AS DATE))` en lugar de `TRUNC(SYSDATE)`, en la vista y en el trigger. Los `DEFAULT` quedan de respaldo: el backend siempre envía las fechas. No verificado contra una base: probar en una de prueba antes de aplicar. Cambio de esquema pendiente 17 |
| D16 | **Usuario sin rol**: `usuarios.rol_id` es `NOT NULL` en ambos scripts (`database/gesnova_postgres.sql`, línea 53; `database/gesnova_oracle.sql`, línea 67). La decisión de 16/12/2026 necesita usuarios sin rol | **Cambio de esquema**: quitar el `NOT NULL` de `rol_id` en el `CREATE TABLE` de los dos scripts (Oracle: `ROL_ID NUMBER`). La FK sigue valiendo con NULL. Hasta que se apruebe (pendiente 17), el alta sin `rol_id` no puede funcionar |
| D17 | **Cambio de clave obligatorio**: no hay columna `cambiar_clave`. Existen `provisoria_hash` y `provisoria_vence_en`, pero la decisión guarda la clave provisoria en `password_hash`, como el registro | **Cambio de esquema**: agregar `usuarios.cambiar_clave` (Postgres: `BOOLEAN DEFAULT FALSE NOT NULL`; Oracle: `NUMBER(1) DEFAULT 0 NOT NULL` con `CHECK (... IN (0, 1))`, y el backend lo expone como booleano). Con esta decisión, `provisoria_hash` y `provisoria_vence_en` quedan sin uso según el esquema: database-architect decide si se eliminan (la implementación del login no se ve desde esta guía). Pendiente 17 |
| D18 | **Alta de usuario en el formulario**: el formulario actual pide la clave y la API ya no la acepta (400); el alta ahora genera la provisoria | El front quita el campo clave, agrega `username` (D4), hace opcional el rol (sin rol = `null`), muestra `correo_enviado` y, si es `false`, indica que se reintente con «Restablecer clave» (pendiente 18) |

**Estado en el front (16/12/2026, leído en `src/routes/`):**

- Resueltas: D1 (los selects de FK usan `optionsFrom` y guardan el id; salvo rol de usuarios y responsable de sucursales), D3 (las categorías vienen de `GET /categorias`), D5 (mantenimiento no pide cliente), D6 (`ordenes_activas` no está en el formulario), D8 (`fecha_cierre` no se envía), D9 y D14 (se muestra "Sin asignar"), D10 (el formulario de órdenes no tiene `numero`), D12 (dashboard, calendario y reportes consumen la API), D13 (ids numéricos en `/ordenes/$id`).
- Pendientes en el front: D4 y D18 (`usuarios.tsx` es un placeholder: no hay alta, `username` ni clave provisoria) y D11 (`empresas.tsx` muestra la columna Responsable, pero el formulario no tiene el campo).
- D2: parcial; las columnas usan los nombres que devuelve la API (`especialidad`, `rubro`). No se verificó pantalla por pantalla.

Los valores de los `CHECK` de estado, tipo, prioridad y frecuencia **coinciden exactamente** con los `options` y `filterOptions` del front en todos los módulos revisados (clientes, técnicos, servicios, órdenes, equipos, mantenimientos, inventario, proveedores, sucursales, usuarios, actividades); no hay diferencias de tildes ni mayúsculas.

---

## 7. Decisiones pendientes

| # | Tema | Recomendación de esta guía | Quién decide |
|---|---|---|---|
| 1 | Matriz de permisos por rol (1.9). Lo ya decidido (asignación de roles, usuario sin rol, cambio de clave) está en «Decisiones tomadas» | Aplicar al menos: `usuarios` y `PATCH /empresa` solo Administrador; Solo lectura sin escritura | Jose |
| 3 | ¿Validar transiciones de estado de una orden (por ejemplo, no reabrir una `Completada`)? | No en la v1 | Jose |
| 4 | Mantenimiento: ¿el front usa `estado_actual`? ¿`mantenimientos_programados` del dashboard cuenta también los vencidos? ¿Se permite guardar `estado = 'Vencido'` a mano? | Usar `estado_actual`; permitirlo (el esquema lo admite) | Jose / front |
| 5 | Unicidad de negocio no definida en el esquema (nombre o email de cliente, de proveedor, de técnico, nombre de servicio) | No inventarla; si hace falta, que la defina el database-architect (`UNIQUE (empresa_id, ...)`) | database-architect |
| 6 | Catálogos: ¿se pueden crear categorías propias por empresa? ¿Se restringe la categoría por módulo (D3)? | Catálogo global fijo y solo lectura en la v1 | database-architect |
| 7 | Gastos y notificaciones: ¿se hacen pantallas y endpoints? Sin gastos, los reportes muestran 0 | Gastos: sí, es lo más corto (4.13); notificaciones: según diseño del header | Jose |
| 8 | Al marcar un mantenimiento `Realizado`: ¿se actualiza `fecha_ultimo` y se reprograma `fecha_proximo` según `frecuencia`? | No inventarlo; hoy es manual | Jose |
| 11 | Borrado físico de usuarios | No; solo suspender | Jose |
| 12 | Variaciones (%) y sparklines del dashboard: ¿se calculan contra el período anterior, o se quitan? | `variacion` contra el período anterior (`null` si no se puede); sparklines fuera de la v1 | Jose / front |
| 13 | Paginación del servidor (1.6) | Fuera de la v1 | Jose |
| 14 | Tecnología de acceso a datos (SQL directo, ORM, repositorios): no se agrega ninguna dependencia nueva sin aprobación | Usar lo que ya usa el backend | Jose |
| 15 | Recuperación de contraseña olvidada (no hay flujo de "olvidé mi clave" en la guía) | **Decidida (T8):** la restablece un Administrador; sin recuperación por cuenta propia | Jose |
| 16 | **No por ahora (T9).** Proveedor de correo (SMTP, Resend, etc.) y plantilla del mail de alta y de restablecimiento | Hoy no hay proveedor ni plantilla: no se agrega dependencia ni se implementa envío sin aprobación. Mientras tanto, `correo_enviado: false` (4.12). Credenciales del proveedor solo en variables de entorno, nunca en el repo | Jose |
| 17 | Aprobar los cambios de esquema en ambos scripts: `usuarios.rol_id` admite NULL (D16), `usuarios.cambiar_clave` (D17), `empresas.ot_ultimo_numero` (4.9) y la zona horaria en vistas y trigger (D15) | Los coordina el database-architect; no se ejecutan contra Neon | Jose / database-architect |
| 18 | **Correo fallido en el alta** (4.12, T4): ¿el usuario se crea igual y el admin reintenta con «Restablecer clave»? Hoy es lo que ocurre mientras la 16 esté abierta | Sí: se crea con `correo_enviado: false` y el admin reintenta con restablecer (propuesta, sin confirmar) | Jose |
| 19 | **Cambio de clave propio** (T2): ¿se mantiene la sesión actual y se cierran las demás? | Sí: mantener la actual y cerrar las demás (propuesta, sin confirmar) | Jose |
| 20 | **Restablecer clave de otro usuario** (T3, 4.12): ¿se cierran sus sesiones en la misma transacción? | Sí: `DELETE FROM sesiones WHERE usuario_id = $1` (propuesta, sin confirmar) | Jose |
| 21 | **Intentos fallidos en cambiar-clave** (4.12): ¿la clave actual incorrecta cuenta para el bloqueo por intentos fallidos, igual que en el login? | Sí: cuenta como intento fallido; la respuesta es 400, nunca 401 (propuesta, sin confirmar) | Jose |
| 22 | **Textos de error «propuestos»** (4.12): «Para cambiar tu propia clave usá la opción de cambio de clave»; «No podés quitarte el rol de Administrador: sos el último administrador activo de la empresa»; «La nueva clave debe ser distinta de la actual»; «La clave actual no es correcta» | Usarlos tal cual; si Jose los cambia, se actualizan en la guía y en el backend | Jose |
| 23 | **Orden de comprobación en 1.9** (propuesta): ¿401 (sesión) → cambio de clave pendiente → sin rol → permiso del rol? | Sí: ese orden, para que quien tiene una clave provisoria vea primero el pedido de cambiarla (propuesta, sin confirmar) | Jose |

### Decisiones tomadas (16/12/2026)

Antes eran pendientes; ahora están decididas y se aplican en las secciones indicadas. Las marcadas "recomendado", "propuesta" o "propuesto" no están confirmadas por Jose: las que tienen «pendiente N» están en la sección 7 (pendientes 18 a 23) y el backend no las implementa sin su OK.

| # | Antes | Decisión | Dónde se aplica |
|---|---|---|---|
| T1 | Pendiente 10 | **Alta sin autorregistro.** `POST /auth/registro` solo crea empresa y Administrador. Un Administrador da de alta a cada usuario (nombre, username, email y rol opcional). El servidor genera la clave provisoria, pone `cambiar_clave = true`, envía el correo (**pendiente 16**: sin proveedor elegido responde `correo_enviado: false`) y nunca devuelve ni registra la clave | 4.12, D18 |
| T2 | Pendiente 10 | **Primer ingreso.** El login responde normal con `usuario.cambiar_clave: true`. Hasta cambiarla, solo `GET /auth/yo`, `POST /auth/logout` y `POST /auth/cambiar-clave`. Al cambiarla, `cambiar_clave = false`, se cierran las demás sesiones y se mantiene la actual (propuesta, **pendiente 19**) | 1.9, 4.12 |
| T3 | Pendiente 10 | **Restablecer.** `POST /usuarios/:id/restablecer-clave` (solo Administrador) genera otra provisoria, vuelve a poner `cambiar_clave = true` y envía el correo (**pendiente 16**). Cierre de sesiones previas: propuesta, **pendiente 20** | 4.12 |
| T4 | Pendiente 10 | **Correo fallido** (propuesta, **pendiente 18**). El usuario se crea igual; la respuesta trae `correo_enviado: false` y el admin reintenta con restablecer | 4.12 |
| T5 | Pendiente 1 (en parte) | **Roles.** Los asigna un Administrador con `PATCH /usuarios/:id`. Usuario sin rol: puede entrar y ve solo el aviso (403 con mensaje fijo). Solo Administradores crean usuarios, asignan roles, suspenden y restablecen claves. Un Administrador no puede quitarse el rol si es el último activo (409). La matriz completa sigue pendiente (1) | 1.9, 4.12, D16 |
| T6 | Pendiente 2 | **El servidor genera `numero`**: `prefijo_ot` + correlativo por empresa con `UPDATE empresas ... RETURNING` dentro de la transacción (sin huecos). El `POST` con `numero` da 400 y el `PATCH` no lo edita | 4.1, 4.9, D10 |
| T7 | Pendiente 9 | **Zona horaria.** "Hoy", atrasados, `estado_actual` y cierres usan `empresas.zona_horaria`, no UTC. Cambio en vistas y trigger, en ambos scripts | 1.5, 5, D15 |
| T8 | Pendiente 15 | **Contraseña olvidada: la restablece un Administrador** desde Usuarios (`POST /usuarios/:id/restablecer-clave`). No hay recuperación por cuenta propia. El login muestra «¿Olvidaste tu contraseña?» con esa indicación y, para el único administrador, el enlace a soporte. Recomendado: al menos dos Administradores activos por empresa | Login (front), 4.12 |
| T9 | Pendiente 16 | **Envío de correo desde el sistema: no por ahora.** Sin proveedor ni dependencia; `correo_enviado: false` y la clave se comunica a mano | 4.12 |

---

## 8. Checklist de pruebas

### 8.1 Por cada módulo (copiar y completar)

- [ ] Sin token: `GET`, `POST`, `PATCH` y `DELETE` dan 401.
- [ ] `POST` válido: 201 con el objeto completo (con joins), ids numéricos, montos como número.
- [ ] `POST` sin cada campo obligatorio: 400 con el nombre del campo; campo obligatorio solo con espacios: 400.
- [ ] `POST` con un campo extra (`foo`) y con `empresa_id`: 400 `El campo "..." no está permitido`.
- [ ] `POST` con estado/tipo/prioridad fuera de lista, con otra tilde o mayúscula: 400.
- [ ] Números negativos, texto en un número, más de 2 decimales, valor sobre el rango; fechas inválidas (`2026-02-31`, `''`): 400.
- [ ] Texto más largo que el `VARCHAR`: 400 (no 500).
- [ ] Opcionales vacíos (`""`) se guardan como `null`.
- [ ] Duplicados (donde el esquema los define): 409 con mensaje; el mismo código en **otra** empresa se acepta.
- [ ] FK inexistente: 400; FK de **otra empresa**: 400 con el mismo mensaje.
- [ ] `GET` lista: solo filas de la empresa; orden definido; vacío = `[]` y 200.
- [ ] `GET /:id`: 200; id inexistente: 404; id no numérico (`abc`): 400.
- [ ] `PATCH` parcial: cambia solo lo enviado; `{}` da 400; campo de solo lectura (`id`, `creado_en`, `fecha_cierre`, `alerta`, `ordenes_activas`, nombre unido): 400.
- [ ] `DELETE`: 204 y luego 404; con registros asociados: 409 con el mensaje del módulo (no 500).
- [ ] La respuesta de error es `{ "error": "..." }` sin `statusCode` en todos los casos, incluido 404 y JSON malformado.
- [ ] Bitácora: el alta (y lo que corresponda) genera su fila en la misma transacción; si el `POST` falla, no queda fila.

### 8.2 Prueba multi-tenant (obligatoria en cada módulo)

1. Registrar dos empresas, **A** y **B** (`/auth/registro`), y loguear a un usuario de cada una para tener dos tokens.
2. Con el token de A, crear un registro del módulo (y, si tiene FK, los registros padre de A).
3. Con el token de B:
   - `GET /recurso`: no incluye el registro de A.
   - `GET /recurso/:id_de_A`: **404**.
   - `PATCH /recurso/:id_de_A`: **404**, y verificar con el token de A que el registro no cambió.
   - `DELETE /recurso/:id_de_A`: **404**, y verificar con el token de A que sigue existiendo.
   - `POST` con una FK que apunta a un registro de A (`cliente_id`, `tecnico_id`, `equipo_id`, `responsable_id`, `usuario_id`): **400**.
   - `POST` con `empresa_id` de A en el body: **400** (campo no permitido).
4. Los códigos únicos por empresa (`codigo`, `numero`) se pueden repetir entre A y B; los globales (`username`, `email`, `ruc`) no.
5. `GET /dashboard`, `/calendario` y `/reportes` con el token de B no reflejan nada de A (probar con A con datos y B vacía: todo en 0 o `[]`).

### 8.3 Específicos

| Módulo | Pruebas extra |
|---|---|
| Empresa | `PATCH` con moneda o zona inválida: 400; `ruc` repetido de otra empresa: 409; rol no Administrador: 403 (si ya se aplica el guard); no existe `POST`/`DELETE` |
| Sucursales | `responsable_id` de otra empresa: 400; `empleados` negativo o decimal: 400 |
| Clientes | Borrar con equipos u órdenes: 409; sin ellos: 204 |
| Proveedores / Servicios | `categoria_id` inexistente: 400; `precio` negativo: 400 |
| Técnicos | `rendimiento` 101: 400; `usuario_id` ya vinculado: 409; `ordenes_activas` cambia al abrir/completar órdenes; borrar con actividades: 409; borrar con órdenes: 204 y las órdenes quedan `Sin asignar` |
| Productos | `codigo` repetido: 409; `alerta` = `Stock bajo` cuando `stock <= minimo`; bitácora solo en la transición |
| Equipos | `codigo` repetido: 409; borrar con mantenimientos: 204 y los mantenimientos desaparecen |
| Órdenes | `fecha_cierre` se completa al pasar a `Completada` y vuelve a `null` al reabrir; `tecnico_id` null: `tecnico = "Sin asignar"`; `fecha_prevista < fecha_apertura`: 400; `numero` en el `POST`: 400; dos `POST` simultáneos dan números distintos y consecutivos; uno que falla no deja hueco |
| Mantenimientos | Enviar `cliente`: 400; `estado_actual = Vencido` con `Programado` y fecha pasada; borrar el equipo borra el plan; `estado_actual` sigue la fecha de la zona de la empresa, no la de UTC (probar en una hora en que difieran) |
| Actividades | `tecnico_id` de otra empresa: 400; `responsable` en la salida |
| Usuarios | Respuesta **sin** hashes (verificar el JSON completo); `username` con espacio o `@`: 400; `username`/`email` repetidos (distintas mayúsculas) incluso entre empresas: 409; suspender borra las sesiones y el token anterior da 401; no se puede suspender a uno mismo ni quitarse el rol siendo el último Administrador: 409; reactivar limpia intentos y bloqueo; la clave provisoria no aparece en la respuesta ni en logs; `clave` en el `POST`: 400; `rol_id` omitido: el usuario queda sin rol (403 al operar) |
| Dashboard / calendario / reportes | `periodo` o rango inválido: 400; con datos sembrados, los totales coinciden con un `SELECT` manual; los 5 estados aparecen aunque tengan 0; `ot_atrasadas` y `fecha_cierre` usan la fecha de la zona de la empresa |

### 8.3.1 Acceso, clave y correo (obligatorio antes de cerrar el paso 0 y el módulo 12)

- [ ] Usuario sin rol: 403 con el mensaje de 1.9 en todas las rutas salvo `/auth/yo`, `/auth/logout` y `/auth/cambiar-clave`; `/auth/yo` da 200.
- [ ] Usuario con `cambiar_clave = true`: mismo bloqueo, con el mensaje "Tenés que cambiar tu contraseña antes de continuar"; el login responde con `cambiar_clave: true`.
- [ ] Cambio de clave: clave actual incorrecta da 400 (nunca 401); igual a la actual, 400; fuera de la política, 400; éxito: 204, `cambiar_clave` vuelve a `false`, las otras sesiones dan 401 y la actual sigue válida. Pendientes 19, 21 y 22 (sección 7): verificar solo lo que se confirme.
- [ ] Alta: 201 con `correo_enviado`; la clave provisoria no aparece en el JSON ni en los logs (buscarla en la salida de los tests); con el envío simulado fallando: 201 y `correo_enviado: false`. El envío real depende de la pendiente 16; la conducta ante el fallo, de la pendiente 18.
- [ ] Restablecer: 403 para quien no es Administrador; la provisoria anterior deja de servir; `cambiar_clave` vuelve a `true`. Cierre de las sesiones previas: pendiente 20.
- [ ] Último Administrador: 409 al quitarse el rol; con otro Administrador activo: 200.
- [ ] `POST /usuarios` con `clave`: 400 `El campo "clave" no está permitido`. `POST /ordenes` con `numero`: 400.
- [ ] Concurrencia de `numero`: 20 altas simultáneas en la misma empresa dan 20 números distintos y sin huecos; una transacción que falla no consume número.
- [ ] Zona horaria: con datos cuyas fechas difieren entre UTC y la zona de la empresa, `estado_actual`, `ot_atrasadas` y `fecha_cierre` coinciden con la fecha de la zona.

### 8.4 Cierre de cada módulo

- [ ] Build y lint del backend sin errores.
- [ ] Tests e2e de 8.1, 8.2 y 8.3 pasan.
- [ ] Revisión del security-engineer en todo cambio de autenticación o de acceso a datos (este paquete entero).
- [ ] Probado desde el front contra el servidor real, con CORS (`PATCH` y `DELETE` incluidos).

---

## 9. Cómo lo consume el front

Desde el 16/12/2026 el front ya consume la API. Cada pantalla es un `CrudPage` con `ruta="/recurso"`
y usa `useRecurso(ruta)` (React Query sobre `api<T>()` de `src/lib/api.ts`, que manda
`X-Gesnova-Token`, trata 204 como vacío y cierra la sesión ante un 401). La versión demo usaba
`useCollection` con `localStorage` y ya no existe. La tabla muestra qué llamada hace cada operación:

| Operación del front (antes: `useCollection`, demo) | Llamada real (ahora) |
|---|---|
| `items` | `useQuery` sobre `GET /recurso` (clave `["api", usuario, ruta]`); el front sigue buscando, filtrando y paginando en el cliente, por eso la v1 devuelve todo |
| `add(item)` | `useMutation` → `POST /recurso`; al éxito invalida toda la caché de la API y muestra el toast |
| `update(id, patch)` | `useMutation` → `PATCH /recurso/:id` con **solo** los campos cambiados |
| `remove(id)` | `useMutation` → `DELETE /recurso/:id`; el mensaje de un 409 se muestra tal cual en un toast de error |
| Seeds de `mock.ts` | Borrados. Las listas vacías muestran el estado vacío |

Lo que conviene mantener de las respuestas, y por qué:

- **Un array plano** en las listas y **el objeto completo** en `POST`/`PATCH`: la tabla se refresca con esa fila sin otra consulta.
- **`id` numérico** como clave en todas las filas, y **los nombres unidos** (`cliente`, `tecnico`, `categoria`, `responsable`, `equipo`) junto a los ids: las columnas y la búsqueda del front trabajan sobre el texto; los formularios usan los ids.
- **Campos de solo lectura** (`alerta`, `ordenes_activas`, `estado_actual`, `fecha_cierre`) en la respuesta pero fuera de los formularios.
- **Mensajes `{ "error": "..." }`** en español para 400, 401, 403, 404 y 409: el front los muestra directamente. Los campos de los formularios de selección (FK) se llenan con `GET /categorias`, `GET /roles` y las listas de cada módulo.
- Un cambio de forma (renombrar un campo, pasar a `{ items, total }`) rompe pantallas: se coordina antes.

Usuarios y acceso (decisiones del 16/12/2026; en el front, pendiente: `usuarios.tsx` solo muestra el usuario actual y no existe el cambio de clave):

- Alta de usuarios sin campo de clave. Si `correo_enviado` es `false`, mostrar el aviso y la acción para reintentar con restablecer clave (pendiente 18).
- Si `usuario.cambiar_clave` es `true` (en el login o en `GET /auth/yo`), llevar a la pantalla de cambio de clave antes que a cualquier otra. Solo `POST /auth/cambiar-clave` y logout.
- Usuario sin rol: mostrar el aviso con el mensaje del 403 de 1.9, no un error genérico, y no mostrar menús operativos.
- `numero` de orden: no se envía ni se edita; se muestra lo que devuelve el `POST`.
- El cliente cierra la sesión ante cualquier 401 (`src/lib/api.ts`), así que el formulario de cambio de clave no debe recibir 401 por una clave actual incorrecta: el backend responde 400 (sección 4.12).

Migración sugerida del front: pantalla por pantalla, en el mismo orden de la sección 3, probando cada una contra el servidor antes de pasar a la siguiente. Las pantallas con selects de FK (órdenes, equipos, mantenimientos, actividades, técnicos, sucursales) dependen de que antes estén sus módulos padre.

---

## 10. Prompt para la sesión del backend

Pegá esto en la sesión de Claude Code del repo del backend, junto con esta guía (o con su contenido).

```text
Sos un desarrollador backend senior. Trabajás en el backend de GESNOVA (NestJS + Node + REST,
PostgreSQL en Neon, prefijo /api). Respondé siempre en español.

Contexto: ya están implementados auth (registro, login, /auth/yo, logout), el token opaco
en X-Gesnova-Token, las sesiones en tabla y el rechazo de campos extra con 400. Tu tarea es
implementar los CRUDs del sistema siguiendo, punto por punto, la guía "guia-backend-cruds.md"
(te la pego o la tenés en el repo). La guía define el contrato de cada endpoint, las
validaciones, los errores, el orden y las pruebas. No inventes nada que la guía no diga: lo
marcado como "Decisión pendiente" se me consulta antes de implementarlo. Lo de la sección 7, «Decisiones tomadas», se implementa tal como está escrito, salvo lo marcado con «pendiente N»: las pendientes 16 a 23 se consultan antes de implementar cualquiera de ellas.

Reglas que no se negocian:
1. empresa_id sale SIEMPRE de la sesión del servidor; nunca del body, la query ni un header.
   Toda consulta (incluidas las vistas) filtra por él. Un id de otra empresa responde 404.
2. Cada FK que llega en el body se valida contra la empresa de la sesión (400 si no existe
   o es de otra empresa, con el mismo mensaje).
3. Errores siempre { "error": "mensaje en español" } (400, 401, 403, 404, 409, 500), nunca
   el formato Nest ni el mensaje crudo de PostgreSQL. Los borrados con registros asociados
   responden 409 (mapear el error 23503).
4. Nombres de campo en snake_case como la base; la PK se expone como "id". Ids y montos como
   número JSON (convertir BIGINT y NUMERIC que devuelve pg).
5. No cambies el esquema (los cambios de las secciones 4.9 y 6 se aprueban antes) ni agregues dependencias sin mi aprobación. No ejecutes nada contra
   Neon ni contra ninguna base real sin mi aprobación explícita (incluidos los seeds).
   No hagas commit ni push.
6. Secretos solo en variables de entorno; no los imprimas ni los copies a ningún archivo.
7. Acceso: sin rol, 403 con el mensaje de 1.9; con `cambiar_clave = true`, solo `/auth/yo`, `/auth/logout` y `/auth/cambiar-clave`. La clave provisoria nunca se devuelve ni se loguea; el correo se envía después del commit, pero el proveedor no está elegido (pendiente 16): no implementes envío ni elijas proveedor, y responde `correo_enviado: false`.
8. Las pendientes 16 a 23 (sección 7) no se implementan sin consultarme: si una bloquea un módulo, frená y preguntá. No elijas por tu cuenta la opción recomendada.

Cómo trabajar:
- Primero ejecutá el "Paso 0" de la guía (CORS con PATCH/DELETE y localhost:8080, filtro
  global de excepciones, parseo de numéricos, helpers de errores de pg y de bitácora, guard de estado del usuario de 1.9).
  Mostrame qué cambiaste y esperá mi OK.
- Después, UN módulo por vez, en el orden de la sección 3. Para cada módulo: DTOs con lista
  blanca, repositorio (todos los métodos reciben empresaId), controlador, servicio, bitácora
  donde corresponda y los tests de la sección 8 (8.1, 8.2 multi-tenant y 8.3).
- Al terminar cada módulo, reportame: archivos modificados, el contrato de cada operación
  (entrada, salida, errores), cómo se garantiza el aislamiento por empresa, los comandos que
  corriste con su resultado real, y qué queda por verificar contra el servicio real. Después
  frená y esperá que te diga "siguiente".
- Antes de dar por terminado un módulo, pedí revisión de seguridad (acceso a datos y
  aislamiento multi-tenant).

Empezá por el Paso 0 y, cuando te dé el OK, por el módulo 0 (catálogos) y el módulo 1 (empresa).
```
