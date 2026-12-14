/** Nombres de las funciones `export function X` de un archivo fuente. */
export function nombresExportados(fuente) {
  return [...fuente.matchAll(/^export function (\w+)/gm)].map((m) => m[1]);
}
