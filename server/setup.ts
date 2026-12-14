import { ENCABEZADOS, type NombreHoja } from './esquema';
import { construirAlertas, htmlAlerta } from './alertas';
import { hoyISO } from './fecha';
import { leerConfig } from './repo/config';
import { listarDocumentos, tablaDocumentos, tablaHistorial } from './repo/documentos';
import { hoja, Tabla, type LibroLike } from './repo/tabla';
import { datosDemo } from './seed';
import { libro } from './entorno';

const props = () => PropertiesService.getScriptProperties();

function emailDueno(): string {
  return Session.getEffectiveUser().getEmail();
}

function crearCarpeta(): GoogleAppsScript.Drive.Folder {
  const id = props().getProperty('FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const carpeta = DriveApp.createFolder('Control Documentario – Demo');
  props().setProperty('FOLDER_ID', carpeta.getId());
  return carpeta;
}

function crearLibro(carpeta: GoogleAppsScript.Drive.Folder): GoogleAppsScript.Spreadsheet.Spreadsheet {
  const id = props().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('Control Documentario – Registro');
  DriveApp.getFileById(ss.getId()).moveTo(carpeta);
  props().setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

function asegurarHojas(ss: GoogleAppsScript.Spreadsheet.Spreadsheet): void {
  // Las fechas se leen en hora de Lima: la hoja debe guardarlas en la misma zona.
  ss.setSpreadsheetTimeZone('America/Lima');
  for (const nombre of Object.keys(ENCABEZADOS) as NombreHoja[]) {
    const h = ss.getSheetByName(nombre) ?? ss.insertSheet(nombre);
    const enc = ENCABEZADOS[nombre] as readonly string[];
    if (h.getLastRow() === 0) {
      h.getRange(1, 1, 1, enc.length).setValues([[...enc]]).setFontWeight('bold').setBackground('#e5e7eb');
      h.setFrozenRows(1);
    }
  }
  const sobrante = ss.getSheetByName('Hoja 1') ?? ss.getSheetByName('Sheet1');
  if (sobrante && ss.getSheets().length > 1) ss.deleteSheet(sobrante);
}

function crearPlantilla(carpeta: GoogleAppsScript.Drive.Folder): void {
  if (props().getProperty('TEMPLATE_ID')) return;
  const doc = DocumentApp.create('Plantilla – Transmittal');
  const cuerpo = doc.getBody();
  cuerpo.appendParagraph('TRANSMITTAL {{numero}}').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  for (const linea of [
    'Proyecto: {{proyecto}}',
    'Cliente: {{cliente}}',
    'Fecha: {{fecha}}',
    'Para: {{destinatario}} – {{empresa}}',
    'Emitido por: {{emitidoPor}}',
  ]) {
    cuerpo.appendParagraph(linea);
  }
  cuerpo.appendParagraph('Documentos transmitidos').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  const tabla = cuerpo.appendTable([['Código', 'Título', 'Disciplina', 'Rev.']]);
  const encabezado = tabla.getRow(0);
  for (let i = 0; i < encabezado.getNumCells(); i++) {
    encabezado.getCell(i).setBackgroundColor('#e5e7eb').editAsText().setBold(true);
  }
  cuerpo.appendParagraph('Comentario: {{comentario}}');
  cuerpo.appendParagraph('');
  cuerpo.appendParagraph('Recibido por: ______________________    Fecha: ____________');
  const vacio = cuerpo.getChild(0);
  if (vacio.getType() === DocumentApp.ElementType.PARAGRAPH && vacio.asParagraph().getText() === '') {
    cuerpo.removeChild(vacio);
  }
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(carpeta);
  props().setProperty('TEMPLATE_ID', doc.getId());
}

function cargarDatosDemo(l: LibroLike): void {
  const demo = datosDemo(hoyISO(), emailDueno());
  tablaDocumentos(l).reemplazarTodo(demo.documentos);
  tablaHistorial(l).reemplazarTodo(demo.historial);
  new Tabla(hoja(l, 'Transmittals')).reemplazarTodo([]);
  new Tabla<{ clave: string; valor: string }>(hoja(l, 'Config')).reemplazarTodo([
    { clave: 'proyecto', valor: demo.config.proyecto },
    { clave: 'cliente', valor: demo.config.cliente },
    { clave: 'diasAnticipacion', valor: String(demo.config.diasAnticipacion) },
  ]);
  new Tabla(hoja(l, 'Responsables')).reemplazarTodo(demo.config.responsables);
  new Tabla(hoja(l, 'Destinatarios')).reemplazarTodo(demo.config.destinatarios);
}

function instalarDisparadores(): void {
  const nombres = ['enviarAlertasDiarias', 'restaurarDemo'];
  for (const t of ScriptApp.getProjectTriggers()) {
    if (nombres.includes(t.getHandlerFunction())) ScriptApp.deleteTrigger(t);
  }
  ScriptApp.newTrigger('enviarAlertasDiarias').timeBased().everyDays(1).atHour(8).inTimezone('America/Lima').create();
  ScriptApp.newTrigger('restaurarDemo').timeBased().everyDays(1).atHour(3).inTimezone('America/Lima').create();
}

/** Crea (o reutiliza) hoja, plantilla y carpeta, carga los datos demo e instala los disparadores. */
export function setupImpl(): void {
  const carpeta = crearCarpeta();
  const ss = crearLibro(carpeta);
  asegurarHojas(ss);
  crearPlantilla(carpeta);
  cargarDatosDemo(ss as unknown as LibroLike);
  instalarDisparadores();
  console.log(`Listo. Hoja: ${ss.getUrl()}`);
}

export function restaurarDemoImpl(): void {
  cargarDatosDemo(libro());
}

export function enviarAlertasDiariasImpl(): void {
  const l = libro();
  const hoy = hoyISO();
  const cfg = leerConfig(l);
  for (const a of construirAlertas(listarDocumentos(l), cfg, hoy)) {
    MailApp.sendEmail({
      to: a.email,
      subject: `Documentos atrasados – ${cfg.proyecto} – ${hoy}`,
      htmlBody: htmlAlerta(a, hoy, cfg),
      name: 'Control Documentario',
    });
  }
}
