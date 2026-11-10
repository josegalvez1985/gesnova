# Manual de acceso a GESNOVA

> **Pendiente de implementación.** Este documento describe cómo va a funcionar el login definitivo. Hoy la pantalla de ingreso es una demostración: acepta cualquier correo y contraseña. La estructura de datos ya está en [database/](database/).

## Tu cuenta

Las cuentas las crea un administrador desde **Usuarios y permisos**. No hay registro abierto, porque cada persona pertenece a una empresa y tiene un rol asignado.

1. El administrador carga tu nombre, tu **nombre de usuario** (mínimo 3 caracteres, sin espacios ni `@`), tu **correo electrónico** y tu rol.
2. Te llega un correo con una **contraseña provisoria**.
3. Ingresá con tu nombre de usuario o tu correo, y esa contraseña provisoria.
4. El sistema te va a pedir que definas tu **contraseña definitiva**: mínimo 8 caracteres, combinando letras y números.

> La contraseña provisoria vence a las 24 horas. Si no llegaste a usarla, pedí una nueva con **¿Olvidaste tu contraseña?**

Si el correo no aparece en tu bandeja de entrada, revisá la carpeta de correo no deseado (spam).

## Iniciar sesión

Podés ingresar con tu **nombre de usuario** o con tu **correo electrónico**, más tu contraseña.

Marcá **Mantener la sesión iniciada** para no tener que ingresar cada vez. Usalo solo en un equipo propio. Tu contraseña nunca se guarda en el navegador.

> Por seguridad, después de 5 intentos fallidos el ingreso se bloquea durante 15 minutos.

## ¿Olvidaste tu contraseña?

1. En la pantalla de ingreso, tocá **¿Olvidaste tu contraseña?**
2. Escribí el **correo electrónico** de tu cuenta y tocá **Enviar contraseña provisoria**.
3. Revisá tu correo: te llega una contraseña provisoria nueva.
4. Ingresá con ella y definí una contraseña nueva.

Mientras no uses la provisoria, tu contraseña actual sigue funcionando. Al definir la nueva se cierran las sesiones que tenías abiertas en otros dispositivos.

## Cambiar tu contraseña

Desde **Mi perfil** podés cambiar tu contraseña. Necesitás la actual, y la nueva debe tener mínimo 8 caracteres, con letras y números. Al cambiarla se cierran las sesiones abiertas en otros dispositivos.

## Cerrar sesión

Abrí el menú con tu nombre, arriba a la derecha, y tocá **Cerrar sesión**. El sistema te pide confirmar. Para volver a entrar vas a tener que ingresar tu usuario y contraseña.

## Cuenta suspendida

Un administrador puede suspender una cuenta desde **Usuarios y permisos**. Al suspenderla se cierran todas sus sesiones y deja de poder ingresar. Solo un administrador puede reactivarla: pedir una contraseña provisoria no la reactiva.

## Preguntas frecuentes

### No me llegó el correo con la contraseña provisoria

Revisá la carpeta de correo no deseado (spam) y confirmá que escribiste bien tu correo. Si pasaron más de 24 horas, usá **¿Olvidaste tu contraseña?**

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

1. **Hash de contraseñas:** Argon2id o bcrypt, generado siempre en el servidor. Las contraseñas no se guardan ni se registran en claro.
2. **Búsqueda del usuario:** si el texto ingresado contiene `@`, buscar por `LOWER(EMAIL)`; si no, por `LOWER(USERNAME)`.
3. **Orden de validación:** primero `BLOQUEADO_HASTA`, después `ESTADO`, después la contraseña definitiva o la provisoria vigente.
4. **Error genérico:** ante credenciales incorrectas responder siempre "Usuario o contraseña incorrectos", sin revelar si la cuenta existe.
5. **Intentos fallidos:** sumar 1 en cada fallo. Al llegar a 5, fijar `BLOQUEADO_HASTA` en 15 minutos desde ahora y volver el contador a 0. Un ingreso correcto también lo vuelve a 0 y actualiza `ULTIMO_ACCESO`.
6. **Contraseña provisoria:** aleatoria, con vencimiento a 24 horas. Si se ingresa con ella, obligar a definir la definitiva antes de habilitar el resto del sistema. Al definirla, guardar `PASSWORD_HASH` y poner en nulo `PROVISORIA_HASH` y `PROVISORIA_VENCE_EN`.
7. **Recuperación:** responder lo mismo exista o no el correo, limitar las solicitudes por correo e IP, y no generar provisoria para cuentas `Suspendido`.
8. **Sesiones:** token aleatorio de al menos 32 bytes, enviado en una cookie `HttpOnly`, `Secure` y `SameSite=Lax`. En `TOKEN_HASH` se guarda su SHA-256 en hexadecimal, nunca el token. Cerrar sesión borra la fila, y las vencidas se limpian periódicamente.
9. **Cerrar otras sesiones:** al cambiar o recuperar la contraseña, borrar las filas de `SESIONES` del usuario salvo la actual.
10. **Suspender:** poner `ESTADO` en `Suspendido` y borrar todas las sesiones del usuario.
11. **Empresa y rol:** se obtienen siempre de la sesión en el servidor, nunca de lo que envíe el navegador.

## Requisitos previos

- Un servicio de envío de correo, para las contraseñas provisorias.
- Los endpoints de autenticación en el backend.
- Una carga inicial directa en la base: la empresa, los roles, las categorías y el primer administrador, con una contraseña provisoria.

## Valores a confirmar

El manual de origen no define la duración de las sesiones. Se propone 8 horas para una sesión normal y 30 días con **Mantener la sesión iniciada**.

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
