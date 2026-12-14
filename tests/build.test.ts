import { execSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

test('build produce dist con los tres archivos y doGet global', () => {
  execSync('npm run build', { stdio: 'pipe', env: { ...process.env, NODE_ENV: 'production' } });
  expect(readdirSync('dist').sort()).toEqual(['Code.js', 'appsscript.json', 'index.html']);
  const code = readFileSync('dist/Code.js', 'utf8');
  expect(code).toMatch(/^function doGet\(\)\{return __app\.doGet\.apply/m);
  const html = readFileSync('dist/index.html', 'utf8');
  expect(html).not.toMatch(/<script[^>]+src=/);
  expect(html.length).toBeLessThan(350_000); // React en modo producción
}, 120_000);
