// Self-contained owner preview. The shared engine only needs the contents of art/final/village-v69/.
import { entries, types } from './serve.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname } from 'node:path';
const read = (f) => readFileSync(f, 'utf8');
const embed = {};
for (const [path, file] of entries) {
  const ext = extname(file);
  if (ext === '.mjs' || ext === '.html') continue;
  embed[path] =
    ext === '.json'
      ? JSON.parse(read(file))
      : 'data:' + types[ext] + ';base64,' + readFileSync(file).toString('base64');
}
const helpers = 'data:text/javascript;base64,' + readFileSync('world.mjs').toString('base64');
const app = read('explore.mjs').replace('./world.mjs', helpers);
const html = read('index.html')
  .replace('/prompt.ttf', embed['/prompt.ttf'])
  .replace('/hero/idle.png', embed['/hero/idle.png'])
  .replace(
    '</head>',
    () =>
      '<script type="text/plain" id="font-license">' +
      read('../field-hud/prompt/OFL.txt') +
      '</script></head>',
  )
  .replace(
    /<script type="module" src="\.\/explore\.mjs"><\/script>/,
    () =>
      '<script>globalThis.embedded=' +
      JSON.stringify(embed) +
      '</script><script type="module">' +
      app +
      '</script>',
  );
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Village-v69.html', html);
console.log('dist/Village-v69.html');
