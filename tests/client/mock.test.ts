import { crearMock } from '../../client/src/api/mock';
import { llamar, __reiniciarMock } from '../../client/src/api/cliente';

const hoy = '2026-12-14';

test('el mock arranca con los 24 documentos demo', () => {
  expect(crearMock(hoy).listarDocumentos()).toHaveLength(24);
});

test('el mock aplica las mismas validaciones que el servidor', () => {
  const api = crearMock(hoy);
  const existente = api.listarDocumentos()[0];
  expect(() => api.crearDocumento({ ...existente })).toThrow(`Ya existe el documento ${existente.codigo}`);
});

test('el mock emite transmittals sin enviar correos', () => {
  const api = crearMock(hoy);
  const dest = api.obtenerConfig().destinatarios[0];
  const t = api.emitirTransmittal({ codigos: ['DEM-ARQ-PL-003'], destinatarioEmail: dest.email, comentario: '' });
  expect(t).toMatchObject({ numero: 'TR-0001', pdfUrl: '#demo-local' });
  expect(api.listarDocumentos().find((d) => d.codigo === 'DEM-ARQ-PL-003')?.estado).toBe('Emitido');
});

describe('llamar', () => {
  afterEach(() => {
    delete (globalThis as Record<string, unknown>).google;
    __reiniciarMock();
  });

  test('sin google.script.run usa el mock', async () => {
    await expect(llamar('listarDocumentos')).resolves.toHaveLength(24);
  });

  test('los errores del mock llegan como Error rechazado', async () => {
    await expect(llamar('nuevaRevision', 'DEM-NO-EXISTE', 'x', false)).rejects.toThrow('Documento no encontrado');
  });

  test('con google.script.run llama a la función del servidor', async () => {
    const run = {
      exito: (_: unknown) => {},
      fallo: (_: unknown) => {},
      withSuccessHandler(f: (v: unknown) => void) { this.exito = f; return this; },
      withFailureHandler(f: (e: unknown) => void) { this.fallo = f; return this; },
      listarHistorial(codigo: string) { this.exito([{ codigo }]); },
      obtenerConfig() { this.fallo({ message: 'Exception: Falta la propiedad SPREADSHEET_ID' }); },
    };
    (globalThis as Record<string, unknown>).google = { script: { run } };
    await expect(llamar('listarHistorial', 'X')).resolves.toEqual([{ codigo: 'X' }]);
    await expect(llamar('obtenerConfig')).rejects.toThrow('Falta la propiedad SPREADSHEET_ID');
  });
});
