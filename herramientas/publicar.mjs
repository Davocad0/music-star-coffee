/*
  Publica la carta en Cloudflare Pages: node herramientas/publicar.mjs
  Sube solo lo que necesita el celular. Van también js/negocio.js y fotos/pago-qr.png, que no están en GitHub.
  Con --probar arma la carpeta y no sube nada. La primera vez: npx wrangler login
*/
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url)), correr = (orden) => execSync(orden, { cwd: raiz, stdio: 'inherit' });

correr('node --test --test-reporter=dot pruebas/carta.test.mjs');
for (const f of ['js/negocio.js', 'fotos/pago-qr.png']) if (!existsSync(join(raiz, f))) throw new Error('Falta ' + f + ': sin eso no se puede pedir ni pagar.');

const sitio = mkdtempSync(join(tmpdir(), 'carta-'));
for (const cosa of ['index.html', 'css', 'js', 'fotos', 'audio']) cpSync(join(raiz, cosa), join(sitio, cosa), { recursive: true });

if (process.argv.includes('--probar')) console.log('\nLista, sin subir: ' + sitio);
else {
  correr(`npx --yes wrangler@4 pages deploy "${sitio}" --project-name music-star-coffee --branch main --commit-dirty=true`);
  rmSync(sitio, { recursive: true });
}
