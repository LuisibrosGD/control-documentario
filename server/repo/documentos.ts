import {
  esFechaISO,
  MAX_DESCRIPCION,
  MAX_TITULO,
  normalizarCodigo,
  siguienteRevision,
  validarDocumentoNuevo,
} from '../../shared/reglas';
import { ESTADOS } from '../../shared/tipos';
import type {
  Documento,
  DocumentoCambios,
  DocumentoNuevo,
  FechaISO,
  RevisionHistorial,
} from '../../shared/tipos';
import { leerConfig } from './config';
import { hoja, Tabla, type LibroLike } from './tabla';

export const tablaDocumentos = (libro: LibroLike) =>
  new Tabla<Documento>(hoja(libro, 'Documentos'), ['fechaPrevista', 'fechaEmision', 'actualizado']);
export const tablaHistorial = (libro: LibroLike) =>
  new Tabla<RevisionHistorial>(hoja(libro, 'Historial'), ['fecha']);

export function listarDocumentos(libro: LibroLike): Documento[] {
  return tablaDocumentos(libro).todos();
}

function buscar(libro: LibroLike, codigo: string): Documento {
  const c = normalizarCodigo(codigo);
  const d = listarDocumentos(libro).find((x) => x.codigo === c);
  if (!d) throw new Error(`Documento no encontrado: ${c}`);
  return d;
}

function guardar(libro: LibroLike, d: Documento): void {
  tablaDocumentos(libro).actualizarDonde((x) => x.codigo === d.codigo, d);
}

function validarResponsable(libro: LibroLike, nombre: string): void {
  if (!leerConfig(libro).responsables.some((r) => r.nombre === nombre)) {
    throw new Error(`Responsable desconocido: ${nombre}`);
  }
}

export function crearDocumento(libro: LibroLike, d: DocumentoNuevo, usuario: string, hoy: FechaISO): Documento {
  const errores = validarDocumentoNuevo(d);
  if (errores.length) throw new Error(errores.join('. '));
  const codigo = normalizarCodigo(d.codigo);
  if (listarDocumentos(libro).some((x) => x.codigo === codigo)) {
    throw new Error(`Ya existe el documento ${codigo}`);
  }
  validarResponsable(libro, d.responsable);
  const doc: Documento = {
    codigo,
    titulo: d.titulo.trim(),
    disciplina: d.disciplina,
    tipo: d.tipo,
    revision: 'A',
    estado: 'En elaboración',
    responsable: d.responsable,
    fechaPrevista: d.fechaPrevista,
    fechaEmision: '',
    ultimoTransmittal: '',
    link: d.link.trim(),
    actualizado: hoy,
  };
  tablaDocumentos(libro).agregar(doc);
  tablaHistorial(libro).agregar({ codigo, revision: 'A', fecha: hoy, descripcion: 'Creación del documento', usuario });
  return doc;
}

export function actualizarDocumento(
  libro: LibroLike,
  codigo: string,
  cambios: DocumentoCambios,
  hoy: FechaISO,
): Documento {
  const actual = buscar(libro, codigo);
  const permitido: DocumentoCambios = {};
  for (const k of ['titulo', 'estado', 'responsable', 'fechaPrevista', 'link'] as const) {
    const v = cambios[k];
    if (v === undefined) continue;
    if (typeof v !== 'string') throw new Error(`Dato inválido: ${k}`);
    (permitido as Record<string, string>)[k] = k === 'titulo' || k === 'link' ? v.trim() : v;
  }
  if (permitido.titulo !== undefined) {
    if (!permitido.titulo) throw new Error('El título es obligatorio');
    if (permitido.titulo.length > MAX_TITULO) throw new Error(`El título no puede superar ${MAX_TITULO} caracteres`);
  }
  if (permitido.estado !== undefined) {
    if (!(ESTADOS as readonly string[]).includes(permitido.estado)) throw new Error(`Estado inválido: ${permitido.estado}`);
    if (permitido.estado === 'Emitido' && actual.estado !== 'Emitido') {
      throw new Error('El estado Emitido se asigna al emitir un transmittal');
    }
  }
  if (permitido.fechaPrevista !== undefined && !esFechaISO(permitido.fechaPrevista)) {
    throw new Error('Fecha prevista inválida');
  }
  if (permitido.responsable !== undefined) validarResponsable(libro, permitido.responsable);
  const doc: Documento = { ...actual, ...permitido, actualizado: hoy };
  guardar(libro, doc);
  return doc;
}

export function nuevaRevision(
  libro: LibroLike,
  codigo: string,
  descripcion: string,
  aConstruccion: boolean,
  usuario: string,
  hoy: FechaISO,
): Documento {
  const actual = buscar(libro, codigo);
  if (actual.estado === 'Anulado') throw new Error('No se puede revisar un documento anulado');
  if (!descripcion.trim()) throw new Error('Describa el cambio de la revisión');
  if (descripcion.length > MAX_DESCRIPCION) {
    throw new Error(`La descripción no puede superar ${MAX_DESCRIPCION} caracteres`);
  }
  const doc: Documento = {
    ...actual,
    revision: siguienteRevision(actual.revision, aConstruccion),
    estado: 'En elaboración',
    actualizado: hoy,
  };
  guardar(libro, doc);
  tablaHistorial(libro).agregar({
    codigo: doc.codigo,
    revision: doc.revision,
    fecha: hoy,
    descripcion: descripcion.trim(),
    usuario,
  });
  return doc;
}

export function marcarEmitidos(libro: LibroLike, codigos: string[], numero: string, hoy: FechaISO): void {
  for (const c of codigos) {
    const d = buscar(libro, c);
    guardar(libro, { ...d, estado: 'Emitido', fechaEmision: hoy, ultimoTransmittal: numero, actualizado: hoy });
  }
}

export function listarHistorial(libro: LibroLike, codigo: string): RevisionHistorial[] {
  const c = normalizarCodigo(codigo);
  return tablaHistorial(libro)
    .todos()
    .map((h, i) => ({ h, i }))
    .filter(({ h }) => h.codigo === c)
    .sort((a, b) => (a.h.fecha === b.h.fecha ? b.i - a.i : a.h.fecha < b.h.fecha ? 1 : -1))
    .map(({ h }) => h);
}
