import { bitmap, createScene } from './scene.mjs';
import { bindZoom, zoom } from './view.mjs';
import { paintDash, durationS } from './paint-dash.mjs';
import { sets, sample, moveS } from './samples.mjs';

const $ = (id) => document.getElementById(id);
const world = $('world'),
  ctx = world.getContext('2d', { alpha: false });
const player = { x: 0, y: 0, face: 1, running: false };
const scenes = new Map(),
  locations = [...document.querySelectorAll('[data-place]')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let scene,
  heroArt,
  name = 'meadow',
  face = 1,
  calm = reduce.matches,
  slow = false;
let dirty = true,
  playing = false,
  t = 0.135,
  previous,
  playStart,
  revision = 0;
const mark = () => {
  dirty = true;
};
const lens = bindZoom(world, $('zoomHint'), () => $('loading').hidden);
const resize = () => {
  world.width = innerWidth;
  world.height = innerHeight;
  mark();
};
function pause() {
  playing = false;
  $('play').lastChild.nodeValue = ' เล่นท่าพุ่ง';
}
function replay() {
  if (!$('loading').hidden) return;
  playStart = undefined;
  playing = true;
  t = 0;
  $('play').lastChild.nodeValue = ' เล่นซ้ำ';
  mark();
}
function timeline() {
  $('time').value = Math.round(t * 1000);
  $('timeText').textContent = Math.round(t * 1000) + ' มิลลิวินาที';
  $('phase').textContent =
    t === 0
      ? 'เริ่มท่า'
      : t >= durationS
        ? 'จบท่า'
        : t >= moveS
          ? 'ผ่อนแรง'
          : name === 'bank' && t >= 0.088
            ? 'หยุดที่ฝั่ง'
            : 'พุ่งตัว';
}
function draw() {
  dirty = false;
  const pose = sample(name, face, t);
  Object.assign(player, {
    x: pose.x,
    y: pose.y,
    face,
    running: pose.frame !== null,
    sampleFrame: pose.frame,
  });
  // Keep the middle of this very short trajectory in frame for side-by-side reviews.
  const yShift = Math.min(56, world.height * 0.07);
  scene.look(pose.focus.x, pose.focus.y - yShift / zoom, world.width, world.height);
  const pending = scene.draw(t, calm, (c) =>
    paintDash(c, t, { path: pose.path, moveS, town: scene.town }, calm),
  );
  timeline();
  const { dataset } = document.body;
  dataset.place = name;
  dataset.pending = String(pending);
  dataset.ms = $('time').value;
  dataset.face = String(face);
}
async function choose(next) {
  const id = ++revision;
  pause();
  $('loading').hidden = false;
  const area = sets[next].area;
  if (!scenes.has(area)) scenes.set(area, createScene({ area, player, c: ctx, redraw: mark, heroArt }));
  const dest = await scenes.get(area);
  if (id !== revision) return;
  const { focus } = sample(next, face, 0);
  await dest.readyAt(focus, world.width, world.height);
  if (id !== revision) return;
  scene = dest;
  name = next;
  t = next === 'bank' ? 0.088 : 0.135;
  for (const b of locations) b.setAttribute('aria-pressed', String(b.dataset.place === name));
  $('loading').hidden = true;
  draw();
}
function frame(now) {
  const dt = Math.max(0, now - (previous ?? now));
  previous = now;
  if (lens.advance(dt, reduce.matches)) mark();
  if (playing) {
    playStart ??= now;
    t = Math.min(durationS, (now - playStart) / (slow ? 4000 : 1000));
    if (t >= durationS) pause();
    mark();
  }
  if (dirty && $('loading').hidden) draw();
  requestAnimationFrame(frame);
}
function turn(side) {
  face = side;
  if (t === durationS) t = name === 'bank' ? 0.088 : 0.135;
  mark();
}
function fail(error) {
  console.error(error);
  $('loading').hidden = false;
  $('loading').querySelector('b').textContent = 'เปิดฉากไม่สำเร็จ ลองโหลดอีกครั้ง';
}
async function start() {
  resize();
  addEventListener('resize', resize);
  heroArt = Object.fromEntries(
    await Promise.all(
      ['idle', 'run', 'shadow', 'slime'].map(async (key) => [key, await bitmap('/hero/' + key + '.png')]),
    ),
  );
  $('time').max = durationS * 1000;
  $('calm').setAttribute('aria-pressed', String(calm));
  $('play').onclick = replay;
  $('reverse').onclick = () => turn(-face);
  $('slow').onclick = () => {
    slow = !slow;
    $('slow').setAttribute('aria-pressed', String(slow));
    replay();
  };
  $('calm').onclick = () => {
    calm = !calm;
    $('calm').setAttribute('aria-pressed', String(calm));
    if (t === durationS) t = name === 'bank' ? 0.088 : 0.135;
    mark();
  };
  $('time').oninput = (e) => {
    pause();
    t = +e.target.value / 1000;
    mark();
  };
  for (const b of locations) b.onclick = () => choose(b.dataset.place).catch(fail);
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !$('loading').hidden) return;
    if (e.key === 'Shift') replay();
    if (e.code === 'KeyA') turn(-1);
    if (e.code === 'KeyD') turn(1);
    if (e.code === 'Digit0' || e.code === 'Numpad0') lens.reset();
  });
  await choose(name);
  requestAnimationFrame(frame);
}
start().catch(fail);
