// Keep the v69 and v71 walking demos intact. Their preview server resolves files from village-v69.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { start } from '../npc-motion-v71/serve.mjs';
import { entries } from '../village-v69/serve.mjs';
const here = '../speakers-v72/',
  dist = here + 'dist/',
  quest = '../../art/final/quest-ui-v71/';
mkdirSync(dist, { recursive: true });
const read = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n');
const template = read('../quest-ui-v71/demo.html');
function take(start, end, includeEnd = false) {
  const a = template.indexOf(start),
    b = template.indexOf(end, a);
  if (a < 0 || b < 0) throw Error('Quest UI changed near ' + start);
  return template.slice(a, b + (includeEnd ? end.length : 0));
}
// Read the very same style, DOM and 9-slice draw function as the approved popup.
const css = take('*{box-sizing', '</style>').replace('body{', ':host{');
const section = take('<section class="frame" data-skin="dialog"', '</section>', true);
const config = {
  css,
  section,
  routes: JSON.parse(read(here + 'routes.json')),
  meta: JSON.parse(read(quest + 'manifest.json')),
};
const keys = ['dialog', 'next', 'next-hover', 'next-pressed', 'close', 'guild-crest'];
for (const k of keys) entries.set('/ui/' + k + '.png', quest + config.meta.sprites[k].file);
entries.set('/medium.ttf', '../field-hud/prompt/Prompt-Medium.ttf');
entries.set('/paint-portrait.mjs', '../../art/final/npc-portraits-v72/paint-portrait.mjs');
const panel = read(here + 'panel.mjs')
  .replace(/\/\*CONFIG\*\/\s*null/, () => JSON.stringify(config))
  .replace('/*PAINT*/', () => take('function paint(el){', 'const observer='))
  .replace('/*LINES*/', () => take('const lines=[', ']', true));
writeFileSync(dist + 'panel.mjs', panel);
entries.set('/panel.mjs', dist + 'panel.mjs');
const html = read('index.html')
  .replace('</style>', read(here + 'shell.css') + '\n</style>')
  .replace('</body>', '<dialog id="speech" aria-label="บทสนทนา"><div id="mount"></div></dialog></body>');
writeFileSync(dist + 'index.html', html);
entries.set('/', dist + 'index.html');
const walk = read(entries.get('/explore.mjs'));
function inject(text, before, after) {
  if (!text.includes(before)) throw Error('Village preview changed near ' + before);
  return text.replaceAll(before, () => after);
}
let code = inject(walk, "$('card').open", "($('card').open || $('speech').open)");
code = inject(
  code,
  "  $('who').textContent = m.label;",
  "  if (m.kind==='talk') return speakers.show(m);\n  $('who').textContent = m.label;",
);
// When the current speaker is near the edge of a narrow view, temporarily
// centre the pair. Avoid crowding a very short landscape with duplicate names.
code = inject(
  code,
  '  look();',
  `  look();
  if($('speech').open) {
    const speakerX=Number($('speech').dataset.x)
    if(camera.w<580) camera.x=clamp(Math.round((speakerX+player.x-camera.w)/2),0,W-camera.w)
    if(camera.h<=550) camera.y=clamp(Math.round(player.y-Math.min(camera.h/2,Math.max(132,camera.h-239))),0,H-camera.h)
  }`,
);
code = inject(code, 'if (labelSpace &&', "if (!($('speech').open && camera.h<=550) && labelSpace &&");
code = inject(
  code,
  "if ($('hud').hidden) return;",
  "if ($('hud').hidden || ($('speech').open && camera.h<=550)) return;",
);
code = inject(
  code,
  "addEventListener('resize', resize);",
  `const speakers=town ? await initPanel({
  actors,markers,words,cast:map.cast,images,redraw(){ dirty=true },
  visit(x,y,face){ jump(x,y); player.face=face; draw() }
}) : null
addEventListener('resize', resize);`,
);
code = inject(
  code,
  "$('load').hidden = true;",
  `$('load').hidden = true;
if(speakers && location.hash==='' && !new URLSearchParams(location.search).has('walk')) speakers.visit(0);`,
);
writeFileSync(dist + 'walk.mjs', "import {initPanel} from './panel.mjs'\n" + code);
entries.set('/explore.mjs', dist + 'walk.mjs');
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5172).on('listening', () => console.log('http://127.0.0.1:5172/'));
