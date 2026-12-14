import type {
  Config,
  Documento,
  DocumentoCambios,
  DocumentoNuevo,
  RevisionHistorial,
  Transmittal,
  TransmittalInput,
} from './tipos';

/** Funciones del servidor que la web app llama con google.script.run. */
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

export const METODOS_API = [
  'listarDocumentos',
  'crearDocumento',
  'actualizarDocumento',
  'nuevaRevision',
  'listarHistorial',
  'obtenerConfig',
  'emitirTransmittal',
  'listarTransmittals',
] as const satisfies readonly (keyof Api)[];
