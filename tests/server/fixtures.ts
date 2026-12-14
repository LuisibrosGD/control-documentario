export const ENC_DOCUMENTOS = [
  'codigo', 'titulo', 'disciplina', 'tipo', 'revision', 'estado', 'responsable',
  'fechaPrevista', 'fechaEmision', 'ultimoTransmittal', 'link', 'actualizado',
];
export const ENC_HISTORIAL = ['codigo', 'revision', 'fecha', 'descripcion', 'usuario'];
export const ENC_TRANSMITTALS = ['numero', 'fecha', 'destinatario', 'email', 'documentos', 'pdfUrl', 'emitidoPor'];

export function hojasBase() {
  return {
    Documentos: [ENC_DOCUMENTOS],
    Historial: [ENC_HISTORIAL],
    Transmittals: [ENC_TRANSMITTALS],
    Config: [
      ['clave', 'valor'],
      ['proyecto', 'Proyecto Demo – Edificio Multifamiliar'],
      ['cliente', 'Inmobiliaria Demo S.A.C.'],
      ['diasAnticipacion', 3],
    ],
    Responsables: [
      ['nombre', 'email'],
      ['Ana Torres', 'ana@example.com'],
      ['Luis Rojas', 'luis@example.com'],
    ],
    Destinatarios: [
      ['nombre', 'empresa', 'email'],
      ['Supervisión', 'Supervisora Demo', 'dueno@example.com'],
    ],
  };
}

export const nuevo = (codigo: string, extra: Record<string, string> = {}) => {
  const [, disciplina, tipo] = codigo.trim().toUpperCase().split('-');
  return {
    codigo,
    titulo: `Documento ${codigo}`,
    disciplina,
    tipo,
    responsable: 'Ana Torres',
    fechaPrevista: '2026-12-20',
    link: '',
    ...extra,
  } as never;
};
