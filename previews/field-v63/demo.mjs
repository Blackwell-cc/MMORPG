// Appended by build.mjs after the independent painters. All readouts are review fixtures.
const { map, layout, actions, files, data } = payload;
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d');
const table = {},
  img = {};
await Promise.all(
  Object.entries(data).map(async ([key, url]) => {
    const im = new Image();
    im.src = url;
    await im.decode();
    table[key] = im;
  }),
);
await document.fonts.load('600 18px Prompt', 'ทุ่งใบอ่อน 123');
for (const [id, file] of Object.entries(files)) img[id] = table[file];
// Precompose the six adjacent tiles once. Fractional review zoom won't expose subpixel cracks.
const floor = document.createElement('canvas');
floor.width = 4800;
floor.height = 3200;
const ground = floor.getContext('2d');
for (const tile of map.tiles) ground.drawImage(img[tile.id], tile.x * 2, tile.y * 2);
const mobs = [
  [440, 600],
  [926, 439],
  [1080, 1004],
  [740, 1165],
  [1460, 548],
  [1425, 911],
  [2110, 1099],
  [578, 840],
  [2150, 493],
];
const sorted = layout.slice().sort((a, b) => a.y - b.y);
const fixed = sorted.filter((i) => map.sprites[i.id].layer === 'depth');
const views = {
  field: [1200, 800, 1],
  bridge: [1686, 930, 1.36],
  map: [1200, 800, 0.675],
  fall: [1200, 800, 2],
  run: [1200, 800, 1.35],
  group: [1200, 780, 1.6],
  spawn: [1280, 812, 2],
};
let mode = 'field',
  ms = 0,
  playing = false,
  dirty = true,
  click = null,
  cam = [...views.field],
  drag = null,
  last = 0;
const span = () => (mode === 'run' ? 3000 : mode === 'spawn' ? 1200 : mode === 'fall' ? 3400 : 1800);
const buttons = [...document.querySelectorAll('[data-scene]')];
const setPlay = (b) => {
  playing = b;
  $('play').textContent = b ? 'หยุด' : 'เล่น';
  dirty = true;
};
function choose(key) {
  mode = key;
  ms = 0;
  cam = [...views[key]];
  click = null;
  setPlay(['run', 'fall', 'spawn'].includes(mode) && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('seek').max = span();
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.scene === key));
  $('note').textContent =
    {
      fall: 'ล้ม 0.6 วิ · นอนถึง 3 วิ · ลุกที่จุดเกิด',
      run: 'ระยะจริง 220 พิกเซล/วิ · ใช้ run.png เดิม',
      spawn: 'โผล่ 0.4 วิ · คลิกพื้นเพื่อดูเครื่องหมาย',
      group: 'ตัวอย่างเมื่อยืนซ้อนกัน · ค่าทั้งหมดจำลอง',
    }[key] || 'ลากเลื่อนกล้อง · คลิกดูเครื่องหมาย';
}
buttons.forEach((b) => (b.onclick = () => choose(b.dataset.scene)));
$('seek').oninput = () => {
  ms = Number($('seek').value);
  setPlay(false);
};
$('play').onclick = () => {
  if (ms >= span()) ms = 0;
  setPlay(!playing);
};
for (const k of ['calm', 'bare', 'hit'])
  $(k).onchange = () => {
    dirty = true;
  };
const pointer = (e) => {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.x) * 1920) / r.width, ((e.clientY - r.y) * 1080) / r.height];
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = { start: pointer(e), cam: cam.slice(), moved: false };
};
canvas.onpointermove = (e) => {
  if (!drag || mode === 'map') return;
  const [x, y] = pointer(e),
    [a, b] = drag.start,
    z = cam[2];
  if (Math.hypot(x - a, y - b) < 5) return;
  drag.moved = true;
  cam[0] = Math.min(2400 - 960 / z, Math.max(960 / z, drag.cam[0] - (x - a) / z));
  cam[1] = Math.min(1600 - 540 / z, Math.max(540 / z, drag.cam[1] - (y - b) / z));
  dirty = true;
};
canvas.onpointerup = (e) => {
  if (drag && !drag.moved) {
    const [x, y] = pointer(e);
    click = { x: cam[0] + (x - 960) / cam[2], y: cam[1] + (y - 540) / cam[2], at: performance.now() };
    dirty = true;
  }
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
function oval(x, y, w, h, col) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}
function label(text, x, y, n = 18, color = '#fffaf0') {
  ctx.font = '600 ' + n + 'px Prompt';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#302128';
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function bar(x, y, w, h, p, colors) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, colors[0]);
  g.addColorStop(1, colors[1]);
  for (const [off, f, col] of [
    [0, 1, '#38272b'],
    [2, p, g],
  ]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(x - w / 2 + off, y + off, (w - off * 2) * f, h - off * 2, h / 2);
    ctx.fill();
  }
}
function drawProp(i) {
  const s = map.sprites[i.id],
    k = s.worldHeight / s.cell[1];
  ctx.save();
  ctx.translate(i.x, i.y);
  if (i.flip) ctx.scale(-1, 1);
  if (s.shadow) {
    const [w, h] = s.shadow;
    ctx.drawImage(img['prop-shadow'], -w, -h, 2 * w, 2 * h);
  }
  ctx.drawImage(img[i.id], -s.anchor[0] * k, -s.anchor[1] * k, s.worldWidth, s.worldHeight);
  ctx.restore();
}
function debug() {
  for (const i of layout) {
    for (const b of map.sprites[i.id].collision) {
      const x = i.x + (i.flip ? -1 : 1) * b.x,
        y = i.y + b.y;
      ctx.beginPath();
      if (b.shape === 'circle') ctx.arc(x, y, b.radius, 0, Math.PI * 2);
      else ctx.rect(x - b.width / 2, y - b.height / 2, b.width, b.height);
      ctx.fillStyle = '#fd7a665c';
      ctx.strokeStyle = '#ffb59c';
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.arc(1200, 800, 220, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffe6a0';
  ctx.lineWidth = 3;
  ctx.stroke();
}
function phase(id, t) {
  const times = actions[id].frameMs;
  let i = 0;
  while (i < times.length - 1 && t >= times[i]) t -= times[i++];
  return i;
}
function hero(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.drawImage(img.shadow, -71, -18, 142, 36);
  ctx.scale(0.228 * 1.23, 0.228 * 1.23);
  if (mode === 'fall') {
    const id = ms < 600 ? 'down' : ms < 3000 ? 'hold' : 'rise',
      i = phase(id, ms < 3000 ? ms : ms - 3000);
    ctx.drawImage(img[id], i * 424, 0, 424, 512, -212, -460, 424, 512);
  } else if (mode === 'run') {
    const i = Math.floor((((ms * 0.22) / 1.23 / 214) % 1) * 8);
    ctx.drawImage(img.run, (i % 4) * 424, Math.floor(i / 4) * 512, 424, 512, -212, -460, 424, 512);
  } else ctx.drawImage(img.idle, -176, -460);
  ctx.restore();
}
function names(x, y) {
  if (mode === 'fall') return;
  label('Lv. 1  Aster', x, y - 160, 18, mode === 'group' ? '#ffe2a2' : '#fffaf0');
  bar(x, y - 142, 103, 9, 0.81, ['#acff8b', '#35b35f']);
  if (mode === 'group') {
    label('Lv. 1  Mali', x, y - 212, 16);
    bar(x, y - 198, 90, 7, 0.54, ['#acff8b', '#35b35f']);
    label('Lv. 1  Khao', x, y - 244, 16);
    label('Lv. 1  Lin', x, y - 276, 16);
  }
}
function monster(x, y, isNew) {
  if (isNew && ms < 400) {
    paintSlimeSpawn(ctx, ms / 1000, { x, y, sheets: img }, $('calm').checked);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (x < 1200) ctx.scale(-1, 1);
  oval(0, 0, 34.44, 8.61, '#10292f75');
  ctx.drawImage(img.slime, -49.2, -89.79, 98.4, 98.4);
  ctx.restore();
  bar(x, y - 93, 65, 9, 1, ['#ff9281', '#db343c']);
}
function mini(x, y) {
  // Reference-size art proof in the Classic A palette. Markers are independent of the map.
  ctx.save();
  ctx.translate(1596, 26);
  ctx.beginPath();
  ctx.roundRect(0, 0, 294, 231, [16, 7]);
  ctx.fillStyle = '#173b38';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#152923';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#dfb463';
  ctx.stroke();
  label('ทุ่งใบอ่อน', 66, 20, 18, '#fff1c9');
  label('CH 1', 250, 20, 16, '#ffe09d');
  ctx.beginPath();
  ctx.roundRect(8, 38, 278, 185.333, 8);
  ctx.clip();
  ctx.translate(8, 38);
  ctx.scale(278 / 2400, 278 / 2400);
  ctx.drawImage(img.minimap, 0, 0, 2400, 1600);
  for (const [a, b] of mobs) {
    oval(a, b, 35, 35, '#372a2a');
    oval(a, b, 23, 23, '#f89b7c');
  }
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(72, 0);
  ctx.lineTo(-58, -52);
  ctx.lineTo(-38, 0);
  ctx.lineTo(-58, 52);
  ctx.closePath();
  ctx.fillStyle = '#ffdd78';
  ctx.strokeStyle = '#30251f';
  ctx.lineWidth = 18;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
function draw(time) {
  const bare = $('bare').checked;
  ctx.fillStyle = '#0d2125';
  ctx.fillRect(0, 0, 1920, 1080);
  ctx.save();
  ctx.translate(960, 540);
  ctx.scale(cam[2], cam[2]);
  ctx.translate(-cam[0], -cam[1]);
  ctx.beginPath();
  ctx.rect(0, 0, 2400, 1600);
  ctx.clip();
  ctx.drawImage(floor, 0, 0, 2400, 1600);
  let x = 1200,
    y = 800;
  if (mode === 'bridge') {
    x = 1860;
    y = 944;
  }
  if (mode === 'run') {
    x = 870 + ms * 0.22;
    y = 805;
  }
  if (mode === 'fall' && ms < 3000) {
    x = 1100;
    y = 854;
  }
  if (!bare) {
    for (const k of ['water', 'deck']) for (const i of sorted) if (map.sprites[i.id].layer === k) drawProp(i);
    if (click) paintClick(ctx, (time - click.at) / 1000, click, $('calm').checked);
    if (mode === 'field' && ms > 0) paintClick(ctx, ms / 1000, { x: 1300, y: 848 }, $('calm').checked);
    if (mode === 'bridge' && ms > 0) paintClick(ctx, ms / 1000, { x: 1748, y: 942 }, $('calm').checked);
    const actors = fixed.map((i) => [i.y, () => drawProp(i)]);
    if (mode !== 'map') {
      if (mode === 'group') for (const dx of [-28, 28, 0]) actors.push([y - 15, () => hero(x + dx, y - 15)]);
      actors.push([y, () => hero(x, y)]);
      if (!['fall', 'run', 'group', 'spawn'].includes(mode))
        for (const [a, b] of mobs) actors.push([b, () => monster(a, b, false)]);
      if (mode === 'spawn') actors.push([820, () => monster(1360, 820, true)]);
      if (['bridge', 'field'].includes(mode))
        actors.push([
          y + 55,
          () => {
            const a = x + 108,
              b = y + 55;
            ctx.drawImage(img.coin, a - 18, b - 36, 36, 36);
            label('F · เหรียญ ×3', a, b + 19, 17, '#caf9ff');
          },
        ]);
    }
    actors.sort((a, b) => a[0] - b[0]);
    for (const [, fn] of actors) fn();
    if (mode !== 'map') names(x, y);
  }
  if ($('hit').checked) debug();
  ctx.restore();
  if (!bare && ['field', 'bridge'].includes(mode)) mini(x, y);
  $('seek').value = Math.round(ms);
  $('time').textContent = (ms / 1000).toFixed(2) + ' s';
}
function frame(time) {
  if (playing) {
    ms = (ms + Math.max(0, time - last)) % span();
    dirty = true;
  }
  if (click) {
    if (time - click.at > 560) click = null;
    dirty = true;
  }
  if (dirty) {
    draw(time);
    dirty = false;
  }
  last = time;
  requestAnimationFrame(frame);
}
choose('field');
draw(0);
document.body.dataset.ready = 'true';
requestAnimationFrame(frame);
