// Backend en memoria para desarrollar la interfaz sin desplegar a Apps Script.
// Reutiliza el código real del servidor sobre una hoja simulada, así las
// validaciones y los mensajes de error son exactamente los mismos.
import type { Api } from '../../../shared/api';
import { crearLibroFake } from '../../../shared/fakes/hoja';
import type { FechaISO } from '../../../shared/tipos';
import { ENCABEZADOS } from '../../../server/esquema';
import { leerConfig } from '../../../server/repo/config';
import * as docs from '../../../server/repo/documentos';
import type { LibroLike } from '../../../server/repo/tabla';
import { datosDemo } from '../../../server/seed';
import * as transmittal from '../../../server/transmittal/servicio';

function hoyLocal(): FechaISO {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
}

function filas(encabezado: readonly string[], objs: object[]): unknown[][] {
  return [[...encabezado], ...objs.map((o) => encabezado.map((h) => (o as Record<string, unknown>)[h] ?? ''))];
}

export function crearMock(hoy: FechaISO = hoyLocal()): Api {
  const demo = datosDemo(hoy);
  const libro: LibroLike = crearLibroFake({
    Documentos: filas(ENCABEZADOS.Documentos, demo.documentos),
    Historial: filas(ENCABEZADOS.Historial, demo.historial),
    Transmittals: [[...ENCABEZADOS.Transmittals]],
    Config: [['clave', 'valor'], ['proyecto', demo.config.proyecto], ['cliente', demo.config.cliente], ['diasAnticipacion', demo.config.diasAnticipacion]],
    Responsables: filas(ENCABEZADOS.Responsables, demo.config.responsables),
    Destinatarios: filas(ENCABEZADOS.Destinatarios, demo.config.destinatarios),
  });
  const usuario = 'local@demo';
  const deps: transmittal.TransmittalDeps = {
    conBloqueo: (fn) => fn(),
    generarPdf: () => ({ url: '#demo-local', blob: null }),
    enviarCorreo: () => {},
  };
  return {
    listarDocumentos: () => docs.listarDocumentos(libro),
    crearDocumento: (d) => docs.crearDocumento(libro, d, usuario, hoy),
    actualizarDocumento: (c, cambios) => docs.actualizarDocumento(libro, c, cambios, hoy),
    nuevaRevision: (c, desc, aC) => docs.nuevaRevision(libro, c, desc, aC, usuario, hoy),
    listarHistorial: (c) => docs.listarHistorial(libro, c),
    obtenerConfig: () => leerConfig(libro),
    emitirTransmittal: (input) => transmittal.emitirTransmittal(libro, input, usuario, hoy, deps),
    listarTransmittals: () => transmittal.listarTransmittals(libro),
  };
}
