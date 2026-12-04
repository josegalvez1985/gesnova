# GESNOVA: API REST

API de GESNOVA sobre la base Oracle, expuesta con ORDS en Oracle APEX (oracleapex.com). El código está en [database/gesnova_api.sql](../database/gesnova_api.sql): 16 paquetes PL/SQL (`PKG_API`, `PKG_AUTH`, `PKG_GENERAL` y uno por tabla operativa) y el módulo ORDS `gesnova.api`.

> **Estado (04/12/2026): escrita, en revisión. No se ejecutó ni se probó contra la base.** Los ejemplos describen el comportamiento del código, no una prueba.

El modelo de datos está en [base-de-datos.md](base-de-datos.md). El frontend todavía no consume esta API: sigue con datos de demostración en `localStorage`.

## 1. Datos generales

- **URL base:** `https://oracleapex.com/ords/gesnova/api/` (esquema con alias `gesnova`, módulo `gesnova.api`).
- **Formato:** JSON en UTF-8. Las claves van en minúscula, como las devuelve la API.
- **Fechas:** `AAAA-MM-DD`. Las fechas de `creado_en` (bitácora y notificaciones) y `ultimo_acceso` (usuarios) llevan offset de zona horaria: `AAAA-MM-DDTHH:MI:SS+HH:MM`.
- **Fechas por defecto:** cuando un valor no viene (por ejemplo, la fecha de alta de un cliente), la API usa la fecha del servidor, en UTC.
- **Números:** números JSON, no texto.
- **Campos vacíos:** en `PUT` solo se modifican las claves enviadas. Un valor `null` o `""` deja el campo vacío.
- **Listas:** devuelven todos los registros de la empresa de la sesión, sin paginado.
- **Empresa:** siempre sale de la sesión. La API no acepta un `empresa_id` del cliente, y cada consulta filtra por `EMPRESA_ID`.

Ejemplo de ingreso y de un pedido con la sesión:

```sh
curl -X POST https://oracleapex.com/ords/gesnova/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"usuario": "admin", "clave": "<contraseña>", "recordar": false}'

curl https://oracleapex.com/ords/gesnova/api/clientes \
  -H "X-Gesnova-Token: <token>"
```

## 2. Autenticación

El ingreso es `POST auth/login` con `usuario` (nombre de usuario o correo; si contiene `@` se busca por correo), `clave` y `recordar` (opcional). Responde `200` con:

```json
{
  "token": "…",
  "vence_en": "2026-12-05T10:00:00-03:00",
  "usuario": { "id": 1, "nombre": "…", "username": "…", "email": "…", "rol": "Administrador", "empresa_id": 1, "empresa": "…", "cambiar_clave": false }
}
```

- **Token:** viaja en el header `X-Gesnova-Token` en todos los pedidos que requieren sesión. No hay cookies.
- **Duración:** 8 horas. Con `recordar: true`, 30 días.
- **Bloqueo:** 5 intentos fallidos bloquean el ingreso 15 minutos. Un ingreso correcto reinicia el contador. Los errores de `auth/clave` cuentan para el mismo bloqueo.
- **Contraseña provisoria:** vence a las 24 horas. Ingresar con ella **anula la contraseña definitiva anterior**. La sesión queda limitada a `auth/yo` y `auth/clave` (el resto de los endpoints que piden sesión responde `403`) hasta definir una nueva con `POST auth/clave`.
- **Ingreso con la definitiva:** anula la provisoria pendiente, si la hay.
- **Restablecimiento por el administrador:** `POST usuarios/:id/provisoria` anula la contraseña definitiva del usuario, cierra todas sus sesiones y devuelve una provisoria nueva. Hasta que el usuario la use y defina otra, no puede ingresar con la anterior.
- **Cambio de contraseña:** `POST auth/clave` con `{"actual", "nueva"}`. La nueva debe tener entre 8 y 100 caracteres, con letras y números, y ser distinta de la actual. Cierra las demás sesiones del usuario. Si la actual es incorrecta, responde `400` y cuenta como intento fallido: al quinto, se cierra la sesión actual y el ingreso queda bloqueado 15 minutos (`401`).
- **Mensaje de suspensión:** "cuenta suspendida" (`403`) solo aparece si la contraseña es correcta. Con contraseña incorrecta, siempre responde "Usuario o contraseña incorrectos".
- **Cierre:** `POST auth/logout` borra la sesión y responde `204`.
- **Suspensión:** al suspender una cuenta se borran sus sesiones. Un administrador no puede suspenderse ni cambiarse el rol a sí mismo (`409`).

Las contraseñas se guardan con SHA-256 con sal y 5000 iteraciones (`STANDARD_HASH`). El token se guarda en la base solo como su SHA-256.

## 3. Formato de respuestas y errores

| Código | Cuándo |
| --- | --- |
| `200` | Lista u objeto (`GET`, `PUT`, `POST auth/*`) |
| `201` | Objeto creado (`POST` de un recurso) |
| `204` | Sin cuerpo (`DELETE`, `auth/logout`) |
| `400` | Dato inválido, obligatorio faltante, JSON inválido o referencia inexistente en la empresa |
| `401` | Sin sesión, sesión vencida, credenciales incorrectas o ingreso bloqueado |
| `403` | El rol no alcanza, falta definir la contraseña definitiva, o la cuenta está suspendida (solo con contraseña correcta) |
| `404` | El registro no existe o no pertenece a la empresa |
| `409` | Duplicado (por ejemplo, correo o usuario repetido) o registro con datos asociados que impide borrarlo |
| `429` | Otro pedido en curso sobre el mismo registro (por ejemplo, ingreso y cambio de clave en paralelo). Reintentar en unos segundos |
| `500` | Error interno; el mensaje incluye el código ORA |

Todos los errores tienen el cuerpo `{"error": "mensaje"}`. Los mensajes están en español.

## 4. Permisos por rol

La API tiene tres niveles: lectura, escritura y administración. Los roles vienen de la tabla `ROLES` (ver [base-de-datos.md](base-de-datos.md)).

La escritura está en una lista blanca: **Administrador, Supervisor, Técnico y Administrativo** escriben. Cualquier otro rol, incluido "Solo lectura", solo consulta. La administración (usuarios y empresa) queda solo para Administrador.

| Acción | Solo lectura | Supervisor, Técnico, Administrativo | Administrador |
| --- | --- | --- | --- |
| Consultar (todos los `GET`) | Sí | Sí | Sí |
| Crear, modificar y borrar datos operativos | No | Sí | Sí |
| Marcar notificaciones como leídas (`PUT notificaciones/:id`) | Sí | Sí | Sí |
| Crear, modificar y borrar usuarios; generar provisorias | No | No | Sí |
| Modificar datos de la empresa (`PUT empresa`) | No | No | Sí |

Notas:

- La API no distingue entre Supervisor, Técnico y Administrativo: los tres tienen los mismos permisos.
- Marcar una notificación como leída es la excepción a "Solo lectura solo consulta": el `PUT` está abierto a todos los roles. Ver [pendientes](#7-pendientes-y-limitaciones).
- `ROLES` y `CATEGORIAS` son globales: solo se leen por API.

## 5. Endpoints

Son 77 endpoints: 13 recursos con 5 cada uno (65), 4 de autenticación, 1 de provisoria y 7 de consulta y configuración.

### Autenticación

| Endpoint | Método | Permiso |
| --- | --- | --- |
| `auth/login` | `POST` | Sin sesión |
| `auth/logout` | `POST` | Cualquier sesión |
| `auth/yo` | `GET` | Cualquier sesión, incluso con provisoria |
| `auth/clave` | `POST` | Cualquier sesión, incluso con provisoria |

### Recursos (CRUD)

Cada recurso tiene `GET` (lista), `POST` (crea, responde `201`), `GET :id`, `PUT :id` (modifica, responde `200`) y `DELETE :id` (responde `204`).

| Recurso | Lectura | Escritura (`POST`, `PUT`, `DELETE`) |
| --- | --- | --- |
| `sucursales` | Todos | No Solo lectura |
| `tecnicos` | Todos | No Solo lectura |
| `clientes` | Todos | No Solo lectura |
| `proveedores` | Todos | No Solo lectura |
| `servicios` | Todos | No Solo lectura |
| `equipos` | Todos | No Solo lectura |
| `ordenes` | Todos | No Solo lectura |
| `mantenimientos` | Todos | No Solo lectura |
| `productos` | Todos | No Solo lectura |
| `actividades` | Todos | No Solo lectura |
| `gastos` | Todos | No Solo lectura |
| `notificaciones` | Todos (propias y generales) | `POST` y `DELETE`: no Solo lectura. `PUT`: todos, y solo acepta el campo `leida` |
| `usuarios` | Todos | Solo Administrador |

Un `DELETE` sobre un registro con datos asociados responde `409` (por ejemplo, un cliente con órdenes o equipos). El cuerpo de `POST` y `PUT` lo lee el procedimiento `APLICAR` de cada paquete: las claves que no se envían no cambian.

### Usuarios, catálogos y consultas

| Endpoint | Método | Permiso | Notas |
| --- | --- | --- | --- |
| `usuarios/:id/provisoria` | `POST` | Solo Administrador | Restablecimiento: anula la contraseña definitiva, cierra las sesiones del usuario y genera una provisoria nueva (24 horas). Responde `200` con el usuario y `clave_provisoria`. `409` si la cuenta está suspendida |
| `roles` | `GET` | Todos | Catálogo global, solo lectura |
| `categorias` | `GET` | Todos | Catálogo global, solo lectura |
| `empresa` | `GET` | Todos | Datos de la empresa de la sesión |
| `empresa` | `PUT` | Solo Administrador | |
| `bitacora` | `GET` | Todos | Últimas 50 acciones |
| `reportes/calendario` | `GET` | Todos | Query `desde` y `hasta` (`AAAA-MM-DD`). Por defecto, el mes actual |
| `reportes/resumen` | `GET` | Todos | Query `meses` (por defecto 12, entre 1 y 36). Servicios, ingresos y gastos por mes |

### Alta de usuarios y provisorias

`POST usuarios` responde `201` con los datos del usuario y la clave `clave_provisoria`. Esa contraseña se muestra una sola vez: el administrador debe entregarla a la persona. El usuario nuevo ingresa con ella y define su contraseña con `POST auth/clave`. Pedir una provisoria para un usuario que ya tiene contraseña es un restablecimiento (ver sección 2): la contraseña anterior deja de valer y sus sesiones se cierran.

No hay envío de correo. Mientras no exista un servicio de correo, la provisoria siempre se devuelve al administrador.

## 6. Claves JSON por recurso

Son las claves de las respuestas (función `DATOS` de cada paquete). Todas se devuelven en minúscula.

| Recurso | Claves |
| --- | --- |
| `auth/login`, `auth/yo` (`usuario`) | `id`, `nombre`, `username`, `email`, `rol`, `empresa_id`, `empresa`, `cambiar_clave` |
| `sucursales` | `id`, `nombre`, `ciudad`, `direccion`, `responsable_id`, `responsable`, `empleados`, `estado` |
| `tecnicos` | `id`, `usuario_id`, `nombre`, `categoria_id`, `especialidad`, `email`, `rendimiento`, `estado`, `ordenes_activas` |
| `clientes` | `id`, `nombre`, `contacto`, `email`, `telefono`, `ciudad`, `tipo`, `estado`, `fecha_alta` |
| `proveedores` | `id`, `nombre`, `categoria_id`, `rubro`, `contacto`, `telefono`, `email`, `estado` |
| `servicios` | `id`, `nombre`, `descripcion`, `categoria_id`, `categoria`, `duracion`, `precio`, `estado` |
| `equipos` | `id`, `codigo`, `nombre`, `categoria_id`, `categoria`, `marca`, `modelo`, `serie`, `cliente_id`, `cliente`, `estado` |
| `ordenes` | `id`, `numero`, `cliente_id`, `cliente`, `tecnico_id`, `tecnico`, `descripcion`, `fecha_apertura`, `fecha_prevista`, `fecha_cierre`, `prioridad`, `estado`, `monto` |
| `mantenimientos` | `id`, `equipo_id`, `equipo`, `cliente_id`, `cliente`, `tecnico_id`, `tecnico`, `frecuencia`, `fecha_proximo`, `fecha_ultimo`, `estado`, `estado_actual` |
| `productos` | `id`, `codigo`, `descripcion`, `categoria`, `stock`, `minimo`, `precio`, `alerta` |
| `actividades` | `id`, `titulo`, `tipo`, `tecnico_id`, `responsable`, `fecha`, `estado` |
| `gastos` | `id`, `fecha`, `concepto`, `monto` |
| `usuarios` | `id`, `nombre`, `username`, `email`, `rol_id`, `rol`, `estado`, `bloqueado`, `ultimo_acceso` |
| `notificaciones` | `id`, `mensaje`, `usuario_id`, `leida`, `creado_en` |
| `roles` | `id`, `nombre` |
| `categorias` | `id`, `nombre` |
| `empresa` | `id`, `nombre_comercial`, `razon_social`, `ruc`, `telefono`, `email`, `direccion`, `moneda`, `zona_horaria`, `prefijo_ot`, `dias_alerta` |
| `bitacora` | `id`, `descripcion`, `tono`, `usuario`, `creado_en` |
| `reportes/calendario` | `fecha`, `titulo`, `tipo` |
| `reportes/resumen` | `mes`, `servicios`, `ingresos`, `gastos` |

Los campos `bloqueado` y `cambiar_clave` son booleanos en JSON (`true` o `false`). En `notificaciones`, `leida` también. Las fechas `creado_en` (bitácora y notificaciones) y `ultimo_acceso` (usuarios) llevan offset de zona horaria.

## 7. Instalación en APEX

Orden de ejecución. Los dos scripts son reejecutables: los paquetes se reemplazan y el módulo ORDS se vuelve a definir completo.

1. En APEX, **SQL Workshop > SQL Scripts > Upload**, subir [gesnova_oracle.sql](../database/gesnova_oracle.sql) y ejecutarlo (**Run**). Crea las tablas, vistas y datos semilla. Si termina bien, en un esquema vacío la última consulta muestra 18 tablas, 6 vistas, 18 PK, 30 FK y 28 índices.
2. Subir y ejecutar [gesnova_api.sql](../database/gesnova_api.sql) de la misma manera. Si termina bien, la última consulta muestra **32 objetos válidos, 0 inválidos y 77 endpoints**. Si hay inválidos, la consulta sobre `USER_ERRORS` que trae el script muestra la línea y el error.

La misma consulta trae una cuarta columna, `DBMS_CRYPTO_DIRECTO`, que debe ser mayor que 0. Si da 0, los tokens y las sales usan un respaldo no criptográfico (`DBMS_RANDOM`). Conviene pedir `GRANT EXECUTE ON DBMS_CRYPTO` al esquema y volver a ejecutar `gesnova_api.sql`.
3. En **SQL Commands**, ejecutar:

   ```sql
   BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;
   ```

   La contraseña provisoria del administrador (válida 24 horas) se muestra como salida de `DBMS_OUTPUT`. El usuario `admin` viene sin contraseña definitiva.
4. Ingresar con `admin` y la provisoria, y definir la contraseña definitiva con `POST auth/clave`. Hasta entonces, el resto de la API responde `403`.

Los datos semilla de `gesnova_oracle.sql` son: los 5 roles, 8 categorías, la empresa `GESNOVA Demo` y el usuario `admin`. Son datos de arranque, no de producción.

## 8. Decisiones y diferencias con el manual

El [MANUAL_USUARIO.md](../MANUAL_USUARIO.md) describe el comportamiento pensado para el usuario final. La API se apartó de él por los límites de oracleapex.com:

| Tema | Manual | API | Motivo |
| --- | --- | --- | --- |
| Hash de contraseña | Argon2id o bcrypt | SHA-256 con sal y 5000 iteraciones (`STANDARD_HASH`) | Oracle no trae Argon2id ni bcrypt |
| Token de sesión | Cookie `HttpOnly` | Header `X-Gesnova-Token` | El sitio y ORDS están en dominios distintos y el navegador no enviaría la cookie |
| Contraseña provisoria | Llega por correo | La API la devuelve al administrador, que la entrega | No hay servicio de correo |
| Recuperación por correo | "¿Olvidaste tu contraseña?" | Pendiente | Depende del servicio de correo |
| Provisoria y definitiva | No lo aclara; sugiere que mientras no se use la provisoria, la actual sigue valiendo | Ingresar con la provisoria anula la definitiva anterior; ingresar con la definitiva anula la provisoria pendiente | Decisión de implementación: la provisoria reemplaza a la definitiva |
| Restablecimiento por el administrador | No lo contempla | `POST usuarios/:id/provisoria` anula la definitiva y cierra las sesiones | Decisión de implementación |
| Intentos en cambio de clave | Solo se mencionan para el ingreso | `auth/clave` cuenta intentos fallidos con el mismo bloqueo de 15 minutos | Decisión de implementación |
| Mensaje de suspensión | No lo aclara | "Suspendida" solo se muestra con contraseña correcta | Evitar revelar si la cuenta existe |
| Duración de sesión | "Valor a confirmar" | 8 horas, o 30 días con `recordar` | Definido el 04/12/2026 (Jose) |
| Roles | Solo se dice que cada cuenta tiene un rol y que el administrador gestiona las cuentas | "Solo lectura" solo consulta; usuarios y empresa solo los modifica un Administrador | Ver sección 4 |

## 9. Pendientes y limitaciones

- **Sin ejecutar ni probar:** los scripts están en revisión. Falta correrlos en APEX y probar cada endpoint, en especial login, bloqueo, provisoria y permisos.
- **Sin correo:** no hay recuperación de contraseña por correo. Tampoco hay envío de provisorias.
- **Sin alta de empresas:** no hay endpoint para crear una empresa nueva. `EMPRESAS`, `ROLES` y `CATEGORIAS` se cargan en la base.
- **Notificaciones:** `PUT notificaciones/:id` está abierto a "Solo lectura": es la única excepción a la regla de la sección 4. Si se quiere restringir, hay que cambiar `PKG_NOTIFICACIONES.ACTUALIZAR`, que hoy solo exige sesión.
- **CORS:** `DEFINE_MODULE` no fija orígenes permitidos (`p_origins_allowed`). Hay que confirmar que el preflight funcione desde el dominio del frontend.
- **Notificaciones generales:** las que no tienen usuario (generales) comparten una sola marca de "leída" para todos.
- **Fechas por defecto:** se toman del servidor, en UTC.
- **Hash de contraseñas:** SHA-256 con sal y 5000 iteraciones es más débil que Argon2id o bcrypt. Si el esquema tiene `DBMS_CRYPTO`, se puede pasar a PBKDF2.
- **Tokens sin DBMS_CRYPTO:** ver la comprobación final de la sección 7.
- **Frontend:** no consume la API. La conexión está pendiente.
