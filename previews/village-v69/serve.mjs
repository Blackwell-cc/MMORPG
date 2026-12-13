import { createServer } from 'node:http';
import { readFileSync, createReadStream, statSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chdir } from 'node:process';
chdir(fileURLToPath(new URL('.', import.meta.url)));
const root = '../../art/final/';
export const entries = new Map([
  ['/', 'index.html'],
  ['/explore.mjs', 'explore.mjs'],
  ['/world.mjs', 'world.mjs'],
  ['/prompt.ttf', '../field-hud/prompt/Prompt-SemiBold.ttf'],
  ['/hero/slime.png', root + 'warrior-preview/slime.png'],
]);
for (const f of ['idle', 'run', 'shadow'])
  entries.set('/hero/' + f + '.png', root + 'warrior-v8/' + f + '.png');
for (const [area, dir, underlay] of [
  ['village', 'village-v69', 'underlay.webp'],
  ['meadow', 'meadow-v64', '../youngleaf-v64/underlay.webp'],
]) {
  const region = root + dir + '/';
  const manifest = JSON.parse(readFileSync(region + 'manifest.json'));
  entries.set('/' + area + '/underlay.webp', underlay);
  for (const f of [
    'manifest.json',
    manifest.placement,
    manifest.definitions,
    ...[
      ...manifest.tiles,
      ...Object.values(manifest.cast || {}),
      ...Object.values(manifest.sprites),
      manifest.shadow,
      manifest.minimap,
    ].map((s) => s.file),
  ])
    entries.set('/' + area + '/' + f, region + f);
}
export const types = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
};
export function start(port = 5169) {
  const server = createServer((req, res) => {
    const f = entries.get(req.url.split('?')[0]);
    if (!f) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': types[extname(f)],
      'Content-Length': statSync(f).size,
      'Cache-Control': 'no-cache',
    });
    createReadStream(f).pipe(res);
  });
  return server.listen(port, '127.0.0.1');
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  start().on('listening', () => console.log('http://127.0.0.1:5169/'));
