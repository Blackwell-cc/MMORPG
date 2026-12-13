import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const sharp = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))('sharp');
export const root = fileURLToPath(new URL('../../', import.meta.url));
export const out = root + 'art/final/town-lite-v74/';
export const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

export const sources = {
  'town-01': {
    sourceId: 'village-01',
    directory: 'art/final/village-v69/',
    client: 'v69/',
    commit: '11142cb4761a9fe7584d2feac5e5a820cb729136',
    rights: 'Original project art for Blackwell-cc/MMORPG. OpenAI ImageGen, authored village composition and reused woodland art and shadow from v64. See coord/visual-handoff-v69.md.',
  },
  'meadow-01': {
    sourceId: 'meadow-01',
    directory: 'art/final/meadow-v64/',
    client: 'v64/',
    commit: 'a3c11436e563c12ce77e9c650dc4c25d20629d3d',
    rights: 'Original project art for Blackwell-cc/MMORPG. OpenAI ImageGen and authored woodland composition. See coord/visual-handoff-v64.md.',
  },
};

export const original = (id) => read(root + sources[id].directory + 'manifest.json');
export const town = original('town-01');
export const maps = { 'town-01': town.minimap, 'meadow-01': original('meadow-01').minimap };
// Different IDs share PNGs but have distinct dimensions, anchors and collisions in world units.
export const items = [
  ...Object.values(town.sprites).map((sprite) => ['town-01', sprite]),
  ['town-01', town.shadow],
  ...Object.entries(maps),
];
