import { bitmap, clamp, createScene, json } from './scene.mjs';
import { initPanel } from './panel.mjs';
import { mountQuest } from './quest/index.mjs';
import { mountTravel } from './travel/index.mjs';

const $ = (id) => document.getElementById(id);
const world = $('world'),
  c = world.getContext('2d', { alpha: false }),
  body = document.body;
const player = { x: 3931, y: 1232, face: 1, distance: 0, running: false };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cache = new Map(),
  keys = new Set();
const menu = Array.from(document.querySelectorAll('[data-stop]'));
const town = 'town-01',
  meadow = 'meadow-01';
const stops = {
  [town]: [
    ['กิลด์', '/quest-art/guild-crest.png', 3931, 1232, 1],
    ['กระดาน', '/quest-art/ledger.png', 3360, 1190, -1],
    ['ประตูเมือง', '/map-art/exit.png', 6060, 785, 1],
  ],
  [meadow]: [
    ['ประตู', '/map-art/exit.png', 6620, 720, -1],
    ['ลานใบอ่อน', '/map-art/meadow-01-badge.png', 3840, 2160, 1],
    ['สะพาน', '/map-art/compass.png', 4500, 2304, 1],
  ],
};
let scene,
  panel,
  quest,
  travel,
  heroArt,
  pin,
  stick,
  current,
  last = 0,
  clock = 0,
  dirty = true,
  hidden = false;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const walking = () => body.dataset.mode === 'walk';
const repaint = () => {
  dirty = true;
};
function stopMoving() {
  keys.clear();
  stick = null;
  player.running = false;
  player.distance = 0;
  repaint();
}
function mode(name) {
  stopMoving();
  body.dataset.mode = name;
  if (name === 'walk') world.focus({ preventScroll: true });
}
function complete(value) {
  body.dataset.quest = value ? 'done' : 'open';
  quest.setDone(value);
  invalidateSigns();
}
let panels;
function invalidateSigns() {
  panels = null;
  lastView = '';
  repaint();
}
function resize() {
  invalidateSigns();
  for (const m of scene?.markers || []) m.box = null;
  world.width = innerWidth;
  world.height = innerHeight;
  repaint();
}
function getScene(area) {
  if (!cache.has(area)) cache.set(area, createScene({ area, player, c, redraw: repaint, heroArt }));
  return cache.get(area);
}
function place(x, y, face = 1) {
  stopMoving();
  if (!scene.safe(x, y)) {
    // A review jump must not land on the artwork's collision footprint.
    let found = false;
    for (let r = 8; r <= 360 && !found; r += 8)
      for (let j = 0; j < 32; j++) {
        const a = (j * Math.PI) / 16,
          px = x + r * Math.cos(a),
          py = y + r * Math.sin(a);
        if (scene.safe(px, py)) {
          x = px;
          y = py;
          found = true;
          break;
        }
      }
    if (!found) return;
  }
  Object.assign(player, { x, y, face, distance: 0 });
}
function visit(i) {
  if (!walking()) return;
  const [, , x, y, face] = stops[scene.area][i];
  place(x, y, face);
  world.focus({ preventScroll: true });
}
function onPick(point) {
  if (!walking() || point.id === 'cave') return;
  if (point.id === 'gate' || point.id === 'city') place(scene.here.x, scene.here.y);
  else if (point.id === 'guild') visit(0);
  else place(point.x, point.y);
}
function mapOpen() {
  if (!walking()) return;
  travel.openMap({ area: scene.area, x: player.x, y: player.y, points: scene.labels });
}
function createSigns() {
  $('names').replaceChildren();
  for (const m of scene.markers) {
    const sign = document.createElement('button');
    sign.type = 'button';
    sign.className = 'sign';
    sign.dataset.kind = m.kind;
    sign.dataset.id = m.id;
    sign.innerHTML =
      m.kind === 'talk'
        ? '<svg width="18" height="16" viewBox="0 0 20 16" fill="currentColor"><path d="M4 1h12q3 0 3 3v6q0 3-3 3H9l-5 3v-3q-3 0-3-3V4q0-3 3-3"/><path stroke="#174439" stroke-linecap="round" stroke-width="2" d="M6 7h.1M10 7h.1M14 7h.1"/></svg>'
        : '<img alt="" src="' + (m.kind === 'exit' ? '/map-art/exit.png' : '/quest-art/notice.png') + '">';
    sign.append(m.label);
    sign.onclick = () => {
      if (current === m) interact();
    };
    $('names').append(sign);
    m.sign = sign;
    m.box = null;
  }
}
function updateScene(next) {
  if (scene && next !== scene) scene.release();
  scene = next;
  body.dataset.area = scene.area;
  body.dataset.position = '';
  lastView = '';
  $('area').textContent = scene.town ? 'หมู่บ้านนักผจญภัย' : 'ทุ่งใบอ่อน';
  $('badge').src = '/map-art/' + scene.area + '-badge.png';
  $('mapname').textContent = scene.town ? 'แผนที่หมู่บ้าน' : 'แผนที่ทุ่งใบอ่อน';
  menu.forEach((button, i) => {
    const [label, icon] = stops[scene.area][i];
    button.querySelector('span').textContent = label;
    button.querySelector('img').src = icon;
    button.title = 'ดูจุด ' + label + ' · ' + (i + 1);
  });
  createSigns();
  invalidateSigns();
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function cross() {
  if (!walking()) return;
  mode('travel');
  const area = scene.town ? meadow : town;
  travel.showTransfer({ area, arrived: false });
  try {
    const [destination] = await Promise.all([
      getScene(area).then(async (dest) => {
        await dest.readyAt(dest.here, world.width, world.height);
        return dest;
      }),
      pause(reduced.matches ? 200 : 680),
    ]);
    updateScene(destination);
    place(destination.here.x, destination.here.y, destination.town ? 1 : -1);
    draw();
    travel.showTransfer({ area, arrived: true });
    await pause(reduced.matches ? 300 : 810);
    travel.hideTransfer();
    mode('walk');
  } catch (err) {
    travel.hideTransfer();
    fail(err);
  }
}
function interact() {
  if (!walking() || !current) return;
  const m = current;
  if (m.kind === 'exit') {
    cross();
    return;
  }
  if (m.kind === 'interact') {
    quest.openBoard();
    return;
  }
  mode('talk');
  player.face = m.x < player.x ? -1 : 1;
  $('speech').returnValue = '';
  panel.show(m);
}
function toggleHud() {
  hidden = !hidden;
  $('hud').hidden = $('names').hidden = hidden;
  repaint();
}
function signs() {
  const { x, y, w, h } = scene.camera;
  const short = h < 540;
  const active = $('speech').open;
  panels ??= ['info', 'mini', 'trackerHost'].map((id) => $(id).getBoundingClientRect());
  const obstacles = [];
  for (const m of scene.markers) {
    const el = m.sign,
      near = m === current;
    const atX = m.x - x,
      atY = m.y - y - m.offsetY;
    if (
      hidden ||
      short ||
      (active && !near) ||
      atX < 0 ||
      atX > w ||
      atY > h ||
      atY < -72 ||
      (!near && w < 650)
    ) {
      if (!el.hidden) el.hidden = true;
      continue;
    }
    if (!m.box) {
      el.hidden = false;
      m.box = { width: el.offsetWidth, height: el.offsetHeight };
    }
    const { width, height } = m.box;
    const left = clamp(Math.round(atX - width / 2), 6, w - width - 6),
      top = clamp(Math.round(atY - height / 2), 8, h - height - 8);
    const crowded = [...panels, ...obstacles].some(
      (b) =>
        b.width > 0 &&
        b.left < left + width + 5 &&
        b.right > left - 5 &&
        b.top < top + height + 4 &&
        b.bottom > top - 4,
    );
    if (crowded) {
      if (!el.hidden) el.hidden = true;
      continue;
    }
    obstacles.push({ left, right: left + width, top, bottom: top + height, width });
    if (el.hidden) el.hidden = false;
    if (el.disabled === near) el.disabled = !near;
    el.classList.toggle('near', near);
    el.style.transform = 'translate(' + left + 'px,' + top + 'px)';
  }
}
function radar() {
  const cv = $('radar'),
    ctx = cv.getContext('2d'),
    { width: w, height: h } = cv;
  const { map, camera } = scene,
    k = w / map.width;
  if (!scene.radar) {
    const base = (scene.radar = document.createElement('canvas'));
    base.width = w;
    base.height = h;
    base.getContext('2d').drawImage(scene.minimap, 0, 0, w, h);
  }
  ctx.drawImage(scene.radar, 0, 0);
  ctx.fillStyle = '#071c2470';
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.rect(camera.x * k, camera.y * k, camera.w * k, camera.h * k);
  ctx.fill('evenodd');
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f9e5aa';
  ctx.strokeRect(camera.x * k, camera.y * k, camera.w * k, camera.h * k);
  ctx.drawImage(pin, player.x * k - 12, player.y * k - 12, 24, 24);
}
let lastView = '';
function draw() {
  dirty = false;
  const talking = $('speech').open;
  let x = player.x,
    y = player.y;
  if (world.width < 600) {
    const nearest = scene.markers.find((m) => m.kind === 'talk' && distance(player, m) < 202);
    if (talking) x = (x + Number($('speech').dataset.x)) / 2;
    else if (nearest) x += (nearest.x - x) * 0.5 * clamp((202 - distance(player, nearest)) / 70, 0, 1);
    if (!talking && world.height > 600) y -= clamp(414 - world.height / 2, 0, 68);
  }
  // Leave room above the two tall arches as the walker approaches on the path.
  const gateWeight = clamp((510 - distance(scene.gate, player)) / 265, 0, 1);
  if (!talking && world.height > 540)
    y -= gateWeight * clamp(player.y - 56 - world.height / 2, 0, world.height / 2 - 175);
  if (talking && world.height <= 550) y += Math.max(0, 237 - world.height / 2);
  scene.look(x, y, world.width, world.height);
  const pending = scene.draw(clock, reduced.matches);
  if (body.dataset.pending !== String(pending)) body.dataset.pending = String(pending);
  // NPC idle frames do not move world-space labels, the camera or the tracker.
  const view = [
    scene.area,
    scene.camera.x,
    scene.camera.y,
    world.width,
    world.height,
    player.x,
    player.y,
    hidden,
    body.dataset.mode,
    body.dataset.quest,
  ].join('/');
  if (view === lastView) return;
  lastView = view;
  const previous = current;
  current = null;
  let best = Infinity;
  for (const m of scene.markers) {
    const d = distance(m, player);
    if (d < best && d <= (m.kind === 'exit' ? 260 : 128)) {
      current = m;
      best = d;
    }
  }
  if (previous !== current || !body.dataset.prompt) {
    body.dataset.prompt = current?.id || 'none';
    $('use').hidden = !current;
    if (current)
      $('use').querySelector('span').textContent =
        current.kind === 'talk'
          ? 'คุยกับ' + current.label
          : current.kind === 'exit'
            ? scene.town
              ? 'ไปทุ่งใบอ่อน'
              : 'กลับหมู่บ้าน'
            : 'ดูกระดานภารกิจ';
  }
  const nearest = scene.labels.reduce((a, b) => (distance(b, player) < distance(a, player) ? b : a));
  if ($('place').textContent !== nearest.name) {
    $('place').textContent = nearest.name;
    panels = null;
  }
  const pos = Math.round(player.x) + ',' + Math.round(player.y);
  if (body.dataset.position !== pos) {
    body.dataset.position = pos;
    menu.forEach((button, i) => {
      const [, , u, v] = stops[scene.area][i];
      const active = String(Math.hypot(u - player.x, v - player.y) < 135);
      if (button.getAttribute('aria-pressed') !== active) button.setAttribute('aria-pressed', active);
    });
  }
  if (!hidden) {
    signs();
    radar();
  }
}
const directions = {
  KeyW: [0, -1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyS: [0, 1],
  ArrowUp: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
};
function frame(now) {
  const dt = Math.max(0, Math.min(65, now - last));
  last = now;
  if (
    scene.town &&
    !reduced.matches &&
    now - clock * 1000 >= 63 &&
    ['walk', 'talk'].includes(body.dataset.mode)
  ) {
    clock = now / 1000;
    dirty = true;
  }
  if (walking()) {
    let x = stick?.x || 0,
      y = stick?.y || 0;
    for (const code of keys) {
      x += directions[code][0];
      y += directions[code][1];
    }
    const r = Math.hypot(x, y);
    if (r > 0.12 && dt > 0) {
      const steps = Math.max(1, Math.ceil((dt * 0.22) / 5)),
        k = (dt * 0.22) / Math.max(1, r) / steps;
      const oldX = player.x,
        oldY = player.y;
      for (let i = 0; i < steps; i++) {
        if (scene.safe(player.x + x * k, player.y)) player.x += x * k;
        if (scene.safe(player.x, player.y + y * k)) player.y += y * k;
      }
      const amount = Math.hypot(player.x - oldX, player.y - oldY);
      player.running = amount > 0;
      player.distance = player.running ? player.distance + amount : 0;
      if (x) player.face = Math.sign(x);
      dirty = true;
      if (distance(scene.gate, player) <= 56) cross();
    } else if (r <= 0.12 && player.running) {
      player.running = false;
      player.distance = 0;
      dirty = true;
    }
  }
  if (dirty) draw();
  requestAnimationFrame(frame);
}
function showStride() {
  body.dataset.stride = String(heroArt.frames);
  $('stride').textContent = heroArt.frames === 8 ? 'ท่าเดิม · V8' : 'ก้าวใหม่ · V75';
  repaint();
}
let legacyLoad;
async function compareStride() {
  if (!heroArt.legacy) {
    if (legacyLoad) return;
    try {
      legacyLoad = loadRun('run.png', 8);
      heroArt.legacy = await legacyLoad;
    } catch {
      $('stride').textContent = 'ลองเทียบอีกครั้ง';
      return;
    } finally {
      legacyLoad = null;
    }
  }
  // Preserve the current foot on a review switch even though the two cycles differ in length.
  const phase = (player.distance / heroArt.cycleWorld) % 1;
  const classic = heroArt.frames !== 8;
  heroArt.frames = classic ? 8 : heroArt.gait.frames;
  heroArt.cycleWorld = classic ? 214 * 1.23 : heroArt.gait.cycleWorld;
  player.distance = phase * heroArt.cycleWorld;
  showStride();
}
function bind() {
  const panelSizes = new ResizeObserver(invalidateSigns);
  for (const id of ['info', 'mini', 'trackerHost']) panelSizes.observe($(id));
  addEventListener('resize', resize);
  reduced.addEventListener('change', repaint);
  addEventListener('blur', stopMoving);
  addEventListener('keydown', (e) => {
    if (!walking() || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    if (Object.hasOwn(directions, e.code)) {
      e.preventDefault();
      keys.add(e.code);
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyV') compareStride();
    if (e.code === 'KeyM') mapOpen();
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyH') toggleHud();
    if (/^Digit[1-3]$/.test(e.code)) visit(Number(e.code.slice(-1)) - 1);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  world.onpointerdown = (e) => {
    if (!walking()) return;
    world.focus({ preventScroll: true });
    const m = scene.markers.find(
      (a) =>
        a === current &&
        Math.abs(e.clientX + scene.camera.x - a.x) < 57 &&
        Math.abs(e.clientY + scene.camera.y - a.y + 62) < 74,
    );
    if (m) {
      interact();
      return;
    }
    world.setPointerCapture(e.pointerId);
    stick = { a: e.clientX, b: e.clientY, x: 0, y: 0 };
  };
  world.onpointermove = (e) => {
    if (!stick || !world.hasPointerCapture(e.pointerId)) return;
    const x = e.clientX - stick.a,
      y = e.clientY - stick.b,
      n = Math.max(40, Math.hypot(x, y));
    stick.x = x / n;
    stick.y = y / n;
  };
  world.onpointerup =
    world.onpointercancel =
    world.onlostpointercapture =
      () => {
        stick = null;
      };
  $('speech').addEventListener('close', () => {
    if ($('speech').dataset.actor === 'guild-clerk' && $('speech').returnValue === 'read') complete(true);
    mode('walk');
  });
  $('mini').onclick = mapOpen;
  $('use').onclick = interact;
  menu.forEach((b, i) => (b.onclick = () => visit(i)));
  $('restart').onclick = () => {
    if (!walking()) return;
    complete(false);
    updateScene(cacheTown);
    visit(0);
  };
}
let cacheTown;
// Half-resolution sheets still oversample 1.78x at the preview's native zoom.
const loadRun = (file, frames) =>
  bitmap('/hero/' + file, { resizeWidth: 848, resizeHeight: frames * 64, resizeQuality: 'high' });
async function init() {
  resize();
  const gait = await json('/hero/stride.json');
  const shared = [
    bitmap('/hero/idle.png'),
    loadRun('run-v75.webp', gait.frames),
    bitmap('/hero/shadow.png'),
    bitmap('/hero/slime.png'),
  ];
  const [idle, run, shadow, slime, self] = await Promise.all([
    ...shared,
    bitmap('/map-art/self.png'),
    document.fonts.load('600 16px Prompt', 'ทุ่งใบอ่อน'),
  ]);
  heroArt = { idle, run, shadow, slime, gait, frames: gait.frames, cycleWorld: gait.cycleWorld };
  if (new URLSearchParams(location.search).get('stride') === '8') await compareStride();
  showStride();
  pin = self;
  const close = () => {
    const opener = document.activeElement;
    mode('walk');
    if (opener && opener.matches('#mini,.q73-tracker')) opener.focus({ preventScroll: true });
  };
  [cacheTown, quest, travel] = await Promise.all([
    getScene(town),
    mountQuest({ host: $('trackerHost'), onOpen: () => mode('board'), onClose: close }),
    mountTravel({ onOpen: () => mode('map'), onClose: close, onPick }),
  ]);
  updateScene(cacheTown);
  const [conversation] = await Promise.all([
    initPanel({ ...scene, redraw: repaint }),
    scene.readyAt(player, world.width, world.height),
  ]);
  panel = conversation;
  complete(false);
  $('hud').hidden = false;
  // Render the complete first view under the cover. Let the compositor present it
  // before enabling movement, including the first layer for the interaction key.
  draw();
  // The GPU can queue multiple pending frames on a cold load.
  for (let i = 0; i < 4; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
  bind();
  mode('walk');
  $('loading').hidden = true;
  last = performance.now();
  requestAnimationFrame(frame);
}
function fail(err) {
  console.error(err);
  mode('error');
  $('loading').hidden = false;
  $('loading').querySelector('b').textContent = 'เปิดภาพไม่สำเร็จ ลองโหลดหน้าอีกครั้ง';
}
init().catch(fail);
