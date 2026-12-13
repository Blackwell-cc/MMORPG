import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dir = '../../art/final/map-ui-v71/';
const read = (f) => readFileSync(f, 'utf8');
const data = (f, mime) => 'data:' + mime + ';base64,' + readFileSync(f).toString('base64');
const manifest = JSON.parse(read(dir + 'manifest.json'));
const maps = [];
for (const [id, name, folder, image, people] of [
  [
    'meadow-01',
    'ทุ่งใบอ่อน',
    'meadow-v64',
    'youngleaf-v64/evidence/glade.jpg',
    [
      [3750, 2360],
      [2020, 1280],
      [5125, 1520],
      [5620, 3030],
    ],
  ],
  [
    'town-01',
    'หมู่บ้านนักผจญภัย',
    'village-v69',
    'village-npc-v70/evidence/guild.jpg',
    [
      [3750, 1430],
      [1590, 2000],
      [5300, 3470],
      [5980, 1600],
    ],
  ],
]) {
  const points = JSON.parse(read('../../art/final/' + folder + '/manifest.json')).landmarks;
  for (const point of points) {
    if (point.id === 'city') Object.assign(point, { x: 6620, y: 560, exit: true, below: true });
    if (point.id === 'cave') Object.assign(point, { x: 960, y: 762, exit: true, closed: true });
    if (point.id === 'gate') Object.assign(point, { x: 6060, y: 550, exit: true, below: true });
    if (['store', 'bridge'].includes(point.id)) point.below = true;
    if (['stable', 'garden', 'well', 'south', 'camp'].includes(point.id)) point.below = true;
  }
  maps.push({
    id,
    name,
    points,
    img: data(dir + manifest.maps[id].file, 'image/webp'),
    backdrop: data('../' + image, 'image/jpeg'),
    people: people.map(([x, y]) => ({ x, y })),
  });
}
const ui = Object.fromEntries(
  Object.entries(manifest.sprites).map(([id, s]) => [id, data(dir + s.file, 'image/png')]),
);
const legend = { self: 'ตัวเรา', other: 'ผู้เล่นอื่น', landmark: 'จุดสำคัญ', exit: 'ทางไปแมพอื่น' };
const html = read('index.html')
  .replace('PROMPT', () => data('../field-hud/prompt/Prompt-SemiBold.ttf', 'font/ttf'))
  .replace('OFL_TEXT', () => read('../field-hud/prompt/OFL.txt'))
  .replace('DATA_JSON', () => JSON.stringify({ maps, ui, legend }));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Map-v71.html', html);
console.log('dist/Map-v71.html');
