---
name: seguridad-app
description: Checklist de seguridad defensiva de GESNOVA — sesión con token opaco (X-Gesnova-Token) y su almacenamiento en el navegador, aislamiento multi-tenant por empresa_id en el backend (gesnova-nestjs-rest), roles y permisos pendientes, clave provisoria y correo pendientes, XSS, secretos (VITE_* es público), service worker y dependencias. Usar al revisar cambios sensibles (login, sesión, api.ts, configuración), al tocar el backend o los contratos, o cuando se pida una auditoría.
---

# Seguridad de GESNOVA

Solo análisis defensivo sobre el repo. Nunca copiar un secreto a un informe.

## Estado actual (16/12/2026)

- Hay sesión real: `POST /auth/login` devuelve un token opaco. El front lo manda en
  `X-Gesnova-Token` (`src/lib/api.ts`) y lo guarda en `localStorage` si el usuario marca
  "Mantener la sesión iniciada por 30 días", o en `sessionStorage` si no.
- El backend valida el token en cada request (tabla `sesiones`, con vencimiento). El front
  valida la sesión guardada con `GET /auth/yo` al cargar (`src/lib/auth.ts`).
- Los datos viven en la base (Neon), detrás de la API. El front no tiene datos de ejemplo.
- Aún **no** hay: restricción por rol, alta de usuarios, clave provisoria con correo, cambio
  de clave, ni recuperación de clave. Están pendientes (ver `docs/guia-backend-cruds.md`,
  secciones 1.9, 4.12 y 7). No reportarlos como fallas de lo ya implementado, pero sí como
  riesgo para cuando se implementen.

## Multi-tenant (lo más importante; el backend lo aplica)

- [ ] Toda consulta filtra por `empresa_id` de la **sesión del servidor**, nunca por un valor
      que mande el cliente. El backend rechaza `empresa_id` en el body con 400.
- [ ] Un `:id` de otra empresa responde 404, no el registro (`docs/guia-backend-cruds.md`, 1.1).
- [ ] Las vistas (`v_ordenes`, `v_tecnicos`, etc.) no filtran solas: exigen `WHERE empresa_id`.
- [ ] Unicidad por empresa en `codigo`, `numero`; global en `username`, `email` y `ruc`.
- [ ] Las pruebas de aislamiento (guía 8.2) se hacen contra el backend real. No verificado en
      esta skill.

## Autenticación y sesión

- [ ] El backend guarda el token como hash (`token_hash`) y con vencimiento (`vence_en`):
      8 h sin "mantener la sesión", 30 días con ella (`gesnova-nestjs-rest`, `auth.service.ts`).
- [ ] Bloqueo por intentos fallidos: 5 intentos, 15 minutos (`auth.service.ts`).
- [ ] Un usuario suspendido recibe 401 y pierde sus sesiones (guía 4.12).
- [ ] Logout: `POST /auth/logout` y limpieza local aunque falle la red (`src/lib/auth.ts`).
- [ ] Mensajes de login: revisar que no revelen si el usuario existe. No verificado en esta
      revisión.
- [ ] Contraseñas: el backend guarda `password_hash`. Algoritmo y política (8 a 100 caracteres,
      letras y números) según el backend; no verificado aquí.
- [ ] Clave provisoria (decisión del 16/12/2026, no implementada): nunca se devuelve ni se
      loguea; el alta responde `correo_enviado`. Probar que la clave no aparece en el JSON.

## Autorización

- [ ] Los roles (`Administrador`, `Supervisor`, `Técnico`, `Administrativo`, `Solo lectura`)
      hoy no restringen nada. Cuando se implementen, la validación va en el backend.
- [ ] Ocultar un botón en el front no es control de acceso.
- [ ] 403 no cierra la sesión (`api.ts`). 401 sí.

## Front

- [ ] Sin `dangerouslySetInnerHTML` con datos del usuario o de la API.
- [ ] Sin `href`/`src` armados con texto del usuario sin validar (`javascript:`).
- [ ] El token está en `localStorage` o `sessionStorage`: cualquier XSS puede leerlo. Por eso
      el punto anterior importa. Pasarlo a una cookie `HttpOnly` requiere cambios en el backend
      (pendiente, no propuesto aún).
- [ ] El front muestra el mensaje `error` de la API tal cual (`api.ts`). El backend no debe
      poner datos internos ni SQL en ese texto; los 500 salen como "Ocurrió un error, intentá de
      nuevo".
- [ ] Módulos de servidor bajo `server/` o `*.server.ts` (`importProtection` en
      `vite.config.ts` impide importarlos en el cliente).
- [ ] El service worker (`public/sw.js`) solo cachea el mismo origen; la API es otro origen y
      no se cachea. Revisar cualquier cambio que haga cachear respuestas de la API.

## Secretos y configuración

- [ ] Las variables `VITE_*` se incluyen en el bundle y son **públicas**. Nunca poner una clave
      privada en ellas.
- [ ] `VITE_API_URL` es pública (es la URL de la API). Está en `vars.VITE_API_URL` del workflow
      de Pages, no en `secrets`.
- [ ] Secretos del backend (cadena de conexión a Neon, credenciales de correo cuando exista)
      solo en variables de entorno del backend. No van al repo del front ni al workflow.
- [ ] **Hallazgo abierto:** `.gitignore` no contiene ninguna entrada para `.env`
      (verificado 16/12/2026). Agregarla es un cambio de configuración: pedir OK a Jose antes.
- [ ] Ningún archivo `.env*` se lee ni se copia en informes.

## Dependencias

- [ ] `npm audit --omit=dev` sin altas ni críticas nuevas. No corrido en esta skill.
- [ ] Dependencia nueva justificada y mantenida. Sin aprobación de Jose no se agrega.

## Formato del informe

Hallazgos por severidad (**crítico / alto / medio / bajo**), cada uno con archivo:línea,
escenario de abuso concreto, impacto y mitigación. Separar "riesgo de lo implementado hoy" de
"riesgo al implementar roles, clave provisoria o correo".
