import { market } from './market.mjs';
import {
  interaction,
  initialInventory,
  buyer,
  jellyId,
  coinId,
  jellyName,
  sampleResult,
} from './samples.mjs';

const $ = (id) => document.getElementById(id);
const store = $('store'),
  quantity = $('quantity');
const offer = interaction.shop.offers.find((entry) => entry.itemTypeId === jellyId);
const fmt = (n) => n.toLocaleString('en-US');
const errors = {
  'bad-qty': 'ตรวจจำนวนที่ขายอีกครั้งครับ',
  'not-enough': 'ของในกระเป๋าไม่พอครับ',
  'not-shop': 'พ่อค้าคนนี้ไม่รับซื้อครับ',
  'not-sellable': 'ร้านไม่รับซื้อของชิ้นนี้ครับ',
  'too-far': 'เข้ามาใกล้ร้านอีกนิดครับ',
  'save-error': 'บันทึกไม่สำเร็จ กรุณาตรวจยอดอีกครั้ง',
  'shop-unavailable': 'ร้านปิดชั่วคราวครับ',
  transferring: 'กำลังย้ายพื้นที่ กรุณารอสักครู่',
};
const rejected = new Set(['transferring', 'shop-unavailable', 'save-error']);
const scenario = new URLSearchParams(location.search).get('fail');
let failOnce = Object.hasOwn(errors, scenario) ? scenario : null;
let inventory = initialInventory,
  pending = null,
  nextRequest = 0,
  lastReceived = 0;
const count = (id) => inventory.stacks.filter((s) => s.itemTypeId === id).reduce((sum, s) => sum + s.qty, 0);
const stock = () => count(jellyId);
const isValid = (n) => Number.isSafeInteger(n) && n >= 1 && n <= stock();

function say(text, tone = '') {
  $('speech').textContent = text;
  $('speech').dataset.tone = tone;
}
function welcome() {
  say('มีของมาขายไหมครับ?');
}
function render() {
  const n = Number(quantity.value),
    have = stock(),
    valid = isValid(n);
  $('balance').textContent = fmt(count(coinId));
  $('stock').textContent = fmt(have);
  $('totalLabel').textContent = have ? 'จะได้รับ' : 'ได้รับแล้ว';
  $('sum').textContent = have ? (valid ? fmt(offer.price * n) : '–') : fmt(lastReceived);
  $('sell').textContent = pending
    ? 'กำลังขาย…'
    : !have
      ? 'ขายหมดแล้ว'
      : valid
        ? 'ขาย ' + fmt(n) + ' ชิ้น'
        : 'ขายของ';
  quantity.setAttribute('aria-valuemin', have ? '1' : '0');
  quantity.setAttribute('aria-valuemax', have);
  if (valid || !have) quantity.setAttribute('aria-valuenow', n);
  else quantity.removeAttribute('aria-valuenow');
  quantity.setAttribute('aria-invalid', !!have && !valid);
  $('less').disabled = !!pending || !have || n <= 1;
  $('more').disabled = !!pending || n >= have;
  $('all').disabled = !!pending || n === have;
  $('sell').disabled = !!pending || !valid;
  $('reset').disabled = !!pending;
  quantity.disabled = !!pending || !have;
  $('counter').setAttribute('aria-busy', !!pending);
}
function change(n) {
  if (pending || !stock()) return;
  quantity.value = String(Math.min(stock(), Math.max(1, n)));
  welcome();
  render();
}
function step(delta) {
  change(Number(quantity.value) + delta);
}
$('less').onclick = () => step(-1);
$('more').onclick = () => step(1);
$('all').onclick = () => change(stock());
quantity.addEventListener('focus', () => quantity.select());
quantity.addEventListener('input', () => {
  quantity.value = quantity.value.replace(/[๐-๙]/g, (digit) => digit.charCodeAt(0) - 0xe50);
  if (!/^\d*$/.test(quantity.value)) quantity.value = '';
  if (isValid(Number(quantity.value))) welcome();
  else say('เลือกจำนวนตั้งแต่ 1 ถึง ' + fmt(stock()) + ' ชิ้น', 'bad');
  render();
});
quantity.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    step(event.key === 'ArrowUp' ? 1 : -1);
  }
  if (event.key === 'Enter' && !event.repeat) {
    event.preventDefault();
    $('sell').focus();
  }
});
$('wallet').addEventListener('animationend', () => {
  $('wallet').classList.remove('received');
});
function receive(result) {
  if (result.requestId !== pending) return;
  pending = null;
  // Inventory is a snapshot, never increment the wallet from coinsGained.
  if (result.inventory) inventory = result.inventory;
  if (result.ok) {
    lastReceived = result.coinsGained;
    quantity.value = stock() ? '1' : '0';
    $('wallet').classList.add('received');
    say('ขายแล้ว ' + fmt(result.qty) + ' ชิ้น ได้รับ ' + fmt(result.coinsGained) + ' เหรียญ', 'good');
  } else {
    say(errors[result.reason] || 'ขายไม่สำเร็จครับ', 'bad');
  }
  render();
}
$('sell').onclick = () => {
  const qty = Number(quantity.value);
  if (pending || !isValid(qty)) return;
  const request = {
    requestId: 'preview-sale-' + ++nextRequest,
    npcId: interaction.shop.npcId,
    itemTypeId: offer.itemTypeId,
    qty,
  };
  pending = request.requestId;
  say('ขอเช็กของสักครู่ครับ');
  render();
  // Preview latency and a single optional failure. No service, persistence or real transaction.
  const failure = failOnce;
  failOnce = null;
  setTimeout(
    () =>
      receive(
        rejected.has(failure)
          ? { requestId: request.requestId, reason: failure }
          : sampleResult(request, inventory, failure),
      ),
    560,
  );
};
$('reset').onclick = () => {
  if (pending) return;
  inventory = initialInventory;
  lastReceived = 0;
  failOnce = Object.hasOwn(errors, scenario) ? scenario : null;
  change(1);
};
let refresh = () => {};
function openShop() {
  if (!store.open) {
    $('zoom').hidden = true;
    $('talk').hidden = true;
    store.showModal();
    refresh();
  }
}
store.addEventListener('close', () => {
  $('talk').hidden = false;
  refresh();
});
$('close').onclick = () => store.close();
$('talk').onclick = openShop;
document.addEventListener('keydown', (e) => {
  if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && e.code === 'KeyE' && !$('talk').hidden)
    openShop();
});
async function boot() {
  $('heading').textContent = buyer.name;
  $('price').textContent = fmt(offer.price);
  $('product').textContent = jellyName;
  welcome();
  render();
  await Promise.all([
    document.fonts.load('600 16px Prompt'),
    document.fonts.load('500 16px Prompt'),
    ...Array.from(document.images, (img) => img.decode()),
  ]);
  openShop();
  refresh = await market();
  $('loading').hidden = true;
}
boot().catch((error) => {
  store.close();
  $('loading').textContent = 'เปิดตลาดไม่สำเร็จ กรุณาลองโหลดใหม่';
  console.error(error);
});
