# Manual de usuario de GESNOVA

> Jose, 10/12/2026. Este manual es para quien usa GESNOVA día a día. Las notas técnicas (API, base de datos y decisiones) están al final, en [Notas de implementación](#notas-de-implementación). El mismo contenido está en la app: pantalla **Manual de usuario** (`/manual`), en Administración.
>
> **Todavía no se probó de punta a punta contra el servidor real.** Si un paso no funciona como se describe, avisá al administrador del sistema.

## Índice

- [Primeros pasos para el Administrador](#primeros-pasos-para-el-administrador)
- [Primeros pasos para un usuario nuevo](#primeros-pasos-para-un-usuario-nuevo)
- [Roles y permisos](#roles-y-permisos)
- [Guía rápida por módulo](#guía-rápida-por-módulo)
- [Contraseñas y acceso](#contraseñas-y-acceso)
- [Preguntas frecuentes](#preguntas-frecuentes)
- [Notas de implementación](#notas-de-implementación)

## Primeros pasos para el Administrador

Seguí el orden: cada paso se apoya en el anterior. Los campos marcados con * son obligatorios.

1. **Registrá la empresa.** Entrá a **/registro** (o tocá **Registrala** en la pantalla de ingreso). En **Tu empresa** completá el nombre comercial* y, si lo tenés, el RUC, la moneda y la zona horaria. En **Tu cuenta de administrador** completá tu nombre completo*, un nombre de usuario* (de 3 a 50 caracteres, sin espacios ni `@`) y tu correo*. Tocá **Registrar empresa**. El registro no pide contraseña: GESNOVA te envía a tu correo una contraseña provisoria, que vale 24 horas. Después aparece la pantalla **Revisá tu correo**: tocá **Ir a iniciar sesión**, ingresá con tu usuario o correo y la provisoria, y definí tu contraseña (ver [Primeros pasos para un usuario nuevo](#primeros-pasos-para-un-usuario-nuevo)).

   El RUC, el nombre de usuario y el correo no se pueden repetir en todo GESNOVA, ni siquiera entre empresas distintas. Si ya existen, el mensaje aparece junto al campo.

2. **Completá Configuración.** En **Configuración** (Administración) cargá los datos de la empresa: el nombre comercial* y, si corresponde, la razón social, el RUC, el teléfono, el correo y la dirección. En **Preferencias** elegí la moneda (guaraní, dólar o peso argentino), la zona horaria, el prefijo de las órdenes de trabajo* (hasta 10 caracteres, por ejemplo `OT`) y los días de anticipación para las alertas de mantenimiento (un número entero, 0 o más). Solo el Administrador puede guardar cambios.

3. **Cargá las sucursales.** En **Empresas y sucursales** (Organización) agregá tus sedes y depósitos. Obligatorios: nombre* y ciudad*. Opcionales: dirección, cantidad de empleados, estado (Activa, En apertura o Cerrada) y responsable. El responsable es un usuario de la empresa: si todavía no creaste usuarios, dejalo sin responsable y completalo después.

4. **Creá los usuarios y asigná roles.** En **Usuarios y permisos** tocá **Nuevo usuario**. Completá el nombre completo*, el nombre de usuario* (3 o más caracteres, sin espacios ni `@`), el correo* y el rol*. Al guardar, GESNOVA le envía a ese correo la **contraseña provisoria**. Vale 24 horas y nunca se muestra en pantalla. Revisá que el correo esté bien escrito, porque ahí va. Si venció o no le llegó, usá **Restablecer contraseña** en la fila de esa persona: le llega otra por correo, la contraseña anterior deja de valer y se cierran sus sesiones abiertas.

   No podés cambiar tu propio rol, suspender tu cuenta, eliminarte ni restablecer tu propia contraseña: la pantalla lo impide. Para cambiar tu contraseña usá **Mi perfil**.

5. **Cargá los técnicos.** En **Técnicos y colaboradores** agregá a quienes hacen los trabajos. Obligatorios: nombre completo*, especialidad* (categoría) y correo*. Opcionales: usuario del sistema, rendimiento (%) y estado (Disponible, En campo o Licencia). Si el técnico también va a ingresar, creá antes su usuario en el paso 4: cada usuario se vincula, como mucho, a un técnico.

6. **Cargá clientes, servicios y equipos.** Primero **Clientes**: nombre o razón social*, persona de contacto*, correo*, tipo (Empresa o Particular) y estado. La fecha de alta es opcional: si la dejás vacía, se usa la fecha de hoy. Después **Servicios**: nombre*, categoría* y precio*. Por último **Equipos**: código*, nombre*, categoría* y cliente*. Cada equipo pertenece a un cliente, así que el cliente tiene que existir antes. La marca, el modelo y el número de serie son opcionales.

7. **Creá la primera orden de trabajo.** En **Órdenes de trabajo** tocá **Nueva orden**. Obligatorios: cliente* y descripción del trabajo*. Opcionales: técnico asignado (si lo dejás vacío queda "Sin asignar"), fechas de apertura, prevista y cierre, prioridad (Baja, Media, Alta o Urgente; por defecto Media), estado (Abierta, En progreso, En espera, Completada o Cancelada), monto y número de orden. Si dejás vacío el número, se genera solo con el prefijo de tu empresa. Para avanzar la orden, abrila: **Avanzar estado** la pasa al paso siguiente.

8. **Programá los mantenimientos.** En **Mantenimiento** elegí el equipo* (el cliente se toma del equipo) y la fecha del próximo mantenimiento*. Opcionales: frecuencia (Mensual, Trimestral, Semestral o Anual), técnico asignado, fecha del último mantenimiento y estado (Programado, Vencido o Realizado).

9. **Revisá el calendario y los reportes.** **Calendario** (Principal) muestra las visitas, los mantenimientos programados y las órdenes con fecha prevista, por rango de fechas. **Reportes** (Administración) muestra los indicadores clave del negocio y el desempeño del equipo. Todavía no hay pantalla para cargar gastos, así que no se pueden registrar desde la app.

## Primeros pasos para un usuario nuevo

Tu Administrador crea tu cuenta desde **Usuarios y permisos**. Cada persona pertenece a una empresa y tiene un rol asignado.

1. **Recibí tu acceso.** Te llega una contraseña provisoria a tu correo, al registrar la empresa o cuando tu Administrador te crea el usuario. Vale 24 horas. Si no te llegó, mirá la carpeta de correo no deseado y revisá con tu Administrador que el correo esté bien cargado.
2. **Ingresá.** En la pantalla de ingreso escribí tu usuario o tu correo, y la provisoria. Tocá **Ingresar**.
3. **Definí tu contraseña.** GESNOVA te pide una contraseña propia. En **Contraseña provisoria (actual)** escribí la provisoria. En **Nueva contraseña** escribí una de 8 a 100 caracteres, con letras y números, distinta de la provisoria, y repetila. Hasta que la definas no podés usar el resto de GESNOVA.
4. **Recorré el menú.** El menú lateral agrupa los módulos en Principal, Gestión, Organización y Administración. Empezá por el **Dashboard** y después mirá la [Guía rápida por módulo](#guía-rápida-por-módulo). En la parte superior está la campana de **Notificaciones**. Desde el menú con tu nombre, arriba a la derecha, abrís **Mi perfil** (los datos de tu cuenta y el cambio de contraseña) o cerrás sesión.
5. **Sabé qué podés hacer.** Todos ven las mismas pantallas, pero tu rol decide qué botones de escritura aparecen. Ver [Roles y permisos](#roles-y-permisos).

## Roles y permisos

Cada persona tiene un rol, que asigna el Administrador. Los cinco roles vienen cargados en GESNOVA: no se crean desde la app.

| Rol | Consultar | Crear, modificar y eliminar datos | Gestionar usuarios | Modificar datos de la empresa |
|---|:---:|:---:|:---:|:---:|
| Administrador | Sí | Sí | Sí | Sí |
| Supervisor | Sí | Sí | No | No |
| Técnico | Sí | Sí | No | No |
| Administrativo | Sí | Sí | No | No |
| Solo lectura | Sí | No | No | No |

- Supervisor, Técnico y Administrativo trabajan con los datos del día a día, pero no administran usuarios ni la empresa.
- Solo lectura únicamente consulta, con una excepción: puede marcar las notificaciones como leídas.

## Guía rápida por módulo

Los nombres son los del menú. En un rol sin permiso de escritura, las pantallas se ven igual, pero sin los botones de crear, editar o eliminar.

| Módulo | Para qué sirve | Antes hay que cargar |
|---|---|---|
| Dashboard | Indicadores, órdenes recientes, próximos mantenimientos y actividad reciente. | Nada: se llena con el resto de los módulos. |
| Calendario | Visitas, mantenimientos programados y órdenes con fecha prevista, por rango de fechas. | Fechas en Actividades, Mantenimiento u Órdenes. |
| Actividades | Visitas, llamadas, tareas administrativas y reuniones, con responsable y fecha. | Técnicos. |
| Clientes | Tu cartera de clientes, con contacto, correo y tipo. | Nada. |
| Servicios | Catálogo de servicios, con categoría, precio y duración estimada (opcional). | Nada: las categorías vienen cargadas. |
| Órdenes de trabajo | Cada trabajo: cliente, descripción, técnico, fechas, prioridad, estado y monto. | Clientes. Técnicos, si querés asignar uno. |
| Mantenimiento | Planes de mantenimiento preventivo por equipo, con frecuencia y próxima fecha. | Equipos. |
| Equipos | Equipos instalados en cada cliente, con código, categoría, marca, modelo, serie y estado. | Clientes. |
| Productos | Todavía no está disponible. El stock se gestiona en Inventario. | Nada. |
| Inventario | Repuestos, insumos y herramientas, con stock actual, stock mínimo y precio. Los que están bajo el mínimo se destacan. | Nada. |
| Técnicos y colaboradores | Las personas que hacen los trabajos, con su especialidad, correo y estado. | Usuarios, si querés vincular uno. |
| Empresas y sucursales | Sedes y depósitos, con ciudad, dirección, responsable y estado. | Usuarios, si querés asignar un responsable. |
| Proveedores | Quienes te abastecen de repuestos e insumos, con rubro, correo y estado. | Nada: los rubros vienen cargados. |
| Reportes | Indicadores clave del negocio y desempeño del equipo. | Datos cargados en los demás módulos. |
| Usuarios y permisos | Crear usuarios, asignar roles, suspender cuentas y restablecer contraseñas. Solo el Administrador. | Nada. |
| Configuración | Datos y preferencias de la empresa. Solo el Administrador las modifica. | Nada. |
| Manual de usuario | Esta guía, dentro de la app (`/manual`). | Nada. |

## Contraseñas y acceso

- **Ingresar.** Podés entrar con tu nombre de usuario o con tu correo, más tu contraseña. Marcá **Mantener la sesión iniciada** para no tener que ingresar cada vez: la sesión dura 30 días. Sin esa opción, dura 8 horas. Usala solo en un equipo propio. Tu contraseña nunca se guarda en el navegador.
- **Cambiar tu contraseña.** Abrí el menú con tu nombre, arriba a la derecha, y elegí **Mi perfil**. En el panel **Cambiar contraseña** escribí la actual, después la nueva (de 8 a 100 caracteres, con letras y números, distinta de la actual) y repetila. Al cambiarla se cierran tus sesiones abiertas en otros dispositivos. Los errores al escribir la contraseña actual cuentan para el bloqueo de abajo.
- **Contraseña provisoria.** Vale 24 horas. Si venció, pedí una temporal con **¿Olvidaste tu contraseña?** en la pantalla de ingreso, o pedile al Administrador que use **Restablecer contraseña**. Esa última deja de valer tu contraseña anterior.
- **Ayuda y sugerencias.** En **Mi perfil**, en el panel **Ayuda y sugerencias**, elegí el motivo (ayuda, sugerencia, mejora o error) y tocá **Escribir correo**: se abre tu programa de correo con el asunto completo. En la pantalla de ingreso está el enlace **Escribinos**. Si no se abre el correo, copiá la dirección que aparece en el panel.
- **Bloqueo.** Cinco intentos fallidos seguidos bloquean el ingreso durante 15 minutos. Esperá y volvé a intentar.
- **Cuenta suspendida.** Un Administrador puede suspender una cuenta en **Usuarios y permisos**. Al suspenderla se cierran todas sus sesiones y no puede ingresar. Solo el Administrador puede reactivarla: pedir una provisoria no la reactiva, y GESNOVA lo rechaza.
- **Olvidé mi contraseña.** En la pantalla de ingreso tocá **¿Olvidaste tu contraseña?**, escribí tu usuario o tu correo y te enviamos una contraseña temporal por correo. Vale 1 hora. Tu contraseña actual sigue valiendo hasta que ingreses con la temporal, y ahí definís una nueva. Si no te llega, mirá la carpeta de correo no deseado o pedile al Administrador que use **Restablecer contraseña**.
- **Cerrar sesión.** Abrí el menú con tu nombre y tocá **Cerrar sesión**. GESNOVA pide confirmar. Para volver a entrar, ingresá con tu usuario y tu contraseña.

## Preguntas frecuentes

### No tengo mi contraseña provisoria

Te la envía GESNOVA a tu correo, al registrar la empresa o cuando tu Administrador te crea el usuario. Si no la encontrás o venció, tocá **¿Olvidaste tu contraseña?** en la pantalla de ingreso: te llega una temporal por correo (vale 1 hora) y tu contraseña anterior sigue valiendo hasta que ingreses con la temporal. Si tampoco te llega, pedile al Administrador que use **Restablecer contraseña**: en ese caso tu contraseña anterior deja de valer.

### El sistema dice que el ingreso está bloqueado

Hubo 5 intentos fallidos seguidos. Esperá 15 minutos y volvé a intentar.

### El sistema dice que mi cuenta está suspendida

Comunicate con el Administrador de tu empresa: solo él puede reactivarla.

### No veo los botones Nuevo, Editar o Eliminar

Tu rol es Solo lectura, o su rol no incluye escribir en esa pantalla. En Usuarios y permisos y en Configuración, los botones de escritura son solo para el Administrador. Pedile a tu Administrador que revise tu rol.

### No puedo borrar un cliente

GESNOVA no borra un registro que tiene datos asociados, como un cliente con órdenes de trabajo o equipos. Editalo y marcalo como Inactivo.

### ¿Puedo cambiar mi propio rol o suspender mi cuenta?

No. La pantalla lo impide, y tampoco podés eliminarte ni restablecer tu propia contraseña: para cambiarla usá **Mi perfil**. Eso lo tiene que hacer otro Administrador.

### Me dice que el correo, el usuario o el RUC ya existe

Son únicos en todo GESNOVA, aunque pertenezcan a otra empresa, y no distinguen mayúsculas. Revisá si ya están cargados, o usá otros datos.

### No le llegó la contraseña provisoria a un usuario

GESNOVA la envía por correo al crear el usuario o al restablecerla; nunca se muestra en pantalla. Pedile que revise la carpeta de correo no deseado y que espere unos minutos. Si el correo cargado está mal escrito, corregilo en **Usuarios y permisos** y usá **Restablecer contraseña**.

### ¿Otra empresa puede ver mis datos?

No. Cada empresa ve solo sus propios datos.

### ¿Por qué no puedo cargar gastos o productos?

Todavía no hay pantalla para cargar gastos. Productos todavía no está disponible: el stock se gestiona en Inventario.

---

# Notas de implementación

## Historia y decisiones

Antes del 10/12/2026 no había registro abierto: la empresa se cargaba en la base y cada persona dependía de un administrador para tener empresa y rol. Decisión de Jose, 10/12/2026: una empresa nueva se registra sola, y su administrador crea los usuarios de su equipo. "Solicitar acceso" para una persona suelta sigue fuera de alcance.

## Dónde se guarda cada regla

Todo está en `USUARIOS` y `SESIONES`, en los scripts de [database/](database/).

| Regla | Columnas |
|---|---|
| Ingreso con usuario o correo | `USERNAME`, `EMAIL`: únicos sin distinguir mayúsculas |
| Formato del usuario | `CK_USUARIOS_USERNAME`: mínimo 3, sin espacios ni `@` |
| Contraseña definitiva | `PASSWORD_HASH`: nulo hasta que el usuario la define |
| Contraseña provisoria y su vencimiento | `PROVISORIA_HASH`, `PROVISORIA_VENCE_EN`: siempre van juntas |
| 5 intentos y bloqueo de 15 minutos | `INTENTOS_FALLIDOS`, `BLOQUEADO_HASTA` |
| Suspensión | `ESTADO` = `Suspendido` |
| Último ingreso | `ULTIMO_ACCESO` |
| Sesiones abiertas | `SESIONES`: `USUARIO_ID`, `TOKEN_HASH`, `VENCE_EN` |

## Reglas del backend

1. **Hash de contraseñas:** Argon2id o bcrypt, generado siempre en el servidor. Las contraseñas no se guardan ni se registran en claro. *La API usa SHA-256 con sal y 5000 iteraciones: ver [Diferencias con la API](#diferencias-con-la-api).*
2. **Búsqueda del usuario:** si el texto ingresado contiene `@`, buscar por `LOWER(EMAIL)`; si no, por `LOWER(USERNAME)`.
3. **Orden de validación:** primero `BLOQUEADO_HASTA`, después `ESTADO`, después la contraseña definitiva o la provisoria vigente.
4. **Error genérico:** ante credenciales incorrectas responder siempre "Usuario o contraseña incorrectos", sin revelar si la cuenta existe. El aviso de cuenta suspendida solo aparece con contraseña correcta.
5. **Intentos fallidos:** sumar 1 en cada fallo. Al llegar a 5, fijar `BLOQUEADO_HASTA` en 15 minutos desde ahora y volver el contador a 0. Un ingreso correcto también lo vuelve a 0 y actualiza `ULTIMO_ACCESO`.
6. **Contraseña provisoria:** aleatoria, con vencimiento a 24 horas. Si se ingresa con ella, obligar a definir la definitiva antes de habilitar el resto del sistema. En la API, ingresar con la provisoria también anula `PASSWORD_HASH`: la sesión queda limitada a `auth/yo` y `auth/clave` hasta definir una nueva. Al definirla, guardar `PASSWORD_HASH` y poner en nulo `PROVISORIA_HASH` y `PROVISORIA_VENCE_EN`.
7. **Recuperación:** `auth/olvide` responde lo mismo exista o no la cuenta. Envía una temporal de 1 hora como máximo cada 5 minutos por cuenta, no toca la contraseña actual ni los intentos, y no envía nada a cuentas `Suspendido`. *Pendiente: el límite de solicitudes por IP.*
8. **Sesiones:** token aleatorio de al menos 32 bytes, enviado en una cookie `HttpOnly`, `Secure` y `SameSite=Lax` (en la API, en el header `X-Gesnova-Token`: ver [Diferencias con la API](#diferencias-con-la-api)). En `TOKEN_HASH` se guarda su SHA-256 en hexadecimal, nunca el token. Cerrar sesión borra la fila, y la API borra las vencidas en cada ingreso.
9. **Cerrar otras sesiones:** al cambiar o recuperar la contraseña, borrar las filas de `SESIONES` del usuario salvo la actual.
10. **Suspender:** poner `ESTADO` en `Suspendido` y borrar todas las sesiones del usuario.
11. **Empresa y rol:** se obtienen siempre de la sesión en el servidor, nunca de lo que envíe el navegador.

## Estado de la prueba (10/12/2026)

Escrito, con `npx tsc --noEmit` sin errores y `npm test` 14/14 (10/12/2026). **No ejecutado en APEX ni probado contra ORDS ni en el navegador**: desde el entorno de desarrollo no se pudo llamar a oracleapex.com. Pendiente:

- Editar las 3 constantes de `PKG_CORREO` y reejecutar `database/gesnova_api.sql` en APEX. No borra datos. Si termina bien, la última consulta muestra 34 objetos válidos, 0 inválidos y 79 endpoints ([docs/api.md](docs/api.md), sección 7). Hasta hacerlo, `auth/registro` y `auth/olvide` no existen en la base: `POST /api/ords/auth/registro` responde 404. Es este paso pendiente, no un error del front.
- Probar el correo con el bloque comentado al final de `gesnova_api.sql` y después con un pedido a `auth/olvide` o `auth/registro`, para confirmar que llega desde ORDS.
- Si se usan los datos de `database/gesnova_oracle.sql`, generar la provisoria del usuario `admin` con `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;`. La provisoria se imprime con `DBMS_OUTPUT`.
- Probar `/registro`, el ingreso y el CRUD contra ORDS y en el navegador ([TESTING_GUIA.md](TESTING_GUIA.md)).
- Mantener igual la pantalla Manual de usuario (`/manual`, [src/routes/manual.tsx](src/routes/manual.tsx)) y esta guía: el texto de los primeros pasos, roles y contraseñas debe coincidir.
- Límite por IP de "Olvidé mi contraseña" y del registro: pendiente.
- Límites contra el abuso del correo (por destino, por empresa y global, para cuidar el cupo de `APEX_MAIL`): pendientes. Riesgos en [docs/api.md](docs/api.md), sección 9.
- Ayuda y sugerencias: `CORREO_SOPORTE` (`src/lib/constantes.ts`) es `jose.jgalvez@gmail.com`. Probar el enlace en `/login` y el panel de `/perfil`, también sin programa de correo.

## Requisitos previos

- Correo con `APEX_MAIL` (`PKG_CORREO`, en [database/gesnova_api.sql](database/gesnova_api.sql)): las provisorias y las temporales salen por ahí. Tiene límites en oracleapex.com y puede caer en spam; ver [docs/api.md](docs/api.md), sección 9.
- Los endpoints de autenticación (`auth/*`): escritos en `database/gesnova_api.sql` y publicados en ORDS, sin prueba en vivo (ver [docs/api.md](docs/api.md), sección 9).
- Una carga inicial: ya viene en `database/gesnova_oracle.sql` (empresa, roles, categorías y el usuario `admin`). La contraseña provisoria del administrador se genera con `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;`.

## Valores definidos

El manual de origen no definía la duración de las sesiones. Quedó definido el 04/12/2026 (Jose): 8 horas para una sesión normal y 30 días con **Mantener la sesión iniciada**.

## Diferencias con la API

La API implementada en [database/gesnova_api.sql](database/gesnova_api.sql) se aparta de este manual por los límites de oracleapex.com. Los endpoints están en [docs/api.md](docs/api.md).

- **Hash de contraseña:** SHA-256 con sal y 5000 iteraciones (`STANDARD_HASH`), no Argon2id ni bcrypt. Oracle no los trae.
- **Token:** viaja en el header `X-Gesnova-Token`, no en una cookie `HttpOnly`. El sitio y ORDS están en dominios distintos.
- **Correo:** las provisorias se envían por correo con APEX_MAIL: alta de usuarios, restablecimiento, registro y temporal de "¿Olvidaste tu contraseña?". Ninguna contraseña viaja en una respuesta HTTP. Única excepción: `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;`, que la muestra con `DBMS_OUTPUT` para el usuario semilla.
- **Provisoria:** ingresar con ella anula la contraseña definitiva anterior. La API exige definir una nueva (`POST auth/clave`) antes de habilitar el resto. Ingresar con la definitiva anula la provisoria pendiente.
- **Restablecimiento:** cuando el administrador genera una provisoria para una cuenta, la contraseña anterior deja de valer, se cierran las sesiones de esa cuenta y la provisoria llega por correo. Al crear un usuario, la API también genera su provisoria y la envía. Sobre la propia cuenta, la API responde `409`.
- **Olvidé mi contraseña:** `auth/olvide` envía una temporal de 1 hora, no anula la contraseña actual ni reinicia los intentos, y responde lo mismo exista o no la cuenta.
- **Intentos:** los errores al cambiar la contraseña cuentan para el mismo bloqueo de 5 intentos y 15 minutos que el ingreso.
- **Sesión:** 8 horas, o 30 días con "Mantener la sesión iniciada".
- **Roles:** "Solo lectura" solo consulta, salvo marcar notificaciones como leídas. Usuarios y datos de la empresa solo los modifica un Administrador. El resto lee y modifica.
- **Catálogos:** `ROLES` y `CATEGORIAS` son globales: solo lectura por API.
- **Alta de empresas:** `POST auth/registro` (sin sesión) crea la empresa y su primer Administrador, sin contraseña: le envía la provisoria por correo y no inicia sesión. Antes no había alta por API: la empresa se cargaba en la base. Ver [docs/api.md](docs/api.md), sección 2.

## Cambios en el frontend

Estado al 10/12/2026 (Jose). Lo que ya está hecho se marca como **Hecho**.

| Archivo | Estado |
|---|---|
| [src/routes/login.tsx](src/routes/login.tsx) | **Hecho:** campo "Usuario o correo", **Mantener la sesión iniciada**, sin "Crear cuenta" ni aviso de demostración. Enlace "¿Tu empresa todavía no usa GESNOVA? Registrala" a `/registro`, y enlace "¿Olvidaste tu contraseña?" a `/olvide-clave`, y el enlace **Escribinos** (correo de soporte, motivo Ayuda). **Pendiente:** prueba en navegador y contra ORDS. |
| [src/routes/registro.tsx](src/routes/registro.tsx) | **Hecho:** alta de empresa y de su administrador, con validación por campo y sin campos de contraseña. Al enviar aparece "Revisá tu correo" con el botón "Ir a iniciar sesión". El RUC, el usuario o el correo repetidos se marcan en su campo. **Pendiente:** prueba en navegador y contra ORDS. |
| Definir contraseña definitiva | **Hecho:** [src/routes/cambiar-clave.tsx](src/routes/cambiar-clave.tsx) y [src/routes/perfil.tsx](src/routes/perfil.tsx) usan el mismo formulario, [src/components/app/CambiarClaveForm.tsx](src/components/app/CambiarClaveForm.tsx). Es obligatorio al entrar con la provisoria y voluntario desde **Mi perfil**. Reglas: 8 a 100 caracteres, con letras y números, distinta de la actual. |
| Olvidé mi contraseña | **Hecho:** [src/routes/olvide-clave.tsx](src/routes/olvide-clave.tsx), ruta pública. Pide usuario o correo y muestra siempre el mismo mensaje. **Pendiente:** prueba en navegador y contra ORDS. |
| [src/lib/auth.ts](src/lib/auth.ts) | **Hecho:** la sesión la da el servidor (`token`, `vence_en`, `usuario`). Se guarda en `sessionStorage`, o en `localStorage` con "Mantener la sesión iniciada". Un `BroadcastChannel` la comparte entre pestañas: una pestaña nueva la recibe de las abiertas, y el ingreso y la salida se reflejan en todas. |
| [src/routes/usuarios.tsx](src/routes/usuarios.tsx) | **Hecho:** campo de nombre de usuario. La provisoria no se muestra: se envía por correo al crear un usuario y al elegir "Restablecer contraseña", y el aviso indica a qué correo se envió. Se eliminó el diálogo de la provisoria (`ClaveProvisoriaDialog.tsx`). Nadie puede borrarse ni restablecerse la contraseña a sí mismo. |
| [src/components/app/AppShell.tsx](src/components/app/AppShell.tsx) | **Hecho:** confirma antes de cerrar sesión y muestra el rol real de la sesión. El menú del usuario tiene **Mi perfil**, que abre [src/routes/perfil.tsx](src/routes/perfil.tsx); "Cambiar contraseña" ya no está en el menú. |
| [src/routes/manual.tsx](src/routes/manual.tsx) | **Escrito (10/12/2026), sin probar en el navegador:** pantalla Manual de usuario (`/manual`), en Administración. Su texto tiene que coincidir con esta guía. |
| [src/routes/perfil.tsx](src/routes/perfil.tsx) | **Hecho:** datos de la cuenta, cambio de contraseña y panel **Ayuda y sugerencias** (motivo y **Escribir correo**: `mailto:` a `CORREO_SOPORTE`, sin backend, con una plantilla por motivo y los datos de la sesión, sin contraseñas ni tokens). La dirección es provisoria. **Pendiente:** prueba en navegador, también sin programa de correo. |
| [src/routes/configuracion.tsx](src/routes/configuracion.tsx) | **Hecho:** muestra los datos de la empresa. **Mi perfil** ya no la abre: abre [src/routes/perfil.tsx](src/routes/perfil.tsx), con los datos de la cuenta y el cambio de contraseña. |

## Qué no se trasladó del manual original

- **Huella o rostro, y guardar la contraseña en el dispositivo:** son funciones de una app móvil; GESNOVA es web.
- **Registro abierto de usuarios ("Solicitar acceso"):** sigue fuera de alcance: cada usuario necesita empresa y rol, que asigna un administrador. Lo que sí existe desde el 10/12/2026 es el registro de una empresa nueva (ver [Primeros pasos para el Administrador](#primeros-pasos-para-el-administrador), paso 1).
- **Desactivar la propia cuenta y reactivarla con una provisoria:** en un sistema de empresa, una persona suspendida no debe poder reactivarse sola.
