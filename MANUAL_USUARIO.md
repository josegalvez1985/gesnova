# Manual de acceso a GESNOVA

> **Pendiente de implementación.** Este documento describe cómo va a funcionar el login definitivo. Hoy la pantalla de ingreso es una demostración: acepta cualquier correo y contraseña. La estructura de datos ya está en [database/](database/). La API que implementa este login está escrita en [database/gesnova_api.sql](database/gesnova_api.sql) y documentada en [docs/api.md](docs/api.md), pero todavía no se ejecutó ni se probó, y el frontend no la consume.

## Tu cuenta

Las cuentas las crea un administrador desde **Usuarios y permisos**. No hay registro abierto, porque cada persona pertenece a una empresa y tiene un rol asignado.

1. El administrador carga tu nombre, tu **nombre de usuario** (mínimo 3 caracteres, sin espacios ni `@`), tu **correo electrónico** y tu rol.
2. El administrador te entrega una **contraseña provisoria**. El sistema no envía correos: la muestra al administrador cuando crea tu cuenta o cuando le pide una nueva.
3. Ingresá con tu nombre de usuario o tu correo, y esa contraseña provisoria.
4. El sistema te va a pedir que definas tu **contraseña definitiva**: mínimo 8 caracteres, combinando letras y números.

> La contraseña provisoria vence a las 24 horas. Si no llegaste a usarla, pedile al administrador una nueva.

## Iniciar sesión

Podés ingresar con tu **nombre de usuario** o con tu **correo electrónico**, más tu contraseña.

Marcá **Mantener la sesión iniciada** para no tener que ingresar cada vez (dura 30 días; sin esa opción, la sesión dura 8 horas). Usalo solo en un equipo propio. Tu contraseña nunca se guarda en el navegador.

> Por seguridad, después de 5 intentos fallidos el ingreso se bloquea durante 15 minutos.

## ¿Olvidaste tu contraseña? (pendiente)

> **Todavía no está disponible.** Hace falta un servicio de correo para enviar la provisoria. Mientras tanto, pedile al administrador una contraseña provisoria nueva.

1. En la pantalla de ingreso, tocá **¿Olvidaste tu contraseña?**
2. Escribí el **correo electrónico** de tu cuenta y tocá **Enviar contraseña provisoria**.
3. Revisá tu correo: te llega una contraseña provisoria nueva.
4. Ingresá con ella y definí una contraseña nueva.

Al pedir una provisoria nueva, tu contraseña actual deja de valer y se cierran tus sesiones abiertas: hay que ingresar con la provisoria y definir otra. Al definir la nueva se cierran las sesiones que tenías abiertas en otros dispositivos. Ojo: si ingresás con la provisoria, la contraseña actual deja de valer y tenés que definir una nueva.

## Cambiar tu contraseña

Desde **Mi perfil** podés cambiar tu contraseña. Necesitás la actual, y la nueva debe tener mínimo 8 caracteres, con letras y números. Al cambiarla se cierran las sesiones abiertas en otros dispositivos. Si te equivocás 5 veces con la contraseña actual, se cierra tu sesión y el ingreso queda bloqueado 15 minutos.

## Cerrar sesión

Abrí el menú con tu nombre, arriba a la derecha, y tocá **Cerrar sesión**. El sistema te pide confirmar. Para volver a entrar vas a tener que ingresar tu usuario y contraseña.

## Cuenta suspendida

Un administrador puede suspender una cuenta desde **Usuarios y permisos**. Al suspenderla se cierran todas sus sesiones y deja de poder ingresar. Solo un administrador puede reactivarla: pedir una contraseña provisoria no la reactiva.

## Preguntas frecuentes

### No tengo mi contraseña provisoria

Pedísela al administrador de tu empresa. Si pasaron más de 24 horas, la provisoria venció y te va a dar una nueva. Ojo: al pedir una nueva, tu contraseña actual deja de valer.

### El sistema dice que el ingreso está bloqueado

Hubo 5 intentos fallidos seguidos. Esperá 15 minutos y volvé a intentar.

### El sistema dice que mi cuenta está suspendida

Comunicate con el administrador de tu empresa.

---

# Notas de implementación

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
7. **Recuperación:** responder lo mismo exista o no el correo, limitar las solicitudes por correo e IP, y no generar provisoria para cuentas `Suspendido`. *Pendiente: sin servicio de correo no hay recuperación. La API solo genera provisorias para administradores (`POST usuarios/:id/provisoria`) y las devuelve en la respuesta.*
8. **Sesiones:** token aleatorio de al menos 32 bytes, enviado en una cookie `HttpOnly`, `Secure` y `SameSite=Lax` (en la API, en el header `X-Gesnova-Token`: ver [Diferencias con la API](#diferencias-con-la-api)). En `TOKEN_HASH` se guarda su SHA-256 en hexadecimal, nunca el token. Cerrar sesión borra la fila, y la API borra las vencidas en cada ingreso.
9. **Cerrar otras sesiones:** al cambiar o recuperar la contraseña, borrar las filas de `SESIONES` del usuario salvo la actual.
10. **Suspender:** poner `ESTADO` en `Suspendido` y borrar todas las sesiones del usuario.
11. **Empresa y rol:** se obtienen siempre de la sesión en el servidor, nunca de lo que envíe el navegador.

## Requisitos previos

- Un servicio de envío de correo, para la recuperación de contraseña. Pendiente: hoy las provisorias las entrega el administrador.
- Los endpoints de autenticación (`auth/*`): escritos en `database/gesnova_api.sql`, pendientes de ejecutar y probar.
- Una carga inicial: ya viene en `database/gesnova_oracle.sql` (empresa, roles, categorías y el usuario `admin`). La contraseña provisoria del administrador se genera con `BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;`.

## Valores definidos

El manual de origen no definía la duración de las sesiones. Quedó definido el 04/12/2026 (Jose): 8 horas para una sesión normal y 30 días con **Mantener la sesión iniciada**.

## Diferencias con la API

La API implementada en [database/gesnova_api.sql](database/gesnova_api.sql) se aparta de este manual por los límites de oracleapex.com. Los endpoints están en [docs/api.md](docs/api.md).

- **Hash de contraseña:** SHA-256 con sal y 5000 iteraciones (`STANDARD_HASH`), no Argon2id ni bcrypt. Oracle no los trae.
- **Token:** viaja en el header `X-Gesnova-Token`, no en una cookie `HttpOnly`. El sitio y ORDS están en dominios distintos.
- **Correo:** no se envía ningún correo. Al crear un usuario o pedir una provisoria, la API devuelve la contraseña al administrador (`clave_provisoria`), que la entrega. "¿Olvidaste tu contraseña?" queda pendiente hasta tener un servicio de correo.
- **Provisoria:** ingresar con ella anula la contraseña definitiva anterior. La API exige definir una nueva (`POST auth/clave`) antes de habilitar el resto. Ingresar con la definitiva anula la provisoria pendiente.
- **Restablecimiento:** cuando el administrador genera una provisoria para una cuenta, la contraseña anterior deja de valer y se cierran las sesiones de esa cuenta. Al crear un usuario, la API también genera su provisoria.
- **Intentos:** los errores al cambiar la contraseña cuentan para el mismo bloqueo de 5 intentos y 15 minutos que el ingreso.
- **Sesión:** 8 horas, o 30 días con "Mantener la sesión iniciada".
- **Roles:** "Solo lectura" solo consulta, salvo marcar notificaciones como leídas. Usuarios y datos de la empresa solo los modifica un Administrador. El resto lee y modifica.
- **Catálogos:** `ROLES` y `CATEGORIAS` son globales: solo lectura por API. No hay alta de empresas por API.

## Cambios en el frontend

| Archivo | Cambio |
|---|---|
| [src/routes/login.tsx](src/routes/login.tsx) | Campo "Usuario o correo", contraseña mínima de 8, enlace de recuperación y **Mantener la sesión iniciada**. Quitar "Crear cuenta" y el aviso de modo demostración. |
| Nuevas pantallas | Recuperar contraseña y definir contraseña definitiva. |
| [src/lib/auth.ts](src/lib/auth.ts) | Reemplazar la sesión en `localStorage` por la sesión del servidor. |
| [src/routes/usuarios.tsx](src/routes/usuarios.tsx) | Agregar el campo de nombre de usuario. |
| [src/components/app/AppShell.tsx](src/components/app/AppShell.tsx) | Confirmar antes de cerrar sesión y mostrar el rol real, que hoy es fijo. |
| [src/routes/configuracion.tsx](src/routes/configuracion.tsx) | Sumar el cambio de contraseña, al que lleva **Mi perfil**. |

## Qué no se trasladó del manual original

- **Huella o rostro, y guardar la contraseña en el dispositivo:** son funciones de una app móvil; GESNOVA es web.
- **Registro abierto ("Solicitar acceso"):** cada usuario necesita empresa y rol, que asigna un administrador.
- **Desactivar la propia cuenta y reactivarla con una provisoria:** en un sistema de empresa, una persona suspendida no debe poder reactivarse sola.
