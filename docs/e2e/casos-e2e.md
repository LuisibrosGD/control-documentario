# Casos E2E – Control documentario

**Dónde se prueba:** app local (`npm run dev`, http://localhost:5173) en modo demo.
En local la app usa un servidor simulado con los mismos datos y reglas que el real,
así que **no envía correos ni toca Google Drive**. El PDF y el correo reales ya se
probaron en el despliegue.

**Herramienta:** `agent-browser` (Chrome por CDP desde la línea de comandos).

**Datos de partida (semilla demo):** 24 documentos, 5 atrasados, 4 que vencen en ≤ 3 días,
0 transmittals. Responsables: Ana Torres, Luis Rojas, Carla Medina.

| # | Caso | Pasos | Qué debería verse |
|---|------|-------|-------------------|
| 1 | Carga inicial | Abrir la app | Encabezado "Proyecto Demo – Edificio Multifamiliar". Contadores: Documentos **24**, Atrasados **5** (en rojo), Transmittals **0**. Tabla con 24 filas. Pie: "Demo con datos ficticios…" |
| 2 | Filtro "Solo atrasados" | Marcar "Solo atrasados" | Quedan **5** filas, todas marcadas como atrasadas |
| 3 | Búsqueda sin tildes | Escribir "estructuras" o un texto sin tilde de un título que sí la tiene | Solo filas que coinciden; ignora mayúsculas y tildes |
| 4 | Filtro por disciplina | Elegir disciplina "Estructuras" (EST) | Todas las filas visibles tienen código `DEM-EST-…` |
| 5 | Código inválido | Nuevo documento → código `ABC-123` → Guardar | Mensaje de error de código; no se crea nada (siguen 24) |
| 6 | Crear documento | Nuevo documento con código sugerido, título "Fachada posterior E2E", responsable, fecha → Guardar | Aviso de éxito. Documentos **25**. La fila nueva tiene rev **A** y estado "En elaboración" |
| 7 | Código duplicado | Repetir el caso 6 con el mismo código | Error "Ya existe el documento …"; siguen 25 |
| 8 | Nueva revisión (letra) | Seleccionar el doc nuevo → Nueva revisión → descripción → Crear revisión | Revisión pasa de **A → B** |
| 9 | Revisión para construcción | Nueva revisión con "Emitir para construcción" marcado | Revisión pasa de **B → 0** |
| 10 | Historial | Abrir el historial del doc | Panel "Historial …" con 3 entradas, la más reciente primero ("Creación del documento" al final) |
| 11 | Transmittal sin selección | Sin documentos marcados | El botón de transmittal está deshabilitado |
| 12 | Emitir transmittal | Marcar 2 documentos → Transmittal → destinatario → Generar y enviar | Aviso "Transmittal **TR-0001** emitido y enviado a …". Ambos documentos pasan a **Emitido**. Contador Transmittals **1** |
| 13 | Pestaña Transmittals | Ir a la pestaña Transmittals | Tabla "Transmittals emitidos" con TR-0001, destinatario y los 2 códigos |
| 14 | Vista móvil | Ventana de 375 px de ancho | Todo legible, sin cortes; la tabla se desplaza horizontalmente |
| 15 | Consola limpia | Durante toda la prueba | Sin errores de JavaScript en la consola |

## Resultados – 2026-12-14 (agent-browser 0.43.0, Chrome 158)

| # | Resultado | Evidencia |
|---|-----------|-----------|
| 1 | ✅ | 24 / 5 / 0, 24 filas, pie visible – `capturas/01-carga.png` |
| 2 | ✅ | 5 filas, todas `data-atrasado=true` |
| 3 | ✅ | "electrica" → 2 títulos con "eléctricas" |
| 4 | ✅ | 6 filas, todas `DEM-EST-…` |
| 5 | ✅ | "Código inválido: use el formato PRY-DIS-TIP-NNN"; siguen 24 |
| 6 | ✅ | "Documento DEM-ARQ-PL-005 creado"; 25 filas; rev A, En elaboración |
| 7 | ✅ | "Ya existe el documento DEM-ARQ-PL-005"; siguen 25 |
| 8 | ✅ | A → B |
| 9 | ✅ | B → 0 |
| 10 | ✅ | Rev. 0, Rev. B, Rev. A ("Creación del documento") – `capturas/02-historial.png` |
| 11 | ✅ | "Emitir transmittal (0)" deshabilitado |
| 12 | ✅ | "Transmittal TR-0001 emitido…"; ambos Emitido; contador 1 – `capturas/03-transmittal.png` |
| 13 | ✅ | TR-0001 con "DEM-ARQ-PL-003 rev A; DEM-ARQ-PL-005 rev 0" – `capturas/04-pestana-transmittals.png` |
| 14 | ✅ (tras corrección) | Antes la página entera se desplazaba 469 px: 5 textos `sr-only` (posición absoluta) escapaban del contenedor con scroll. Se agregó `relative` al contenedor (`client/src/components/TablaDocumentos.tsx:49`). Ahora: desplazamiento de página 0 px, la tabla se desplaza sola – `capturas/05-movil.png` |
| 15 | ✅ | Solo mensajes de Vite/React DevTools, 0 errores |

Nota de la herramienta: `agent-browser fill <campo> ""` no vacía el campo; usar `press Control+a` + `press Backspace`.
