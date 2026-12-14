import { emitirTransmittal, listarTransmittals, type DatosPdf, type TransmittalDeps } from '../../server/transmittal/servicio';
import { crearDocumento, actualizarDocumento, listarDocumentos } from '../../server/repo/documentos';
import { crearLibroFake, instalarUtilitiesFake } from '../../shared/fakes/hoja';
import { hojasBase, nuevo } from './fixtures';

beforeAll(instalarUtilitiesFake);
const hoy = '2026-12-14';
const DEST = 'dueno@example.com';

function preparar() {
  const libro = crearLibroFake(hojasBase());
  crearDocumento(libro, nuevo('DEM-EST-PL-001'), 'u', hoy);
  crearDocumento(libro, nuevo('DEM-ARQ-PL-002'), 'u', hoy);
  crearDocumento(libro, nuevo('DEM-IIEE-PL-003'), 'u', hoy);
  actualizarDocumento(libro, 'DEM-IIEE-PL-003', { estado: 'Anulado' }, hoy);
  let enBloqueo = false;
  const llamadas = { pdf: [] as DatosPdf[], correos: [] as { para: string; asunto: string; html: string }[] };
  const deps: TransmittalDeps = {
    conBloqueo: (fn) => {
      enBloqueo = true;
      try { return fn(); } finally { enBloqueo = false; }
    },
    generarPdf: (d) => {
      if (!enBloqueo) throw new Error('generarPdf fuera del bloqueo');
      llamadas.pdf.push(d);
      return { url: `https://drive/${d.numero}.pdf`, blob: d.numero };
    },
    enviarCorreo: (para, asunto, html) => {
      llamadas.correos.push({ para, asunto, html });
    },
  };
  return { libro, deps, llamadas };
}

test('emite, numera y marca los documentos como emitidos', () => {
  const { libro, deps, llamadas } = preparar();
  const t = emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001', 'dem-arq-pl-002'], destinatarioEmail: DEST, comentario: 'Para revisión' }, 'ana@example.com', hoy, deps);
  expect(t).toEqual({
    numero: 'TR-0001',
    fecha: hoy,
    destinatario: 'Supervisión (Supervisora Demo)',
    email: DEST,
    documentos: 'DEM-EST-PL-001 rev A; DEM-ARQ-PL-002 rev A',
    pdfUrl: 'https://drive/TR-0001.pdf',
    emitidoPor: 'ana@example.com',
  });
  expect(llamadas.pdf).toHaveLength(1);
  expect(llamadas.pdf[0]).toMatchObject({ proyecto: 'Proyecto Demo – Edificio Multifamiliar', cliente: 'Inmobiliaria Demo S.A.C.', comentario: 'Para revisión' });
  expect(llamadas.pdf[0].documentos.map((d) => d.codigo)).toEqual(['DEM-EST-PL-001', 'DEM-ARQ-PL-002']);
  expect(llamadas.correos).toHaveLength(1);
  expect(llamadas.correos[0].para).toBe(DEST);
  expect(llamadas.correos[0].asunto).toBe('Transmittal TR-0001 – Proyecto Demo – Edificio Multifamiliar');
  expect(llamadas.correos[0].html).toContain('DEM-ARQ-PL-002');
  expect(listarTransmittals(libro)).toHaveLength(1);
  const docs = listarDocumentos(libro);
  expect(docs.filter((d) => d.estado === 'Emitido').map((d) => d.ultimoTransmittal)).toEqual(['TR-0001', 'TR-0001']);
  const t2 = emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001'], destinatarioEmail: DEST, comentario: '' }, 'u', hoy, deps);
  expect(t2.numero).toBe('TR-0002');
  expect(listarTransmittals(libro).map((x) => x.numero)).toEqual(['TR-0002', 'TR-0001']);
});

test('rechaza destinatario no permitido sin enviar nada', () => {
  const { libro, deps, llamadas } = preparar();
  expect(() => emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001'], destinatarioEmail: 'intruso@x.com', comentario: '' }, 'u', hoy, deps)).toThrow('Destinatario no permitido');
  expect(llamadas.correos).toHaveLength(0);
  expect(llamadas.pdf).toHaveLength(0);
});

test('el destinatario se compara sin mayúsculas ni espacios', () => {
  const { libro, deps } = preparar();
  expect(emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001'], destinatarioEmail: ' Dueno@Example.com ', comentario: '' }, 'u', hoy, deps).email).toBe(DEST);
});

test('rechaza selección vacía, anulado, inexistente o repetido sin consumir número', () => {
  const { libro, deps, llamadas } = preparar();
  const emitir = (codigos: string[]) => () => emitirTransmittal(libro, { codigos, destinatarioEmail: DEST, comentario: '' }, 'u', hoy, deps);
  expect(emitir([])).toThrow('Seleccione al menos un documento');
  expect(emitir(['DEM-IIEE-PL-003'])).toThrow('No se puede emitir un documento anulado: DEM-IIEE-PL-003');
  expect(emitir(['DEM-EST-PL-999'])).toThrow('Documento no encontrado: DEM-EST-PL-999');
  expect(emitir(['DEM-EST-PL-001', 'dem-est-pl-001'])).toThrow('Documento repetido: DEM-EST-PL-001');
  expect(llamadas.pdf).toHaveLength(0);
  expect(emitir(['DEM-EST-PL-001'])().numero).toBe('TR-0001');
});

test('si falla el envío del correo no se registra el transmittal', () => {
  const { libro, deps } = preparar();
  deps.enviarCorreo = () => { throw new Error('Cuota de Gmail agotada'); };
  expect(() => emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001'], destinatarioEmail: DEST, comentario: '' }, 'u', hoy, deps)).toThrow('Cuota de Gmail agotada');
  expect(listarTransmittals(libro)).toHaveLength(0);
  expect(listarDocumentos(libro)[0].estado).toBe('En elaboración');
});

test('respeta el cupo diario antes de generar el PDF', () => {
  const { libro, deps, llamadas } = preparar();
  let reservas = 0;
  deps.reservarCupo = () => {
    reservas++;
    if (reservas > 1) throw new Error('Se alcanzó el límite diario de transmittals de la demo');
  };
  emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001'], destinatarioEmail: DEST, comentario: '' }, 'u', hoy, deps);
  expect(() => emitirTransmittal(libro, { codigos: ['DEM-ARQ-PL-002'], destinatarioEmail: DEST, comentario: '' }, 'u', hoy, deps)).toThrow(
    'Se alcanzó el límite diario de transmittals de la demo',
  );
  expect(llamadas.pdf).toHaveLength(1);
});

test('rechaza comentarios de más de 500 caracteres', () => {
  const { libro, deps, llamadas } = preparar();
  expect(() => emitirTransmittal(libro, { codigos: ['DEM-EST-PL-001'], destinatarioEmail: DEST, comentario: 'x'.repeat(501) }, 'u', hoy, deps)).toThrow(
    'El comentario no puede superar 500 caracteres',
  );
  expect(llamadas.pdf).toHaveLength(0);
});
