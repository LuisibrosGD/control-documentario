export const DISCIPLINAS = ['ARQ', 'EST', 'IIEE', 'IISS', 'IIMM'] as const;
export const TIPOS = ['PL', 'MC', 'ET', 'MT'] as const;
export const ESTADOS = ['En elaboración', 'En revisión', 'Aprobado', 'Emitido', 'Anulado'] as const;

export const NOMBRE_DISCIPLINA: Record<Disciplina, string> = {
  ARQ: 'Arquitectura',
  EST: 'Estructuras',
  IIEE: 'Instalaciones eléctricas',
  IISS: 'Instalaciones sanitarias',
  IIMM: 'Instalaciones mecánicas',
};
export const NOMBRE_TIPO: Record<TipoDoc, string> = {
  PL: 'Plano',
  MC: 'Memoria de cálculo',
  ET: 'Especificación técnica',
  MT: 'Metrado',
};

export type Disciplina = (typeof DISCIPLINAS)[number];
export type TipoDoc = (typeof TIPOS)[number];
export type Estado = (typeof ESTADOS)[number];
/** Fecha 'YYYY-MM-DD' en America/Lima. */
export type FechaISO = string;

export interface Documento {
  codigo: string;
  titulo: string;
  disciplina: Disciplina;
  tipo: TipoDoc;
  revision: string;
  estado: Estado;
  responsable: string;
  fechaPrevista: FechaISO;
  fechaEmision: FechaISO | '';
  ultimoTransmittal: string;
  link: string;
  actualizado: FechaISO;
}

export type DocumentoNuevo = Pick<
  Documento,
  'codigo' | 'titulo' | 'disciplina' | 'tipo' | 'responsable' | 'fechaPrevista' | 'link'
>;
export type DocumentoCambios = Partial<
  Pick<Documento, 'titulo' | 'estado' | 'responsable' | 'fechaPrevista' | 'link'>
>;

export interface RevisionHistorial {
  codigo: string;
  revision: string;
  fecha: FechaISO;
  descripcion: string;
  usuario: string;
}

export interface Persona {
  nombre: string;
  email: string;
}
export interface Destinatario extends Persona {
  empresa: string;
}

export interface Config {
  proyecto: string;
  cliente: string;
  diasAnticipacion: number;
  responsables: Persona[];
  destinatarios: Destinatario[];
}

export interface TransmittalInput {
  codigos: string[];
  destinatarioEmail: string;
  comentario: string;
}

export interface Transmittal {
  numero: string;
  fecha: FechaISO;
  destinatario: string;
  email: string;
  /** 'DEM-EST-PL-001 rev 0; DEM-ARQ-PL-002 rev B' */
  documentos: string;
  pdfUrl: string;
  emitidoPor: string;
}

export interface Filtros {
  texto: string;
  disciplina: Disciplina | '';
  estado: Estado | '';
  responsable: string;
  soloAtrasados: boolean;
}

export const SIN_FILTROS: Filtros = {
  texto: '',
  disciplina: '',
  estado: '',
  responsable: '',
  soloAtrasados: false,
};
