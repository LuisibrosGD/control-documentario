import type { Documento, DocumentoNuevo, FechaISO, Filtros } from './tipos';

const REGEX_CODIGO = /^[A-Z]{3}-(ARQ|EST|IIEE|IISS|IIMM)-(PL|MC|ET|MT)-\d{3}$/;
const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADOS_CERRADOS = ['Emitido', 'Anulado'];

export const MAX_TITULO = 150;
export const MAX_DESCRIPCION = 300;
export const MAX_COMENTARIO = 500;

export function normalizarCodigo(c: string): string {
  return c.trim().toUpperCase();
}

export function esFechaISO(f: string): boolean {
  if (!REGEX_FECHA.test(f)) return false;
  const d = new Date(`${f}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
}

export function validarDocumentoNuevo(d: DocumentoNuevo): string[] {
  const errores: string[] = [];
  const codigo = normalizarCodigo(d.codigo);
  const m = REGEX_CODIGO.exec(codigo);
  if (!m) {
    errores.push('Código inválido: use el formato PRY-DIS-TIP-NNN');
  } else {
    if (m[1] !== d.disciplina) errores.push('La disciplina del código no coincide');
    if (m[2] !== d.tipo) errores.push('El tipo del código no coincide');
  }
  if (!d.titulo.trim()) errores.push('El título es obligatorio');
  if (d.titulo.length > MAX_TITULO) errores.push(`El título no puede superar ${MAX_TITULO} caracteres`);
  if (!esFechaISO(d.fechaPrevista)) errores.push('Fecha prevista inválida');
  return errores;
}

/**
 * Letras (A, B, C…) son revisiones internas; al emitirse para construcción
 * pasan a números (0, 1, 2…), que siguen avanzando de uno en uno.
 */
export function siguienteRevision(actual: string, aConstruccion: boolean): string {
  if (/^\d+$/.test(actual)) return String(Number(actual) + 1);
  if (!/^[A-Z]$/.test(actual)) throw new Error(`Revisión inválida: ${actual}`);
  if (aConstruccion) return '0';
  if (actual === 'Z') throw new Error('No hay revisión después de Z');
  return String.fromCharCode(actual.charCodeAt(0) + 1);
}

export function estaAtrasado(d: Documento, hoy: FechaISO): boolean {
  return d.fechaPrevista < hoy && !ESTADOS_CERRADOS.includes(d.estado);
}

export function venceEnDias(d: Documento, hoy: FechaISO, dias: number): boolean {
  if (ESTADOS_CERRADOS.includes(d.estado)) return false;
  return d.fechaPrevista >= hoy && d.fechaPrevista <= sumarDias(hoy, dias);
}

function sinTildes(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filtrarDocumentos(docs: Documento[], f: Filtros, hoy: FechaISO): Documento[] {
  const texto = sinTildes(f.texto.trim());
  return docs.filter(
    (d) =>
      (!texto || sinTildes(`${d.codigo} ${d.titulo} ${d.responsable}`).includes(texto)) &&
      (!f.disciplina || d.disciplina === f.disciplina) &&
      (!f.estado || d.estado === f.estado) &&
      (!f.responsable || d.responsable === f.responsable) &&
      (!f.soloAtrasados || estaAtrasado(d, hoy)),
  );
}

export function siguienteNumeroTransmittal(existentes: string[]): string {
  const max = existentes.reduce((m, n) => {
    const x = /^TR-(\d+)$/.exec(n);
    return x ? Math.max(m, Number(x[1])) : m;
  }, 0);
  return `TR-${String(max + 1).padStart(4, '0')}`;
}

export function sumarDias(f: FechaISO, n: number): FechaISO {
  const d = new Date(`${f}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
