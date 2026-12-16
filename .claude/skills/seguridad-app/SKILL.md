---
name: seguridad-app
description: Checklist de seguridad defensiva de GESNOVA — sesión demo vs login real, aislamiento multi-tenant por EMPRESA_ID, roles y permisos, contraseñas, XSS, secretos, Firebase Data Connect y dependencias. Usar al revisar cambios sensibles, al diseñar el backend o el login real, o cuando se pida una auditoría. Complementa a la skill integrada security-review.
---

# Seguridad de GESNOVA

Solo análisis defensivo sobre el repo. Nunca copiar un secreto a un informe.

## Contexto: hoy no hay seguridad real (y está bien que se sepa)

La app es una demo: `auth.ts` acepta cualquier credencial y guarda la sesión en
`localStorage`; todos los datos viven en el navegador. **No reportar eso como
vulnerabilidad de la demo**, pero sí impedir que pase a producción así. Un cambio que
conecte datos reales sin backend con autenticación es **bloqueante**.

## Multi-tenant (lo más importante)

- [ ] Toda tabla operativa tiene `EMPRESA_ID NOT NULL` + FK (ver skill `base-de-datos`).
- [ ] Toda consulta o endpoint filtra por la empresa **de la sesión del servidor**, nunca
      por un `empresa_id` que mande el cliente.
- [ ] Unicidad de negocio por empresa (`UNIQUE (empresa_id, …)`).
- [ ] Un `:id` de otra empresa devuelve 404, no el registro.
- [ ] Con Firebase Data Connect: las operaciones usan `@auth` y toman la empresa del token
      (custom claims), no de los argumentos.

## Autenticación y sesión (cuando sea real)

- [ ] Contraseñas solo con hash fuerte (bcrypt/argon2) generado en el servidor.
- [ ] Provisoria separada de la vigente (`PROVISORIA_HASH`), con vencimiento.
- [ ] Token de sesión fuera de `localStorage` si es posible (cookie `HttpOnly`, `Secure`,
      `SameSite`); expira y se revoca al salir (`SESIONES`).
- [ ] Mensaje de login genérico (no revelar si el usuario existe).
- [ ] Límite de intentos.

## Autorización

- [ ] Roles de `ROLES` validados en el servidor; ocultar un botón no es control.
- [ ] Acciones de escritura y borrado verifican rol en el backend.

## Front

- [ ] Sin `dangerouslySetInnerHTML` con datos del usuario.
- [ ] Sin `href`/`src` armados con texto del usuario sin validar (`javascript:`).
- [ ] Nada sensible en `localStorage` más allá de la demo.
- [ ] Módulos de servidor como `*.server.ts` (`importProtection` en `vite.config.ts` impide
      importarlos en el cliente).

## Secretos y configuración

- [ ] Ninguna clave en el repo (`.env` en `.gitignore`); solo variables `VITE_*` públicas
      llegan al navegador.
- [ ] Configuración de Firebase: las claves web son públicas, pero las reglas/`@auth` no.

## Dependencias

- [ ] `npm audit --omit=dev` sin altas/críticas nuevas.
- [ ] Dependencia nueva justificada y mantenida.

## Formato del informe

Hallazgos por severidad (**crítico / alto / medio / bajo**), cada uno con archivo:línea,
escenario de abuso concreto, impacto y mitigación. Separar "riesgo de la demo actual" de
"riesgo al pasar a producción".
