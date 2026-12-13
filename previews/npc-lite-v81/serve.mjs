// Reuse the village's explicit file allowlist; no uploads or external resources.
import { start, entries, types } from '../village-v69/serve.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const home = fileURLToPath(new URL('.', import.meta.url));
const art = home + '../../art/final/';
types['.css'] = 'text/css; charset=utf-8';
entries.set('/', home + 'compare.html');
entries.set('/compare.css', home + 'compare.css');
entries.set('/compare.mjs', home + 'compare.mjs');
entries.set('/paint-npc.mjs', art + 'npc-motion-v71/paint-npc.mjs');
entries.set('/paint-portrait.mjs', art + 'npc-portraits-v72/paint-portrait.mjs');
for (const [name, path] of Object.entries({
  original: 'npc-motion-v71',
  idle: 'npc-lite-v81/idle',
  portraits: 'npc-lite-v81/portraits',
})) {
  const dir = art + path + '/';
  entries.set('/' + name + '.json', dir + 'manifest.json');
  for (const s of Object.values(JSON.parse(readFileSync(dir + 'manifest.json')).cast))
    entries.set('/' + name + '/' + s.file, dir + s.file);
}
for (const icon of ['corner', 'guild-crest'])
  entries.set('/' + icon + '.png', art + 'quest-ui-v71/' + icon + '.png');
entries.set('/town.webp', art + 'map-ui-v71/town-01.webp');
entries.set('/medium.ttf', '../field-hud/prompt/Prompt-Medium.ttf');
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5281).on('listening', () => console.log('http://127.0.0.1:5281/'));
