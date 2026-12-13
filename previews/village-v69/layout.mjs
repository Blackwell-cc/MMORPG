import { W, H, roads, areas, landmarks, spawn, random, blocksOf, gap } from './world.mjs';
import { ref } from './assets.mjs';
export function compose(sprites, defs) {
  const props = [],
    actors = [],
    markers = [];
  const put = (id, x, y, flip = false) =>
    props.push({ id, x: Math.round(x), y: Math.round(y), ...(flip ? { flip: true } : {}) });
  const row = (id, y, xs) => xs.forEach((x) => put(id, x, y));
  const npc = (sprite, x, y, flip = false, label = '') => {
    actors.push({ sprite, x, y, flip, role: label ? 'talk' : 'ambient' });
    if (label) markers.push({ kind: 'talk', id: sprite, label, x, y, offsetY: 167 });
  };
  const cluster = (list) => list.forEach((a) => put(...a));
  // Guild. The step apron is walkable. Preserve v68's open centre, board to left, desk to right.
  cluster([
    ['guild-hall', 3840, 868],
    ['board', 3345, 1070],
    ['shelter', 4430, 1040],
    ['oak', 3230, 872],
    ['maple', 4445, 850],
    ['birch', 4600, 906],
    ['grove', 3030, 945],
    ['bed', 3530, 956],
    ['bed', 4150, 956],
    ['bench', 4212, 1036],
    ['flowers', 3180, 1056],
    ['planter', 4630, 1040],
    ['lamp', 3070, 1072],
    ['lamp', 4740, 1018, 1],
    ['fence', 3185, 1598],
    ['fence', 3360, 1598],
    ['fence', 4320, 1598],
    ['fence', 4495, 1598],
    ['lamp', 3510, 1700],
    ['lamp', 4135, 1700, 1],
    ['flowers', 3450, 1640],
    ['flowers', 4240, 1640],
    ['oak', 3000, 1775],
    ['maple', 4600, 1745],
    ['birch', 4410, 1850],
    ['bed', 3220, 1660],
  ]);
  for (const a of ref.actors) {
    if (a.role === 'player') continue;
    let [x, y] = a.foot;
    x += 2880;
    y += 681;
    if (a.sprite === 'gate-guard') {
      x = x < 3840 ? 3610 : 4070;
      y = 1021;
    }
    npc(a.sprite, x, y, a.flipX, a.role === 'talk' ? 'เจ้าหน้าที่กิลด์' : '');
  }
  markers.push({ kind: 'interact', id: 'board', label: 'กระดานภารกิจ', x: 3345, y: 1070, offsetY: 213 });
  // The northern opening remains a local inspection point. No cross-map trigger.
  put('gate', 6060, 550);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) put('wall', 6060 + s * (510 + i * 294), 541);
  cluster([
    ['lamp', 5845, 667],
    ['lamp', 6275, 667, 1],
    ['bed', 5675, 616],
    ['bed', 6450, 616],
    ['post', 6510, 760],
    ['shelter', 6790, 773],
    ['wagon', 5470, 800],
    ['cottage', 5160, 531],
    ['cottage', 7030, 532],
  ]);
  npc('gate-guard', 5915, 714);
  npc('gate-guard', 6205, 714, true);
  markers.push({ kind: 'exit', id: 'gate', label: 'ทางไปทุ่งใบอ่อน', x: 6060, y: 550, offsetY: 249 });
  // Western water mill, workshops and inn.
  cluster([
    ['pond', 910, 723],
    ['mill', 1390, 822],
    ['wagon', 1855, 910],
    ['hay', 1784, 781],
    ['bed', 1420, 1355],
    ['cottage', 2110, 790],
    ['small-home', 2380, 532],
    ['oak', 1810, 734],
    ['post', 1150, 1255],
    ['forge', 1530, 1592],
    ['log', 1900, 1635],
    ['hay', 1165, 1580],
    ['bench', 1780, 2055],
    ['lamp', 1890, 1715],
    ['cottage', 1750, 2180],
    ['small-home', 710, 2295],
    ['inn', 1500, 2535],
    ['bed', 1165, 2470],
    ['wagon', 1960, 2525],
    ['lamp', 1170, 2562],
    ['lamp', 1880, 2580, 1],
    ['bench', 1770, 2930],
    ['bench', 1925, 2930],
    ['shelter', 1230, 2940],
    ['well', 1850, 3150],
    ['cottage', 2590, 2850],
    ['small-home', 2520, 2230],
    ['bed', 2550, 2350],
  ]);
  npc('merchant', 1610, 960, true);
  npc('smith', 1390, 1720, false, 'ช่างตีเหล็ก');
  npc('traveler', 1735, 1740, true);
  npc('hunter', 1740, 2810, true);
  npc('merchant', 1650, 2845);
  npc('healer', 1340, 2670, false, 'เจ้าของโรงเตี๊ยม');
  // Market stalls. Allow north/south foot traffic on the stone road through the middle.
  cluster([
    ['tent', 5660, 1440],
    ['fruit', 5780, 1580],
    ['bread', 6380, 1480],
    ['potions', 6640, 1440],
    ['shelter', 5620, 2050],
    ['wagon', 5800, 2020],
    ['lamp', 5630, 1615],
    ['lamp', 6315, 1510, 1],
    ['bed', 6585, 1850],
    ['planter', 6425, 1890],
    ['fruit', 6810, 1870, 1],
    ['bench', 5830, 1270],
    ['cottage', 6610, 2340],
    ['small-home', 5810, 2340],
    ['bed', 5800, 2420],
    ['small-home', 5050, 1405],
    ['small-home', 5060, 1870],
    ['tent', 6765, 2500],
    ['bed', 5560, 2435],
    ['hay', 5770, 3070],
    ['wagon', 6590, 3105],
  ]);
  npc('merchant', 5800, 1710, false, 'พ่อค้าตลาด');
  npc('potion-seller', 6520, 1580, true, 'แม่ค้าน้ำยา');
  npc('healer', 6340, 1700, true);
  npc('traveler', 5720, 1850);
  npc('hunter', 6380, 1990);
  npc('merchant', 6465, 2020, true);
  npc('traveler', 6640, 1930);
  row('target', 2500, [5890, 6050, 6470, 6610]);
  row('fence', 2970, [5750, 5925, 6500, 6675]);
  npc('hunter', 6100, 2640, false, 'ครูฝึก');
  npc('traveler', 6515, 2780, true);
  // Gathering square with a clear central meeting place and a side fountain.
  cluster([
    ['fountain', 3168, 2264],
    ['bench', 4270, 2030],
    ['bench', 4290, 2440],
    ['lamp', 3460, 1940],
    ['lamp', 4220, 1940, 1],
    ['lamp', 3410, 2590],
    ['lamp', 4290, 2590, 1],
    ['bed', 3260, 1980],
    ['bed', 4400, 1945],
    ['bed', 3360, 2630],
    ['bed', 4250, 2545],
    ['grove', 3060, 1830],
    ['birch', 4550, 2010],
    ['maple', 3390, 2850],
    ['oak', 3990, 2830],
    ['store', 4665, 2850],
    ['hay', 4980, 2830],
    ['wagon', 4100, 2880],
    ['lamp', 4760, 2900],
  ]);
  npc('merchant', 4420, 2990, false, 'เจ้าหน้าที่คลัง');
  npc('hunter', 3590, 2260);
  npc('traveler', 3680, 2300, true);
  npc('merchant', 4010, 2430);
  npc('smith', 4140, 2410, true);
  npc('potion-seller', 4200, 2170, true);
  npc('healer', 4090, 2150);
  // South gardens and stables.
  cluster([
    ['herbalist', 2800, 3220],
    ['tent', 2075, 3180],
    ['fence', 2130, 3620],
    ['fence', 2305, 3620],
    ['lamp', 2940, 3310, 1],
    ['well', 3320, 3610],
    ['cottage', 3450, 3360],
    ['bench', 3450, 3700],
    ['stable', 5130, 3255],
    ['horse', 4910, 3350, 1],
    ['horse', 5290, 3365],
    ['hay', 5460, 3330],
    ['lamp', 4760, 3200],
    ['wagon', 4550, 3620],
    ['horse', 5860, 3540],
    ['small-home', 5990, 3020],
    ['post', 4030, 3720],
    ['post', 3650, 3190],
    ['bed', 4120, 3500],
    ['shelter', 4270, 3350],
  ]);
  for (const y of [3600, 3690]) row('planter', y, [2890, 3050, 3210]);
  row('fence', 3655, [4790, 4965, 5140, 5315]);
  npc('healer', 2770, 3390, true, 'ผู้ดูแลสวน');
  npc('potion-seller', 3100, 3535, true);
  npc('traveler', 4980, 3520, false, 'คนดูแลคอกม้า');
  npc('merchant', 2310, 3450);
  npc('traveler', 2210, 3410, true);
  // Edge coverage is continuous, independent of the silhouette of individual plants.
  for (let x = 60; x < W; x += 120) {
    put('edge-n', x, 72);
    put('edge-s', x, H - 9);
  }
  for (let y = 60; y < H; y += 120) {
    put('edge-w', 40, y);
    put('edge-e', W - 40, y);
  }
  // Planting follows the street edges, leaving room to see the first row of service counters.
  cluster([
    ['lamp', 1000, 947],
    ['oak', 520, 937],
    ['birch', 620, 642],
    ['bench', 1740, 1280],
    ['fence', 2700, 519],
    ['fence', 2860, 490],
    ['fir', 2540, 559],
    ['birch', 1570, 483],
    ['grove', 1970, 1470],
    ['fence', 2450, 1440],
    ['fence', 2620, 1440],
    ['maple', 3300, 1850],
    ['lamp', 5200, 874],
    ['lamp', 6280, 1120, 1],
    ['oak', 6790, 1410],
    ['birch', 6415, 1840],
    ['maple', 4950, 2290],
    ['fir', 5480, 710],
    ['oak', 7050, 1010],
    ['oak', 2770, 3040],
    ['fence', 2980, 2950],
    ['birch', 5690, 2560],
    ['post', 6740, 2925],
    ['maple', 6870, 2290],
    ['fir', 2120, 2940],
    ['birch', 3540, 2670],
    ['lamp', 2540, 3570],
    ['birch', 3400, 3230],
    ['fence', 4100, 3240],
    ['fence', 4265, 3240],
    ['lamp', 3620, 3710],
    ['lamp', 4060, 3710, 1],
    ['fir', 6340, 3380],
    ['grove', 2900, 3770],
    ['birch', 4320, 3690],
    ['pine', 1630, 3020],
  ]);
  const rand = random(6902),
    pick = (a) => a[Math.floor(rand() * a.length)];
  for (let x = 35; x < W; x += 138 + rand() * 95) {
    if (Math.abs(x - 6060) > 250)
      put(pick(['fir', 'oak', 'maple', 'grove', 'pine']), x, 156 + rand() * 143, rand() < 0.5);
    put(pick(['fir', 'maple', 'grove', 'sapling', 'pine']), x, H - 20 - rand() * 88, rand() < 0.5);
  }
  for (let y = 280; y < H; y += 158 + rand() * 95) {
    for (const x of [108 + rand() * 78, W - 104 - rand() * 66])
      put(pick(['fir', 'oak', 'grove', 'maple', 'birch']), x, y, rand() < 0.5);
  }
  // Sample road margins on a small grid. Reserve pedestrian approaches, protected facades and signs.
  const cols = W / 8,
    mask = new Uint8Array((cols * H) / 8);
  function maskEllipse(x, y, w, h, value = 1) {
    for (let j = Math.max(0, Math.floor((y - h) / 8)); j <= Math.min(H / 8 - 1, (y + h) / 8); j++) {
      const r = Math.sqrt(Math.max(0, 1 - ((j * 8 - y) / h) ** 2)) * w;
      mask.fill(
        value,
        j * cols + Math.max(0, Math.floor((x - r) / 8)),
        j * cols + Math.min(cols, Math.ceil((x + r) / 8)),
      );
    }
  }
  for (const { width, line } of roads)
    for (let i = 0; i < line.length; i += 6) maskEllipse(...line[i], width / 2 + 50, width / 2 + 50);
  for (const [x, y, w, h] of areas) maskEllipse(x, y, w + 30, h + 30);
  for (const p of actors) maskEllipse(p.x, p.y, 92, 105);
  for (const p of props) {
    const s = sprites[p.id];
    maskEllipse(p.x, p.y - s.worldHeight * 0.15, s.worldWidth * 0.52 + 30, s.worldHeight * 0.36 + 42);
  }
  const reserved = mask.slice();
  const trees = ['grove', 'birch', 'pine', 'maple', 'oak', 'fir', 'sapling', 'copper'];
  for (let i = 0; i < 7900; i++) {
    const x = Math.floor(rand() * W),
      y = Math.floor(rand() * H),
      index = (y >> 3) * cols + (x >> 3);
    if (mask[index] || x < 180 || x > W - 180 || y < 190 || y > H - 145) continue;
    const tall = i < 1500;
    if (
      tall &&
      [0, 84].some((dy) => [-72, 0, 72].some((dx) => reserved[((y - dy) >> 3) * cols + ((x + dx) >> 3)]))
    )
      continue;
    const id = tall
      ? pick(trees)
      : pick(['flowers', 'lilac', 'bush', 'rock', 'fern', 'stump', 'daisy', 'iris']);
    put(id, x, y, rand() < 0.5);
    maskEllipse(x, y, tall ? 168 : 85, tall ? 132 : 66);
  }
  // Soft verge & doorstep details sit below the characters and never change collision.
  const blossoms = ['lilac', 'daisy', 'lilac', 'iris', 'lilac'];
  for (let i = 0; i < roads.length; i++) {
    const { line, width } = roads[i];
    for (let j = 8; j < line.length - 1; j += Math.floor(28 + rand() * 66)) {
      const [x, y] = line[j],
        dx = line[j + 1][0] - x,
        dy = line[j + 1][1] - y;
      const s = ((width / 2 + 63 + rand() * 55) * (rand() < 0.5 ? 1 : -1)) / Math.hypot(dx, dy);
      const xx = x - dy * s,
        yy = y + dx * s;
      if (xx < 140 || xx > W - 140 || yy < 105 || yy > H - 90 || mask[(yy >> 3) * cols + (xx >> 3)]) continue;
      for (let k = 0; k < 3; k++) put(pick(blossoms), xx + k * 32, yy + rand() * 24, rand() < 0.5);
      maskEllipse(xx, yy, 100, 50);
    }
  }
  for (const p of [...props]) {
    if (
      ![
        'oak',
        'maple',
        'grove',
        'birch',
        'bed',
        'fence',
        'lamp',
        'fir',
        'pine',
        'wall',
        'cottage',
        'small-home',
        'flowers',
      ].includes(p.id)
    )
      continue;
    if (p.x < 120 || p.x > W - 120 || p.y > H - 120) continue;
    for (let i = 0; i < 3; i++) {
      const dx = (rand() - 0.5) * sprites[p.id].worldWidth * 0.96,
        dy = rand() * 44 + 18;
      if (!actors.some((a) => Math.hypot(a.x - p.x - dx, a.y - p.y - dy) < 68))
        put(pick(blossoms), p.x + dx, p.y + dy, rand() > 0.5);
    }
  }
  return { props, actors, markers };
}
