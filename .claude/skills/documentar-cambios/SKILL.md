---
name: documentar-cambios
description: Dónde y cómo se documenta cada tipo de cambio en GESNOVA (README.md, docs/api.md, docs/base-de-datos.md, guías de responsive/accesibilidad/performance/testing, MANUAL_USUARIO.md, encabezados de los .sql), con el estilo de la casa — fechas, el porqué y la historia. Usar al terminar un módulo, endpoint o decisión, o al redactar notas de cambio. Reemplaza en este repo a technical-decision-records/documentation-engineering.
---

# Documentar cambios

## Dónde va cada cosa

| Cambio | Dónde |
| --- | --- |
| Estado general (qué está hecho, qué falta) | `README.md` → *Estado actual* |
| Endpoint nuevo o cambiado | `docs/api.md` + encabezado de `database/gesnova_api.sql` |
| Tabla, columna, vista o FK | `docs/base-de-datos.md` (y `DATABASE_AUDIT.md` si cambia el cruce con el front) |
| Aislamiento entre empresas | `MULTITENANT_VERIFICACION.md` |
| Regla de responsive / accesibilidad / performance | `RESPONSIVE.md`, `ACCESIBILIDAD.md`, `PERFORMANCE.md` |
| Cómo probar | `TESTING_GUIA.md` |
| Arquitectura, convenciones, setup | `ONBOARDING.md` |
| Lo que ve el usuario final | `MANUAL_USUARIO.md` **y** la pantalla `/manual` (`src/routes/manual.tsx`): deben decir lo mismo |
| Resumen para no técnicos | `MEJORAS_RESUMEN.md` |
| Por qué un archivo es como es | Comentario de cabecera del archivo |

`FIREBASE_DATACONNECT_SETUP.md` es historia (descartado): no se actualiza.

`database/gesnova_postgres.sql` es el **esquema vigente del destino** (PostgreSQL en Neon: proyecto `gesnova`, rama `production`, base `gesnova`, esquema `gesnova`). Ya está cargado y verificado en Neon desde el 15/12/2026. Todo cambio de modelo debe reflejarse ahí, y también en `database/gesnova_oracle.sql` mientras el backend siga en Oracle/ORDS. No crear archivos de documentación nuevos sin pedido.

## Estilo

- Español, directo, como el resto del repo.
- **Fechas absolutas** `dd/mm/aaaa` y, si viene de un pedido, quién lo pidió ("Jose,
  04/12/2026").
- **El porqué** de cada decisión, y la alternativa descartada si alguien podría "arreglarla"
  sin querer (por ejemplo: SHA-256 con sal en lugar de bcrypt, porque Oracle no lo trae).
- La historia (qué había antes y por qué se cambió) no se borra.
- Distinguir lo **escrito** de lo **probado**: si un `.sql` no se corrió, decirlo.
- Enlaces relativos en markdown a archivos del repo; código y objetos entre backticks.

## Verificación

- Cada ruta, comando, paquete, endpoint y nombre de archivo existe (`Glob`/`Grep`).
- Nada de valores secretos: solo el nombre de la variable y para qué sirve.
- Fin de línea: git guarda LF, pero con `core.autocrlf=true` el disco tiene CRLF. Antes de
  editar con un script, mirar `git ls-files --eol <archivo>`.
- Si cambia una convención que resume una skill de `.claude/skills/`, actualizar también la
  skill.
