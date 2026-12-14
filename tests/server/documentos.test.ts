import {
  crearDocumento,
  listarDocumentos,
  actualizarDocumento,
  nuevaRevision,
  marcarEmitidos,
  listarHistorial,
} from '../../server/repo/documentos';
import { leerConfig } from '../../server/repo/config';
import { crearLibroFake, instalarUtilitiesFake } from '../../shared/fakes/hoja';
import { hojasBase, nuevo } from './fixtures';

beforeAll(instalarUtilitiesFake);
const hoy = '2026-12-14';
const libroNuevo = () => crearLibroFake(hojasBase());

test('crear normaliza el código, inicia en rev A y registra historial', () => {
  const libro = libroNuevo();
  const d = crearDocumento(libro, nuevo(' dem-est-pl-001 '), 'ana@example.com', hoy);
  expect(d).toMatchObject({ codigo: 'DEM-EST-PL-001', revision: 'A', estado: 'En elaboración', actualizado: hoy });
  expect(listarDocumentos(libro)).toHaveLength(1);
  expect(listarHistorial(libro, 'DEM-EST-PL-001')).toEqual([
    { codigo: 'DEM-EST-PL-001', revision: 'A', fecha: hoy, descripcion: 'Creación del documento', usuario: 'ana@example.com' },
  ]);
});

test('crear rechaza duplicados aunque vengan en minúsculas', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  expect(() => crearDocumento(libro, nuevo('dem-est-pl-001'), 'u', hoy)).toThrow('Ya existe el documento DEM-EST-PL-001');
});

test('crear rechaza datos inválidos con los mensajes de validación', () => {
  expect(() => crearDocumento(libroNuevo(), nuevo('DEM-EST-PL-1'), 'u', hoy)).toThrow(
    'Código inválido: use el formato PRY-DIS-TIP-NNN',
  );
});

test('crear rechaza un responsable que no está en Config', () => {
  expect(() => crearDocumento(libroNuevo(), nuevo('DEM-EST-PL-001', { responsable: 'Nadie' }), 'u', hoy)).toThrow(
    'Responsable desconocido: Nadie',
  );
});

test('actualizar cambia campos permitidos y la fecha de actualización', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', '2026-12-01');
  const d = actualizarDocumento(libro, 'DEM-EST-PL-001', { estado: 'En revisión', titulo: 'Nuevo' }, hoy);
  expect(d).toMatchObject({ estado: 'En revisión', titulo: 'Nuevo', actualizado: hoy, revision: 'A' });
  expect(listarDocumentos(libro)[0].titulo).toBe('Nuevo');
});

test('actualizar un documento inexistente falla', () => {
  expect(() => actualizarDocumento(libroNuevo(), 'DEM-EST-PL-404', {}, hoy)).toThrow('Documento no encontrado: DEM-EST-PL-404');
});

test('nuevaRevision a construcción pasa de B a 0 y registra historial', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  nuevaRevision(libro, 'DEM-EST-PL-001', 'Observaciones del cliente', false, 'u', hoy);
  actualizarDocumento(libro, 'DEM-EST-PL-001', { estado: 'Aprobado' }, hoy);
  const d = nuevaRevision(libro, 'DEM-EST-PL-001', 'Emitido para construcción', true, 'u', '2026-12-15');
  expect(d).toMatchObject({ revision: '0', estado: 'En elaboración' });
  const h = listarHistorial(libro, 'DEM-EST-PL-001');
  expect(h).toHaveLength(3);
  expect(h[0]).toMatchObject({ revision: '0', descripcion: 'Emitido para construcción', fecha: '2026-12-15' });
});

test('nuevaRevision exige descripción', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  expect(() => nuevaRevision(libro, 'DEM-EST-PL-001', '  ', false, 'u', hoy)).toThrow('Describa el cambio de la revisión');
});

test('nuevaRevision de un documento anulado falla', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  actualizarDocumento(libro, 'DEM-EST-PL-001', { estado: 'Anulado' }, hoy);
  expect(() => nuevaRevision(libro, 'DEM-EST-PL-001', 'x', false, 'u', hoy)).toThrow(
    'No se puede revisar un documento anulado',
  );
});

test('marcarEmitidos actualiza estado, fecha de emisión y transmittal', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  crearDocumento(libro, nuevo('DEM-ARQ-PL-002'), 'u', hoy);
  marcarEmitidos(libro, ['DEM-ARQ-PL-002'], 'TR-0003', hoy);
  const [a, b] = listarDocumentos(libro);
  expect(a.estado).toBe('En elaboración');
  expect(b).toMatchObject({ estado: 'Emitido', fechaEmision: hoy, ultimoTransmittal: 'TR-0003' });
});

test('leerConfig arma proyecto, responsables y destinatarios', () => {
  const cfg = leerConfig(libroNuevo());
  expect(cfg.proyecto).toBe('Proyecto Demo – Edificio Multifamiliar');
  expect(cfg.diasAnticipacion).toBe(3);
  expect(cfg.responsables.map((r) => r.nombre)).toEqual(['Ana Torres', 'Luis Rojas']);
  expect(cfg.destinatarios[0]).toEqual({ nombre: 'Supervisión', empresa: 'Supervisora Demo', email: 'dueno@example.com' });
});

describe('actualizarDocumento valida lo que llega del cliente', () => {
  const preparar = () => {
    const libro = libroNuevo();
    crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
    return libro;
  };
  test('estado inexistente', () => {
    expect(() => actualizarDocumento(preparar(), 'DEM-EST-PL-001', { estado: 'xyz' as never }, hoy)).toThrow('Estado inválido: xyz');
  });
  test('fecha inválida', () => {
    expect(() => actualizarDocumento(preparar(), 'DEM-EST-PL-001', { fechaPrevista: 'mañana' }, hoy)).toThrow('Fecha prevista inválida');
  });
  test('Emitido solo se asigna con un transmittal', () => {
    expect(() => actualizarDocumento(preparar(), 'DEM-EST-PL-001', { estado: 'Emitido' }, hoy)).toThrow(
      'El estado Emitido se asigna al emitir un transmittal',
    );
  });
  test('título demasiado largo', () => {
    expect(() => actualizarDocumento(preparar(), 'DEM-EST-PL-001', { titulo: 'x'.repeat(151) }, hoy)).toThrow(
      'El título no puede superar 150 caracteres',
    );
  });
  test('valores que no son texto', () => {
    expect(() => actualizarDocumento(preparar(), 'DEM-EST-PL-001', { titulo: 5 as never }, hoy)).toThrow('Dato inválido: titulo');
  });
});

test('crear rechaza títulos de más de 150 caracteres', () => {
  expect(() => crearDocumento(libroNuevo(), nuevo('DEM-EST-PL-001', { titulo: 'x'.repeat(151) }), 'u', hoy)).toThrow(
    'El título no puede superar 150 caracteres',
  );
});

test('nuevaRevision rechaza descripciones de más de 300 caracteres', () => {
  const libro = libroNuevo();
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  expect(() => nuevaRevision(libro, 'DEM-EST-PL-001', 'x'.repeat(301), false, 'u', hoy)).toThrow(
    'La descripción no puede superar 300 caracteres',
  );
});
