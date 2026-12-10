---
name: seguridad-app
description: Checklist de seguridad defensiva específico de GESNOVA (aislamiento entre empresas, login y contraseñas en PKG_AUTH, token X-Gesnova-Token, roles en PKG_API.SESION, PL/SQL dinámico, mensajes de error, XSS en el front, secretos y dependencias). Usar al revisar cambios sensibles o pedir una auditoría. Complementa a la skill integrada security-review; es la versión de este repo de application-security, authentication-authorization, database-security y dependency-audit.
---

# Seguridad de la aplicación

Solo análisis defensivo sobre el repo. Nada de pruebas activas contra ORDS ni oracleapex.com.
Nunca copiar un secreto a un informe.

## Aislamiento entre empresas (lo más importante)
- [ ] Ningún endpoint acepta `empresa_id` del cliente; se usa `PKG_API.EMPRESA`.
- [ ] Todo `SELECT`/`UPDATE`/`DELETE` y toda vista usada filtra por `EMPRESA_ID`.
- [ ] Cada FK recibida pasa por `PKG_API.PROPIO` (¿un usuario puede asignar el cliente o el
      técnico de otra empresa?).
- [ ] `GET recurso/:id` de otra empresa responde 404, no el registro.
- [ ] Únicos de negocio por empresa (`UNIQUE (EMPRESA_ID, …)`), no globales que filtren
      existencia entre empresas.

## Autenticación (`PKG_AUTH`)
- [ ] Contraseñas solo con `PKG_AUTH.HASH_CLAVE` (sal + 5000 iteraciones); el token se guarda
      como SHA-256, nunca en claro.
- [ ] Bloqueo tras 5 fallos (incluye `auth/clave`); mismo mensaje para usuario inexistente y
      contraseña incorrecta.
- [ ] Contraseña provisoria: 24 h y sesión limitada a nivel `clave`.
- [ ] Cambio de contraseña, suspensión y restablecimiento cierran sesiones.

## Autorización
- [ ] Cada procedimiento llama a `PKG_API.SESION` con el nivel correcto antes de tocar datos.
- [ ] Lista blanca de roles que escriben; usuarios y empresa solo `admin`; un administrador
      no puede suspenderse ni quitarse el rol.
- [ ] Un botón oculto en el front no es control.

## PL/SQL
- [ ] `EXECUTE IMMEDIATE` / `DBMS_SQL` / `OPEN ... FOR` con texto: solo binds; nombres de
      objeto validados (`DBMS_ASSERT` o lista blanca).
- [ ] `ERROR_HTTP` no filtra SQL ni estructura interna (más allá del nombre de la restricción).
- [ ] Sin `GRANT`s amplios ni objetos públicos nuevos.
- [ ] `database/gesnova_oracle.sql` no borra nada (sin DROP/TRUNCATE/DELETE): que ningún cambio lo vuelva
      parte de un flujo rutinario.

## Front
- [ ] Sin `dangerouslySetInnerHTML` con datos.
- [ ] Sin datos sensibles en logs, URLs ni en el storage del navegador más allá del token de
      sesión (`src/lib/auth.ts`: `sessionStorage`, o `localStorage` con "Mantener la sesión").
- [ ] Proxy `src/routes/api/ords/$.ts`: sigue rechazando rutas que salgan de `ORDS_URL`
      (`.`, `..`, `\`, `?`, `#`), no sigue redirecciones y solo reenvía `X-Gesnova-Token` y
      `Content-Type`.
- [ ] Links externos con `rel="noopener noreferrer"`.

## Secretos y dependencias
- [ ] `.env`, `.dev.vars` y `.wrangler/` fuera de git (`git ls-files`).
- [ ] Nada secreto en variables `VITE_*` (llegan al navegador).
- [ ] `.claude/settings*.json`: reglas `allow` que permitan comandos destructivos.
- [ ] `npm audit --omit=dev` (solo lectura); reportar, no actualizar sin aprobación.

## Decisiones conocidas (no reportarlas como nuevas)
Hash SHA-256 iterado en lugar de bcrypt/Argon2 (Oracle no los trae); token en header y no en
cookie HttpOnly (dominios distintos); contraseñas provisorias y temporales solo por correo
(`PKG_CORREO` con `APEX_MAIL`), nunca en una respuesta HTTP. Ver encabezado de `gesnova_api.sql`. Sí señalar si un cambio las **empeora**.

## Formato del hallazgo
Severidad · archivo:línea · entrada que controla el atacante · qué obtiene · mitigación ·
¿nuevo o preexistente?
