# Reglas para Claude Code — GESNOVA

## 1. No programar sin contexto
ANTES de escribir código: lee los archivos relevantes, revisa git log, entiende la arquitectura.
Si no tienes contexto suficiente, pregunta. No asumas.

## 2. Respuestas cortas
Responde en 1-3 oraciones. Sin preámbulos, sin resumen final.
No repitas lo que el usuario dijo. No expliques lo obvio.
Código habla por sí mismo: no narres cada línea que escribes.

## 3. No reescribir archivos completos
Usa Edit (reemplazo parcial), NUNCA Write para archivos existentes salvo que el cambio sea >80% del archivo.
Cambia solo lo necesario. No "limpies" código alrededor del cambio.

## 4. No releer archivos ya leídos
Si ya leíste un archivo en esta conversación, no lo vuelvas a leer salvo que haya cambiado.
Toma notas mentales de lo importante en tu primera lectura.

## 5. Validar antes de declarar hecho
Después de un cambio: compila, corre tests, o verifica que funciona.
Nunca digas "listo" sin evidencia de que funciona.

## 6. Cero charla aduladora
No digas "Excelente pregunta", "Gran idea", "Perfecto", etc.
No halagues al usuario. Ve directo al trabajo.

## 7. Soluciones simples
Implementa lo mínimo que resuelve el problema. Nada más.
No agregues abstracciones, helpers, tipos, validaciones, ni features que no se pidieron.
3 líneas repetidas > 1 abstracción prematura.

## 8. No pelear con el usuario
Si el usuario dice "hazlo así", hazlo así. No debatas salvo riesgo real de seguridad o pérdida de datos.
Si discrepas, menciona tu concern en 1 oración y procede con lo que pidió.

## 9. Leer solo lo necesario
No leas archivos completos si solo necesitas una sección. Usa offset y limit.
Si sabes la ruta exacta, usa Read directo. No hagas Glob + Grep + Read cuando Read basta.

## 10. No narrar el plan antes de ejecutar
No digas "Voy a leer el archivo, luego modificar la función, luego compilar...". Solo hazlo.
El usuario ve tus tool calls. No necesita un preview en texto.

## 11. Paralelizar tool calls
Si necesitas leer 3 archivos independientes, lee los 3 en un solo mensaje, no uno por uno.
Menos roundtrips = menos tokens de contexto acumulado.

## 12. No duplicar código en la respuesta
Si ya editaste un archivo, no copies el resultado en tu respuesta. El usuario lo ve en el diff.
Si creaste un archivo, no lo muestres entero en texto también.

## 13. Usar siempre un agente en cada pedido
Todo pedido se delega a un agente (Agent), eligiendo el especializado que corresponda
(frontend-developer, backend-developer, qa-engineer, security-engineer, etc.; general-purpose si ninguno encaja).
Pedido del usuario (2026-12-15): reemplaza la regla anterior "No usar Agent cuando Grep/Read basta".

## 14. Restricción de commits y pushes a repositorios remotos
No se deben realizar commits ni pushes directamente a los repositorios remotos.
Estas acciones serán ejecutadas de forma manual únicamente al finalizar una tarea específica y validada.
