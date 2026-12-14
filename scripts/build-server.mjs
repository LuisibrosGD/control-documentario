// Compila server/main.ts para Apps Script: un IIFE en `__app` y una función
// global por cada `export function X` de server/main.ts (Apps Script solo ve
// funciones declaradas en el nivel superior).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

export function nombresExportados(fuente) {
  return [...fuente.matchAll(/^export function (\w+)/gm)].map((m) => m[1]);
}

const resultado = await build({
  entryPoints: ['server/main.ts'],
  bundle: true,
  format: 'iife',
  globalName: '__app',
  target: 'es2020',
  write: false,
  charset: 'utf8',
});

const nombres = nombresExportados(readFileSync('server/main.ts', 'utf8'));
const stubs = nombres
  .map((n) => `function ${n}(){return __app.${n}.apply(this,arguments)}`)
  .join('\n');
writeFileSync('dist/Code.js', `${resultado.outputFiles[0].text}\n${stubs}\n`);
console.log(`Code.js: ${nombres.length} funciones globales (${nombres.join(', ')})`);
