// Scope the new cast to this preview process. v69's files stay unchanged.
import { entries, start } from '../village-v69/serve.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const relative = '../village-npc-v70/';
const folder = '../../art/final/village-npc-v70/';
const { cast } = JSON.parse(readFileSync(folder + 'manifest.json'));
for (const s of Object.values(cast)) entries.set('/village/' + s.file, folder + s.file);
entries.set('/review', relative + 'dist/NPC-v70.html');
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5170).on('listening', () => console.log('http://127.0.0.1:5170/review'));
