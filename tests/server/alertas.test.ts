import { construirAlertas, htmlAlerta } from '../../server/alertas';
import type { Config, Documento } from '../../shared/tipos';

const hoy = '2026-12-14';
const cfg: Config = {
  proyecto: 'Proyecto Demo', cliente: 'Cliente', diasAnticipacion: 3,
  responsables: [{ nombre: 'Ana Torres', email: 'ana@example.com' }, { nombre: 'Luis Rojas', email: 'luis@example.com' }],
  destinatarios: [],
};
const d = (codigo: string, responsable: string, fechaPrevista: string, estado: Documento['estado'] = 'En revisión'): Documento => ({
  codigo, titulo: `Título ${codigo}`, disciplina: 'EST', tipo: 'PL', revision: 'A', estado, responsable,
  fechaPrevista, fechaEmision: '', ultimoTransmittal: '', link: '', actualizado: hoy,
});

const docs = [
  d('DEM-EST-PL-002', 'Ana Torres', '2026-12-10'),
  d('DEM-EST-PL-001', 'Ana Torres', '2026-12-05'),
  d('DEM-EST-PL-003', 'Ana Torres', '2026-12-16'),
  d('DEM-EST-PL-004', 'Ana Torres', '2026-12-30'),
  d('DEM-EST-PL-005', 'Luis Rojas', '2026-12-01', 'Emitido'),
];

test('agrupa por responsable y omite a quien no tiene pendientes', () => {
  const alertas = construirAlertas(docs, cfg, hoy);
  expect(alertas).toHaveLength(1);
  expect(alertas[0].email).toBe('ana@example.com');
  expect(alertas[0].atrasados.map((x) => x.codigo)).toEqual(['DEM-EST-PL-001', 'DEM-EST-PL-002']);
  expect(alertas[0].proximos.map((x) => x.codigo)).toEqual(['DEM-EST-PL-003']);
});

test('responsable desconocido no genera alerta ni error', () => {
  expect(construirAlertas([d('DEM-EST-PL-009', 'Nadie', '2026-12-01')], cfg, hoy)).toEqual([]);
});

test('el HTML lista atrasados y próximos con días de atraso', () => {
  const html = htmlAlerta(construirAlertas(docs, cfg, hoy)[0], hoy, cfg);
  expect(html).toContain('Atrasados');
  expect(html).toContain('Vencen en los próximos 3 días');
  expect(html).toContain('DEM-EST-PL-001');
  expect(html).toContain('9'); // 2026-12-05 → 9 días de atraso
  expect(html).toContain('Proyecto Demo');
});
