// Implementación real con Docs, Drive y MailApp. Se verifica a mano tras desplegar.
import { hoyISO } from '../fecha';
import type { DatosPdf, TransmittalDeps } from './servicio';

/** Máximo de transmittals por día: protege la cuota de correo de la cuenta (~100 destinatarios/día). */
const CUPO_DIARIO = 20;

function propiedad(nombre: string): string {
  const v = PropertiesService.getScriptProperties().getProperty(nombre);
  if (!v) throw new Error(`Falta la propiedad ${nombre}. Ejecute setup().`);
  return v;
}

export function conBloqueo<T>(fn: () => T): T {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('El sistema está ocupado, intente de nuevo en unos segundos');
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function generarPdf(d: DatosPdf): { url: string; blob: GoogleAppsScript.Base.Blob } {
  const carpeta = DriveApp.getFolderById(propiedad('FOLDER_ID'));
  const copia = DriveApp.getFileById(propiedad('TEMPLATE_ID')).makeCopy(`${d.numero} (temporal)`, carpeta);
  try {
    const doc = DocumentApp.openById(copia.getId());
    const cuerpo = doc.getBody();
    const marcadores: Record<string, string> = {
      numero: d.numero,
      fecha: d.fecha,
      proyecto: d.proyecto,
      cliente: d.cliente,
      destinatario: d.destinatario.nombre,
      empresa: d.destinatario.empresa,
      comentario: d.comentario || '—',
      emitidoPor: d.emitidoPor,
    };
    for (const [k, v] of Object.entries(marcadores)) {
      // replaceText usa regex: en el reemplazo, '$' tiene significado especial.
      cuerpo.replaceText(`\\{\\{${k}\\}\\}`, v.replace(/\$/g, '\\$'));
    }
    const tabla = cuerpo.getTables()[0];
    d.documentos.forEach((x) => {
      const fila = tabla.appendTableRow();
      [x.codigo, x.titulo, x.disciplina, x.revision].forEach((v) => fila.appendTableCell(v));
    });
    doc.saveAndClose();
    const blob = copia.getAs('application/pdf').setName(`${d.numero}.pdf`);
    const pdf = carpeta.createFile(blob);
    try {
      // Datos ficticios de demo: el PDF se puede abrir con el link.
      pdf.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (_e) {
      // Algunos dominios no permiten compartir públicamente; el PDF queda privado.
    }
    return { url: pdf.getUrl(), blob };
  } finally {
    copia.setTrashed(true);
  }
}

function enviarCorreo(para: string, asunto: string, html: string, adjunto: unknown): void {
  MailApp.sendEmail({
    to: para,
    subject: asunto,
    htmlBody: html,
    name: 'Control Documentario',
    attachments: [adjunto as GoogleAppsScript.Base.Blob],
  });
}

function reservarCupo(): void {
  const props = PropertiesService.getScriptProperties();
  const clave = `CUPO_${hoyISO()}`;
  const usados = Number(props.getProperty(clave) ?? '0');
  if (usados >= CUPO_DIARIO) throw new Error('Se alcanzó el límite diario de transmittals de la demo');
  for (const k of props.getKeys()) if (k.startsWith('CUPO_') && k !== clave) props.deleteProperty(k);
  props.setProperty(clave, String(usados + 1));
}

export function depsGas(): TransmittalDeps {
  return { generarPdf, enviarCorreo, conBloqueo, reservarCupo };
}
