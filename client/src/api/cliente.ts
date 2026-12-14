import type { Api } from '../../../shared/api';
import { crearMock } from './mock';

type Run = Record<string, (...args: unknown[]) => void> & {
  withSuccessHandler(f: (v: unknown) => void): Run;
  withFailureHandler(f: (e: { message?: string } | string) => void): Run;
};

function scriptRun(): Run | undefined {
  return (globalThis as { google?: { script?: { run?: Run } } }).google?.script?.run;
}

let mock: Api | undefined;
/** Solo para pruebas. */
export function __reiniciarMock(): void {
  mock = undefined;
}

/** Quita el prefijo que Apps Script agrega a los mensajes ("Error: ", "Exception: "). */
function limpiar(mensaje: string): string {
  return mensaje.replace(/^(Error|Exception):\s*/, '');
}

/** Llama a una función del servidor con tipos. Fuera de Apps Script usa el backend simulado. */
export function llamar<K extends keyof Api>(fn: K, ...args: Parameters<Api[K]>): Promise<ReturnType<Api[K]>> {
  const run = scriptRun();
  if (run) {
    return new Promise((resolve, reject) => {
      run
        .withSuccessHandler((v) => resolve(v as ReturnType<Api[K]>))
        .withFailureHandler((e) => reject(new Error(limpiar(typeof e === 'string' ? e : (e.message ?? 'Error desconocido')))))
        [fn](...args);
    });
  }
  mock ??= crearMock();
  const api = mock;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        // structuredClone imita la serialización de google.script.run (sin referencias compartidas).
        resolve(structuredClone((api[fn] as (...a: unknown[]) => ReturnType<Api[K]>)(...args)));
      } catch (e) {
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    }, import.meta.env?.MODE === 'test' ? 0 : 150);
  });
}
