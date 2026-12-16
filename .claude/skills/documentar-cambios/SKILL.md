---
name: documentar-cambios
description: Dónde y cómo se documenta cada tipo de cambio en GESNOVA (README.md, ONBOARDING.md, RESPONSIVE/ACCESIBILIDAD/PERFORMANCE/TESTING_GUIA, docs/base-de-datos.md, DATABASE_AUDIT.md, MULTITENANT_VERIFICACION.md, MANUAL_USUARIO.md, CLAUDE.md). Usar al terminar un módulo, un cambio de esquema o una decisión, o al redactar notas de cambio.
---

# Documentar cambios

## Dónde va cada cosa

| Cambio | Dónde |
| --- | --- |
| Módulo o pantalla nueva | `DATABASE_AUDIT.md` (fila Ruta → Tabla) y `MANUAL_USUARIO.md` si el usuario debe saber usarlo |
| Cambio de esquema SQL | `docs/base-de-datos.md` (decisión + conteos) y encabezado de los dos scripts |
| Cambio que afecta el aislamiento por empresa | `MULTITENANT_VERIFICACION.md` |
| Patrón o convención de UI nueva | `RESPONSIVE.md`, `ACCESIBILIDAD.md` o `PERFORMANCE.md` según el tema, y `ONBOARDING.md` → Patrones comunes |
| Nuevo paso de prueba | `TESTING_GUIA.md` |
| Despliegue, hosting o workflow | `README.md` → Deploy ya describe GitHub Pages y Render. Actualizar ahí; no crear otro documento salvo que Jose lo pida |
| Contrato o endpoint de la API | Contrato: `gesnova-nestjs-rest/docs/integracion-frontend.md`. Diseño y pendientes de los CRUD: `docs/guia-backend-cruds.md` de este repo |
| Comando, script o requisito nuevo | `README.md` → Scripts / Inicio rápido |
| Regla de trabajo, trampa o estado de partida | `CLAUDE.md` (sección "Estado conocido" solo la actualiza quien corre las validaciones) y la skill que corresponda |
| Resumen de "qué cambió" o de mejoras | No crear archivos de resumen (`MEJORAS_RESUMEN.md` se borró). Va en la sección del documento que corresponda, con fecha absoluta |
| Archivo borrado o renombrado | Buscar links a él (`*.md`) y quitarlos. No dejar referencias a archivos que no existen |
| Por qué un archivo es como es | Comentario corto al inicio del archivo o de la función |

Documentos que **no** existen (no enlazarlos): `FIREBASE_DATACONNECT_SETUP.md`,
`MEJORAS_RESUMEN.md`, `src/routes/README.md`. Firebase Data Connect se descartó; no es la
propuesta vigente.

## Estilo

- Español, con el voseo de la interfaz cuando se le habla al usuario final.
- Fechas absolutas (27/11/2026), nunca "ayer" o "la semana pasada".
- Explicar el **porqué**, no solo el qué. Tablas para mapeos y decisiones.
- Documentar solo lo implementado y verificado; lo pendiente se marca como pendiente. Si no
  se pudo verificar, escribir "no verificado" en el mismo texto.
- No inventar resultados de comandos: si no se corrieron, decirlo en el reporte.
- No duplicar: si ya está en otro documento, enlazarlo.
- Los documentos existentes usan títulos con emoji; respetar el estilo del archivo que se
  edita.
