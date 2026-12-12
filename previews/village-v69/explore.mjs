import { blocksOf, gap } from './world.mjs';
const $ = (id) => document.getElementById(id),
  canvas = $('world'),
  c = canvas.getContext('2d'),
  atlas = $('atlas'),
  mini = $('miniMap');
const load = async (url) => {
  const img = new Image();
  img.src = globalThis.embedded?.[url] ?? url;
  await img.decode();
  return img;
};
const town = location.hash !== '#meadow';
const mapName = town ? 'หมู่บ้านนักผจญภัย' : 'ทุ่งใบอ่อน';
$('mapName').textContent = $('headline').textContent = mapName;
document.title = mapName + ' · สำรวจแมพเต็ม';
document.body.dataset.area = town ? 'village' : 'meadow';
const region = (f) => (town ? '/village/' : '/meadow/') + f;
const json = async (f) => globalThis.embedded?.[region(f)] ?? (await fetch(region(f))).json();
const map = await json('manifest.json');
const [placements, defs, terrain, idle, run, shadow, slime, groundShade] = await Promise.all([
  json(map.placement),
  json(map.definitions),
  load(region(map.minimap.file)),
  ...['idle', 'run', 'shadow', 'slime'].map((n) => load('/hero/' + n + '.png')),
  load(region(map.shadow.file)),
]);
const underlay = await load(region('underlay.webp')).catch(() => terrain);
const W = map.width,
  H = map.height,
  images = {},
  defsArt = map.sprites,
  blocks = blocksOf(placements, defs);
const layers = ['water', 'deck', 'depth'].map((name) =>
  placements.filter((p) => defsArt[p.id].layer === name).sort((a, b) => a.y - b.y),
);
await Promise.all(
  [...new Set(Object.values({ ...defsArt, ...map.cast }).map((s) => s.file))].map(
    async (f) => (images[f] = await load(region(f))),
  ),
);
await document.fonts.load('600 20px Prompt', 'ลานใบอ่อน');
const cache = new Map(),
  held = new Set(),
  targets = [];
const player = { x: map.spawn.x, y: map.spawn.y, face: 1, distance: 0, running: false };
const camera = { x: 0, y: 0, w: 1920, h: 1080 };
const dots = town
  ? []
  : [
      [4050, 2250],
      [3570, 1920],
      [3180, 2160],
      [3980, 2570],
      [1370, 2250],
      [2330, 1790],
      [2760, 1650],
      [840, 975],
      [1400, 1900],
      [1070, 2060],
      [1570, 3150],
      [5530, 1500],
      [6720, 1010],
      [5640, 2300],
      [6120, 2320],
      [6500, 3530],
      [5420, 3780],
      [3390, 2940],
      [3840, 1440],
    ];
const actors = map.actors || [];
const markers = map.markers || [
  { kind: 'exit', id: 'city', label: 'กลับหมู่บ้านนักผจญภัย', x: 6620, y: 572, offsetY: 220 },
];
let current = null;
const visibleSigns = [];
const words = {
  กระดานภารกิจ: 'ประกาศจากกิลด์ · ผู้ที่ออกไปสำรวจทุ่งใบอ่อน ให้ใช้ประตูด้านตะวันออกเฉียงเหนือของหมู่บ้าน',
  เจ้าหน้าที่กิลด์:
    'ยินดีต้อนรับสู่หมู่บ้านนักผจญภัย! กระดานภารกิจอยู่ทางซ้ายของบันได ตามถนนไปทางขวาจะถึงประตูสู่ทุ่งใบอ่อน',
  ช่างตีเหล็ก: 'ได้ยินเสียงค้อนก็คงรู้แล้วว่านี่คือย่านช่าง โรงสีอยู่เหนือขึ้นไปตามถนนนะ',
  เจ้าของโรงเตี๊ยม: 'ถ้าอยากพักขา เชิญที่ม้านั่งข้างโรงเตี๊ยมได้เลย',
  พ่อค้าตลาด: 'ผลไม้ ขนมปัง แล้วก็น้ำยาจากสวนสมุนไพร เลือกเดินชมได้ตามสบาย!',
  แม่ค้าน้ำยา: 'วัตถุดิบของร้านมาจากแปลงสมุนไพรทางใต้ของหมู่บ้าน',
  ครูฝึก: 'ลานซ้อมอยู่ทางใต้ของตลาด เดินเลียบรั้วลงไปจะถึงคอกม้า',
  เจ้าหน้าที่คลัง: 'ที่นี่คือคลังสินค้าของหมู่บ้าน ทางเหนือของคลังเป็นลานรวมพล',
  ผู้ดูแลสวน: 'ยินดีต้อนรับสู่สวนสมุนไพร ระวังแปลงดอกไม้ข้างทางด้วยนะ',
  คนดูแลคอกม้า: 'ม้ากำลังพักอยู่ที่คอก ลองเดินเลียบรั้วชมรอบ ๆ ได้เลย',
};
function interact(m) {
  if (!m || atlasOpen || $('card').open) return;
  held.clear();
  stick = null;
  player.running = false;
  dirty = true;
  if (m.kind === 'exit') {
    $('load').hidden = false;
    location.replace(town ? '#meadow' : '#village');
    location.reload();
    return;
  }
  $('who').textContent = m.label;
  $('words').textContent = words[m.label];
  $('card').showModal();
}
$('use').onclick = () => interact(current);
function drawSigns() {
  visibleSigns.length = 0;
  current = null;
  let best = Infinity;
  for (const m of markers) {
    const d = Math.hypot(player.x - m.x, player.y - m.y);
    if (d < best && d < (m.kind === 'exit' ? 295 : 175)) {
      best = d;
      current = m;
    }
  }
  $('use').hidden = !current;
  if (current) $('use').textContent = 'E　' + current.label;
  if ($('hud').hidden) return;
  for (const m of markers) {
    const x = m.x,
      y = m.y - m.offsetY;
    if (!inFrame(x - 160, y - 27, 320, 60)) continue;
    const person = m.kind === 'talk';
    c.save();
    c.font = '600 18px Prompt';
    const width = c.measureText(m.label).width + 61;
    const top = y - 18,
      left = x - width / 2;
    c.fillStyle = person ? '#164939f5' : '#55361def';
    c.strokeStyle = m === current ? '#fffad0' : person ? '#a9dba8' : '#ffd384';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(left, top, width, 36, [13, 5]);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff5d4';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(m.label, left + 39, y + 1);
    c.fillStyle = person ? '#91ecb5' : '#ffda78';
    c.beginPath();
    if (person) {
      c.roundRect(left + 12, y - 7, 19, 13, 5);
      c.fill();
      c.beginPath();
      c.moveTo(left + 16, y + 4);
      c.lineTo(left + 16, y + 10);
      c.lineTo(left + 23, y + 4);
      c.fill();
      c.fillStyle = '#174735';
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(left + 17 + i * 4.5, y, 1.3, 0, 2 * Math.PI);
        c.fill();
      }
    } else {
      c.moveTo(left + 21, y - 10);
      c.lineTo(left + 30, y);
      c.lineTo(left + 21, y + 10);
      c.lineTo(left + 12, y);
      c.fill();
    }
    c.restore();
    visibleSigns.push({ left, top, width, m });
  }
}
function npc(a) {
  const s = map.cast[a.sprite];
  c.save();
  c.translate(a.x, a.y);
  if (a.flip) c.scale(-1, 1);
  c.drawImage(groundShade, -48, -12, 96, 24);
  c.drawImage(images[s.file], -s.worldWidth / 2, -s.worldHeight, s.worldWidth, s.worldHeight);
  c.restore();
}
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
let dirty = true,
  debug = false,
  stick = null,
  atlasOpen = false,
  last = 0;
function resize() {
  camera.w = canvas.width = Math.min(innerWidth, W);
  camera.h = canvas.height = Math.min(innerHeight, H);
  dirty = true;
}
function look() {
  camera.x = clamp(Math.round(player.x - camera.w / 2), 0, W - camera.w);
  camera.y = clamp(Math.round(player.y - camera.h / 2), 0, H - camera.h);
}
function inFrame(x, y, w, h, pad = 0) {
  return (
    x + w > camera.x - pad &&
    x < camera.x + camera.w + pad &&
    y + h > camera.y - pad &&
    y < camera.y + camera.h + pad
  );
}
function visibleTiles() {
  const wanted = map.tiles.filter((s) => inFrame(s.x, s.y, s.worldWidth, s.worldHeight, 120));
  for (const id of cache.keys()) if (!wanted.some((s) => s.file === id)) cache.delete(id);
  for (const t of wanted) {
    if (cache.has(t.file)) continue;
    const record = {};
    cache.set(t.file, record);
    load(region(t.file))
      .then((im) => {
        record.img = im;
        dirty = true;
      })
      .catch(() => {
        record.error = true;
        document.body.dataset.error = t.file;
      });
  }
}
function drawGround() {
  visibleTiles();
  let missing = 0;
  for (const s of map.tiles) {
    const { x, y, worldWidth: w, worldHeight: h } = s;
    if (!inFrame(x, y, w, h)) continue;
    const tex = cache.get(s.file)?.img;
    if (tex) c.drawImage(tex, x, y, w, h);
    else {
      missing++;
      c.drawImage(underlay, x / 4, y / 4, w / 4, h / 4, x, y, w, h);
    }
  }
  document.body.dataset.pending = String(missing);
  document.body.dataset.tiles = String(cache.size);
}
function drawProp(p) {
  const s = defsArt[p.id],
    scale = s.worldHeight / s.cell[1];
  const a = s.anchor[0] * scale,
    b = s.anchor[1] * scale;
  if (!inFrame(p.x - (p.flip ? s.worldWidth - a : a), p.y - b, s.worldWidth, s.worldHeight, 12)) return;
  c.save();
  c.translate(p.x, p.y);
  if (p.flip) c.scale(-1, 1);
  if (s.shadow) {
    const [w, h] = s.shadow;
    c.drawImage(groundShade, -w, -h, w * 2, h * 2);
  }
  if (
    s.layer === 'depth' &&
    p.y > player.y &&
    p.y - player.y < b &&
    Math.abs(p.x - player.x) < s.worldWidth * 0.47 &&
    !(p.id === 'gate' && Math.abs(player.x - p.x) < 100 && player.y > p.y - 50)
  ) {
    c.globalAlpha = s.worldWidth > 370 ? 0.36 : 0.56;
  }
  c.drawImage(images[s.file], -a, -b, s.worldWidth, s.worldHeight);
  c.restore();
}
function hero() {
  const { x, y, face, distance, running } = player;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.drawImage(shadow, -71, -18, 142, 36);
  const k = 0.228 * 1.23;
  c.scale(face * k, k);
  if (running) {
    const i = Math.floor(((distance / (214 * 1.23)) % 1) * 8);
    c.drawImage(run, (i % 4) * 424, Math.floor(i / 4) * 512, 424, 512, -212, -460, 424, 512);
  } else c.drawImage(idle, -176, -460);
  c.restore();
}
function mob(x, y) {
  c.save();
  c.translate(x, y);
  c.scale(x < player.x ? -1 : 1, 1);
  c.drawImage(groundShade, -40, -12, 80, 24);
  c.drawImage(slime, -49.2, -89.79, 98.4, 98.4);
  c.restore();
}
function peek(ctx, large) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height,
    s = w / W;
  ctx.drawImage(terrain, 0, 0, w, h);
  const x = camera.x * s,
    y = camera.y * s,
    dw = camera.w * s,
    dh = camera.h * s;
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.rect(x, y, dw, dh);
  ctx.fillStyle = large ? '#071f2b33' : '#071b244f';
  ctx.fill('evenodd');
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = large ? 8 : 5;
  ctx.strokeRect(x, y, dw, dh);
  ctx.strokeStyle = '#ffe19a';
  ctx.lineWidth = large ? 4 : 2;
  ctx.strokeRect(x, y, dw, dh);
  if (large) {
    targets.length = 0;
    for (const a of map.landmarks) {
      const X = a.x * s,
        Y = a.y * s;
      ctx.font = '600 25px Prompt';
      const bw = ctx.measureText(a.name).width + 43;
      const left = clamp(X - bw / 2, 8, w - bw - 8),
        top = Y + 19;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#e0bf7a';
      ctx.fillStyle = '#112e30f5';
      ctx.beginPath();
      ctx.roundRect(left, top, bw, 47, [15, 6]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff1cb';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.name, left + bw / 2, top + 24);
      ctx.fillStyle = '#ffdf89';
      ctx.beginPath();
      ctx.moveTo(X, Y + 4);
      ctx.lineTo(X - 8, Y + 17);
      ctx.lineTo(X + 8, Y + 17);
      ctx.fill();
      targets.push({ left, top, bw, a });
    }
  } else {
    for (const p of map.landmarks) {
      ctx.beginPath();
      ctx.arc(p.x * s, p.y * s, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffdb98';
      ctx.fill();
      ctx.strokeStyle = '#23393a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(player.x * s, player.y * s);
  ctx.scale(player.face, 1);
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-11, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 11);
  ctx.closePath();
  ctx.fillStyle = '#fff3a2';
  ctx.strokeStyle = '#191f28';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
function draw() {
  look();
  c.save();
  c.translate(-camera.x, -camera.y);
  drawGround();
  for (const layer of layers.slice(0, 2)) for (const p of layer) drawProp(p);
  const people = dots
    .filter(([x, y]) => inFrame(x - 55, y - 95, 110, 105))
    .map(([x, y]) => ({ y, draw: () => mob(x, y) }));
  for (const a of actors)
    if (inFrame(a.x - 60, a.y - 132, 120, 145)) people.push({ y: a.y, draw: () => npc(a) });
  people.push({ y: player.y, draw: hero });
  people.sort((a, b) => a.y - b.y);
  let index = 0;
  for (const p of layers[2]) {
    while (index < people.length && people[index].y <= p.y) people[index++].draw();
    drawProp(p);
  }
  while (index < people.length) people[index++].draw();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = '600 18px Prompt';
  c.lineWidth = 5;
  c.strokeStyle = '#302128';
  c.fillStyle = '#fffaf0';
  const labelSpace = markers.every(
    (m) => Math.abs(m.x - player.x) > 130 || Math.abs(m.y - m.offsetY - player.y + 150) > 34,
  );
  if (labelSpace && !$('hud').hidden) {
    c.strokeText('Aster', player.x, player.y - 150);
    c.fillText('Aster', player.x, player.y - 150);
  }
  drawSigns();
  if (debug) {
    c.lineWidth = 2;
    c.strokeStyle = '#ffaf85';
    c.fillStyle = '#e4253149';
    for (const b of blocks) {
      c.beginPath();
      if (b.shape === 'circle') c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      else c.rect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      c.fill();
      c.stroke();
    }
    c.strokeStyle = '#ffed91';
    c.beginPath();
    c.arc(map.spawn.x, map.spawn.y, map.spawn.clearRadius, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
  const closest = map.landmarks
    .slice()
    .sort(
      (a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y),
    )[0];
  $('place').textContent = closest.name;
  $('coord').textContent = 'X ' + Math.round(player.x) + '　Y ' + Math.round(player.y);
  peek(mini.getContext('2d'), false);
  if (atlasOpen) peek(atlas.getContext('2d'), true);
  if (stick) {
    for (const [x, y, r] of [
      [stick.a, stick.b, 48],
      [stick.a + stick.x * 38, stick.b + stick.y * 38, 14],
    ]) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = '#fff4b944';
      c.fill();
      c.strokeStyle = '#fff2c8';
      c.lineWidth = 2;
      c.stroke();
    }
  }
  document.body.dataset.view = atlasOpen ? 'atlas' : 'field';
  document.body.dataset.camera = [camera.x, camera.y, camera.w, camera.h].join(',');
}
function safe(x, y) {
  return x >= 16 && y >= 16 && x <= W - 16 && y <= H - 16 && !blocks.some((b) => gap(x, y, b) < 16);
}
function showMap(v) {
  atlasOpen = v;
  $('overview').hidden = !v;
  held.clear();
  stick = null;
  player.running = false;
  dirty = true;
}
function jump(x, y) {
  for (let r = 0; r <= 560; r += 10)
    for (let j = 0; j < Math.max(1, r); j++) {
      const u = x + Math.cos((j * 2 * Math.PI) / r || 0) * r,
        v = y + Math.sin((j * 2 * Math.PI) / r || 0) * r;
      if (safe(u, v)) {
        player.x = u;
        player.y = v;
        player.distance = 0;
        showMap(false);
        return;
      }
    }
}
atlas.onclick = (e) => {
  const box = atlas.getBoundingClientRect(),
    x = ((e.clientX - box.left) * 1920) / box.width,
    y = ((e.clientY - box.top) * 1080) / box.height;
  const hit = targets.find((t) => x >= t.left && x <= t.left + t.bw && y >= t.top && y <= t.top + 47);
  if (hit) jump(hit.a.x, hit.a.y);
  else jump(x * 4, y * 4);
};
$('mini').onclick = () => showMap(true);
$('go').onclick = () => showMap(false);
$('help').onclick = () => showMap(true);
const moves = {
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyS: [0, 1],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowRight: [1, 0],
};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('card').open) return;
  if (e.code === 'KeyE' && !e.repeat) {
    interact(current);
    return;
  }
  if (e.code in moves) {
    e.preventDefault();
    if (!atlasOpen) held.add(e.code);
    return;
  }
  if (e.repeat) return;
  if (e.code === 'KeyM') showMap(!atlasOpen);
  if (e.code === 'Escape') showMap(false);
  if (e.code === 'KeyH') {
    $('hud').hidden = !$('hud').hidden;
    dirty = true;
  }
  if (e.code === 'KeyC') {
    debug = !debug;
    dirty = true;
  }
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => {
  held.clear();
  stick = null;
  dirty = true;
});
canvas.onpointerdown = (e) => {
  const target = visibleSigns.find(
    (p) =>
      e.clientX + camera.x >= p.left &&
      e.clientX + camera.x <= p.left + p.width &&
      e.clientY + camera.y >= p.top &&
      e.clientY + camera.y <= p.top + 36,
  );
  if (target) {
    interact(target.m);
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  stick = { a: e.clientX, b: e.clientY, x: 0, y: 0 };
  dirty = true;
};
canvas.onpointermove = (e) => {
  if (!stick) return;
  const x = e.clientX - stick.a,
    y = e.clientY - stick.b,
    m = Math.max(38, Math.hypot(x, y));
  stick.x = x / m;
  stick.y = y / m;
  dirty = true;
};
canvas.onpointerup = canvas.onpointercancel = () => {
  stick = null;
  dirty = true;
};
function step(now) {
  const dt = Math.min(70, now - last);
  last = now;
  let dx = stick?.x || 0,
    dy = stick?.y || 0;
  for (const k of held) {
    dx += moves[k][0];
    dy += moves[k][1];
  }
  const n = Math.hypot(dx, dy);
  if (n > 0.12 && !atlasOpen) {
    const amount = (0.22 * dt) / Math.max(1, n),
      steps = Math.max(1, Math.ceil((0.22 * dt) / 5));
    const px = player.x,
      py = player.y;
    for (let j = 0; j < steps; j++) {
      const x = player.x + (amount * dx) / steps,
        y = player.y + (amount * dy) / steps;
      if (safe(x, player.y)) player.x = x;
      if (safe(player.x, y)) player.y = y;
    }
    const moved = Math.hypot(player.x - px, player.y - py);
    if (dx) player.face = Math.sign(dx);
    player.distance += moved;
    player.running = moved > 0.01;
    dirty = true;
  } else if (player.running) {
    player.running = false;
    dirty = true;
  }
  if (dirty) {
    dirty = false;
    draw();
  }
  requestAnimationFrame(step);
}
addEventListener('resize', resize);
resize();
if (location.hash === '#village' || location.hash === '#meadow') {
  // Preview only. Meadow return matches the link in shared data at 97779eb.
  const dest = town ? map.links[0].arrive : { x: 6620, y: 720 };
  jump(dest.x, dest.y);
} else showMap(true);
draw();
$('load').hidden = true;
requestAnimationFrame(step);
