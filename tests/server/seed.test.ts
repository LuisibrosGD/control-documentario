import { datosDemo } from '../../server/seed';
import { ENCABEZADOS } from '../../server/esquema';
import { estaAtrasado, venceEnDias, validarDocumentoNuevo } from '../../shared/reglas';
import { DISCIPLINAS, TIPOS } from '../../shared/tipos';
import { ENC_DOCUMENTOS, ENC_HISTORIAL, ENC_TRANSMITTALS } from './fixtures';

const hoy = '2026-12-14';
const demo = datosDemo(hoy, 'dueno@gmail.com');

test('24 documentos válidos con códigos únicos', () => {
  expect(demo.documentos).toHaveLength(24);
  for (const d of demo.documentos) expect(validarDocumentoNuevo(d)).toEqual([]);
  expect(new Set(demo.documentos.map((d) => d.codigo)).size).toBe(24);
  expect(demo.documentos.every((d) => d.codigo.startsWith('DEM-'))).toBe(true);
});

test('cubre todas las disciplinas y tipos', () => {
  for (const x of DISCIPLINAS) expect(demo.documentos.some((d) => d.disciplina === x)).toBe(true);
  for (const x of TIPOS) expect(demo.documentos.some((d) => d.tipo === x)).toBe(true);
});

test('hay atrasados y próximos a vencer respecto de hoy', () => {
  expect(demo.documentos.filter((d) => estaAtrasado(d, hoy)).length).toBeGreaterThanOrEqual(4);
  expect(demo.documentos.filter((d) => venceEnDias(d, hoy, demo.config.diasAnticipacion)).length).toBeGreaterThanOrEqual(3);
});

test('los responsables de los documentos existen en la configuración', () => {
  const nombres = demo.config.responsables.map((r) => r.nombre);
  expect(demo.documentos.every((d) => nombres.includes(d.responsable))).toBe(true);
});

test('todos los correos de la demo van al dueño (alias con +)', () => {
  const correos = [...demo.config.responsables, ...demo.config.destinatarios].map((p) => p.email);
  expect(correos.every((e) => /^dueno\+[a-z]+@gmail\.com$/.test(e))).toBe(true);
  expect(new Set(demo.config.destinatarios.map((d) => d.email)).size).toBe(demo.config.destinatarios.length);
});

test('cada documento tiene historial que termina en su revisión actual', () => {
  for (const d of demo.documentos) {
    const h = demo.historial.filter((x) => x.codigo === d.codigo);
    expect(h[0]).toMatchObject({ revision: 'A', descripcion: 'Creación del documento' });
    expect(h[h.length - 1].revision).toBe(d.revision);
  }
});

test('los encabezados del esquema coinciden con los campos de los tipos', () => {
  expect(ENCABEZADOS.Documentos).toEqual(ENC_DOCUMENTOS);
  expect(Object.keys(demo.documentos[0])).toEqual(ENC_DOCUMENTOS);
  expect(ENCABEZADOS.Historial).toEqual(ENC_HISTORIAL);
  expect(Object.keys(demo.historial[0])).toEqual(ENC_HISTORIAL);
  expect(ENCABEZADOS.Transmittals).toEqual(ENC_TRANSMITTALS);
});
