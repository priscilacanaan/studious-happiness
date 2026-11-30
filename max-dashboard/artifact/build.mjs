// Gera artifact/dist/index.html: uma única página com React, ReactDOM, Tailwind (CSS gerado) e o app embutidos.
// Não depende de CDN, então funciona no Claude e localmente.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const client = path.join(root, '..', 'client', 'node_modules');
const read = (p) => fs.readFileSync(p, 'utf8');

const build = path.join(root, '.build');
fs.mkdirSync(build, { recursive: true });
const cssOut = path.join(build, 'tailwind.css');
execFileSync(path.join(client, '.bin', 'tailwindcss'), [
  '-c', path.join(root, 'tailwind.config.cjs'),
  '-i', path.join(root, 'src', 'input.css'),
  '-o', cssOut, '--minify',
], { stdio: ['ignore', 'ignore', 'inherit'], cwd: root });

const parts = {
  __CSS__: read(cssOut),
  __REACT__: read(path.join(client, 'react', 'umd', 'react.production.min.js')),
  __REACT_DOM__: read(path.join(client, 'react-dom', 'umd', 'react-dom.production.min.js')),
  __APP__: read(path.join(root, 'src', 'app.js')),
};

let html = read(path.join(root, 'src', 'index.html'));
for (const [key, value] of Object.entries(parts)) {
  if (/<\/script/i.test(value) || /<\/style/i.test(value)) throw new Error(`${key} contém fechamento de tag e quebraria o HTML`);
  html = html.replace(`/*${key}*/`, () => value);
}

const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'index.html'), html);
console.log(`dist/index.html gerado (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
