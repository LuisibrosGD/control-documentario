# Control Documentario — Google Apps Script + React + TypeScript

Una web app para la oficina técnica de un proyecto de edificación: registra planos y documentos con sus revisiones, emite **transmittals en PDF** que se envían por correo y avisa cada mañana a cada responsable de sus **documentos atrasados**.

> **Demo:** https://script.google.com/macros/s/AKfycbzmR1WMjSDnjTbjdYVDmGbqCG4JXlZsBTWOpBLTPb3XT5MtXXhhdUpy2XMdxVjdlPxu/exec — usa datos ficticios. Los correos solo llegan al dueño de la demo, y los datos se restauran cada noche.

![Registro de documentos](docs/capturas/registro.jpg)

## El problema

En muchas oficinas técnicas, el control de planos se lleva en un Excel compartido y los transmittals se arman a mano: copiar la plantilla de Word, escribir códigos y revisiones, exportar a PDF, adjuntar, enviar y luego actualizar el Excel. Eso trae tres problemas:

- Errores de codificación y revisiones desactualizadas.
- ~15–20 minutos por transmittal.
- Nadie se entera de los atrasos hasta la reunión semanal.

## La solución

| Función | Detalle |
|---|---|
| **Registro de documentos** | Google Sheets como base de datos. Códigos `PRY-DIS-TIP-NNN` validados (ej. `DEM-EST-PL-003`), disciplinas ARQ/EST/IIEE/IISS/IIMM, tipos plano/memoria/especificación/metrado. |
| **Revisiones** | A, B, C… internas; pasan a 0, 1, 2… al emitirse para construcción. Cada cambio queda en un historial con fecha, autor y descripción. |
| **Búsqueda y filtros** | Texto (sin importar tildes), disciplina, estado, responsable, "solo atrasados", orden por columna. Los atrasados se resaltan en rojo. |
| **Transmittals** | Se seleccionan los documentos y el destinatario → se genera el PDF desde una plantilla de Google Docs → se guarda en Drive → se envía por correo con el PDF adjunto → los documentos quedan como "Emitido". Numeración correlativa `TR-0001` con bloqueo para evitar duplicados. |
| **Alertas diarias** | Un disparador a las 8:00 (hora de Lima) envía a cada responsable una tabla con sus documentos atrasados y los que vencen en los próximos días. |
| **Instalación en un paso** | `setup()` crea la hoja, la plantilla, la carpeta, los datos de ejemplo y los disparadores. |

**Impacto estimado:** emitir un transmittal pasa de ~20 min a ~1 min, sin errores de transcripción. Los atrasos se conocen el mismo día.

![Historial de revisiones](docs/capturas/historial.jpg)

## Arquitectura

```
┌──────────────── navegador ────────────────┐        ┌────────── Google Apps Script ──────────┐
│ client/  React 19 + TypeScript + Tailwind │        │ server/  TypeScript (esbuild → Code.js) │
│  ├ api/cliente.ts  google.script.run →    │◀──────▶│  ├ main.ts       funciones públicas     │
│  │                 Promise tipada         │        │  ├ repo/         Sheets por encabezado  │
│  └ api/mock.ts     backend local p/ dev   │        │  ├ transmittal/  Docs → PDF → Drive →   │
└───────────────────────────────────────────┘        │  │               correo                 │
                 ▲                                   │  ├ alertas.ts    disparador diario      │
                 │ shared/  tipos, API y reglas      │  └ setup.ts      instalación y demo     │
                 └───────── de negocio (puras) ─────▶└──────────────────────────────────────────┘
```

- **Un solo archivo HTML.** Apps Script sirve la web app como un único HTML; Vite + `vite-plugin-singlefile` empaqueta React y el CSS dentro.
- **Funciones globales generadas.** Cada `export function` de `server/main.ts` se convierte en una función global de Apps Script (`scripts/build-server.mjs`). `satisfies Api` garantiza que el servidor y el cliente usen las mismas firmas.
- **Probable sin desplegar.** El repositorio trabaja contra una interfaz mínima de hoja (`SheetLike`), así que las pruebas usan una hoja en memoria. Docs, Drive y correo están detrás de una interfaz de dependencias.
- **Modo local.** `npm run dev` levanta la interfaz con un backend simulado que reutiliza el mismo código del servidor, con las mismas validaciones y mensajes.
- **Seguridad de la demo.** El servidor solo envía correos a la lista de destinatarios configurada, aunque alguien llame a la función desde la consola del navegador.

## Stack

Google Apps Script (V8) · TypeScript · React 19 · Vite · Tailwind CSS 4 · esbuild · Vitest + Testing Library · clasp

## Cómo instalarlo

Requisitos: Node 20+ y una cuenta de Google.

```bash
npm install
npm test          # 78 pruebas
npm run dev       # interfaz local con datos simulados → http://localhost:5173
```

Para desplegarlo en tu cuenta:

1. Activa la **Google Apps Script API** en <https://script.google.com/home/usersettings>.
2. `npx clasp login`
3. `npx clasp create --type standalone --title "Control Documentario Demo" --rootDir dist`
4. `npm run push`
5. `npx clasp open-script` → ejecuta la función **`setup`** y acepta los permisos.
6. `npx clasp create-deployment --description "v1"` → abre la URL `/exec`.

Para publicar cambios en la misma URL: cambia el ID en el script `deploy` de `package.json` por el de tu despliegue y ejecuta `npm run deploy`.

## Pruebas

`npm test` ejecuta pruebas de:

- Reglas de negocio: códigos, revisiones, atrasos, filtros y numeración.
- Repositorio sobre una hoja en memoria: columnas reordenadas, fechas de Sheets convertidas a hora de Lima, duplicados.
- Servicio de transmittals: destinatario no permitido, documentos anulados, fallo del envío, bloqueo.
- Alertas, datos de ejemplo y funciones expuestas.
- Interfaz React: filtros, creación, nueva revisión, flujo completo de transmittal.
- El build final.

`npm run typecheck` revisa los tipos del cliente y del servidor.

![Transmittal emitido](docs/capturas/transmittal.jpg)
