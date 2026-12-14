import { sumarDias } from '../shared/reglas';
import type { Config, Disciplina, Documento, Estado, FechaISO, RevisionHistorial, TipoDoc } from '../shared/tipos';

/** Alias con '+' (dueno+ana@gmail.com): llega al mismo buzón, así la demo solo escribe al dueño. */
export function alias(email: string, etiqueta: string): string {
  const [usuario, dominio] = email.split('@');
  return `${usuario}+${etiqueta}@${dominio}`;
}

const RESPONSABLES = [
  { nombre: 'Ana Torres', etiqueta: 'ana' },
  { nombre: 'Luis Rojas', etiqueta: 'luis' },
  { nombre: 'Carla Medina', etiqueta: 'carla' },
];

// [disciplina, tipo, n°, título, revisión, estado, responsable (índice), días respecto de hoy]
type Semilla = [Disciplina, TipoDoc, number, string, string, Estado, number, number];
const SEMILLAS: Semilla[] = [
  ['ARQ', 'PL', 1, 'Planta de distribución – sótanos', '0', 'Emitido', 0, -20],
  ['ARQ', 'PL', 2, 'Planta típica – pisos 2 al 8', 'B', 'En revisión', 0, -3],
  ['ARQ', 'PL', 3, 'Elevaciones principales', 'A', 'En elaboración', 0, 2],
  ['ARQ', 'PL', 4, 'Cortes y detalle de escalera', 'A', 'En elaboración', 0, 12],
  ['ARQ', 'ET', 1, 'Especificaciones técnicas de acabados', 'B', 'Aprobado', 0, 5],
  ['ARQ', 'MT', 1, 'Metrado de arquitectura', 'A', 'En elaboración', 0, 10],
  ['EST', 'PL', 1, 'Planta de cimentación', '1', 'Emitido', 1, -30],
  ['EST', 'PL', 2, 'Encofrado de losas típicas', '0', 'Emitido', 1, -10],
  ['EST', 'PL', 3, 'Detalle de placas y columnas', 'C', 'En revisión', 1, -5],
  ['EST', 'MC', 1, 'Memoria de cálculo estructural', 'B', 'Aprobado', 1, 1],
  ['EST', 'MT', 1, 'Metrado de concreto y acero', 'A', 'En elaboración', 1, 8],
  ['EST', 'ET', 1, 'Especificaciones técnicas de concreto', '0', 'Emitido', 1, -25],
  ['IIEE', 'PL', 1, 'Alimentadores y tableros', 'A', 'En revisión', 2, -2],
  ['IIEE', 'PL', 2, 'Alumbrado y tomacorrientes – piso típico', 'A', 'En elaboración', 2, 3],
  ['IIEE', 'MC', 1, 'Cálculo de máxima demanda', '0', 'Emitido', 2, -15],
  ['IIEE', 'ET', 1, 'Especificaciones técnicas eléctricas', 'A', 'En elaboración', 2, 15],
  ['IIEE', 'MT', 1, 'Metrado de instalaciones eléctricas', 'A', 'En elaboración', 2, 9],
  ['IISS', 'PL', 1, 'Red de agua fría y caliente', 'B', 'En revisión', 2, -7],
  ['IISS', 'PL', 2, 'Red de desagüe y ventilación', 'A', 'En elaboración', 2, 6],
  ['IISS', 'PL', 3, 'Sistema de agua contra incendio', 'A', 'Anulado', 2, -12],
  ['IISS', 'MC', 1, 'Cálculo de dotación y cisterna', '0', 'Emitido', 2, -18],
  ['IIMM', 'PL', 1, 'Ventilación mecánica de sótanos', 'A', 'En elaboración', 1, -1],
  ['IIMM', 'PL', 2, 'Presurización de escaleras', 'A', 'En elaboración', 1, 20],
  ['IIMM', 'ET', 1, 'Especificaciones técnicas de ascensores', 'B', 'En revisión', 1, 2],
];

/** Secuencia de revisiones hasta `rev`: 'B' → A, B; '1' → A, B, 0, 1. */
function secuencia(rev: string): string[] {
  if (/^\d+$/.test(rev)) return ['A', 'B', ...Array.from({ length: Number(rev) + 1 }, (_, i) => String(i))];
  const fin = rev.charCodeAt(0) - 64;
  return Array.from({ length: fin }, (_, i) => String.fromCharCode(65 + i));
}

function descripcion(rev: string, i: number): string {
  if (i === 0) return 'Creación del documento';
  if (rev === '0') return 'Emitido para construcción';
  if (/^\d+$/.test(rev)) return 'Actualización por consultas de obra';
  return 'Levantamiento de observaciones de la supervisión';
}

export function datosDemo(
  hoy: FechaISO,
  emailDueno = 'demo@example.com',
): { documentos: Documento[]; historial: RevisionHistorial[]; config: Config } {
  const config: Config = {
    proyecto: 'Proyecto Demo – Edificio Multifamiliar',
    cliente: 'Inmobiliaria Demo S.A.C.',
    diasAnticipacion: 3,
    responsables: RESPONSABLES.map((r) => ({ nombre: r.nombre, email: alias(emailDueno, r.etiqueta) })),
    destinatarios: [
      { nombre: 'Ing. Supervisor', empresa: 'Supervisión Demo E.I.R.L.', email: alias(emailDueno, 'supervision') },
      { nombre: 'Residente de obra', empresa: 'Constructora Demo S.A.', email: alias(emailDueno, 'obra') },
    ],
  };
  const documentos: Documento[] = [];
  const historial: RevisionHistorial[] = [];
  for (const [disciplina, tipo, n, titulo, revision, estado, r, dias] of SEMILLAS) {
    const codigo = `DEM-${disciplina}-${tipo}-${String(n).padStart(3, '0')}`;
    const fechaPrevista = sumarDias(hoy, dias);
    const revs = secuencia(revision);
    const fechaRev = (i: number) => sumarDias(hoy, Math.min(dias, 0) - 6 * (revs.length - i));
    revs.forEach((rev, i) =>
      historial.push({ codigo, revision: rev, fecha: fechaRev(i), descripcion: descripcion(rev, i), usuario: config.responsables[r].email }),
    );
    documentos.push({
      codigo,
      titulo,
      disciplina,
      tipo,
      revision,
      estado,
      responsable: RESPONSABLES[r].nombre,
      fechaPrevista,
      fechaEmision: estado === 'Emitido' ? fechaPrevista : '',
      ultimoTransmittal: '',
      link: '',
      actualizado: fechaRev(revs.length - 1),
    });
  }
  return { documentos, historial, config };
}
