// Original V77 silhouettes, facets and highlights. Render at 4× before exporting.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url));
const { createCanvas, Path2D } = require('@napi-rs/canvas');
const sharp = require('sharp');
const root = new URL('../../art/final/guide-v77/', import.meta.url);
mkdirSync(root, { recursive: true });
const source = 'Original V77 Canvas illustration for Blackwell-cc/MMORPG. Visual references: V71 compass and guild crest from this project.';
const rights = 'Project artwork for Blackwell-cc/MMORPG. No external images or fonts embedded.';
const sprites = {};
const ink = '#28180e', deepGold = '#713912', ivory = '#fff5bb';
let g;
function draw(w, h) {
  g = createCanvas(w * 4, h * 4).getContext('2d');
  g.scale(4, 4);
  g.lineJoin = 'round';
  g.lineCap = 'round';
}
function path(d, fill, edge, width = 1) {
  const p = new Path2D(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(p); }
}
function glaze(coords, ...colors) {
  const paint = coords.length === 4 ? g.createLinearGradient(...coords) : g.createRadialGradient(...coords);
  colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
  return paint;
}
function disc(x, y, r, fill, edge, width = 1) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(); }
}
async function save(id, label, anchor, worldWidth, worldHeight, faces) {
  const cell = [g.canvas.width / 4, g.canvas.height / 4];
  const file = id + '.png';
  const rgba = await sharp(g.canvas.toBuffer('image/png')).resize(...cell).raw().toBuffer();
  // Remove the faint Lanczos ringing beyond the ink contour.
  for (let i = 0; i < rgba.length; i += 4) if (rgba[i + 3] < 4) rgba.fill(0, i, i + 4);
  rgba.fill(0, 0, cell[0] * 4);
  for(let row=0;row<cell[1];row++){
    const start=row*cell[0]*4, end=start+cell[0]*4;
    rgba.fill(0,start,start+4); rgba.fill(0,end-4,end);
  }
  const png = await sharp(rgba, {raw:{width:cell[0],height:cell[1],channels:4}}).png().toBuffer();
  writeFileSync(new URL(file, root), png);
  sprites[id] = {
    id, label, file, cell, anchor, worldWidth, worldHeight, faces, layout: 'row', frames: 1,
    frameMs: [0], keys: {}, status: 'proposal', source, rights,
  };
}

draw(128, 128);
// A broad notched spearhead with a forest-green enamel spine, set around the rotation axis.
const arrow = 'M64 7 Q68 9 70 16 L111 93 Q114 100 108 99 L77 86 L64 104 L51 86 L20 99 Q14 100 17 93 L58 16 Q61 9 64 7Z';
path(arrow, ink, ink, 8);
path(arrow, glaze([24,25,92,103], '#ffdd87', '#b56522', '#703612', '#b87026'));
path('M64 8L107 91L77 78L64 96L51 78L21 91Z', glaze([64,12,64,92], '#fff2ab','#edab48','#df8e33'));
path('M64 8L64 39L51 78L21 91Z', glaze([39,41,52,82], '#ffe796','#fff4ba','#f1b248'));
path('M64 8L107 91L77 78L64 39Z', glaze([69,37,89,84], '#ffc866','#b9631e','#f6b644'));
path('M24 89L62 14M24 90L50 78', null, '#fff8c1', 2.5);
path('M80 80L106 91L96 73', null, '#ffdb77', 2);
path('M64 28L89 76L74 70L64 91L54 70L39 76Z', '#ffdd7b', '#693611', 3.5);
path('M64 32L86 73L73 67L64 87L55 67L42 73Z', '#123d32', '#252416', 2.5);
path('M64 35L64 83L55 65L44 70Z', glaze([51,43,64,68], '#b3d592','#4b9369','#27684b'));
path('M64 35L84 70L73 65L64 83Z', glaze([69,39,74,70], '#32634f','#154539','#082e28'));
path('M48 64L63 38', null, '#a6d391', 2);
path('M64 52L72 63L64 76L56 63Z', '#d5953e', ink, 2.5);
path('M64 52L64 64L56 63Z', ivory);
path('M64 52L72 63L64 64Z', '#ffcf61');
path('M56 63L64 64L64 76Z', '#f8b947');
path('M64 64L72 63L64 76Z', '#9b5019');
await save('arrow', 'ลูกศรนำทาง', [64, 64], 40, 40, 'up');

draw(96, 112);
g.translate(0, 2.24); g.scale(1, 0.98);
const shape = 'M48 108 C41 93 6 77 6 46 A42 42 0 1 1 90 46 C90 77 55 93 48 108Z';
path(shape, ink, ink, 7.4);
path(shape, glaze([21,14,64,95], '#ffe295','#eeab40','#ffde79','#b9651e','#713510'));
path('M11 57Q14 74 48 103L48 79Z', '#efaa43');
path('M19 71L48 102L48 88Z', '#ffe195');
path('M48 103L77 71L48 85Z', '#a05017');
path('M48 97L61 83L48 87L35 83Z', '#6e3716');
disc(48, 46, 41, glaze([18,12,75,83], '#fff3a8','#ffde70','#da882d','#ffda78','#ac5c18'));
disc(48, 46, 34.5, '#fff0a2', deepGold, 2.5);
disc(48, 46, 31.5, glaze([38,29,2,47,45,35], '#367550','#24583d','#153d2e','#06281f'), '#222315', 3);
path('M14 33Q24 7 52 8M58 9L63 11', null, '#fff9cb', 3);
path('M23 53C20 45 22 32 30 25M69 62Q64 69 55 72', null, '#8dae65', 1.6);
// Five leaves echo the raised gold sprig of the V71 guild shield.
path('M48 66V37', null, '#231b0f', 7);
path('M48 66V37', null, '#f2af43', 4.5);
const leaf = (x, y, angle, length, half) => {
  g.save();
  g.translate(x, y); g.rotate(angle * Math.PI / 180); g.scale(half / 7, length / 23);
  const leafShape = 'M0 0 Q-14 -9 0 -23 Q14 -9 0 0Z';
  path(leafShape, glaze([0,-22,3,1], '#fff1a7','#f8bb44','#ce7420'), '#341f0e', 2);
  path('M0 -21Q-10 -10 0 -2Z', glaze([0,-20,0,-4], ivory, '#ffdb68'));
  path('M0 -15L0 -2', null, '#b26d25', 1);
  g.restore();
};
leaf(48, 42, 0, 22, 7.5);
for (const side of [-1, 1]) {
  leaf(48 + 1.2 * side, 51, 58 * side, 22, 6.1);
  leaf(48 + 1.2 * side, 63, 64 * side, 19, 5.5);
}
disc(48, 67, 2.3, '#ffdb78');
await save('pin', 'หมุดหมายตรากิลด์', [48, 112], 34, 40, 'none');
writeFileSync(new URL('manifest.json', root), JSON.stringify({
  id: 'guide-v77', status: 'proposal', source, rights,
  units: 'cell and anchor in source pixels. worldWidth and worldHeight in screen pixels. Rotate arrow clockwise from up around [64,64]. Pin tip at bottom centre.',
  sprites,
}, null, 2) + '\n');
