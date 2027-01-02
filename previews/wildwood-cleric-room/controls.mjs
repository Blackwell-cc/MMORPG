import './room.css';
const root = document.getElementById('w01-kit');
const dawn = root.dataset.style === 'dawn';
root.innerHTML = `<div class="w01-line"><span>W-01</span><button id="w01-look" aria-pressed="true">ชุด V2</button><button id="w01-lens" aria-pressed="false">ขยายตัว</button><a id="w01-switch" href="${root.dataset.other}">⇄ ${dawn ? 'Apostate' : 'Dawn Bishop'}</a><button id="w01-mini" aria-label="ย่อแถบ">−</button></div>
<div class="w01-line w01-tools"><button id="w01-staff" disabled>คทา</button><button id="w01-book" disabled>คัมภีร์</button><button id="w01-zoom">ซูม 150%</button></div>
<div id="w01-msg" role="status">กำลังเข้าห้องทดลอง</div>
<div id="w01-large" hidden><canvas width="736" height="680"></canvas><div>${dawn ? 'สุริยพฤกษาศักดิ์สิทธิ์ · Lv.55' : 'พันธนาการรากทมิฬ · Lv.60'}</div></div>`;
const $ = (k) => document.getElementById('w01-' + k);
const settings = (window.w01Room = {
  enabled: true,
  lens: $('large').querySelector('canvas'),
  draws: 0,
  loaded: !!window.w01Room?.loaded,
});
const msg = (text) => {
  $('msg').innerText = text;
  clearTimeout(msg.timer);
  msg.timer = setTimeout(() => ($('msg').innerText = ''), 3500);
};
$('look').onclick = () => {
  settings.enabled = !settings.enabled;
  $('large').lastElementChild.textContent = settings.enabled
    ? dawn
      ? 'สุริยพฤกษาศักดิ์สิทธิ์ · Lv.55'
      : 'พันธนาการรากทมิฬ · Lv.60'
    : 'ชุดประจำอาชีพ';
  $('look').setAttribute('aria-pressed', settings.enabled);
  $('look').innerText = settings.enabled ? 'ชุด V2' : 'ชุดเดิม';
  msg(settings.enabled ? 'ใช้ภาพชุด W-01 · ค่าพลังเดิม' : 'ใช้ชุดประจำอาชีพ');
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
const hands = [
  ['staff', 'right-hand', 'คทา'],
  ['book', 'left-hand', 'คัมภีร์'],
];
const stock = new Map([
  ['right-hand', 'weapon.leaf-staff'],
  ['left-hand', 'offhand.puffcap-book'],
]);
for (const [key, slot, title] of hands) {
  $(key).onclick = () => {
    const game = u(),
      item = game.equipped().find((v) => v.slot === slot);
    if (item) {
      stock.set(slot, item.itemTypeId);
      game.equip().requestUnequip(slot);
    } else {
      const stack = [...game.scene.bag.values()].find((s) => s.itemTypeId === stock.get(slot));
      if (stack) game.equip().requestEquip(stack.stackId);
      else msg('เลือกสวม' + title + 'จากกระเป๋า');
    }
    $(key).disabled = true;
  };
}
setInterval(() => {
  const g = u(),
    l = g?.link;
  if (l?.status !== 'connected' || !l.state.players?.get(l.sessionId)?.clericTrial || !settings.loaded)
    return;
  if (!ready) {
    ready = true;
    msg('WASD เดิน · คลิกซ้ายโจมตี · ทดลองภาพชุดเท่านั้น');
  }
  for (const [key, slot, title] of hands) {
    const item = g.equipped().find((v) => v.slot === slot);
    if (item) stock.set(slot, item.itemTypeId);
    $(key).disabled = false;
    $(key).textContent = (item ? 'ถอด' : 'ใส่') + title;
  }
}, 350);
