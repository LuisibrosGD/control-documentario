import { Tabla } from '../../server/repo/tabla';
import { crearLibroFake, instalarUtilitiesFake } from '../../shared/fakes/hoja';

beforeAll(instalarUtilitiesFake);

interface Fila { codigo: string; titulo: string; extra: string; fecha: string }

test('mapea por encabezado aunque las columnas estén reordenadas', () => {
  const libro = crearLibroFake({ H: [['titulo', 'fecha', 'codigo', 'extra'], ['Planta', '2026-12-01', 'X-1', 'e']] });
  const t = new Tabla<Fila>(libro.getSheetByName('H')!, ['fecha']);
  expect(t.todos()).toEqual([{ titulo: 'Planta', fecha: '2026-12-01', codigo: 'X-1', extra: 'e' }]);
  t.agregar({ codigo: 'X-2', titulo: 'Corte', extra: '', fecha: '2026-12-02' });
  expect(libro.datos('H')[2]).toEqual(['Corte', '2026-12-02', 'X-2', '']);
});

test('convierte Date a ISO en hora de Lima', () => {
  const libro = crearLibroFake({ H: [['codigo', 'fecha'], ['X-1', new Date('2026-12-14T03:00:00Z')]] });
  const t = new Tabla<{ codigo: string; fecha: string }>(libro.getSheetByName('H')!, ['fecha']);
  expect(t.todos()[0].fecha).toBe('2026-12-13');
});

test('convierte números a texto (revisión 0 no se pierde)', () => {
  const libro = crearLibroFake({ H: [['codigo', 'revision'], ['X-1', 0]] });
  const t = new Tabla<{ codigo: string; revision: string }>(libro.getSheetByName('H')!);
  expect(t.todos()[0].revision).toBe('0');
});

test('actualizarDonde reemplaza la fila y falla si no existe', () => {
  const libro = crearLibroFake({ H: [['codigo', 'titulo'], ['A', '1'], ['B', '2']] });
  const t = new Tabla<{ codigo: string; titulo: string }>(libro.getSheetByName('H')!);
  t.actualizarDonde((o) => o.codigo === 'B', { codigo: 'B', titulo: 'nuevo' });
  expect(libro.datos('H')[2]).toEqual(['B', 'nuevo']);
  expect(() => t.actualizarDonde((o) => o.codigo === 'Z', { codigo: 'Z', titulo: '' })).toThrow(
    'Registro no encontrado',
  );
});

test('reemplazarTodo deja solo los nuevos registros', () => {
  const libro = crearLibroFake({ H: [['codigo', 'titulo'], ['A', '1'], ['B', '2'], ['C', '3']] });
  const t = new Tabla<{ codigo: string; titulo: string }>(libro.getSheetByName('H')!);
  t.reemplazarTodo([{ codigo: 'Z', titulo: '9' }]);
  expect(t.todos()).toEqual([{ codigo: 'Z', titulo: '9' }]);
  t.reemplazarTodo([]);
  expect(t.todos()).toEqual([]);
});

test('tabla vacía (solo encabezado) devuelve lista vacía', () => {
  const libro = crearLibroFake({ H: [['codigo', 'titulo']] });
  expect(new Tabla(libro.getSheetByName('H')!).todos()).toEqual([]);
});

test('texto que Sheets interpretaría (fórmulas, fracciones) se guarda y se lee literal', async () => {
  const { crearLibroFakeSheets } = await import('../../shared/fakes/hoja');
  const libro = crearLibroFakeSheets({ H: [['codigo', 'titulo', 'fecha']] });
  const t = new Tabla<{ codigo: string; titulo: string; fecha: string }>(libro.getSheetByName('H')!, ['fecha']);
  for (const titulo of ['=IMPORTXML("http://x","//a")', '1/2', '+51 999', '-3', '@x', "'citado"]) {
    t.reemplazarTodo([]);
    t.agregar({ codigo: 'X-1', titulo, fecha: '2026-12-14' });
    expect(t.todos()[0]).toEqual({ codigo: 'X-1', titulo, fecha: '2026-12-14' });
  }
});
