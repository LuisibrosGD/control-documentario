/** Encabezados de cada hoja (fila 1). El orden es solo el inicial: se leen por nombre. */
export const ENCABEZADOS = {
  Documentos: [
    'codigo', 'titulo', 'disciplina', 'tipo', 'revision', 'estado', 'responsable',
    'fechaPrevista', 'fechaEmision', 'ultimoTransmittal', 'link', 'actualizado',
  ],
  Historial: ['codigo', 'revision', 'fecha', 'descripcion', 'usuario'],
  Transmittals: ['numero', 'fecha', 'destinatario', 'email', 'documentos', 'pdfUrl', 'emitidoPor'],
  Config: ['clave', 'valor'],
  Responsables: ['nombre', 'email'],
  Destinatarios: ['nombre', 'empresa', 'email'],
} as const;

export type NombreHoja = keyof typeof ENCABEZADOS;
