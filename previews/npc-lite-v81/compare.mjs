import { paintNpc, frameAt } from './paint-npc.mjs';
import { paintPortrait } from './paint-portrait.mjs';
const byId = (id) => document.getElementById(id);
const message = byId('selection');
const images = new Map();
function image(url) {
  if (!images.has(url)) {
    const im = new Image();
    im.src = url;
    images.set(
      url,
      im.decode().then(() => im),
    );
  }
  return images.get(url);
}
const cast = async (key) => (await (await fetch('/' + key + '.json')).json()).cast;
const mb = (n) => (n / 1e6).toFixed(2) + ' MB';
async function start() {
  const [original, idle, portraits] = await Promise.all(['original', 'idle', 'portraits'].map(cast));
  const ids = Object.keys(idle);
  const size = (id) => idle[id].bytes + portraits[id].bytes;
  const total = (f) => ids.reduce((n, id) => n + f(id), 0);
  byId('total').textContent = mb(total((id) => idle[id].sourceBytes)) + ' → ' + mb(total(size));
  const panels = ['ต้นฉบับ', 'ไฟล์ย่อ WebP'].map((title) => {
    const el = byId('panel').content.firstElementChild.cloneNode(true);
    el.querySelector('h2 span').textContent = title;
    byId('pair').append(el);
    return {
      body: el.querySelector('.hero canvas').getContext('2d'),
      portrait: el.querySelector('.portrait canvas').getContext('2d'),
      bytes: el.querySelector('small'),
    };
  });
  let current,
    id,
    data,
    frame = 0,
    clock = 0,
    last,
    flip = false,
    large = false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !motion.matches;
  const buttons = ids.map((key) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = key;
    const img = new Image();
    img.alt = '';
    img.src = '/portraits/' + portraits[key].file;
    btn.append(img, idle[key].label);
    btn.onclick = () => select(key).catch(fail);
    byId('cast').append(btn);
    return btn;
  });
  function draw() {
    if (!data) return;
    const scale = 0.805 * (large ? 1.5 : 1);
    for (const [i, panel] of panels.entries()) {
      panel.body.clearRect(0, 0, 180, 210);
      panel.body.imageSmoothingQuality = 'high';
      paintNpc(panel.body, 0, {
        image: data[i],
        sprite: i ? idle[id] : original[id],
        x: 90,
        y: 195,
        scale,
        flip,
        index: frame,
      });
    }
    byId('frame').value = frame + 1;
    byId('count').textContent = String(frame + 1).padStart(2, '0') + ' / 24';
  }
  function faces() {
    if (!data) return;
    if (!paintPortrait(panels[0].portrait, { id, image: data[0], flip }))
      throw Error('Portrait layout: ' + id);
    const ctx = panels[1].portrait;
    ctx.clearRect(0, 0, 254, 292);
    ctx.save();
    if (flip) {
      ctx.translate(254, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(data[2], 0, 0);
    ctx.restore();
  }
  async function select(key) {
    current = key;
    message.textContent = 'กำลังเปิดภาพ…';
    const loaded = await Promise.all([
      image('/original/' + original[key].file),
      image('/idle/' + idle[key].file),
      image('/portraits/' + portraits[key].file),
    ]);
    if (current !== key) return;
    id = key;
    data = loaded;
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.id === id)));
    panels[0].bytes.textContent = mb(idle[id].sourceBytes);
    panels[1].bytes.textContent = mb(size(id));
    message.textContent = idle[id].label + ' · ' + idle[id].action;
    clock = frame = 0;
    faces();
    draw();
    document.body.dataset.actor = id;
  }
  function playback(on) {
    playing = on;
    byId('play').textContent = playing ? 'หยุดภาพ' : 'เล่นท่าพัก';
  }
  byId('play').onclick = () => playback(!playing);
  byId('flip').onclick = () => {
    flip = !flip;
    byId('flip').setAttribute('aria-pressed', String(flip));
    faces();
    draw();
  };
  byId('zoom').onclick = () => {
    large = !large;
    byId('zoom').setAttribute('aria-pressed', String(large));
    byId('zoom').textContent = large ? 'ฉาก 150%' : 'ฉาก 100%';
    byId('pair').style.setProperty('--shadow', large ? '116px' : '78px');
    draw();
  };
  byId('frame').oninput = (e) => {
    if (!data) return;
    playback(false);
    frame = +e.target.value - 1;
    clock = idle[id].frameMs.slice(0, frame).reduce((s, n) => s + n, 0) + 0.1;
    draw();
  };
  function animate(t) {
    if (playing && data && last != null) {
      clock += Math.min(100, t - last);
      const next = frameAt(clock / 1000, idle[id]);
      if (next !== frame) {
        frame = next;
        draw();
      }
    }
    last = t;
    requestAnimationFrame(animate);
  }
  motion.addEventListener('change', () => playback(!motion.matches));
  playback(playing);
  await select(ids[0]);
  requestAnimationFrame(animate);
}
function fail(e) {
  message.textContent = 'เปิดภาพไม่สำเร็จ ลองโหลดหน้าใหม่';
  console.error(e);
}
start().catch(fail);
