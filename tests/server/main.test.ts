import { readFileSync } from 'node:fs';
import { METODOS_API } from '../../shared/api';
// @ts-expect-error módulo JS sin tipos
import { nombresExportados } from '../../scripts/nombres.mjs';

test('main.ts expone como globales la API, doGet y las tareas de mantenimiento', () => {
  const nombres: string[] = nombresExportados(readFileSync('server/main.ts', 'utf8'));
  expect(METODOS_API).toEqual([
    'listarDocumentos', 'crearDocumento', 'actualizarDocumento', 'nuevaRevision',
    'listarHistorial', 'obtenerConfig', 'emitirTransmittal', 'listarTransmittals',
  ]);
  for (const n of [...METODOS_API, 'doGet', 'setup', 'restaurarDemo', 'enviarAlertasDiarias']) {
    expect(nombres).toContain(n);
  }
});
