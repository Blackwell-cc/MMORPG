import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { W, H, CW, CH, landmarks, spawn } from './world.mjs';
import { prepare, root } from './assets.mjs';
import { compose } from './layout.mjs';
const { sprites, defs, cast, shadow } = await prepare();
for (const id of ['iris', 'daisy', 'lilac']) {
  sprites[id].layer = 'deck';
  sprites[id].colliders = defs[id].colliders = [];
}
const { props, actors, markers } = compose(sprites, defs);
const map = {
  id: 'village-01',
  width: W,
  height: H,
  spawn,
  paintedInGround: false,
  landmarks,
  links: [
    {
      id: 'meadow-gate',
      label: 'ทางไปทุ่งใบอ่อน',
      x: 6060,
      y: 550,
      radius: 56,
      arrive: { x: 6060, y: 785 },
      to: null,
    },
  ],
};
const save = (f, o) => writeFileSync(root + f, JSON.stringify(o, null, 2) + '\n');
const still = {
  layout: 'row',
  frames: 1,
  frameMs: [0],
  faces: 'none',
  keys: {},
  status: 'proposal',
  source: 'Project v69 village · authored layout and original ImageGen textures',
};
const tiles = [],
  ctx = createCanvas(W / 4, H / 4).getContext('2d');
ctx.scale(0.25, 0.25);
for (let y = 0; y < H; y += CH)
  for (let x = 0; x < W; x += CW) {
    const file = 'ground/' + x / CW + '-' + y / CH + '.webp';
    tiles.push({ file, x, y, cell: [CW, CH], anchor: [0, 0], worldWidth: CW, worldHeight: CH, ...still });
    ctx.drawImage(await loadImage(root + file), x, y, CW, CH);
  }
await sharp(ctx.canvas.toBuffer('image/png')).webp({ quality: 83 }).toFile('underlay.webp');
const textures = new Map();
for (const f of new Set([...Object.values(sprites).map((s) => s.file), shadow.file]))
  textures.set(f, await loadImage(root + f));
for (const layer of ['water', 'deck', 'depth']) {
  for (const p of props.filter((p) => sprites[p.id].layer === layer).sort((a, b) => a.y - b.y)) {
    const s = sprites[p.id],
      k = s.worldHeight / s.cell[1];
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.flip) ctx.scale(-1, 1);
    if (s.shadow) {
      const [w, h] = s.shadow;
      ctx.drawImage(textures.get(shadow.file), -w, -h, w * 2, h * 2);
    }
    ctx.drawImage(textures.get(s.file), -k * s.anchor[0], -k * s.anchor[1], s.worldWidth, s.worldHeight);
    ctx.restore();
  }
}
writeFileSync(root + 'minimap.png', ctx.canvas.toBuffer('image/png'));
const manifest = {
  ...map,
  status: 'proposal',
  worldUnits: 'px',
  worldSize: [W, H],
  tiles,
  sprites,
  shadow,
  placement: 'village-01.layout.json',
  definitions: 'prop-defs.json',
  cast,
  actors,
  markers,
  minimap: {
    id: 'minimap',
    file: 'minimap.png',
    anchor: [0, 0],
    cell: [W / 4, H / 4],
    worldWidth: W,
    worldHeight: H,
    ...still,
  },
};
save('map.json', map);
save(manifest.placement, props);
save(manifest.definitions, defs);
save('manifest.json', manifest);
console.log('Village', Object.keys(sprites).length, props.length, actors.length, markers.length);
mkdirSync('dist', { recursive: true });
await sharp(root + 'minimap.png')
  .resize(1090)
  .toFile('dist/view.jpg');
