import { createRig, scale } from '../../../packages/client/src/art/world/cleric-ii/rig.mjs';
import dawnOld from '../../../packages/client/public/art/cleric-career/dawn-bishop.webp';
import apoOld from '../../../packages/client/public/art/cleric-career/apostate.webp';
import dawnNew from './dawn-source.png';
import apoNew from './apostate-source.png';
const $ = (id) => document.getElementById(id);
async function image(url) {
  const im = new Image();
  im.src = url;
  await im.decode();
  return im;
}
const originals = await Promise.all([image(dawnOld), image(apoOld)]),
  sources = await Promise.all([image(dawnNew), image(apoNew)]);
import { fitSpec } from './bindings.mjs';
import { split, assemble, canvas } from './assembly.mjs';
import { verify } from './inspect.mjs';
const fitted = sources.map((s, i) => split(s, fitSpec[i]));
const buffers = sources.map((s) => canvas(s.width, s.height));
const compose = (i, mask, held) => assemble(i, mask, held, fitted[i], originals[i], buffers[i]);
const classes = [
    { name: 'Dawn Bishop', set: 'สุริยพฤกษาศักดิ์สิทธิ์', lv: 55 },
    { name: 'Apostate', set: 'พันธนาการรากทมิฬ', lv: 60 },
  ],
  slots = ['head', 'body', 'legs', 'main', 'off'],
  labels = ['หมวก/ฮูด', 'เสื้อ/ไหล่', 'กางเกง/รองเท้า', 'คทา', 'คัมภีร์'];
const rigs = originals.map(() => createRig(originals));
const poses = rigs.map((rig, i) => rig.pose(i));
const signature = () => poses.map((p) => JSON.stringify(p));
const before = signature();
// Compare against the unmodified native renderer. Derive one neutral scale from the
// collar and floor. Preserve the spacing of the fitted artwork inside that frame.
function draw(i, mask = 31, face = 1, held = 3, res = 1) {
  const cvs = canvas(460 * res, 500 * res),
    c = cvs.getContext('2d'),
    p = poses[i],
    s = fitSpec[i];
  c.scale(res, res);
  c.translate(230, 475);
  c.scale(0.9 * face, 0.9);
  if (mask === -1) rigs[i].draw(c, i, p);
  else {
    const k = (-p.anchor.y - (i ? 0 : 2)) / (s.floor - s.neck[1]);
    c.translate(p.anchor.x, p.anchor.y);
    c.scale(k, k);
    c.translate(-s.neck[0], -s.neck[1]);
    c.imageSmoothingQuality = 'high';
    c.drawImage(compose(i, mask, held), 0, 0);
  }
  return cvs;
}
function measure(c) {
  const { width: w, height: h } = c,
    a = c.getContext('2d').getImageData(0, 0, w, h).data;
  let left = w,
    right = 0,
    top = h,
    bottom = 0,
    n = 0,
    edge = 0,
    hash = 2166136261;
  for (let i = 0; i < a.length; i += 4) {
    hash = Math.imul(hash ^ a[i] ^ (a[i + 1] * 3) ^ (a[i + 2] * 7) ^ (a[i + 3] * 13), 16777619);
    if (a[i + 3] < 128) continue;
    n++;
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge++;
  }
  return { left, right, top, bottom, count: n, edge, hash: hash >>> 0 };
}
const errors = [],
  cases = [],
  summary = [];
for (let i = 0; i < 2; i++) {
  for (const face of [1, -1]) {
    const hashes = new Set();
    for (let held = 0; held < 4; held++)
      for (let mask = 0; mask < 32; mask++) {
        // A hidden item has no variant. Each hand can be empty, original or fitted.
        if ((mask >> 3) & ~held) continue;
        const m = measure(draw(i, mask, face, held));
        cases.push({ i, face, mask, held, ...m });
        hashes.add(m.hash);
        if (m.count < 6000 || m.edge) errors.push({ i, face, mask, held, ...m });
      }
    if (hashes.size !== 72) errors.push({ i, face, distinct: hashes.size });
  }
  const old = measure(draw(i, -1)),
    full = measure(draw(i, 31));
  summary.push({ i, old, full, groundOffset: full.bottom - old.bottom });
  if (Math.abs(full.bottom - old.bottom) > 1) errors.push({ i, groundOffset: full.bottom - old.bottom });
}
const poseUnchanged = JSON.stringify(signature()) === JSON.stringify(before);
if (!poseUnchanged) errors.push('pose changed');
const reference = verify(sources, fitted, compose, errors);
$('checks').textContent = JSON.stringify({
  tested: cases.length,
  errors,
  summary,
  reference,
  poseUnchanged,
  worldScale: scale,
  cases,
});
window.fitQA = {
  draw,
  fitted,
  poses,
  originals,
  sources,
  compose,
  checks: JSON.parse($('checks').textContent),
};
const grid = $('grid'),
  mode = new URLSearchParams(location.search).get('view') || 'party';
const card = (i, mask, face, held, label) => {
  const d = document.createElement('div');
  d.className = 'actor';
  d.append(draw(i, mask, face, held, 2));
  const cap = document.createElement('p');
  cap.textContent = label;
  d.append(cap);
  return d;
};
function row(i, title, states) {
  const s = document.createElement('section');
  s.className = 'row';
  const h = document.createElement('h2');
  h.textContent = title;
  s.append(h);
  const inner = document.createElement('div');
  inner.className = 'actors';
  for (const [m, f, h, label] of states) inner.append(card(i, m, f, h, label));
  s.append(inner);
  grid.append(s);
  return s;
}
function renderInteractive() {
  for (let i = 0; i < 2; i++) {
    const s = row(i, classes[i].name + ' · ' + classes[i].set + ' Lv.' + classes[i].lv, [
      [-1, 1, 3, 'ชุดต้นฉบับ'],
      [31, 1, 3, 'ชุดใหม่ทุกช่อง'],
    ]);
    const control = document.createElement('div');
    control.className = 'control';
    let mask = 31,
      side = 1,
      held = 3;
    const repaint = () => {
      const a = s.querySelectorAll('.actor')[1];
      a.replaceChildren(
        draw(i, mask, side, held, 2),
        Object.assign(document.createElement('p'), { textContent: 'ชุดทดลอง' }),
      );
    };
    for (let b = 0; b < 5; b++) {
      const label = document.createElement('label'),
        input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = true;
      input.onchange = () => {
        mask = input.checked ? mask | (1 << b) : mask & ~(1 << b);
        repaint();
      };
      label.append(input, labels[b]);
      control.append(label);
    }
    const turn = document.createElement('button');
    turn.textContent = 'กลับด้าน';
    turn.onclick = () => {
      side *= -1;
      repaint();
    };
    control.append(turn);
    const hands = document.createElement('select');
    hands.innerHTML =
      '<option value="3">ถือทั้งคู่</option><option value="1">คทาเท่านั้น</option><option value="2">คัมภีร์เท่านั้น</option><option value="0">มือเปล่า</option>';
    hands.onchange = () => {
      held = Number(hands.value);
      repaint();
    };
    control.append(hands);
    s.append(control);
  }
}
if (mode === 'party') renderInteractive();
else if (mode === 'showcase') {
  const s = document.createElement('section');
  s.className = 'row';
  const a = document.createElement('div');
  a.className = 'actors';
  for (let i = 0; i < 2; i++)
    a.append(card(i, 31, 1, 3, classes[i].name + ' Lv.' + classes[i].lv + ' · ' + classes[i].set));
  s.append(a);
  grid.append(s);
} else if (mode === 'slots')
  for (let i = 0; i < 2; i++)
    row(
      i,
      classes[i].name + ' · แยกชิ้น',
      slots.map((k, j) => [1 << j, 1, 3, labels[j]]),
    );
else if (mode === 'cross')
  for (let i = 0; i < 2; i++)
    row(i, classes[i].name, [
      [29, 1, 3, 'เสื้อเดิม'],
      [26, 1, 3, 'หมวกและขาเดิม'],
      [31, 1, 0, 'มือเปล่า'],
    ]);
else if (mode === 'mix')
  for (let i = 0; i < 2; i++)
    row(i, classes[i].name + ' · ลองสลับ', [
      [1, 1, 3, 'หมวกใหม่'],
      [2, 1, 3, 'เสื้อใหม่'],
      [4, -1, 3, 'ขาใหม่'],
      [31, 1, 1, 'คทาเดี่ยว'],
      [31, 1, 2, 'คัมภีร์เดี่ยว'],
      [31, -1, 0, 'มือเปล่า'],
    ]);
else if (mode === 'detail') {
  for (let i = 0; i < 2; i++) {
    const s = document.createElement('section');
    s.className = 'row';
    const h = document.createElement('h2');
    h.textContent = classes[i].name + ' · ซูมตรวจ';
    s.append(h);
    const a = document.createElement('div');
    a.className = 'actors';
    const full = draw(i, 31, 1, 3, 3);
    for (const [x, y, w, h, label] of [
      [116, 69, 227, 224, 'หมวก / คอ / ไหล่'],
      [41, 219, 309, 196, 'มือจับ / ข้อมือ / คัมภีร์'],
      [102, 307, 244, 182, 'ชายผ้า / กางเกง / รองเท้า'],
    ]) {
      const d = document.createElement('div');
      d.className = 'actor';
      const cropped = canvas(w * 2, h * 2);
      cropped
        .getContext('2d')
        .drawImage(full, 3 * x, 3 * y, 3 * w, 3 * h, 0, 0, cropped.width, cropped.height);
      d.append(cropped, Object.assign(document.createElement('p'), { textContent: label }));
      a.append(d);
    }
    s.append(a);
    grid.append(s);
  }
}
