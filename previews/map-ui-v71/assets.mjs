// Original vector art for doubled UI textures. The browser only needs exported PNG + WebP.
import sharp from 'sharp';
import { writeFileSync, readFileSync, mkdirSync, statSync, copyFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const out = '../../art/final/map-ui-v71/';
mkdirSync(out, { recursive: true });
const source =
  'Blackwell-cc/MMORPG · original vector UI drawn for v71 using V34 and village art direction. See coord/map-ui-v71.md.';
const manifest = {
  status: 'proposal',
  source,
  scale: 2,
  units: 'PNG (cell, anchor and cuts) in source px; worldWidth and worldHeight in screen px at 100%.',
  sprites: {},
  maps: {},
};
const defs = `<defs>
 <linearGradient id="gold" x1="0" x2=".44" y1="0" y2="1"><stop stop-color="#FFE5A2"/><stop offset=".3" stop-color="#F1D089"/><stop offset=".68" stop-color="#C79956"/><stop offset="1" stop-color="#946137"/></linearGradient>
 <linearGradient id="emerald" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#386254"/><stop offset=".27" stop-color="#254d42"/><stop offset=".65" stop-color="#173C36"/><stop offset="1" stop-color="#102826"/></linearGradient>
 <linearGradient id="parchment" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#FFF2CF"/><stop offset=".65" stop-color="#F5E4BE"/><stop offset="1" stop-color="#DBAD68"/></linearGradient>
 <radialGradient id="teal" cx=".34" cy=".3" r=".72"><stop stop-color="#ddfff2"/><stop offset=".45" stop-color="#77d3b2"/><stop offset="1" stop-color="#2d806a"/></radialGradient>
 <radialGradient id="sun" cx=".3" cy=".23" r=".8"><stop stop-color="#fff7d8"/><stop offset=".62" stop-color="#ffd572"/><stop offset="1" stop-color="#c07735"/></radialGradient>
</defs>`;
const png = async (id, w, h, body, extra = {}) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${defs}${body}</svg>`;
  await sharp(Buffer.from(svg))
    .resize(w, h)
    .png()
    .toFile(out + id + '.png');
  manifest.sprites[id] = {
    id,
    file: id + '.png',
    cell: [w, h],
    anchor: [0, 0],
    worldWidth: w / 2,
    worldHeight: h / 2,
    frames: 1,
    frameMs: [0],
    keys: {},
    faces: 'none',
    status: 'proposal',
    source,
    ...extra,
  };
};
const ink = '#39291F';
const rail = (w, h, m, rx, color, l = 0, stroke = 'none', ry = rx) =>
  `<rect x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}" rx="${rx}" ry="${ry}" fill="${color}" stroke="${stroke}" stroke-width="${l}"/>`;
const cut = (n) => ({ left: n, right: n, top: n, bottom: n });
// Shared corner and button from the quest artist, with consistent doubled edge widths.
const shared = '../../art/final/quest-ui-v71/';
function corners(w, h) {
  const raw = readFileSync(shared + 'corner.png').toString('base64');
  return [0, 1, 2, 3]
    .map(
      (i) =>
        `<g transform="translate(${i % 2 ? w : 0} ${i > 1 ? h : 0}) scale(${i % 2 ? -1 : 1} ${i > 1 ? -1 : 1})"><image x="2" y="2" width="86" height="86" xlink:href="data:image/png;base64,${raw}"/></g>`,
    )
    .join('');
}
const panel = (w, h, ornament = true) =>
  rail(w, h, 3, 38, '#201a13', 4, '#1b1710') +
  rail(w, h, 7, 34, 'url(#gold)', 2, '#825836') +
  rail(w, h, 9, 33, 'none', 2, '#ffe7ae') +
  rail(w, h, 14, 29, 'url(#emerald)', 3, ink) +
  rail(w, h, 20, 24, 'none', 2, '#ad915e') +
  (ornament ? corners(w, h) : '');
const dot = (x, y, r, fill = 'url(#gold)', stroke = ink, n = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${n}"/>`;
function compass() {
  const points = Array.from(
    { length: 24 },
    (_, i) =>
      `<path d="M0 -32V${i % 3 ? -29 : -26}" stroke="#edca88" stroke-width="${i % 3 ? 1.5 : 2.4}" transform="rotate(${i * 15})"/>`,
  ).join('');
  const petals = Array.from(
    { length: 4 },
    (_, i) =>
      `<g transform="rotate(${i * 90})"><path d="M0 -39L9 -8L0 0L-9 -8Z" fill="url(#gold)" stroke="#362212" stroke-width="2.4"/><path d="M0 -35L0 -5L-7 -8Z" fill="${i === 0 ? '#fff3d5' : '#ffe3a0'}"/><path d="M0 -35L7 -8L0 -5Z" fill="${i === 0 ? '#d5783a' : '#b47b39'}"/></g>`,
  ).join('');
  return `<g transform="translate(48 48)">${dot(0, 0, 43, 'url(#gold)', ink, 4)}${dot(0, 0, 36, '#16332F')}${points}
 <path d="M-21 -21L0 -12L21 -21L12 0L21 21L0 12L-21 21L-12 0Z" fill="url(#gold)" stroke="#755331" stroke-width="2"/>
 ${petals}${dot(0, 0, 10)}${dot(0, 0, 6.5, 'url(#teal)', ink, 1.7)}</g>`;
}
const centred = { anchor: [16, 16], role: 'legend' };
await png('frame', 384, 384, panel(384, 384), {
  nineSlice: cut(96),
  fill: true,
  minDisplay: [96, 96],
  role: 'map frame',
});
await png(
  'viewport',
  128,
  128,
  rail(128, 128, 2, 12, 'none', 4, '#0d2019') +
    rail(128, 128, 5, 9, 'none', 2.5, '#caa56b') +
    rail(128, 128, 7, 7, 'none', 2, '#231e15'),
  { nineSlice: cut(24), fill: false, role: 'inset outline on map' },
);
await png('compass', 96, 96, compass());
copyFileSync(shared + 'close.png', out + 'close.png');
manifest.sprites.close = {
  ...manifest.sprites.compass,
  id: 'close',
  file: 'close.png',
  cell: [64, 64],
  worldWidth: 32,
  worldHeight: 32,
  source: 'Shared v71 quest illustration · quest-ui-v71/close.png',
};
manifest.sprites.frame.source += ' Corners from quest-ui-v71/corner.png.';
await png(
  'self',
  32,
  32,
  '<path d="M30 16L3 3L8 16L3 29Z" fill="#ffd351" stroke="#161e18" stroke-width="3.4"/><path d="M25 16L6 7L10 16Z" fill="#fff3b1"/><path d="M25 16L6 25L10 16Z" fill="#f4b436"/>',
  { ...centred, faces: 'right' },
);
await png(
  'other',
  32,
  32,
  dot(16, 16, 12, '#99efdb', '#122622', 4) +
    dot(16, 16, 8, 'url(#teal)', '#e6fff4', 1.4) +
    dot(13, 12, 3, '#f4ffe6', 'none', 0),
  centred,
);
await png(
  'landmark',
  32,
  32,
  '<path d="M16 2L29 16L16 30L3 16Z" fill="url(#parchment)" stroke="#381e14" stroke-width="3.2"/><path d="M16 6L25 16L16 26L7 16Z" fill="#fff0c9" stroke="#a6662f" stroke-width="1.8"/><path d="M16 12L20 16L16 20L12 16Z" fill="#ab7638"/>',
  centred,
);
await png(
  'exit',
  32,
  32,
  '<path d="M1.7 28V22H4V15A12 12 0 0 1 28 15V22H30V28H20V16A4 4 0 0 0 12 16V28Z" fill="#ef9e4b" stroke="#321d12" stroke-width="3.1"/><path d="M6 16A10 10 0 0 1 25 11M6 19V23M23 20V23" stroke="#ffe0a0" fill="none" stroke-width="2.7"/>',
  centred,
);
await png(
  'lock',
  32,
  32,
  '<path d="M9 15V10A7 7 0 0 1 23 10V15" fill="none" stroke="#332013" stroke-width="7"/><path d="M9 15V10A7 7 0 0 1 23 10V15" fill="none" stroke="#ffdf97" stroke-width="3"/><rect x="4" y="12" width="24" height="18" rx="5" fill="url(#parchment)" stroke="#492610" stroke-width="3"/><path d="M16 19V24" stroke="#46301c" stroke-width="4"/>',
  { anchor: [16, 16], role: 'unavailable badge' },
);
const ribbon = (w, h, fill, border) =>
  rail(w, h, 2, 15, fill, 3, '#251d16') + rail(w, h, 5, 12, 'none', 1.8, border);
await png('mark-label', 112, 58, ribbon(112, 58, '#142E29ed', '#baa06b'), { nineSlice: cut(23), fill: true });
await png('exit-label', 112, 58, ribbon(112, 58, '#583019f7', '#edb66a'), { nineSlice: cut(23), fill: true });
await png('closed-label', 120, 48, ribbon(120, 48, '#372922f9', '#da995d'), {
  nineSlice: cut(20),
  fill: true,
});
const branch = `<path d="M672 45Q656 107 698 160" fill="none" stroke="#d5b36b" stroke-width="2.5"/>
 <path d="M672 128Q634 119 638 79Q670 94 672 128M671 70Q648 66 652 43Q676 48 671 70M674 112Q667 75 696 68Q698 95 674 112M688 151Q653 146 651 122Q675 129 688 151" fill="url(#gold)" stroke="#543a20" stroke-width="2"/>
 <path d="M645 91L670 124M656 49L670 69M690 78L674 108M660 130L685 150" stroke="#a97a3e" stroke-width="2"/>`;
const trim = `<path d="M183 49Q205 73 183 98Q205 122 183 151" stroke="#927044" stroke-width="2.4" fill="none"/><path d="M182 88L190 100L182 112L174 100Z" fill="url(#gold)" stroke="#352319" stroke-width="2"/>`;
await png(
  'transfer',
  720,
  200,
  panel(720, 200, false) +
    branch +
    trim +
    dot(98, 100, 70, 'url(#gold)', ink, 4) +
    dot(98, 100, 63, '#0e3129', '#fff1aa', 2) +
    dot(98, 100, 59, 'url(#emerald)', ink, 2),
  { role: 'transfer card', content: [211, 30, 420, 140], badge: [40, 42, 116, 116] },
);
for (const [id, dir, sprite] of [
  ['town-01', 'village-v69', 'guild-hall'],
  ['meadow-01', 'meadow-v64', 'sanctuary'],
]) {
  const art = await sharp('../../art/final/' + dir + '/' + sprite + '.png')
    .trim({ threshold: 35 })
    .resize({ height: 101, width: 106, fit: 'inside' })
    .png()
    .toBuffer();
  const { width, height } = await sharp(art).metadata();
  await sharp({ create: { width: 116, height: 116, channels: 4, background: '#00000000' } })
    .composite([{ input: art, left: Math.floor((116 - width) / 2), top: Math.floor((116 - height) / 2) }])
    .png()
    .toFile(out + id + '-badge.png');
  manifest.sprites[id + '-badge'] = {
    id: id + '-badge',
    file: id + '-badge.png',
    cell: [116, 116],
    worldWidth: 58,
    worldHeight: 58,
    anchor: [0, 0],
    keys: {},
    faces: 'none',
    frameMs: [0],
    frames: 1,
    status: 'proposal',
    source: 'Project sprite ' + dir + '/' + sprite + '.png, scaled for transfer panel.',
  };
  const original = '../../art/final/' + dir + '/minimap.png';
  const tile = await sharp(original).metadata();
  assert.equal(tile.width, 1920);
  assert.equal(tile.height, 1080);
  let quality = 92;
  for (; quality >= 55; quality -= 2) {
    const b = await sharp(original).webp({ quality, effort: 5, smartSubsample: true }).toBuffer();
    if (b.length <= 800000) {
      writeFileSync(out + id + '.webp', b);
      break;
    }
  }
  const bytes = statSync(out + id + '.webp').size;
  assert(bytes <= 800000 && quality >= 55);
  const facts = JSON.parse(readFileSync('../../art/final/' + dir + '/manifest.json'));
  manifest.maps[id] = {
    file: id + '.webp',
    cell: [1920, 1080],
    anchor: [0, 0],
    worldWidth: 7680,
    worldHeight: 4320,
    frames: 1,
    frameMs: [0],
    faces: 'none',
    keys: {},
    status: 'proposal',
    source: dir + '/minimap.png · original project map, unmodified extent.',
    sourceId: facts.id,
    sourceBytes: statSync(original).size,
    bytes,
    quality,
  };
  console.log(id, quality, bytes);
}
writeFileSync(out + 'manifest.json', JSON.stringify(manifest, null, 2) + '\n');
