# GESNOVA: API REST

API de GESNOVA sobre la base Oracle, expuesta con ORDS en Oracle APEX (oracleapex.com). Es la API vigente; el backend migra a PostgreSQL en Neon (15/12/2026) y el contrato de este documento no cambia. El código está en [database/gesnova_api.sql](../database/gesnova_api.sql): 17 paquetes PL/SQL (`PKG_API`, `PKG_AUTH`, `PKG_CORREO`, `PKG_GENERAL` y uno por tabla operativa) y el módulo ORDS `gesnova.api`.

> **Estado (10/12/2026): escrita y verificada con `tsc` y `npm test` 14/14, pero sin ejecutar en APEX ni probada contra ORDS ni en el navegador.** Desde el entorno de desarrollo no se llamó a oracleapex.com, así que ningún pedido real está confirmado. Los ejemplos describen el comportamiento del código, no una prueba. Antes (04/12/2026) figuraba como "escrita, en revisión". Al 15/12/2026 el front sigue conectado a ORDS: la capa REST sobre Neon no existe todavía.
>
> Lo publicado en ORDS tiene 77 endpoints (catálogo OpenAPI de antes de `auth/registro`). Al reejecutar `database/gesnova_api.sql` en APEX pasan a ser **79 endpoints**, con `auth/registro` y `auth/olvide` nuevos. Catálogos: OpenAPI en `https://oracleapex.com/ords/gesnova/open-api-catalog/api/` (todos con el header `X-Gesnova-Token` salvo `auth/login`, `auth/registro` y `auth/olvide`) y metadatos en `https://oracleapex.com/ords/gesnova/metadata-catalog/` (20 recursos con GET). Lo que falta confirmar está en la sección [9](#9-pendientes-y-limitaciones).

El modelo de datos está en [base-de-datos.md](base-de-datos.md). El frontend consume esta API desde el 10/12/2026 (Jose) a través de un proxy del mismo origen (en GitHub Pages, directo a ORDS con `VITE_API_BASE`): el navegador pide a `/api/ords/<ruta>` y la ruta [src/routes/api/ords/$.ts](../src/routes/api/ords/$.ts) lo reenvía a ORDS, con método, cuerpo, `Content-Type`, `X-Gesnova-Token` y query string. La base sale de la variable de servidor `ORDS_URL` (por defecto `https://oracleapex.com/ords/gesnova/api`). El cliente está en [src/lib/api.ts](../src/lib/api.ts). Antes, el front usaba datos de demostración en `localStorage`.

Por qué el proxy: en desarrollo y en el build de Cloudflare, el navegador llama al proxy del mismo origen y no hace falta CORS. Decisión de Jose, 10/12/2026: en un principio no se usó CORS. Al publicar en GitHub Pages no hay proxy, así que el navegador llama a ORDS directo y ORDS tiene CORS configurado (sección 9).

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
- **Bloqueo:** 5 intentos fallidos bloquean el ingreso 15 minutos. Un ingreso correcto reinicia el contador. Los errores de `auth/clave` cuentan para el mismo bloqueo. Una clave de más de 100 caracteres también responde `401`, con el mismo mensaje de credenciales. Desbloqueo manual y clave provisoria: ver [ONBOARDING.md](../ONBOARDING.md), sección 6.
- **Contraseña provisoria:** vence a las 24 horas. Ingresar con ella **anula la contraseña definitiva anterior**. La sesión queda limitada a `auth/yo` y `auth/clave` (el resto de los endpoints que piden sesión responde `403`) hasta definir una nueva con `POST auth/clave`.
- **Ingreso con la definitiva:** anula la provisoria pendiente, si la hay.
- **Restablecimiento por el administrador:** `POST usuarios/:id/provisoria` anula la contraseña definitiva del usuario, cierra todas sus sesiones y envía una provisoria nueva por correo (no la devuelve). Hasta que el usuario la use y defina otra, no puede ingresar con la anterior.
- **Cambio de contraseña:** `POST auth/clave` con `{"actual", "nueva"}`. La nueva debe tener entre 8 y 100 caracteres, con letras y números, y ser distinta de la actual. Cierra las demás sesiones del usuario. Si la actual es incorrecta, responde `400` y cuenta como intento fallido: al quinto, se cierra la sesión actual y el ingreso queda bloqueado 15 minutos (`401`).
- **Mensaje de suspensión:** "cuenta suspendida" (`403`) solo aparece si la contraseña es correcta. Con contraseña incorrecta, siempre responde "Usuario o contraseña incorrectos".
- **Cierre:** `POST auth/logout` borra la sesión y responde `204`.
- **Suspensión:** al suspender una cuenta se borran sus sesiones. Un administrador no puede suspenderse ni cambiarse el rol a sí mismo (`409`).

### Autoregistro de empresas

`POST auth/registro` crea una empresa nueva y su primer usuario con rol Administrador. No lleva token y **no inicia sesión**: el usuario queda sin contraseña definitiva y recibe por correo una provisoria de 24 horas. Con ella ingresa en `auth/login` y define su contraseña con `POST auth/clave`, igual que un usuario dado de alta por el administrador. Cuerpo:

```json
{
  "empresa": "Prueba SA",
  "ruc": "80099999-1",
  "moneda": "PYG",
  "zona_horaria": "America/Asuncion",
  "nombre": "Ana Prueba",
  "username": "anaprueba",
  "email": "ana@prueba.com"
}
```

- `empresa` (obligatorio, hasta 150 caracteres) y `ruc` (opcional, hasta 30, único en todo el sistema).
- `moneda`: `PYG` por defecto, o `USD` o `ARS`. Se pasa a mayúsculas.
- `zona_horaria`: `America/Asuncion` por defecto, o `America/Argentina/Buenos_Aires` o `America/Sao_Paulo`.
- `nombre` (obligatorio, hasta 150 caracteres).
- `username` (obligatorio, de 3 a 50 caracteres, sin espacios ni `@`). Único en todo el sistema, sin distinguir mayúsculas.
- `email` (obligatorio, hasta 150 caracteres, con forma `algo@algo`). Único en todo el sistema.

No recibe contraseña ni `recordar`: la provisoria la genera la API y solo viaja por correo.

Responde `201` con `{"email": "…"}`, el correo al que se envió la provisoria. No devuelve `token` ni `usuario`. Si el correo no se puede encolar, la respuesta es `503` y nada queda creado.

| Status | Cuándo | Mensaje |
| --- | --- | --- |
| `400` | Falta un obligatorio o un valor no cumple la regla | Dice cuál, por ejemplo "Moneda no permitida: usá PYG, USD o ARS" |
| `409` | Ya existe el RUC, el usuario o el correo | "Ya existe una empresa con ese RUC", "Ese nombre de usuario ya está en uso" o "Ya existe una cuenta con ese correo" |
| `409` | Dos pedidos iguales llegan a la vez | "Ya existe un registro con ese valor" (genérico, por la restricción única de Oracle) |
| `503` | No se pudo encolar el correo con la provisoria | "No pudimos enviar el correo. Probá de nuevo en unos minutos." |

Todo se graba en una transacción: `EMPRESAS`, después `USUARIOS` (sin contraseña definitiva), después `BITACORA` ("Empresa registrada: …") y la provisoria. El correo se encola antes del `COMMIT`: si falla, `ERROR_HTTP` deshace todo y responde `503`. Después del `COMMIT`, `PKG_CORREO.EMPUJAR` pide a APEX_MAIL que lo envíe ya.

Por qué existe: una empresa nueva no tiene administrador que la cree. Decisión de Jose, 10/12/2026: quien se registra queda como Administrador de su empresa y desde la pantalla Usuarios da de alta a los demás. El alta no inicia sesión: la única forma de entrar es con la provisoria que llega por correo. Ver la sección 9 para los riesgos (sin confirmación de correo ni límite por IP).

Internamente, `auth/registro` genera la provisoria con `NUEVA_PROVISORIA` y la envía con `PKG_CORREO.CLAVE_PROVISORIA`. `EMITIR_SESION` queda solo para `auth/login`, y `VALIDAR_CLAVE_NUEVA` para `auth/clave`.

Escrito en `PKG_AUTH.REGISTRO` (`database/gesnova_api.sql`). Escrito y verificado con `tsc` y `npm test` 14/14; sin ejecutar en APEX ni probado contra ORDS.

### Olvidé mi contraseña

`POST auth/olvide` pide una contraseña temporal por correo. No lleva token. Cuerpo: `{"usuario": "<nombre de usuario o correo>"}`. Responde siempre `200` con el mismo mensaje, exista o no la cuenta:

```json
{ "mensaje": "Si los datos corresponden a una cuenta activa, te enviamos una contraseña temporal a tu correo. Revisá también la carpeta de correo no deseado." }
```

Solo responde `400` si el campo va vacío. Lo demás:

- Si la cuenta existe y está `Activo`, envía una temporal que vale **1 hora**. Se guarda aparte (`USUARIOS.OLVIDO_HASH` y `OLVIDO_VENCE_EN`): no pisa la provisoria de 24 horas de una cuenta nueva o restablecida, y `auth/login` acepta las dos. Si la cuenta está suspendida, no envía nada.
- **No anula la contraseña actual**: sigue valiendo hasta que se ingresa con la temporal. Así nadie puede bloquear a otro pidiendo olvidos.
- **No reinicia el bloqueo por intentos fallidos.**
- Como máximo un correo cada 5 minutos por cuenta. El límite sale de `OLVIDO_VENCE_EN`: una temporal recién enviada vence más de 55 minutos después.
- Si se supera un límite de envío de correo (ver "Límites de envío"), no envía nada y responde el mismo `200`.
- Registra "Se pidió una contraseña temporal para <nombre> (olvidé mi contraseña)" en `BITACORA`.
- Cambiar la contraseña (`auth/clave`) o ingresar con la definitiva anula la temporal; también la anula un restablecimiento del administrador.
- Si el envío falla, la API igual responde `200`: el error se descarta, la transacción se deshace y la contraseña no cambia. Este endpoint no responde `503`.

Escrito en `PKG_AUTH.OLVIDE` (`database/gesnova_api.sql`). Sin prueba contra ORDS todavía.

### Límites de envío de correo

Cada correo de contraseña (alta, restablecimiento, registro y olvido) se anota en `ENVIOS_CORREO` y `PKG_CORREO` cuenta esas filas antes de enviar. Constantes `c_max_*` al inicio del cuerpo de `PKG_CORREO`:

| Límite | Valor | Aplica a |
| --- | --- | --- |
| Por dirección de destino | 3 por hora y 10 por día | Todos los motivos |
| Por empresa | 30 por día | `POST usuarios` y `POST usuarios/:id/provisoria` |
| Global (disyuntor) | 100 por hora | Todos los motivos |

Al superarlo: `auth/registro`, `POST usuarios` y `POST usuarios/:id/provisoria` responden `429` con `{"error": "..."}` (mensaje en voseo, no se crea ni cambia nada); `auth/olvide` no envía y responde el `200` genérico. Las filas de más de 30 días se borran al anotar un envío nuevo. El correo de registro no incluye el nombre de la empresa ni el nombre ingresados (los escribe el solicitante) y dice "Si no fuiste vos, ignorá este correo".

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
| `429` | Otro pedido en curso sobre el mismo registro (por ejemplo, ingreso y cambio de clave en paralelo): reintentar en unos segundos. O límite de envío de correo superado en `auth/registro`, `POST usuarios` o `POST usuarios/:id/provisoria`: el mensaje dice cuándo reintentar |
| `503` | No se pudo encolar el correo de una provisoria (alta, restablecimiento o registro). Nada queda creado ni cambiado. `auth/olvide` nunca responde `503` |
| `500` | Error interno; el mensaje incluye el código ORA (o dice solo "Error interno" si falla la generación de números aleatorios con `DBMS_CRYPTO`) |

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
- Marcar una notificación como leída es la excepción a "Solo lectura solo consulta": el `PUT` está abierto a todos los roles. Ver [pendientes](#9-pendientes-y-limitaciones).
- `ROLES` y `CATEGORIAS` son globales: solo se leen por API.

## 5. Endpoints

Son 79 endpoints: 13 recursos con 5 cada uno (65), 6 de autenticación, 1 de provisoria y 7 de consulta y configuración.

### Autenticación

| Endpoint | Método | Permiso |
| --- | --- | --- |
| `auth/login` | `POST` | Sin sesión |
| `auth/registro` | `POST` | Sin sesión. Crea empresa y Administrador, y le envía la provisoria por correo (ver sección 2) |
| `auth/olvide` | `POST` | Sin sesión. Envía una temporal de 1 hora por correo; siempre responde `200` (ver sección 2) |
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
| `usuarios/:id/provisoria` | `POST` | Solo Administrador | Restablecimiento: anula la contraseña definitiva, cierra las sesiones del usuario y envía una provisoria nueva por correo (24 horas). Responde `200` con el usuario y `correo_enviado`. `409` si la cuenta está suspendida o si es la propia. `503` si no se pudo encolar el correo; en ese caso no cambia nada |
| `roles` | `GET` | Todos | Catálogo global, solo lectura |
| `categorias` | `GET` | Todos | Catálogo global, solo lectura |
| `empresa` | `GET` | Todos | Datos de la empresa de la sesión |
| `empresa` | `PUT` | Solo Administrador | |
| `bitacora` | `GET` | Todos | Últimas 50 acciones |
| `reportes/calendario` | `GET` | Todos | Query `desde` y `hasta` (`AAAA-MM-DD`). Por defecto, el mes actual |
| `reportes/resumen` | `GET` | Todos | Query `meses` (por defecto 12, entre 1 y 36). Servicios, ingresos y gastos por mes |

### Alta de usuarios y provisorias

`POST usuarios` responde `201` con los datos del usuario y `correo_enviado: true`. La provisoria (24 horas) se envía al correo del usuario y no aparece en la respuesta: ninguna contraseña viaja en una respuesta HTTP. El usuario nuevo ingresa con ella y define su contraseña con `POST auth/clave`. Si el correo no es válido, responde `400` antes de crear nada. Si no se pudo encolar el correo, responde `503` y tampoco crea el usuario.

Pedir una provisoria para un usuario que ya tiene contraseña es un restablecimiento (ver sección 2): `POST usuarios/:id/provisoria` responde `200` con `correo_enviado: true`, la contraseña anterior deja de valer y sus sesiones se cierran. Si no se pudo encolar el correo, responde `503` y la contraseña anterior sigue valiendo.

El primer administrador de una empresa no se crea con `POST usuarios`: se crea con `auth/registro` (sección 2), que además le envía la provisoria por correo. `POST usuarios` sirve para los demás usuarios de una empresa que ya existe, y lo usa el administrador de esa empresa.

## 6. Claves JSON por recurso

Son las claves de las respuestas (función `DATOS` de cada paquete). Todas se devuelven en minúscula.

| Recurso | Claves |
| --- | --- |
| `auth/login`, `auth/yo` (`usuario`) | `id`, `nombre`, `username`, `email`, `rol`, `empresa_id`, `empresa`, `cambiar_clave` |
| `auth/registro` | `email` (correo al que se envió la provisoria) |
| `auth/olvide` | `mensaje` (siempre el mismo texto) |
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

Los campos `bloqueado` y `cambiar_clave` son booleanos en JSON (`true` o `false`). En `notificaciones`, `leida` también. `POST usuarios` y `POST usuarios/:id/provisoria` agregan `correo_enviado` (`true`) a la respuesta de `usuarios`; ninguna respuesta trae la contraseña. Las fechas `creado_en` (bitácora y notificaciones) y `ultimo_acceso` (usuarios) llevan offset de zona horaria.

## 7. Instalación en APEX (backend actual)

> Vigente mientras el backend siga en oracleapex.com. El destino es PostgreSQL en Neon, con [database/gesnova_postgres.sql](../database/gesnova_postgres.sql) (ver [base-de-datos.md](base-de-datos.md)); esta sección no aplica a Neon.

Orden de ejecución. `gesnova_api.sql` es reejecutable: los paquetes se reemplazan y el módulo ORDS se vuelve a definir completo. `gesnova_oracle.sql` no borra datos: crea el esquema en una base vacía, y reejecutarlo sobre una base cargada da `ORA-00955` y no cambia nada.

**Base con datos (migración 2026-12-10):** correr una vez [migracion_2026-12-10_correo.sql](../database/migracion_2026-12-10_correo.sql) (crea `ENVIOS_CORREO` y `USUARIOS.OLVIDO_HASH` / `OLVIDO_VENCE_EN`, sin borrar nada; idempotente) y después `gesnova_api.sql`. No hace falta ejecutar `gesnova_oracle.sql`. Además, `DBMS_CRYPTO_DIRECTO` de la comprobación final debe ser mayor que 0: sin respaldo, sin `DBMS_CRYPTO` el ingreso, el registro y las claves responden `500`.

1. En APEX, **SQL Workshop > SQL Scripts > Upload**, subir [gesnova_oracle.sql](../database/gesnova_oracle.sql) y ejecutarlo (**Run**). Crea las tablas, vistas y datos semilla. Si termina bien, en un esquema vacío la última consulta muestra 19 tablas, 6 vistas, 19 PK, 30 FK y 31 índices.
2. Subir y ejecutar [gesnova_api.sql](../database/gesnova_api.sql) de la misma manera. Si termina bien, la última consulta muestra **34 objetos válidos, 0 inválidos y 79 endpoints**. Si hay inválidos, la consulta sobre `USER_ERRORS` que trae el script muestra la línea y el error.

**Antes de reejecutar `gesnova_api.sql`:** editar las 3 constantes del inicio de `PKG_CORREO` (`c_workspace`, `c_remitente` y `c_url_sitio`). Cada reejecución vuelve a poner los valores del archivo, así que hay que dejarlas editadas en el archivo local. Con los valores de ejemplo el script compila, pero ningún correo sale y el alta de usuarios, el restablecimiento y el registro responden `503`.

**Prueba de correo:** al final del script hay un bloque comentado que envía un correo de prueba con `APEX_MAIL` y muestra `APEX_MAIL_QUEUE` y `APEX_MAIL_LOG`. Corre en una sesión de APEX, así que no demuestra que `APEX_UTIL.SET_WORKSPACE` funcione desde ORDS: eso se confirma con un pedido a `auth/olvide` o `auth/registro`.

Para aplicar el registro y "Olvidé mi contraseña" en una base ya cargada, basta reejecutar `gesnova_api.sql`. No hace falta volver a correr `gesnova_oracle.sql`. Al reejecutarlo, los paquetes se reemplazan y el módulo ORDS se vuelve a definir: no borra datos.

La misma consulta trae una cuarta columna, `DBMS_CRYPTO_DIRECTO`, que debe ser mayor que 0. Si da 0, los tokens y las sales usan un respaldo no criptográfico (`DBMS_RANDOM`). Conviene pedir `GRANT EXECUTE ON DBMS_CRYPTO` al esquema y volver a ejecutar `gesnova_api.sql`.
3. En **SQL Commands**, ejecutar:

   ```sql
   BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;
   ```

   La contraseña provisoria del administrador (válida 24 horas) se muestra como salida de `DBMS_OUTPUT`. El usuario `admin` viene sin contraseña definitiva. Es la única provisoria que se ve en pantalla: es una herramienta manual de la base para el usuario semilla, y no pasa por la API ni por el correo.
4. Ingresar con `admin` y la provisoria, y definir la contraseña definitiva con `POST auth/clave`. Hasta entonces, el resto de la API responde `403`.

Los datos semilla de `gesnova_oracle.sql` son: los 5 roles, 8 categorías, la empresa `GESNOVA Demo` y el usuario `admin`. Son datos de arranque, no de producción.

## 8. Decisiones y diferencias con el manual

El [MANUAL_USUARIO.md](../MANUAL_USUARIO.md) describe el comportamiento pensado para el usuario final. La API se apartó de él por los límites de oracleapex.com:

| Tema | Manual | API | Motivo |
| --- | --- | --- | --- |
| Hash de contraseña | Argon2id o bcrypt | SHA-256 con sal y 5000 iteraciones (`STANDARD_HASH`) | Oracle no trae Argon2id ni bcrypt |
| Token de sesión | Cookie `HttpOnly` | Header `X-Gesnova-Token` | El sitio y ORDS están en dominios distintos y el navegador no enviaría la cookie |
| Contraseña provisoria | Llega por correo | Se envía por correo con APEX_MAIL (`PKG_CORREO`); ninguna contraseña viaja en una respuesta HTTP | Decisión de Jose, 10/12/2026 (seguridad) |
| Recuperación por correo | "¿Olvidaste tu contraseña?" | `POST auth/olvide`: temporal de 1 hora por correo, la contraseña actual sigue valiendo y la respuesta es siempre la misma | Decisión de implementación: nadie puede bloquear a otro pidiendo olvidos |
| Provisoria y definitiva | No lo aclara; sugiere que mientras no se use la provisoria, la actual sigue valiendo | Ingresar con la provisoria anula la definitiva anterior; ingresar con la definitiva anula la provisoria pendiente | Decisión de implementación: la provisoria reemplaza a la definitiva |
| Restablecimiento por el administrador | No lo contempla | `POST usuarios/:id/provisoria` anula la definitiva, cierra las sesiones y envía la provisoria por correo; sobre la propia cuenta responde `409` | Decisión de implementación |
| Intentos en cambio de clave | Solo se mencionan para el ingreso | `auth/clave` cuenta intentos fallidos con el mismo bloqueo de 15 minutos | Decisión de implementación |
| Mensaje de suspensión | No lo aclara | "Suspendida" solo se muestra con contraseña correcta | Evitar revelar si la cuenta existe |
| Duración de sesión | "Valor a confirmar" | 8 horas, o 30 días con `recordar` | Definido el 04/12/2026 (Jose) |
| Roles | Solo se dice que cada cuenta tiene un rol y que el administrador gestiona las cuentas | "Solo lectura" solo consulta; usuarios y empresa solo los modifica un Administrador | Ver sección 4 |
| Alta de empresas | Registro de una empresa nueva en `/registro`, sin contraseña: llega una provisoria por correo. "Solicitar acceso" para una persona suelta queda fuera de alcance | `POST auth/registro` crea la empresa y su Administrador, le envía la provisoria por correo y no inicia sesión | Decisión de Jose, 10/12/2026: una empresa se registra sola, y su administrador crea los usuarios. Riesgos en la sección 9 |

## 9. Pendientes y limitaciones

- **Sin prueba en vivo (10/12/2026):** el código está escrito y verificado con `tsc` y `npm test` 14/14, pero `gesnova_api.sql` no se ejecutó en APEX y no se probó ningún pedido contra el servidor real. Falta confirmar:
  - que los errores lleguen con su status (`401`, `403`…) y no como `200`;
  - que funcionen el login y el CRUD de punta a punta, en especial login, bloqueo, provisoria y permisos;
  - que tras reejecutar el script haya 34 objetos válidos, 0 inválidos y 79 endpoints (sección 7);
  - que `auth/registro` responda `201` y que repetir el mismo RUC responda `409`;
  - que `auth/olvide` responda `200` y que el correo llegue. Con `curl` a `auth/olvide` o `auth/registro` se confirma que `APEX_MAIL` funciona desde ORDS (`APEX_UTIL.SET_WORKSPACE`);
  - si ya se corrió `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;` (sección 7).
- **Parámetros de reportes:** en el catálogo OpenAPI, `reportes/calendario` (`desde`, `hasta`) y `reportes/resumen` (`meses`) figuran como `in: path, required`. Es el efecto de `p_source_type => 'URI'` en el helper `parametro()` de `gesnova_api.sql`. El front los manda en la query string (`reportes/resumen?meses=6`). Falta confirmar que ORDS los acepta así.
- **Autoborrado y autorrestablecimiento:** `DELETE usuarios/:id` y `POST usuarios/:id/provisoria` sobre el propio usuario responden `409` ("No podés eliminar tu propio usuario" y "No podés restablecer tu propia contraseña: cambiala desde tu perfil"), para evitar autobloqueo. Así está en `PKG_USUARIOS` de `database/gesnova_api.sql`. El front muestra el mensaje que devuelve la API (`src/routes/usuarios.tsx`).
- **Correo (riesgos abiertos, 10/12/2026):** el envío va por `APEX_MAIL` (`PKG_CORREO`).
  - El `503` cubre solo el encolado. Si el servidor SMTP rechaza el correo después, la API ya respondió `201` o `200`, y el motivo solo aparece en `APEX_MAIL_LOG`. `auth/olvide` no responde `503`: un fallo se descarta en silencio.
  - oracleapex.com es un servicio gratuito, con límites de envío y restricciones de remitente.
  - Los correos pueden ir a la carpeta de spam: no hay SPF ni DKIM configurados.
  - `APEX_MAIL.PUSH_QUEUE` puede no estar permitido. Si lo está, el envío ocurre dentro del pedido y suma latencia; si no, lo envía el job de APEX_MAIL cada pocos minutos.
  - **Resuelto (10/12/2026):** `PUT usuarios/:id` valida el correo igual que el alta (`PKG_API.EMAIL_VALIDO`).
  - Un Administrador que pierde su contraseña solo puede usar "Olvidé mi contraseña" o pedir a otro Administrador que la restablezca.
- **Alta de empresas abierta (decisión pendiente de Jose):** `auth/registro` es público y tiene riesgos, sin resolver:
  - **Sin confirmación de correo.** La provisoria se envía al correo cargado sin pedir confirmación. Alguien puede registrar un correo ajeno: el dueño recibe una provisoria de un Administrador que no pidió, y como el correo es único en todo el sistema, esa dirección no puede usarse para otra cuenta.
  - **Sin límite por IP.** ORDS solo ve la IP del proxy. Hay riesgo de spam de empresas y de enumeración de usuarios, correos y RUC por los `409`.
  - Mitigaciones propuestas: rate limit o CAPTCHA en el proxy [src/routes/api/ords/$.ts](../src/routes/api/ords/$.ts); secreto compartido entre el proxy y ORDS; tope global de empresas por hora; confirmar el correo antes de crear la empresa.
  - `ROLES` y `CATEGORIAS` siguen cargándose en la base.
- **Seguridad del flujo de contraseñas por correo (revisión del 10/12/2026):** Jose aprobó corregir los puntos marcados como **Resuelto**; se escribieron el mismo día y no se probaron contra ORDS. El resto sigue abierto.
  - **Alta. Abuso del correo. Resuelto:** límites guardados en la base (`ENVIOS_CORREO`, ver "Límites de envío de correo"): 3 por hora y 10 por día por destino, 30 por día por empresa en altas y restablecimientos, 100 por hora en total. Al pasarlos, `429`; en `auth/olvide`, el mismo `200` genérico. El correo de registro ya no lleva el nombre de la empresa ni del usuario. Queda abierto: la cuenta del límite no bloquea, así que dos pedidos simultáneos pueden pasar los dos.
  - **Media. Correos sin verificar como canal de recuperación.** `auth/olvide` manda la temporal al correo cargado, que nadie confirmó. La cuenta semilla `admin@gesnova.demo` (de `gesnova_oracle.sql`) tiene un correo de ejemplo: su recuperación no llega a nadie hasta cambiarlo.
  - **Media. La temporal pisa la provisoria. Resuelto:** la temporal de olvido se guarda aparte (`OLVIDO_HASH`, `OLVIDO_VENCE_EN`) y no toca la provisoria.
  - **Media. Respaldo no criptográfico. Resuelto:** `ALEATORIO` ya no tiene respaldo: si falla `DBMS_CRYPTO`, responde `500`. Por eso `DBMS_CRYPTO_DIRECTO` (sección 7) tiene que dar más de 0, o el login y el registro dejan de funcionar.
  - **Baja. Enumeración por tiempo.** La respuesta de `auth/olvide` es igual para cualquier cuenta, pero una cuenta real tarda más porque envía el correo.
  - **Baja. Provisoria en claro en la cola.** La provisoria queda en claro en `APEX_MAIL_QUEUE`, la cola de `APEX_MAIL`.
  - **Baja. Atribución en la bitácora. Resuelto:** el texto ahora es "Se pidió una contraseña temporal para <nombre> (olvidé mi contraseña)".
  - **Baja. Errores ocultos.** El `WHEN OTHERS` de `PKG_AUTH.OLVIDE` descarta cualquier error, también los de configuración de `PKG_CORREO`.
  - **Baja. Sin aviso de cambio.** Ingresar con la provisoria no la invalida, y no se avisa por correo que la contraseña cambió.
  - Excepción ya documentada: `PKG_AUTH.CLAVE_INICIAL` imprime la provisoria por `DBMS_OUTPUT`. Es el único caso y es manual, para el admin semilla (sección 7).
- **Notificaciones:** `PUT notificaciones/:id` está abierto a "Solo lectura": es la única excepción a la regla de la sección 4. Si se quiere restringir, hay que cambiar `PKG_NOTIFICACIONES.ACTUALIZAR`, que hoy solo exige sesión.
- **CORS:** `ORDS.SET_MODULE_ORIGINS_ALLOWED` en `gesnova_api.sql` (después de `DEFINE_MODULE`) permite `https://josegalvez1985.github.io`, `http://localhost:8080` y `http://localhost:4173`. `DEFINE_MODULE` no acepta `p_origins_allowed` en esta versión (`PLS-00306`). Comando para verificar el preflight: `curl -i -X OPTIONS "https://oracleapex.com/ords/gesnova/api/auth/yo" -H "Origin: https://josegalvez1985.github.io" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: x-gesnova-token,content-type"`. Quitar `localhost` de la lista cuando no se use.
  - **Origen compartido (seguridad):** `josegalvez1985.github.io` es el origen de todos los repos Pages del usuario. Un script comprometido en otro de esos sitios podría leer la sesión guardada en el navegador. Mitigación recomendada: dominio propio.
- **Notificaciones generales:** las que no tienen usuario (generales) comparten una sola marca de "leída" para todos.
- **Fechas por defecto:** se toman del servidor, en UTC.
- **Hash de contraseñas:** SHA-256 con sal y 5000 iteraciones es más débil que Argon2id o bcrypt. Si el esquema tiene `DBMS_CRYPTO`, se puede pasar a PBKDF2.
- **Tokens sin DBMS_CRYPTO:** ver la comprobación final de la sección 7.
- **Frontend:** consume la API por el proxy, pero no se probó contra ORDS real. No hay pantalla de Gastos, aunque la API tiene `gastos`. El filtro del dashboard usa `reportes/resumen?meses=` con 3, 6 o 12 meses.
