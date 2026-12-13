// Extend only the review renderer in this server. The game and previous preview remain untouched.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { entries, start } from '../village-v69/serve.mjs';
const out = '../../art/final/npc-motion-v71/',
  local = '../npc-motion-v71/dist/';
mkdirSync(local, { recursive: true });
const { cast } = JSON.parse(readFileSync(out + 'manifest.json'));
const old = JSON.parse(readFileSync(entries.get('/village/manifest.json')));
const scripts = readFileSync('explore.mjs', 'utf8').replaceAll('\r\n', '\n');
let mod =
  `import {paintNpc,npcPhase} from './paint-npc.mjs'
const calm=matchMedia('(prefers-reduced-motion: reduce)')
let clock=0
calm.onchange=()=>{dirty=true}
` +
  scripts
    .replace(
      'function step(now) {',
      `function step(now) {
 if(!atlasOpen&&town&&!calm.matches&&now-clock*1000>=40){clock=now/1000;dirty=true}`,
    )
    .replace(
      'c.drawImage(images[s.file], -s.worldWidth / 2, -s.worldHeight, s.worldWidth, s.worldHeight);',
      `paintNpc(c,clock,{image:images[s.file],sprite:s,phase:npcPhase(a.x,a.y)},calm.matches)`,
    )
    .replace('else showMap(true);', 'else showMap(false);');
if (!mod.includes('paintNpc(c,clock')) throw new Error('Village preview changed');
writeFileSync(local + 'walk.mjs', mod);
writeFileSync(local + 'village.json', JSON.stringify({ ...old, cast }));
entries.set('/village/manifest.json', local + 'village.json');
entries.set('/paint-npc.mjs', out + 'paint-npc.mjs');
entries.set('/explore.mjs', local + 'walk.mjs');
entries.set('/review', local + 'Team-v71.html');
for (const s of Object.values(cast)) entries.set('/village/' + s.file, out + s.file);
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5171).on('listening', () => console.log('http://127.0.0.1:5171/review'));
