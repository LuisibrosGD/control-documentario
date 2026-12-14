import { MAX_COMENTARIO, normalizarCodigo, siguienteNumeroTransmittal } from '../../shared/reglas';
import type { Destinatario, Documento, FechaISO, Transmittal, TransmittalInput } from '../../shared/tipos';
import { escaparHtml, tablaHtml } from '../html';
import { leerConfig } from '../repo/config';
import { listarDocumentos, marcarEmitidos } from '../repo/documentos';
import { hoja, Tabla, type LibroLike } from '../repo/tabla';

export interface DatosPdf {
  numero: string;
  fecha: FechaISO;
  proyecto: string;
  cliente: string;
  destinatario: Destinatario;
  comentario: string;
  emitidoPor: string;
  documentos: Pick<Documento, 'codigo' | 'titulo' | 'revision' | 'disciplina'>[];
}

export interface TransmittalDeps {
  generarPdf(d: DatosPdf): { url: string; blob: unknown };
  enviarCorreo(para: string, asunto: string, html: string, adjunto: unknown): void;
  conBloqueo<T>(fn: () => T): T;
  /** Lanza un error si se agotó el cupo diario (protege la cuota de correo de la demo). */
  reservarCupo?(): void;
}

const tablaTransmittals = (libro: LibroLike) => new Tabla<Transmittal>(hoja(libro, 'Transmittals'), ['fecha']);

export function listarTransmittals(libro: LibroLike): Transmittal[] {
  return tablaTransmittals(libro).todos().reverse();
}

function validar(libro: LibroLike, input: TransmittalInput) {
  if (!input.codigos.length) throw new Error('Seleccione al menos un documento');
  if (input.comentario.length > MAX_COMENTARIO) {
    throw new Error(`El comentario no puede superar ${MAX_COMENTARIO} caracteres`);
  }
  const cfg = leerConfig(libro);
  const email = input.destinatarioEmail.trim().toLowerCase();
  const destinatario = cfg.destinatarios.find((d) => d.email.trim().toLowerCase() === email);
  if (!destinatario) throw new Error('Destinatario no permitido');

  const todos = listarDocumentos(libro);
  const vistos = new Set<string>();
  const documentos = input.codigos.map((c) => {
    const codigo = normalizarCodigo(c);
    if (vistos.has(codigo)) throw new Error(`Documento repetido: ${codigo}`);
    vistos.add(codigo);
    const d = todos.find((x) => x.codigo === codigo);
    if (!d) throw new Error(`Documento no encontrado: ${codigo}`);
    if (d.estado === 'Anulado') throw new Error(`No se puede emitir un documento anulado: ${codigo}`);
    return d;
  });
  return { cfg, destinatario, documentos };
}

function cuerpoCorreo(d: DatosPdf): string {
  return [
    `<p>Estimados ${escaparHtml(d.destinatario.nombre)} (${escaparHtml(d.destinatario.empresa)}):</p>`,
    `<p>Adjuntamos el transmittal <b>${d.numero}</b> del ${escaparHtml(d.proyecto)} con los siguientes documentos:</p>`,
    tablaHtml(
      ['Código', 'Título', 'Disciplina', 'Rev.'],
      d.documentos.map((x) => [x.codigo, x.titulo, x.disciplina, x.revision]),
    ),
    d.comentario ? `<p><b>Comentario:</b> ${escaparHtml(d.comentario)}</p>` : '',
    `<p>Emitido por ${escaparHtml(d.emitidoPor)} el ${d.fecha}.</p>`,
  ].join('\n');
}

export function emitirTransmittal(
  libro: LibroLike,
  input: TransmittalInput,
  usuario: string,
  hoy: FechaISO,
  deps: TransmittalDeps,
): Transmittal {
  return deps.conBloqueo(() => {
    const { cfg, destinatario, documentos } = validar(libro, input);
    deps.reservarCupo?.();
    const numero = siguienteNumeroTransmittal(listarTransmittals(libro).map((t) => t.numero));
    const datos: DatosPdf = {
      numero,
      fecha: hoy,
      proyecto: cfg.proyecto,
      cliente: cfg.cliente,
      destinatario,
      comentario: input.comentario.trim(),
      emitidoPor: usuario,
      documentos: documentos.map(({ codigo, titulo, revision, disciplina }) => ({ codigo, titulo, revision, disciplina })),
    };
    const pdf = deps.generarPdf(datos);
    deps.enviarCorreo(destinatario.email, `Transmittal ${numero} – ${cfg.proyecto}`, cuerpoCorreo(datos), pdf.blob);
    const t: Transmittal = {
      numero,
      fecha: hoy,
      destinatario: `${destinatario.nombre} (${destinatario.empresa})`,
      email: destinatario.email,
      documentos: documentos.map((d) => `${d.codigo} rev ${d.revision}`).join('; '),
      pdfUrl: pdf.url,
      emitidoPor: usuario,
    };
    tablaTransmittals(libro).agregar(t);
    marcarEmitidos(libro, documentos.map((d) => d.codigo), numero, hoy);
    return t;
  });
}
