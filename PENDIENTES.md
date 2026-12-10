# Pendientes de seguridad

Hallazgos de la auditoría de aislamiento del 2026-12-10, dejados para corregir más adelante.

**Estado verificado:** el aislamiento entre empresas está correcto en los 79 endpoints. La empresa sale siempre del token y nunca del cliente. La consulta de referencias cruzadas entre empresas en la base dio 0.

Cambios de esquema: solo con un nuevo `database/migracion_*.sql`, nunca con DROP ni recreando tablas (la base tiene datos reales).

## 1. Medio: aleatorio no criptográfico en tokens y claves

- **Dónde:** `PKG_API.ALEATORIO`, en `database/gesnova_api.sql`.
- **Problema:**
  - El esquema en oracleapex.com no tiene `EXECUTE` sobre `DBMS_CRYPTO` (verificado: 0 permisos).
  - Por eso se usa el respaldo `SHA256(DBMS_RANDOM || SYS_GUID || SYSTIMESTAMP)`, que no es criptográfico.
  - Se restauró a propósito para que el registro y el login no respondan 500.
  - De esa función salen los tokens de sesión, las sales y las claves provisorias y de "olvidé".
- **Riesgo:** adivinar un token o una clave provisoria permite tomar la cuenta de otro usuario, de cualquier empresa. La probabilidad hoy es baja, pero el impacto es crítico.
- **Corrección:**
  - Pedir `GRANT EXECUTE ON DBMS_CRYPTO`, o pasar a una base propia que lo tenga.
  - Mientras tanto:
    - Limitar los intentos con token inválido en `PKG_API.SESION`.
    - Que el `WHEN OTHERS` de `ALEATORIO` atrape solo el error de falta de permiso.
    - Registrar en `BITACORA` cada vez que se use el respaldo.

## 2. Medio: unicidad global de usuario, correo y RUC

- **Dónde:**
  - `UQ_USUARIOS_EMAIL`, `UQ_USUARIOS_USERNAME` y `UQ_EMPRESAS_RUC`, en `database/gesnova_oracle.sql`.
  - `PKG_AUTH.REGISTRO` y `PKG_API.ERROR_HTTP`.
- **Problema:**
  - `auth/registro` responde mensajes 409 distintos ("Ya existe una cuenta con ese correo", "Ya existe una empresa con ese RUC"…), y lo hace sin límite de intentos.
  - `ERROR_HTTP` devuelve el nombre de la restricción, así que un administrador puede averiguar si un correo o un RUC existe en otra empresa.
  - Los registros sin activar no vencen. Cualquiera puede ocupar el RUC o el correo de un tercero.
- **Corrección:**
  - En `REGISTRO`, responder siempre 201 genérico y avisar del duplicado por correo al dueño.
  - Purgar los registros sin activar con más de 48 h.
  - No exponer el nombre de la restricción en `ERROR_HTTP`.
  - Revisar si el RUC debe ser único solo entre empresas activadas.

## 3. Bajo-medio: estado de "leída" compartido en las notificaciones generales

- **Dónde:** `NOTIFICACIONES.LEIDA` y `PKG_NOTIFICACIONES.ACTUALIZAR` / `ELIMINAR`.
- **Problema:**
  - Si un usuario marca como leída una notificación general, queda leída para todos los de su empresa.
  - Cualquier rol con escritura puede borrar una notificación general para todos.
- **Corrección:**
  - Crear la tabla `NOTIFICACIONES_LEIDAS(NOTIFICACION_ID, USUARIO_ID)` con clave primaria compuesta, vía migración.
  - Restringir el borrado de las notificaciones generales al rol admin.

## 4. Bajo-medio: límite de correos compartido entre empresas

- **Dónde:** `PKG_CORREO.LIMITAR` (`c_max_global_hora = 100`).
- **Problema:**
  - El tope de 100 correos por hora es uno solo para todas las empresas.
  - Con unos 100 registros falsos por hora se bloquean los correos de todas las empresas.
  - El límite de `REGISTRO` se aplica recién después del insert.
- **Corrección:**
  - Dar a `REGISTRO` y `OLVIDO` un tope propio, separado del global.
  - Limitar el registro antes de insertar.
  - Considerar un CAPTCHA en el formulario de registro.

## 5. Bajo: la base no impide referencias cruzadas entre empresas

- **Dónde:** las FK simples (`FK_ORDENES_CLIENTE`, `FK_EQUIPOS_CLIENTE`, `FK_MANTENIMIENTOS_EQUIPO`, etc.) y las vistas `V_ORDENES`, `V_MANTENIMIENTOS`, `V_CALENDARIO` y `V_TECNICOS`.
- **Problema:**
  - La base aceptaría, por ejemplo, una orden de la empresa A con un cliente de la empresa B. Hoy solo lo impide `PKG_API.PROPIO` en el PL/SQL.
  - Las vistas no comparan la empresa en sus JOIN.
- **Corrección (vía migración):**
  - Agregar `UNIQUE (EMPRESA_ID, <ID>)` en las tablas referenciadas y FK compuestas con `EMPRESA_ID`.
  - Agregar `AND x.EMPRESA_ID = o.EMPRESA_ID` en los JOIN de las vistas.
  - Las FK que hoy son `ON DELETE SET NULL` no admiten ser compuestas con `EMPRESA_ID` NOT NULL. Para esas, poner en NULL desde el PL/SQL antes de borrar.

## Menores

- Agregar `Cache-Control: no-store` en `PKG_API.RESPONDER`. Afecta al modo directo contra ORDS, sin pasar por el proxy.
- `PKG_API.PROPIO` y `REGISTRAR` leen `g_empresa`/`g_usuario` directamente. Deberían usar `EMPRESA()`/`USUARIO()`, que controlan el nulo.
- `PKG_USUARIOS.ACTUALIZAR` no anula las claves provisorias pendientes cuando cambia el correo.
- `database/migracion_2026-12-10_correo.sql:3` dice que `gesnova_oracle.sql` "borra todo". Ya no es así.
