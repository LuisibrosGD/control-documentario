# Sistema de Control Documentario — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app en Google Apps Script (React + TypeScript) para registrar planos con revisiones, emitir transmittals en PDF por Gmail y alertar atrasos, con demo pública reproducible.

**Architecture:** Monorepo con tres partes: `shared/` (tipos y lógica pura, probada con Vitest), `server/` (Apps Script en TS, compilado con esbuild a `dist/Code.js`) y `client/` (React + Vite + Tailwind, compilado a un único `dist/index.html`). El servidor accede a Sheets mediante una interfaz mínima `SheetLike`, para probarlo con fakes. Las partes que tocan Docs, Drive y Gmail van detrás de interfaces de dependencias y se prueban a mano tras el despliegue. El cliente llama al servidor con un wrapper tipado de `google.script.run`; fuera de Apps Script usa un backend simulado en memoria.

**Tech Stack:** Node 22, TypeScript 5, React 19, Vite + `vite-plugin-singlefile`, Tailwind CSS v4 (`@tailwindcss/vite`), esbuild, Vitest + jsdom + @testing-library/react, `@types/google-apps-script`, `@google/clasp` (CLI y MCP).

**Spec:** `docs/superpowers/specs/2026-12-14-control-documentario-design.md`

Raíz del proyecto (todas las rutas son relativas a ella): `C:\CHAMBA\Proyectos\GM Ingenieros\control-documentario`

## Global Constraints

- Interfaz y mensajes en español. Datos 100 % ficticios: proyecto "Proyecto Demo – Edificio Multifamiliar", prefijo de código `DEM`. Sin nombre ni logo de GM Ingenieros ni de otra empresa real.
- Formato de código: `PRY-DIS-TIP-NNN` → regex `^[A-Z]{3}-(ARQ|EST|IIEE|IISS|IIMM)-(PL|MC|ET|MT)-\d{3}$`.
- Disciplinas: `ARQ, EST, IIEE, IISS, IIMM`. Tipos: `PL` plano, `MC` memoria, `ET` especificación, `MT` metrado.
- Estados: `En elaboración`, `En revisión`, `Aprobado`, `Emitido`, `Anulado`.
- Revisiones: letras A, B, C… internas; pasan a números 0, 1, 2… al emitirse para construcción. Un documento nuevo empieza en `A`.
- Atrasado = `fechaPrevista < hoy` y estado ∉ {Emitido, Anulado}.
- Número de transmittal: `TR-0001`, correlativo.
- Fechas en el cable y en la lógica: string `YYYY-MM-DD` en zona `America/Lima`. Nunca se devuelven objetos `Date` por `google.script.run`.
- Hojas: `Documentos`, `Historial`, `Transmittals`, `Config` (clave/valor), `Responsables`, `Destinatarios`. Las columnas se mapean por el nombre del encabezado, no por la posición.
- Script Properties: `SPREADSHEET_ID`, `TEMPLATE_ID`, `FOLDER_ID`.
- Web app: `executeAs: USER_DEPLOYING`, `access: ANYONE_ANONYMOUS`. Correos solo a direcciones de la hoja `Destinatarios` (modo demo), validado en el servidor.
- Alerta diaria a las 8:00 America/Lima. Restauración de datos demo cada noche a las 3:00.
- Todas las escrituras que generen correlativos o cambien varias filas van dentro de `LockService.getScriptLock()`.
- Commits terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Fechas que vienen de Sheets como `Date`**: el repositorio las convierte a `YYYY-MM-DD` en America/Lima (sin correrse un día por UTC). Si una sola llegara como `Date`, `google.script.run` devolvería `null` sin dar error. → prueba en Task 3.
2. **Códigos en minúsculas, con espacios o duplicados**: se normalizan (trim y mayúsculas) y se rechaza el duplicado con un mensaje claro; también se rechaza si la disciplina o el tipo del código no coinciden con los campos. → pruebas en Tasks 2 y 3.
3. **Llamada directa desde la consola del navegador con un destinatario no permitido**: el servidor la rechaza, aunque la interfaz nunca lo ofrezca. → prueba en Task 4.
4. **Transmittal vacío o con un documento Anulado o inexistente**: se rechaza antes de generar el PDF y no consume número. → prueba en Task 4.
5. **Alguien reordena las columnas o añade una en la hoja**: la lectura y la escritura siguen funcionando porque se mapean por encabezado. → prueba en Task 3.

---

### Task 1: Esqueleto del proyecto y compilación a `dist/`

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`, `vitest.config.ts`, `.gitignore`, `.claspignore`, `appsscript.json`
- Create: `scripts/build-server.mjs`, `scripts/copy-manifest.mjs`
- Create: `client/index.html`, `client/src/main.tsx`, `client/src/App.tsx`, `client/src/index.css`
- Create: `server/main.ts` (solo `doGet` por ahora)
- Test: `tests/build.test.ts`

**Interfaces:**
- Produces: scripts npm `dev`, `build`, `test`, `push`, `deploy`. `npm run build` deja en `dist/` exactamente `index.html`, `Code.js` y `appsscript.json`.
- Produces: convención del servidor: **toda función `export function X` de `server/main.ts` se vuelve global en Apps Script**. `build-server.mjs` compila con esbuild (`format: 'iife'`, `globalName: '__app'`, `target: 'es2020'`), busca con la regex `/^export function (\w+)/gm` sobre `server/main.ts` y añade al final `function X(){return __app.X.apply(this,arguments)}` por cada nombre.

- [ ] **Step 1:** `git init` en la raíz; `npm init -y`; instalar las dependencias: `react react-dom` y, como devDependencies, `typescript vite @vitejs/plugin-react vite-plugin-singlefile tailwindcss @tailwindcss/vite esbuild vitest jsdom @testing-library/react @testing-library/jest-dom @types/react @types/react-dom @types/google-apps-script @google/clasp`.
- [ ] **Step 2:** Configurar Vite con `root: 'client'`, `build.outDir: '../dist'`, `emptyOutDir: false`, plugins `react()`, `tailwindcss()` y `viteSingleFile()`. `appsscript.json`: `timeZone: "America/Lima"`, `runtimeVersion: "V8"`, `webapp: { executeAs: "USER_DEPLOYING", access: "ANYONE_ANONYMOUS" }` y `oauthScopes` para spreadsheets, documents, drive, gmail.send, script.scriptapp y script.send_mail. Scripts: `build` = limpiar `dist/` → `vite build` → `node scripts/build-server.mjs` → `node scripts/copy-manifest.mjs`; `push` = `build` + `clasp push -f`; `deploy` = `push` + `clasp deploy`. `.claspignore` excluye todo salvo `dist/**`, y `.clasp.json` usa `rootDir: "dist"` (lo crea el usuario en Task 9; añadirlo a `.gitignore`).
- [ ] **Step 3: Write the failing test** `tests/build.test.ts`:

```ts
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
test('build produce dist con los tres archivos y doGet global', () => {
  execSync('npm run build', { stdio: 'inherit' });
  expect(readdirSync('dist').sort()).toEqual(['Code.js', 'appsscript.json', 'index.html']);
  const code = readFileSync('dist/Code.js', 'utf8');
  expect(code).toMatch(/^function doGet\(\)\{return __app\.doGet\.apply/m);
  const html = readFileSync('dist/index.html', 'utf8');
  expect(html).not.toMatch(/<script[^>]+src=/); // todo en línea
}, 60_000);
```

- [ ] **Step 4:** Ejecutar `npx vitest run tests/build.test.ts`. Esperado: FAIL (sin scripts de build).
- [ ] **Step 5:** Implementar los scripts de build y `server/main.ts` con `export function doGet(): GoogleAppsScript.HTML.HtmlOutput` → `HtmlService.createHtmlOutputFromFile('index').setTitle('Control Documentario').addMetaTag('viewport','width=device-width, initial-scale=1')`. `App.tsx` muestra un título "Control Documentario".
- [ ] **Step 6:** Ejecutar `npx vitest run tests/build.test.ts`. Esperado: PASS.
- [ ] **Step 7: Commit** — `git add -A && git commit -m "Esqueleto del proyecto: build cliente/servidor a dist"`

---

### Task 2: Dominio compartido (tipos y lógica pura)

**Files:**
- Create: `shared/tipos.ts`, `shared/reglas.ts`, `shared/api.ts`
- Test: `tests/shared/reglas.test.ts`

**Interfaces:**
- Produces (`shared/tipos.ts`):

```ts
export const DISCIPLINAS = ['ARQ','EST','IIEE','IISS','IIMM'] as const;
export const TIPOS = ['PL','MC','ET','MT'] as const;
export const ESTADOS = ['En elaboración','En revisión','Aprobado','Emitido','Anulado'] as const;
export type Disciplina = typeof DISCIPLINAS[number];
export type TipoDoc = typeof TIPOS[number];
export type Estado = typeof ESTADOS[number];
export type FechaISO = string; // 'YYYY-MM-DD'
export interface Documento { codigo: string; titulo: string; disciplina: Disciplina; tipo: TipoDoc;
  revision: string; estado: Estado; responsable: string; fechaPrevista: FechaISO;
  fechaEmision: FechaISO | ''; ultimoTransmittal: string; link: string; actualizado: FechaISO; }
export type DocumentoNuevo = Pick<Documento,'codigo'|'titulo'|'disciplina'|'tipo'|'responsable'|'fechaPrevista'|'link'>;
export type DocumentoCambios = Partial<Pick<Documento,'titulo'|'estado'|'responsable'|'fechaPrevista'|'link'>>;
export interface RevisionHistorial { codigo: string; revision: string; fecha: FechaISO; descripcion: string; usuario: string; }
export interface Persona { nombre: string; email: string; }
export interface Destinatario extends Persona { empresa: string; }
export interface Config { proyecto: string; cliente: string; diasAnticipacion: number;
  responsables: Persona[]; destinatarios: Destinatario[]; }
export interface TransmittalInput { codigos: string[]; destinatarioEmail: string; comentario: string; }
export interface Transmittal { numero: string; fecha: FechaISO; destinatario: string; email: string;
  documentos: string; /* 'DEM-EST-PL-001 rev 0; ...' */ pdfUrl: string; emitidoPor: string; }
export interface Filtros { texto: string; disciplina: Disciplina | ''; estado: Estado | ''; responsable: string; soloAtrasados: boolean; }
```

- Produces (`shared/reglas.ts`):
  - `normalizarCodigo(c: string): string`: quita espacios y pasa a mayúsculas.
  - `validarDocumentoNuevo(d: DocumentoNuevo): string[]`: lista de errores en español (vacía si todo está bien). Valida la regex, que la disciplina y el tipo del código coincidan con los campos, que el título no esté vacío y que la fecha sea ISO.
  - `siguienteRevision(actual: string, aConstruccion: boolean): string`
  - `estaAtrasado(d: Documento, hoy: FechaISO): boolean`
  - `venceEnDias(d: Documento, hoy: FechaISO, dias: number): boolean`: no atrasado, no Emitido/Anulado, y `hoy <= fechaPrevista <= hoy+dias`.
  - `filtrarDocumentos(docs: Documento[], f: Filtros, hoy: FechaISO): Documento[]`: el texto busca, sin distinguir mayúsculas ni tildes, en código, título y responsable.
  - `siguienteNumeroTransmittal(existentes: string[]): string`
  - `sumarDias(f: FechaISO, n: number): FechaISO`
- Produces (`shared/api.ts`): la superficie del servidor, que usan Task 6 (implementación) y Task 7 (cliente):

```ts
export interface Api {
  listarDocumentos(): Documento[];
  crearDocumento(d: DocumentoNuevo): Documento;
  actualizarDocumento(codigo: string, cambios: DocumentoCambios): Documento;
  nuevaRevision(codigo: string, descripcion: string, aConstruccion: boolean): Documento;
  listarHistorial(codigo: string): RevisionHistorial[];
  obtenerConfig(): Config;
  emitirTransmittal(input: TransmittalInput): Transmittal;
  listarTransmittals(): Transmittal[];
}
```

- [ ] **Step 1: Write the failing tests** `tests/shared/reglas.test.ts`, con estas aserciones:

```ts
expect(normalizarCodigo(' dem-est-pl-001 ')).toBe('DEM-EST-PL-001');
expect(validarDocumentoNuevo({...base, codigo:'DEM-EST-PL-001', disciplina:'EST', tipo:'PL'})).toEqual([]);
expect(validarDocumentoNuevo({...base, codigo:'DEM-EST-PL-1'})).toContain('Código inválido: use el formato PRY-DIS-TIP-NNN');
expect(validarDocumentoNuevo({...base, codigo:'DEM-ARQ-PL-001', disciplina:'EST'})).toContain('La disciplina del código no coincide');
expect(siguienteRevision('A', false)).toBe('B');
expect(siguienteRevision('C', true)).toBe('0');
expect(siguienteRevision('0', false)).toBe('1');
expect(siguienteRevision('9', true)).toBe('10');
expect(() => siguienteRevision('Z', false)).toThrow('No hay revisión después de Z');
expect(estaAtrasado({...doc, fechaPrevista:'2026-12-13', estado:'En revisión'}, '2026-12-14')).toBe(true);
expect(estaAtrasado({...doc, fechaPrevista:'2026-12-13', estado:'Emitido'}, '2026-12-14')).toBe(false);
expect(estaAtrasado({...doc, fechaPrevista:'2026-12-14', estado:'En revisión'}, '2026-12-14')).toBe(false);
expect(venceEnDias({...doc, fechaPrevista:'2026-12-17'}, '2026-12-14', 3)).toBe(true);
expect(filtrarDocumentos(docs, {...sinFiltros, texto:'cimentacion'}, hoy).map(d=>d.codigo)).toEqual(['DEM-EST-PL-002']); // título "Cimentación"
expect(siguienteNumeroTransmittal([])).toBe('TR-0001');
expect(siguienteNumeroTransmittal(['TR-0001','TR-0009'])).toBe('TR-0010');
expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02');
```

- [ ] **Step 2:** `npx vitest run tests/shared`. Esperado: FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar los tipos, las reglas y la `Api` con las firmas de arriba. Los mensajes de error deben ser exactamente los del test.
- [ ] **Step 4:** `npx vitest run tests/shared`. Esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Dominio compartido: tipos, reglas de código, revisiones y atrasos"`

---

### Task 3: Repositorio sobre Sheets (Documentos e Historial)

**Files:**
- Create: `server/repo/tabla.ts`, `server/repo/documentos.ts`, `server/repo/config.ts`, `server/fecha.ts`
- Create: `shared/fakes/hoja.ts` (en shared/ porque el mock del cliente lo reutiliza en Task 7)
- Test: `tests/server/tabla.test.ts`, `tests/server/documentos.test.ts`

**Interfaces:**
- Produces (`server/repo/tabla.ts`):

```ts
export interface RangeLike { getValues(): unknown[][]; setValues(v: unknown[][]): RangeLike; }
export interface SheetLike { getDataRange(): RangeLike; getRange(r: number, c: number, nr: number, nc: number): RangeLike;
  appendRow(row: unknown[]): SheetLike; getLastRow(): number; }
export interface LibroLike { getSheetByName(nombre: string): SheetLike | null; }
export class Tabla<T extends object> {
  constructor(hoja: SheetLike, camposFecha?: (keyof T)[]);
  todos(): T[];                               // mapea por encabezado (fila 1)
  agregar(obj: T): void;                      // ordena los valores según el encabezado actual
  actualizarDonde(pred: (o: T) => boolean, obj: T): void; // error 'Registro no encontrado' si no hay coincidencia
  reemplazarTodo(objs: T[]): void;            // borra las filas de datos y escribe objs (para la restauración demo)
}
```

- Produces (`server/fecha.ts`): `aFechaISO(v: unknown): FechaISO | ''` (`Date` → `Utilities.formatDate(v,'America/Lima','yyyy-MM-dd')`; string ISO → igual; vacío → `''`) y `hoyISO(): FechaISO`. En las pruebas, `Utilities` se simula con un fake que formatea en America/Lima usando `Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima'})`.
- Produces (`server/repo/documentos.ts`), todas con el libro inyectado:
  - `listarDocumentos(libro: LibroLike): Documento[]`
  - `crearDocumento(libro: LibroLike, d: DocumentoNuevo, usuario: string, hoy: FechaISO): Documento`: normaliza el código, valida con `validarDocumentoNuevo` (lanza `Error(errores.join('. '))`), rechaza duplicados (`'Ya existe el documento DEM-EST-PL-001'`) y crea con rev `A`, estado `En elaboración`, `actualizado = hoy`. Añade una fila en Historial con la descripción `'Creación del documento'`.
  - `actualizarDocumento(libro, codigo, cambios: DocumentoCambios, hoy): Documento`
  - `nuevaRevision(libro, codigo, descripcion, aConstruccion, usuario, hoy): Documento`: la revisión pasa a `siguienteRevision(...)` y el estado vuelve a `En elaboración`; añade una fila en Historial. Rechaza documentos Anulados con `'No se puede revisar un documento anulado'`.
  - `marcarEmitidos(libro, codigos: string[], numero: string, hoy): void`: estado `Emitido`, `fechaEmision = hoy`, `ultimoTransmittal = numero`.
  - `listarHistorial(libro, codigo): RevisionHistorial[]`, ordenado por fecha descendente.
- Produces (`server/repo/config.ts`): `leerConfig(libro: LibroLike): Config`, que lee `Config` (columnas `clave`, `valor`), `Responsables` y `Destinatarios`.
- Produces (`shared/fakes/hoja.ts`): `crearLibroFake(hojas: Record<string, unknown[][]>): LibroLike & { datos(nombre: string): unknown[][] }` y `instalarUtilitiesFake()`.

- [ ] **Step 1: Write the failing tests**:
  - `tabla.test.ts › mapea por encabezado aunque las columnas estén reordenadas`: una hoja con encabezado `['titulo','codigo','extra']` devuelve `{titulo, codigo, extra}` correctos, y `agregar` escribe los valores en ese mismo orden (Review Focus 5).
  - `tabla.test.ts › convierte Date a ISO en Lima`: la celda `new Date('2026-12-14T03:00:00Z')` en un campo fecha → `'2026-12-13'` (en Lima son las 22:00 del día 13) (Review Focus 1).
  - `documentos.test.ts › crear normaliza y rechaza duplicado`: crear `' dem-est-pl-001 '` → código `'DEM-EST-PL-001'`, rev `'A'`; crearlo de nuevo → lanza `'Ya existe el documento DEM-EST-PL-001'` (Review Focus 2).
  - `documentos.test.ts › nuevaRevision a construcción`: un documento en rev `'B'` con `aConstruccion=true` → rev `'0'`, estado `'En elaboración'`, y Historial gana 1 fila con esa revisión.
  - `documentos.test.ts › nuevaRevision de anulado lanza error`.
  - `documentos.test.ts › marcarEmitidos actualiza estado, fecha y transmittal`.
  - `documentos.test.ts › leerConfig arma responsables y destinatarios`.
- [ ] **Step 2:** `npx vitest run tests/server`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `Tabla`, `fecha.ts`, `documentos.ts`, `config.ts` y el fake.
- [ ] **Step 4:** `npx vitest run tests/server`. Esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Repositorio Sheets: documentos, historial y config por encabezado"`

---

### Task 4: Servicio de transmittals

**Files:**
- Create: `server/transmittal/servicio.ts`, `server/transmittal/gas.ts`
- Test: `tests/server/transmittal.test.ts`

**Interfaces:**
- Consumes: `Tabla`, `listarDocumentos`, `marcarEmitidos`, `leerConfig` (Task 3); `siguienteNumeroTransmittal` (Task 2).
- Produces (`servicio.ts`):

```ts
export interface DatosPdf { numero: string; fecha: FechaISO; proyecto: string; cliente: string;
  destinatario: Destinatario; comentario: string; emitidoPor: string;
  documentos: Pick<Documento,'codigo'|'titulo'|'revision'|'disciplina'>[]; }
export interface TransmittalDeps {
  generarPdf(d: DatosPdf): { url: string; blob: unknown };
  enviarCorreo(para: string, asunto: string, html: string, adjunto: unknown): void;
  conBloqueo<T>(fn: () => T): T;
}
export function emitirTransmittal(libro: LibroLike, input: TransmittalInput, usuario: string,
  hoy: FechaISO, deps: TransmittalDeps): Transmittal;
export function listarTransmittals(libro: LibroLike): Transmittal[]; // del más reciente al más antiguo
```

  Orden dentro de `conBloqueo`: validar → numerar → `generarPdf` → `enviarCorreo` (asunto `'Transmittal TR-0001 – Proyecto Demo – Edificio Multifamiliar'`) → agregar a `Transmittals` → `marcarEmitidos`. Errores exactos: `'Seleccione al menos un documento'`, `'Destinatario no permitido'`, `'Documento no encontrado: X'`, `'No se puede emitir un documento anulado: X'`.
- Produces (`gas.ts`): `depsGas(): TransmittalDeps`, la implementación real con `DocumentApp`, `DriveApp`, `GmailApp` y `LockService`. Copia la plantilla `TEMPLATE_ID` a `FOLDER_ID`, reemplaza los marcadores `{{numero}} {{fecha}} {{proyecto}} {{cliente}} {{destinatario}} {{empresa}} {{comentario}} {{emitidoPor}}`, añade filas a la primera tabla del Doc (columnas: Código, Título, Disciplina, Rev.), guarda, exporta con `getAs('application/pdf')` a la carpeta y manda la copia del Doc a la papelera. Usa `waitLock(30000)`. Sin pruebas automáticas: se verifica en Task 9.

- [ ] **Step 1: Write the failing tests** con deps falsas que registran las llamadas:
  - `emite, numera y marca emitidos`: con 2 documentos válidos y un destinatario permitido → devuelve `numero: 'TR-0001'`; `generarPdf` y `enviarCorreo` se llaman 1 vez cada una; la hoja `Transmittals` gana 1 fila; los 2 documentos quedan en estado `'Emitido'` con `ultimoTransmittal 'TR-0001'`. Un segundo transmittal → `'TR-0002'`.
  - `rechaza destinatario no permitido`: el email `'intruso@x.com'` lanza `'Destinatario no permitido'` y no llama a `enviarCorreo` (Review Focus 3).
  - `rechaza selección vacía, anulado o inexistente sin consumir número`: cada caso lanza su mensaje; luego un transmittal válido sale como `'TR-0001'` y no se llamó a `generarPdf` en los casos fallidos (Review Focus 4).
  - `todo ocurre dentro del bloqueo`: `conBloqueo` falso marca una bandera; `generarPdf` comprueba que la bandera esté activa.
- [ ] **Step 2:** `npx vitest run tests/server/transmittal.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar `servicio.ts` y `gas.ts`.
- [ ] **Step 4:** `npx vitest run tests/server/transmittal.test.ts`. Esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Transmittals: numeración, validación, PDF y envío por Gmail"`

---

### Task 5: Alertas de atraso

**Files:**
- Create: `server/alertas.ts`
- Test: `tests/server/alertas.test.ts`

**Interfaces:**
- Consumes: `estaAtrasado`, `venceEnDias` (Task 2); `listarDocumentos`, `leerConfig` (Task 3).
- Produces:

```ts
export interface AlertaResponsable { nombre: string; email: string; atrasados: Documento[]; proximos: Documento[]; }
export function construirAlertas(docs: Documento[], cfg: Config, hoy: FechaISO): AlertaResponsable[];
export function htmlAlerta(a: AlertaResponsable, hoy: FechaISO): string; // dos tablas: "Atrasados" y "Vencen en los próximos N días"
```

  Los responsables sin documentos atrasados ni próximos no reciben correo. Los documentos cuyo `responsable` no esté en `cfg.responsables` se omiten. `atrasados` se ordena por `fechaPrevista` ascendente.

- [ ] **Step 1: Write the failing tests**:
  - Ana tiene 1 atrasado y 1 que vence en 2 días, Luis solo tiene emitidos → resultado: solo Ana, con `atrasados.length 1` y `proximos.length 1`.
  - `htmlAlerta` contiene el código del documento atrasado y el texto `'Atrasados'`.
  - Un documento de un responsable desconocido no genera alerta ni error.
- [ ] **Step 2:** `npx vitest run tests/server/alertas.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npx vitest run tests/server/alertas.test.ts`. Esperado: PASS.
- [ ] **Step 5: Commit** — `git commit -m "Alertas diarias de documentos atrasados y próximos a vencer"`

---

### Task 6: API pública, `setup()`, datos demo y disparadores

**Files:**
- Create: `server/seed.ts`, `server/setup.ts`, `server/entorno.ts`
- Modify: `server/main.ts`
- Test: `tests/server/seed.test.ts`, `tests/server/main.test.ts`

**Interfaces:**
- Consumes: todo lo de las Tasks 3–5; `Api` (Task 2).
- Produces (`seed.ts`): `datosDemo(hoy: FechaISO): { documentos: Documento[]; historial: RevisionHistorial[]; config: Config }`, con 24 documentos repartidos en las 5 disciplinas y los 4 tipos, todos con prefijo `DEM`, fechas relativas a `hoy` (al menos 4 atrasados y 3 que vencen en ≤ `diasAnticipacion` días), revisiones variadas (A, B, 0, 1), 3 responsables ficticios con correos de ejemplo y 2 destinatarios (el email de los destinatarios se toma de `Session.getEffectiveUser().getEmail()` en `setup`, para que la demo envíe solo al dueño), `diasAnticipacion: 3`.
- Produces (`entorno.ts`): `libro(): LibroLike` (abre `SPREADSHEET_ID`), `usuario(): string` (email del usuario activo o `'demo'` si está vacío).
- Produces (`setup.ts`): funciones globales que el dueño ejecuta desde el editor:
  - `setup(): void`. Es idempotente: crea el Spreadsheet, la plantilla de Docs (encabezado, marcadores, tabla de 4 columnas) y la carpeta de Drive si las Script Properties no existen; escribe los encabezados de las 6 hojas; carga `datosDemo`; instala los disparadores `enviarAlertasDiarias` (diario 8 h) y `restaurarDemo` (diario 3 h), borrando antes los existentes con esos nombres.
  - `restaurarDemo(): void`: `reemplazarTodo` en Documentos, Historial y Transmittals con datos demo frescos (Transmittals queda vacío).
  - `enviarAlertasDiarias(): void`: `construirAlertas` → un `GmailApp.sendEmail(email, 'Documentos atrasados – ' + hoy, '', {htmlBody})` por responsable.
- Produces (`main.ts`): `doGet`, más un `export function` por cada método de `Api`, con la misma firma; cada una delega con `libro()`, `usuario()`, `hoyISO()` y `depsGas()`; `crearDocumento`, `actualizarDocumento` y `nuevaRevision` van envueltas en `LockService.getScriptLock()` (`waitLock(30000)`), igual que el transmittal. También exporta `setup`, `restaurarDemo` y `enviarAlertasDiarias` para que sean globales.

- [ ] **Step 1: Write the failing tests**:
  - `seed.test.ts`: `datosDemo('2026-12-14')` → 24 documentos; todos pasan `validarDocumentoNuevo` sin errores; los códigos son únicos; `filter(estaAtrasado).length >= 4`; hay al menos un documento por disciplina.
  - `main.test.ts`: el conjunto de nombres `export function` de `server/main.ts` (con la misma regex del build) contiene todas las claves de `Api` más `doGet`, `setup`, `restaurarDemo` y `enviarAlertasDiarias`. La lista de claves de `Api` se fija en el test como un arreglo literal de 8 nombres, y `server/main.ts` se tipa con `satisfies` (ver Step 3).
- [ ] **Step 2:** `npx vitest run tests/server/seed.test.ts tests/server/main.test.ts`. Esperado: FAIL.
- [ ] **Step 3:** Implementar. Al final de `main.ts`, añadir `const _verificacion = { listarDocumentos, crearDocumento, /* …los 8 */ } satisfies Api;` para que TypeScript compruebe que las firmas coinciden con `Api`.
- [ ] **Step 4:** `npx vitest run` y `npx tsc -p tsconfig.server.json --noEmit`. Esperado: todo en PASS y sin errores de tipos.
- [ ] **Step 5: Commit** — `git commit -m "API del servidor, setup reproducible, datos demo y disparadores"`

---

### Task 7: Cliente — capa de API y backend simulado

**Files:**
- Create: `client/src/api/cliente.ts`, `client/src/api/mock.ts`
- Test: `tests/client/mock.test.ts`

**Interfaces:**
- Consumes: `Api`, `datosDemo`, la lógica de `shared/reglas.ts`.
- Produces:

```ts
// cliente.ts
export function llamar<K extends keyof Api>(fn: K, ...args: Parameters<Api[K]>): Promise<ReturnType<Api[K]>>;
// Si existe window.google?.script?.run → withSuccessHandler/withFailureHandler(err => reject(new Error(err.message)))[fn](...args)
// Si no → crearMock() (una sola instancia) con un retardo de 150 ms
// mock.ts
export function crearMock(hoy?: FechaISO): Api; // en memoria, datosDemo(hoy); aplica las mismas reglas y errores que el servidor
```

  Para no duplicar validaciones, el mock reutiliza `server/repo/*` y `server/transmittal/servicio.ts` sobre `crearLibroFake` (de `shared/fakes/hoja.ts`) con deps que no envían nada y devuelven `pdfUrl: '#demo-local'`.

- [ ] **Step 1: Write the failing test** `mock.test.ts`: `crearMock('2026-12-14')` → `listarDocumentos().length === 24`; `crearDocumento` de un código existente lanza `'Ya existe el documento …'`; `emitirTransmittal` con el primer destinatario devuelve `'TR-0001'`.
- [ ] **Step 2:** `npx vitest run tests/client`. Esperado: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npx vitest run`. Esperado: todo en PASS.
- [ ] **Step 5: Commit** — `git commit -m "Cliente: llamada tipada a google.script.run y backend simulado"`

---

### Task 8: Interfaz React

**Files:**
- Create: `client/src/App.tsx` (pestañas "Documentos" y "Transmittals", sin router), `client/src/hooks/useApi.ts`
- Create: `client/src/pages/DocumentosPage.tsx`, `client/src/pages/TransmittalsPage.tsx`
- Create: `client/src/components/TablaDocumentos.tsx`, `BarraFiltros.tsx`, `FormDocumento.tsx`, `DialogoRevision.tsx`, `DialogoTransmittal.tsx`, `Aviso.tsx` (toasts)
- Test: `tests/client/documentos.test.tsx`, `tests/client/transmittal.test.tsx` (entorno jsdom)

**Interfaces:**
- Consumes: `llamar` (Task 7), `filtrarDocumentos` y `estaAtrasado` (Task 2).
- Produces: el comportamiento visible del spec §9:
  - **Documentos:** cabecera con el nombre del proyecto y contadores (total, atrasados). `BarraFiltros` (texto, disciplina, estado, responsable, casilla "Solo atrasados"). Tabla ordenable por columna, con las filas atrasadas resaltadas (`bg-red-50`, texto `text-red-700` en la fecha) y casillas de selección. Botones "Nuevo documento", "Editar", "Nueva revisión" (diálogo con descripción y la casilla "Emitir para construcción") y "Emitir transmittal (N)" (deshabilitado con 0 seleccionados). Al hacer clic en una fila se ve su historial en un panel lateral.
  - **Transmittals:** tabla con número, fecha, destinatario, documentos y un link "Ver PDF".
  - Los errores del servidor se muestran con `Aviso`, usando el texto exacto del `Error`. Durante una llamada, el botón muestra "Procesando…" y queda deshabilitado (evita doble envío).
  - La interfaz es responsive: en móvil, la tabla tiene scroll horizontal y los filtros se apilan.

- [ ] **Step 1: Write the failing tests** (con `crearMock` inyectado):
  - `documentos.test.tsx › filtra por texto y solo atrasados`: escribir `'cimentación'` deja 1 fila; marcar "Solo atrasados" deja exactamente las filas que cumplen `estaAtrasado`.
  - `documentos.test.tsx › muestra el error del servidor`: crear un documento con un código duplicado → aparece el texto `'Ya existe el documento'`.
  - `transmittal.test.tsx › flujo completo`: seleccionar 2 filas → "Emitir transmittal (2)" → elegir destinatario → "Generar y enviar" → aparece `'TR-0001'`, y esas filas muestran el estado `'Emitido'`.
- [ ] **Step 2:** `npx vitest run tests/client`. Esperado: FAIL.
- [ ] **Step 3:** Implementar los componentes con Tailwind. El estilo, sobrio y técnico (grises, un color de acento azul), queda a criterio del implementador.
- [ ] **Step 4:** `npx vitest run`. Esperado: todo en PASS. `npm run dev` → revisar en el navegador (escritorio y 375 px) que filtros, diálogos y el transmittal funcionen con el mock.
- [ ] **Step 5: Commit** — `git commit -m "Interfaz React: documentos, revisiones y transmittals"`

---

### Task 9: Despliegue con clasp, prueba de punta a punta y README

**Files:**
- Create: `README.md`, `docs/capturas/*.png`
- Create (local, ignorado por git): `.clasp.json`

**Pasos del usuario (requieren tu cuenta de Google; Claude no los hace):**
- [ ] **Step 1:** Activar la Apps Script API en https://script.google.com/home/usersettings.
- [ ] **Step 2:** En una terminal, en la raíz del proyecto: `npx clasp login` (abre el navegador para autorizar).
- [ ] **Step 3 (opcional, para que Claude use el MCP):** `claude mcp add clasp -- npx -y @google/clasp mcp` y reiniciar la sesión.

**Pasos de implementación:**
- [ ] **Step 4:** `npx clasp create --type standalone --title "Control Documentario Demo" --rootDir dist`. Comprobar que `.clasp.json` tenga `rootDir: "dist"` y que esté en `.gitignore`.
- [ ] **Step 5:** `npm run push`. Esperado: `Pushed 3 files`.
- [ ] **Step 6:** El usuario abre el editor (`npx clasp open-script`), ejecuta `setup` una vez y acepta los permisos. Esperado: en Drive aparecen la hoja, la plantilla y la carpeta; en el editor, dos disparadores.
- [ ] **Step 7:** `npx clasp deploy --description "v1"` y obtener la URL `/exec`.
- [ ] **Step 8: Verificación de punta a punta** en la URL `/exec`, en una ventana de incógnito:
  - La tabla carga 24 documentos con atrasados en rojo.
  - Crear `DEM-ARQ-PL-099` aparece en la hoja.
  - Una nueva revisión a construcción deja rev `0` y una fila en Historial.
  - Un transmittal de 2 documentos llega al correo con el PDF adjunto, y el PDF tiene la tabla y los datos correctos.
  - Ejecutar `enviarAlertasDiarias` a mano trae un correo con tablas.
  - Ejecutar `restaurarDemo` devuelve los 24 documentos y deja Transmittals vacío.
  - Desde la consola del navegador, `google.script.run.emitirTransmittal({codigos:['DEM-EST-PL-001'],destinatarioEmail:'x@x.com',comentario:''})` falla con `'Destinatario no permitido'`.
- [ ] **Step 9:** Escribir `README.md` en español con:
  - Problema (control manual de planos en Excel y transmittals hechos a mano).
  - Solución y funcionalidades.
  - Arquitectura (diagrama de texto de shared/server/client).
  - Stack.
  - Capturas o GIF.
  - Link a la demo y su aviso: "los correos solo se envían al dueño; los datos se restauran cada noche".
  - Cómo instalarlo (los pasos 1–7).
  - Pruebas (`npm test`).
  - Impacto estimado (emitir un transmittal: de ~20 min a ~1 min).
- [ ] **Step 10: Commit** — `git commit -m "Despliegue con clasp y README"`
