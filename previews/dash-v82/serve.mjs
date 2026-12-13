// Same camera, maps and art as V80. Only the review page and its pose selector differ.
import { start } from '../guide-v77/serve.mjs';
import { entries } from '../village-v69/serve.mjs';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const here = fileURLToPath(new URL('.', import.meta.url));
for (const name of ['index.html', 'review.css', 'review.mjs', 'samples.mjs'])
  entries.set('/' + name, here + name);
entries.set('/', here + 'index.html');
entries.set('/paint-dash.mjs', here + '../../art/final/dash-v82/paint-dash.mjs');
const source = readFileSync(entries.get('/draw.mjs'), 'utf8');
const cycle = 'const i = Math.floor(((distance / (148 * 1.23)) % 1) * 8);';
if (source.split(cycle).length !== 2) throw Error('Check the V76 pose selector');
mkdirSync(here + 'dist/', { recursive: true });
writeFileSync(here + 'dist/draw.mjs', source.replace(cycle, 'const i = player.sampleFrame;'));
entries.set('/draw.mjs', here + 'dist/draw.mjs');
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5282).on('listening', () => console.log('http://127.0.0.1:5282/'));
