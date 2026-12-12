// Serve only preview files and public game art on localhost. The v69 server sets cwd to village-v69.
import { start } from '../speakers-v72/serve.mjs';
import { entries, types } from '../village-v69/serve.mjs';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = '../journey-v73/',
  dist = here + 'dist/';
mkdirSync(dist, { recursive: true });
const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
types['.css'] = 'text/css; charset=utf-8';
entries.delete('/review'); // v71 offline gallery may not have been built in this checkout.
for (const [key, path] of Object.entries({
  '/quest/': here + 'quest/',
  '/travel/': here + 'travel/',
  '/quest-art/': '../../art/final/quest-ui-v71/',
  '/map-art/': '../../art/final/map-ui-v71/',
})) {
  for (const e of readdirSync(path, { withFileTypes: true })) {
    const exposed = key.endsWith('-art/')
      ? /\.(png|webp)$|^manifest\.json$/
      : /^(index\.mjs|quest\.css|travel\.css)$/;
    if (e.isFile() && exposed.test(e.name)) entries.set(key + e.name, path + e.name);
  }
}
for (const name of ['main.mjs', 'scene.mjs', 'ui.css', 'index.html']) entries.set('/' + name, here + name);
entries.set('/', here + 'index.html');
entries.set('/hero/run-v75.webp', '../../art/final/warrior-stride-v75/run.webp');
entries.set('/hero/stride.json', '../../art/final/warrior-stride-v75/manifest.json');
// Keep the v72 portrait/lines and page controls; remove the separate nine-person review rail.
const panel = read(entries.get('/panel.mjs'))
  .replace(
    ':host{display:block;background:transparent}',
    ':host{display:block;background:transparent} #tools{display:none!important}',
  )
  .replace('ArrowLeft: () => go(n - 1), ArrowRight: () => go(n + 1)', '')
  .replace('else modal.close();', "else modal.close('read');");
if (!panel.includes("modal.close('read')") || panel.includes('ArrowRight: () => go'))
  throw Error('Check the v72 conversation controls');
writeFileSync(dist + 'panel.mjs', panel);
entries.set('/panel.mjs', dist + 'panel.mjs');
// Import only the drawing routines and sample dialogue from the approved village preview.
const prev = read('explore.mjs');
function part(begin, end) {
  const a = prev.indexOf(begin),
    b = prev.indexOf(end, a + 1);
  if (a < 0 || b < a) throw Error('v69 source changed near ' + begin);
  return prev.slice(a, b);
}
const art = `export function villageDraw({c,defsArt,inFrame,player,images,groundShade,slime,town}){
${part('const dots = town', 'const actors =')}
${part('const words =', 'function interact(')}
${part('function drawProp(p)', 'function hero(')}
${part('function mob(', 'function peek(')}
return {drawProp,mob,words,dots}
}`;
writeFileSync(dist + 'draw.mjs', art);
entries.set('/draw.mjs', dist + 'draw.mjs');
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5273).on('listening', () => console.log('http://127.0.0.1:5273/'));
