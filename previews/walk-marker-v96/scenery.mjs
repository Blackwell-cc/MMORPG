// Native Canvas art review only. No game, network or browser entry point.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { paintWalkMarker } from '../../art/proposals/walk-marker-v96/paint-walk-marker.mjs';
import { speed } from './samples.mjs';

export const { createCanvas, loadImage, GlobalFonts } = createRequire(
  new URL('../npc-motion-v71/package.json', import.meta.url)
)('@napi-rs/canvas');
export const root = fileURLToPath(new URL('../../', import.meta.url));
const final = root + 'art/final/';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const cache = new Map();
export function asset(path) {
  if (!cache.has(path)) cache.set(path, loadImage(final + path));
  return cache.get(path);
}
const [idle, run, shadow] = await Promise.all(['idle', 'run', 'shadow'].map(id => asset('warrior-v8/' + id + '.png')));
const order = { water: 0, deck: 1, depth: 2 };

export async function scenery(sample, width, height, z, cx, cy) {
  const group = sample.map === 'town' ? 'village-v69/' : 'meadow-v64/';
  const map = read(final + group + 'manifest.json');
  const stuff = read(final + group + map.placement);
  const floor = createCanvas(width, height);
  const front = createCanvas(width, height);
  const left = cx - width / (2 * z), top = cy - height / (2 * z);
  const sx = x => (x - left) * z;
  const sy = y => (y - top) * z;
  const ctx = floor.getContext('2d');
  const near = front.getContext('2d');
  ctx.imageSmoothingQuality = near.imageSmoothingQuality = 'high';
  const visible = (x, y, w, h) => x < width && y < height && x + w > 0 && y + h > 0;
  for (const tile of map.tiles) {
    const x = Math.floor(sx(tile.x)), y = Math.floor(sy(tile.y));
    const w = Math.ceil(sx(tile.x + tile.worldWidth)) - x, h = Math.ceil(sy(tile.y + tile.worldHeight)) - y;
    if (visible(x,y,w,h)) ctx.drawImage(await asset(group + tile.file), x, y, w, h);
  }
  const propShadow = await asset(group + map.shadow.file);
  const layer = item => order[map.sprites[item.id].layer];
  for (const item of stuff.sort((a,b) => layer(a) - layer(b) || a.y - b.y)) {
    const d = map.sprites[item.id];
    const k = d.worldHeight / d.cell[1], w = d.worldWidth, h = d.worldHeight;
    const ox = d.anchor[0] * k, oy = d.anchor[1] * k;
    const x = sx(item.x), y = sy(item.y);
    if (!visible(x - (item.flip ? w - ox : ox) * z - 16, y - oy*z - 16, w*z + 32, h*z + 32)) continue;
    const g = d.layer === 'depth' && item.y > sample.origin.y ? near : ctx;
    g.save();
    g.translate(x, y);
    g.scale(item.flip ? -z : z, z);
    if (d.shadow) {
      const [a,b] = d.shadow;
      g.drawImage(propShadow,-a,-b,2*a,2*b);
    }
    g.drawImage(await asset(group + d.file), -ox, -oy, w, h);
    g.restore();
  }
  return { floor, front, sx, sy, z, width, height };
}

export function drawActor(c, x, y, z, distance, moving) {
  const k = 143.58528 / 512;
  c.save();
  c.translate(x, y);
  c.scale(z,z);
  c.drawImage(shadow,-58,-15,116,30);
  if (moving) {
    const i = Math.floor(((distance / (148 * 1.23)) % 1) * 8);
    c.drawImage(run, (i % 4)*424, Math.floor(i/4)*512,424,512,-212*k,-460*k,424*k,512*k);
  } else c.drawImage(idle,-176*k,-460*k,352*k,512*k);
  c.restore();
}

// For the motion study the two verified straight segments are traversed at
// reference speed. This does not model steering, reconciliation or collisions.
export function paintScene(c, scene, sample, t, { calm = false, still = false, markerOnly = false, style = 'gold' } = {}) {
  const { floor, front, z, sx, sy } = scene;
  c.drawImage(floor,0,0);
  const { marker, origin, simulated } = sample;
  c.save();
  c.translate(sx(marker.x),sy(marker.y));
  c.scale(z,z);
  paintWalkMarker(c,t,{ x:0, y:0, result:marker.result, style },calm);
  c.restore();
  if (!markerOnly) {
    const length = simulated ? 0 : marker.x - origin.x;
    const dist = still ? 0 : Math.max(0, Math.min(length,t*speed));
    drawActor(c,sx(origin.x+dist),sy(origin.y),z,dist,dist>0 && dist<length);
  }
  c.drawImage(front,0,0);
}
