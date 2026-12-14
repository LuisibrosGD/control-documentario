# Sistema de Control Documentario — Diseño

Fecha: 2026-12-14 · Estado: borrador para aprobación

## 1. Intención

Proyecto de portafolio para postular a una práctica pre-profesional de automatización en una oficina técnica de ingeniería (Apps Script, JavaScript/TypeScript, HTML/CSS, Google Workspace). Debe parecer una herramienta que una oficina técnica usaría de verdad: registro de planos con revisiones, emisión de transmittals y alertas de atrasos. Debe tener un link de demo funcionando y un README que cuente el problema y el ahorro de tiempo.

## 2. Objetivos

1. **Registro de documentos/planos** en Google Sheets: código, título, disciplina, tipo, revisión, estado, responsable y fechas, con historial de revisiones.
2. **Web app** (Apps Script `doGet`) en React + TypeScript para listar, buscar, filtrar, crear y editar documentos y emitir nuevas revisiones.
3. **Transmittals en PDF**: seleccionar documentos → elegir destinatario → generar PDF desde una plantilla de Google Docs → guardarlo en Drive → enviarlo por Gmail → registrarlo y marcar los documentos como emitidos.
4. **Alertas de atraso**: un disparador diario envía a cada responsable un resumen de sus documentos con fecha prevista vencida.
5. **Reproducible**: una función `setup()` crea la hoja, la plantilla, la carpeta de Drive y los datos de ejemplo. Cualquiera puede clonar el repo y levantarlo.

## 3. No-objetivos

- Dashboard o gráficos (posible extra futuro).
- Visor o carga de archivos de planos (DWG/PDF): solo se registran metadatos y, opcionalmente, un link.
- Roles y permisos por usuario, multi-proyecto, flujo de aprobación con firmas.
- App móvil (eso es otro proyecto del portafolio).

## 4. Anti-objetivos (fracaso aunque "funcione")

- Que parezca un CRUD genérico: el vocabulario, los códigos, las revisiones y el transmittal deben ser los de una oficina técnica.
- Que el link público permita usar la cuenta de Gmail del dueño para mandar correos a cualquiera (abuso o spam).
- Usar el nombre, el logo o datos reales de GM Ingenieros u otra empresa: todo es ficticio ("Proyecto Demo – Edificio Multifamiliar").
- Un repo sin README, sin capturas y sin demo.

## 5. Restricciones

- Apps Script sirve la web app como **un único HTML** dentro de un iframe → el frontend se compila en un solo archivo.
- Cuotas de una cuenta gratuita de Gmail: ~100 destinatarios al día; tiempo máximo de ejecución de 6 min.
- El frontend solo habla con el servidor mediante `google.script.run` (asíncrono, con callbacks).
- Despliegue con `clasp` (CLI oficial; también se usa como MCP desde Claude Code). El usuario hace el `clasp login` y activa la Apps Script API.

## 6. Enfoques considerados

| Enfoque | Se gana | Se pierde |
|---|---|---|
| **A. React + TypeScript + Vite (un solo archivo)** ✅ elegido | Cubre TypeScript y Apps Script, que la oferta pide; estado cómodo para tablas, filtros y formularios; atractivo en el CV | Más configuración; HTML de ~150 KB |
| B. TypeScript sin framework + Vite | Liviano; "HTML/CSS/JS" puro | Más código manual de DOM |
| C. Vanilla en el editor de Apps Script | Sin compilación | Sin TypeScript; menos impresionante |

El usuario eligió **A**.

## 7. Arquitectura

```
control-documentario/
├─ client/            React + TS (Vite) → dist/index.html (archivo único)
│  ├─ src/api/        cliente tipado: google.script.run → Promise; mock para desarrollo local
│  ├─ src/pages/      Documentos, Transmittals
│  └─ src/components/
├─ server/            Apps Script en TypeScript → dist/Code.js (esbuild)
│  ├─ main.ts         doGet, funciones expuestas a la web app
│  ├─ repo/           acceso a Sheets (Documentos, Historial, Transmittals, Config)
│  ├─ transmittal.ts  plantilla Docs → PDF → Drive → Gmail
│  ├─ alerts.ts       disparador diario
│  └─ setup.ts        crea la hoja, la plantilla, la carpeta, los datos demo y los disparadores
├─ shared/            tipos y lógica pura (validar código, siguiente revisión, cálculo de atraso, filtros)
├─ dist/              lo que sube clasp (index.html, Code.js, appsscript.json)
├─ tests/             Vitest sobre shared/ y la lógica del servidor con servicios simulados
└─ README.md
```

- **Compilación:** `npm run build` = Vite (cliente, con `vite-plugin-singlefile`) + esbuild (servidor, con las funciones globales que Apps Script necesita) → `dist/`. `npm run deploy` = build + `clasp push` + `clasp deploy`.
- **Desarrollo local:** `npm run dev` levanta Vite con un backend simulado en memoria; la interfaz se desarrolla sin desplegar.
- **Estilos:** Tailwind CSS (CSS pequeño, aspecto profesional). La interfaz está en español.
- **Escrituras:** con `LockService` para evitar choques (por ejemplo, dos transmittals con el mismo número).
- **Configuración:** los ID de la hoja, la plantilla y la carpeta se guardan en `PropertiesService` (Script Properties); nada queda fijo en el código.

## 8. Modelo de datos (Google Sheet)

**Documentos**: `codigo` · `titulo` · `disciplina` (ARQ, EST, IIEE, IISS, IIMM) · `tipo` (PL plano, MC memoria, ET especificación, MT metrado) · `revision` · `estado` · `responsable` · `fechaPrevista` · `fechaEmision` · `ultimoTransmittal` · `link` (opcional) · `actualizado`

- Formato del código: `PRY-DIS-TIP-NNN`, por ejemplo `DEM-EST-PL-012`; se valida al crear.
- Revisiones: letras para versiones internas (A, B, C…); al emitirse para construcción pasa a números (0, 1, 2…).
- Estados: En elaboración → En revisión → Aprobado → Emitido → (Anulado).
- **Atrasado** = `fechaPrevista < hoy` y estado ∉ {Emitido, Anulado}.

**Historial**: `codigo` · `revision` · `fecha` · `descripcion` · `usuario`

**Transmittals**: `numero` (TR-0001, correlativo) · `fecha` · `destinatario` · `email` · `documentos` (código + revisión) · `pdfUrl` · `emitidoPor`

**Config**: proyecto, cliente, responsables (nombre + email), destinatarios permitidos y días de anticipación de las alertas.

## 9. Pantallas

1. **Documentos**: tabla con búsqueda de texto, filtros (disciplina, estado, responsable, "solo atrasados") y orden por columna; los atrasados se resaltan en rojo. Botones "Nuevo", "Editar" y "Nueva revisión" (pide una descripción y la guarda en el historial). Se seleccionan filas para el transmittal.
2. **Nuevo transmittal**: los documentos seleccionados y su revisión, un destinatario (de la lista de Config) y un comentario → "Generar y enviar" → muestra el link al PDF.
3. **Transmittals**: historial con link a cada PDF.

## 10. Flujos clave

- **Transmittal**: bloqueo → siguiente número → copiar la plantilla de Docs → reemplazar los `{{marcadores}}` y llenar la tabla de documentos → exportar a PDF en la carpeta de Drive → borrar la copia del Doc → enviar por Gmail con el PDF adjunto → registrar → actualizar el estado y `ultimoTransmittal` de los documentos.
- **Alerta diaria (8:00, America/Lima)**: agrupar los atrasados por responsable → un correo HTML por responsable con su tabla.

## 11. Demo pública y seguridad

- La web app se despliega con *Ejecutar como: yo* y *Acceso: cualquiera*, para que el reclutador la abra sin pedir permisos.
- **Modo demo (decisión mía):** los correos solo se envían a direcciones de la lista de destinatarios permitidos (tu correo y correos de prueba). Además, un disparador nocturno restaura los datos de ejemplo. Así nadie puede usar tu Gmail para spam, y la demo nunca queda rota ni sucia.

## 12. Pruebas

- Vitest sobre la lógica pura: validación de código, siguiente revisión, atraso, filtros y armado del correlativo.
- Servicios de Apps Script simulados para la lógica del transmittal y las alertas.
- Prueba manual de punta a punta tras el despliegue: crear → revisar → transmittal → que llegue el correo con el PDF.

## 13. Lo que queda a criterio del implementador

Librerías menores de React (router, iconos), el diseño exacto de la plantilla del transmittal, la estructura de componentes y los textos de la interfaz.
