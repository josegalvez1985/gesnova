# Pendientes

Hallazgos de la auditoría de aislamiento del 2026-12-10, dejados para corregir más adelante.

**Estado verificado:** el aislamiento entre empresas está correcto en los 79 endpoints. La empresa sale siempre del token y nunca del cliente. La consulta de referencias cruzadas entre empresas en la base dio 0.

Cambios de esquema: solo con un nuevo `database/migracion_*.sql`, nunca con DROP ni recreando tablas (la base tiene datos reales).

Estos 5 hallazgos se reevaluarán en el backend PostgreSQL en Neon (ver la sección de migración al final).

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

## Migración de Oracle (oracleapex.com) a PostgreSQL en Neon

Decidido el 15/12/2026. Sin Firebase ni Firestore en ninguna parte del plan.

- **Por qué:**
  - oracleapex.com es un servicio gratuito de evaluación: prohíbe datos de producción, borra el workspace a los 60 días sin actividad y no tiene backups. Según el dueño (15/12/2026) todavía no hay datos que migrar; el primer administrador se creará desde `/registro` cuando el backend nuevo esté listo.
- **Historial:**
  - Firestore: descartado, el modelo es relacional.
  - OCI Always Free y Supabase: evaluados, no elegidos.
  - Firebase SQL Connect / Cloud SQL (proyecto `gesnova-7a332`): descartado. Además, el FortiGate de la red con inspección SSL rompía la conexión por el puerto 3307 ("self-signed certificate in certificate chain", `O=Fortinet`). Los archivos de esa prueba (`firebase.json`, `.firebaserc`, `.firebase/`, `dataconnect/`, skills de Firebase, `.agents/`, `skills-lock.json`) se eliminaron del repo; el borrado queda pendiente de commit.
  - Destino final: Neon (PostgreSQL), región AWS São Paulo (`aws-sa-east-1`). Proyecto `gesnova` (project_id `billowing-recipe-67021388`), PostgreSQL 18, rama `production` (por defecto), base `gesnova`, dueño `neondb_owner`.
- **Estado al 15/12/2026:**
  - `database/gesnova_postgres.sql` completo y validado en PGlite (PostgreSQL 17 local): 19 tablas, 6 vistas, 19 PK, 30 FK, 31 índices y el trigger `trg_ot_fecha_cierre`.
  - Todo en el esquema `gesnova` (no `public`). Reejecutable, sin `DROP`, `TRUNCATE` ni `DELETE`, sin datos semilla.
  - **Cargado en Neon (15/12/2026)** y verificado por MCP: 19 tablas, 6 vistas, 19 PK, 30 FK, 31 índices y el trigger `trg_ot_fecha_cierre`; nada en `public`; 0 filas.
  - Extensión de VS Code "Neon - Serverless Postgres" instalada (SQL Editor, psql, MCP de Neon). El MCP para Claude Code está en `.mcp.json` (solo lectura, ver Cuidados).
  - Prueba de red del 15/12/2026: TLS a `*.sa-east-1.aws.neon.tech` por 5432 y 443 llega con el certificado real (Let's Encrypt), sin intercepción del FortiGate.
- **Neon Free (límites a tener en cuenta):**
  - 100 CU-horas por proyecto al mes, 1 GB por proyecto, se suspende a los 5 min sin uso, sin SLA, 6 h de historia para restaurar.
  - Plan Launch (pago por uso): 7 días de historia.
- **Pasos:**
  1. **Solo si aparecen datos en oracleapex.com** (el 15/12/2026, según el dueño, todavía no hay): exportar los datos reales de oracleapex.com solo leyendo. SQL Workshop → Utilities → Data Workshop → Data Unload de las 19 tablas en CSV con encabezado, más Generate DDL. Guardar en dos lugares fuera del repo y anotar conteos y sumas de control por tabla.
  2. **Hecho (15/12/2026):** proyecto creado en Neon en `aws-sa-east-1` y `database/gesnova_postgres.sql` cargado.
     - Preferir el SQL Editor web de la consola de Neon (HTTPS 443) o el SQL Editor de la extensión.
     - psql o un driver por 5432 pasó la prueba de red, pero si vuelve a fallar con un certificado de Fortinet, usar la consola web.
  3. **Hecho (15/12/2026, por MCP).** Verificar: 19 tablas, 6 vistas, 31 índices en el esquema `gesnova` y el trigger `trg_ot_fecha_cierre`. El script trae la consulta de comprobación al final.
  4. **Pendiente** (hoy no hay datos que migrar, según el dueño). Copiar los datos de Oracle: conservar ids, ajustar secuencias con `setval`, comparar conteos y sumas con lo anotado en el paso 1.
  5. **Pendiente:** portar `database/gesnova_api.sql` de PL/SQL a PL/pgSQL. Es lo que falta para que el front deje de usar ORDS.
  6. Capa API REST con el mismo contrato de `docs/api.md`. **Pendiente, sin decisión final de hosting:** falta definir dónde corre (el front es estático en GitHub Pages). Se propone Cloudflare Workers con el driver de Neon, sin confirmar. Hay que reemplazar `APEX_MAIL` por un proveedor de correo. Hoy el front sigue en ORDS: `src/lib/api.ts`, el proxy `src/routes/api/ords/$.ts` (`ORDS_URL`) y `VITE_API_BASE` en `.github/workflows/deploy-pages.yml` (apunta a oracleapex.com).
  7. Backups propios (`pg_dump` periódico) y evaluar el plan Launch según el consumo de CU-horas.
  - Oracle queda intacto como respaldo hasta terminar y verificar todo.
- **Cuidados:**
  - La cadena de conexión de Neon nunca en el repo ni en el chat. `.gitignore` no incluye `.env`: usar `.env.local` (cubierto por `*.local`).
  - No consultar la base periódicamente para "mantenerla viva": gasta CU-horas.
  - MCP de Neon: `.mcp.json` (raíz) apunta a `https://mcp.neon.tech/mcp?readonly=true`, solo lectura por OAuth, sin claves en el repo. Cada máquina debe autorizarlo: en Claude Code, `/mcp` → neon → Authenticate, dejando destildado "Allow writes". No se usa `claude mcp add` porque el comando `claude` no está disponible con solo la extensión de VS Code.
  - El MCP de Neon de VS Code (`%APPDATA%\Code\User\mcp.json`) guarda un token de la cuenta: no copiarlo al repo. Si se usa para IA, activar el modo solo lectura (`neon.mcpServer.readOnlyMode`) salvo al cargar el esquema.
