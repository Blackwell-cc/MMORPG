import { wardrobe, stock } from './wardrobe.mjs';
import './room.css';
const root = document.getElementById('w01-kit');
const dawn = root.dataset.style === 'dawn';
root.innerHTML = `<div class="w01-line"><button id="w01-head" disabled>หมวก</button><button id="w01-body" disabled>เสื้อ</button><button id="w01-legs" disabled>กางเกง</button><a id="w01-switch" href="${root.dataset.other}" title="สลับสายอาชีพ">⇄ สาย</a><button id="w01-mini" aria-label="ย่อแถบ">−</button></div>
<div class="w01-line w01-tools"><button id="w01-staff" disabled>คทา</button><button id="w01-book" disabled>คัมภีร์</button><button id="w01-lens" aria-pressed="false">ขยายตัว</button><button id="w01-zoom">ซูม 150%</button></div>
<div id="w01-msg" role="status">กำลังเข้าห้องทดลอง</div>
<div id="w01-large" hidden><canvas width="736" height="680"></canvas><div>${dawn ? 'สุริยพฤกษาศักดิ์สิทธิ์ · Lv.55' : 'พันธนาการรากทมิฬ · Lv.60'}</div></div>`;
const $ = (k) => document.getElementById('w01-' + k);
const settings = (window.w01Room = {
  set: wardrobe(root.dataset.style),
  lens: $('large').querySelector('canvas'),
  draws: 0,
  loaded: !!window.w01Room?.loaded,
});
const msg = (text) => {
  $('msg').innerText = text;
  clearTimeout(msg.timer);
  msg.timer = setTimeout(() => ($('msg').innerText = ''), 3500);
};
$('lens').onclick = () => {
  const panel = $('large');
  panel.hidden = !panel.hidden;
  $('lens').setAttribute('aria-pressed', !panel.hidden);
  settings.show = !panel.hidden;
};
$('mini').onclick = () => {
  const small = root.classList.toggle('min');
  $('mini').textContent = small ? '+' : '−';
  $('mini').ariaLabel = small ? 'เปิดแถบทดลอง' : 'ย่อแถบ';
};
$('zoom').onclick = () => {
  const z = window.__upclass?.zoom;
  if (!z) return;
  const pct = z.read().percent >= 150 ? 100 : 150;
  z.set(pct);
  $('zoom').textContent = pct === 150 ? 'ซูม 100%' : 'ซูม 150%';
};
for (const e of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend'])
  root.addEventListener(e, (v) => v.stopPropagation());
const u = () => window.__upclass;
let ready = false;
const parts = [
  ['head', 'head', 'หมวก'],
  ['body', 'body', 'เสื้อ'],
  ['legs', 'legs', 'กางเกง'],
  ['staff', 'right-hand', 'คทา'],
  ['book', 'left-hand', 'คัมภีร์'],
];
const worn = (game, slot) => game.equipped().find((i) => i.slot === slot)?.itemTypeId;
const find = (game, id) => [...game.scene.bag.values()].find((i) => i.itemTypeId === id);
for (const [key, slot, title] of parts) {
  $(key).onclick = () => {
    const g = u(),
      cur = worn(g, slot);
    const remove = cur === settings.set[slot] && !slot.endsWith('-hand');
    const next = cur === settings.set[slot] ? stock[slot] : settings.set[slot];
    const stack = find(g, next);
    if (!remove && !stack) return msg('เลือกชิ้นใหม่จากกระเป๋า');
    const sent = remove ? g.equip().requestUnequip(slot) : g.equip().requestEquip(stack.stackId);
    if (sent) $(key).disabled = true;
    else msg('กำลังรอผลจากเซิร์ฟเวอร์');
  };
}
setInterval(() => {
  const g = u(),
    l = g?.link;
  if (l?.status !== 'connected' || !l.state.players?.get(l.sessionId)?.clericTrial || !settings.loaded)
    return;
  root.classList.toggle('inventory', !!document.querySelector('.v88-hero-panel')?.getClientRects().length);
  if (!ready) {
    ready = true;
    msg('เปลี่ยนทีละช่องได้จากแถบนี้หรือในกระเป๋า');
  }
  let count = 0;
  for (const [key, slot, title] of parts) {
    const cur = worn(g, slot),
      active = cur === settings.set[slot],
      hand = slot.endsWith('-hand');
    if (active) count++;
    const btn = $(key);
    btn.disabled = g.equip().busy;
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = hand ? 'สลับ' + title : (active ? 'ถอด' : cur ? 'เปลี่ยน' : 'ใส่') + title;
    btn.title = hand
      ? active
        ? 'เปลี่ยนเป็นของประจำคลาส'
        : 'เปลี่ยนเป็นของ W-01'
      : active
        ? 'กลับเป็นชุดประจำคลาส'
        : 'สวมของ W-01';
  }
  $('large').lastElementChild.textContent = (dawn ? 'Dawn Bishop' : 'Apostate') + ' · W-01 ' + count + '/5';
}, 140);
