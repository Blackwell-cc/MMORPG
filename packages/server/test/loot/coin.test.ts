// เหรียญ (currency.coin) ตั้งแต่ตกจนเข้ากระเป๋าและถูกบันทึก ระดับระบบของ + ระบบบันทึกจริง เจ้าของไฟล์: ลูกทีม ข
// เส้นทางผ่านห้องแมพจริงอยู่ใน coin-room.test.ts
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { LOOT_PRIORITY_MS, type ItemStack } from "@upclass/shared";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import type { DurableOptions, DurableServices } from "../../src/persistence/index.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const COIN = ITEM.coin;
const COIN_CAP = ITEM_TYPES[COIN]!.maxStack;

async function players(services: DurableServices) {
  const owner = (await services.save.loadOrCreatePlayer("coin-owner-key", "Owner")).playerId;
  const other = (await services.save.loadOrCreatePlayer("coin-other-key", "Other")).playerId;
  return { owner, other };
}

async function setup(t: TestContext, options?: DurableOptions) {
  const services = memorySaves(t, options);
  return { ...services, ...(await players(services)) };
}

function coinDrop(s: DurableServices, qty: number, topDamagePlayerId: string | null, now = 0) {
  const [drop] = s.loot.spawnDrops({ monsterId: "slime-1", x: 0, y: 0, topDamagePlayerId, drops: [{ itemTypeId: COIN, qty }], now });
  return drop!;
}

const coinsOf = (bag: ItemStack[]) => bag.filter((st) => st.itemTypeId === COIN).reduce((sum, st) => sum + st.qty, 0);

let seq = 0;
async function pick(s: DurableServices, playerId: string, dropId: string, now = 1, requestId = `coin-${++seq}`) {
  return s.loot.pickup({ requestId, playerId, playerX: 0, playerY: 0, dropId, now });
}

// (ลูกทีม ก แก้ 13 ธ.ค. ตามหัวหน้า) เจ้าของสั่งให้มอนไม่ดรอปเงิน เงินได้จากขายของ (ร้านรับซื้อ) · ชนิดเหรียญและเพดานกองยังอยู่ เทสต์เก็บเหรียญข้างล่างยังใช้ได้
test("ค่าที่ทดสอบตรงกับตารางข้อมูล: สไลม์ไม่ดรอปเหรียญแล้ว (เดิม 60% ครั้งละ 2–6) และเพดานกองเหรียญ 999,999", () => {
  assert.equal(SLIME_LEAF.drops.find((d) => d.itemTypeId === COIN), undefined);
  assert.equal(COIN_CAP, 999_999);
});

test("เก็บเหรียญหลายครั้ง: จำนวนบวกถูกและรวมอยู่กองเดียว ไม่แยกช่อง", async (t) => {
  const s = await setup(t);
  const results = [];
  for (const qty of [2, 6, 4]) results.push(await pick(s, s.owner, coinDrop(s, qty, s.owner).dropId));
  assert.deepEqual(results.map((r) => r.stack?.qty), [2, 8, 12], "ผลแต่ละครั้งบอกยอดรวมของกองหลังเก็บ");
  assert.equal(new Set(results.map((r) => r.stack?.stackId)).size, 1, "รหัสกองเดิมทุกครั้ง");

  const [jelly] = s.loot.spawnDrops({
    monsterId: "slime-2", x: 0, y: 0, topDamagePlayerId: s.owner, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }],
  });
  await pick(s, s.owner, jelly!.dropId);
  const bag = await s.save.getInventory(s.owner);
  assert.equal(bag.filter((st) => st.itemTypeId === COIN).length, 1, "เหรียญอยู่ช่องเดียว");
  assert.equal(coinsOf(bag), 12);
  assert.equal(bag.length, 2, "เยลลี่แยกกองของตัวเอง");
});

test("ส่งคำขอเก็บเหรียญซ้ำ ทั้งทีละครั้งและพร้อมกัน ไม่ได้เหรียญซ้ำ และดรอปถูกเก็บครั้งเดียว", async (t) => {
  const s = await setup(t);
  const drop = coinDrop(s, 5, s.owner);
  const first = await pick(s, s.owner, drop.dropId, 1, "coin-resend");
  const again = await Promise.all([1, 2, 3].map((n) => pick(s, s.owner, drop.dropId, 1 + n, "coin-resend")));
  for (const r of again) assert.deepEqual(r, first);
  // คนอื่นขอชิ้นเดิมหลังมีคนเก็บไปแล้ว
  const late = await pick(s, s.other, drop.dropId, LOOT_PRIORITY_MS + 1);
  assert.equal(late.reason, "not-found");
  assert.equal(coinsOf(await s.save.getInventory(s.owner)), 5);
  assert.equal(coinsOf(await s.save.getInventory(s.other)), 0);
});

test("เหรียญที่คนอื่นมีสิทธิ์ก่อน: เก็บไม่ได้ภายใน 10 วินาที หลังจากนั้นเก็บได้", async (t) => {
  const s = await setup(t);
  const drop = coinDrop(s, 3, s.owner, 1000);
  const tooSoon = await pick(s, s.other, drop.dropId, 1000 + LOOT_PRIORITY_MS - 1);
  assert.equal(tooSoon.reason, "not-yet-yours");
  assert.equal(coinsOf(await s.save.getInventory(s.other)), 0);
  const after = await pick(s, s.other, drop.dropId, 1000 + LOOT_PRIORITY_MS);
  assert.equal(after.ok, true);
  assert.equal(coinsOf(await s.save.getInventory(s.other)), 3);
  assert.equal(coinsOf(await s.save.getInventory(s.owner)), 0);
});

test("ปิดเซิร์ฟเวอร์แล้วเปิดใหม่ (SQLite): เหรียญยังอยู่ครบ กองเดิม และส่งคำขอเก่าซ้ำไม่ได้เพิ่ม", async (t) => {
  const saves = tempSaves(t);
  const first = saves.open();
  const { owner } = await players(first);
  const done = [];
  for (const qty of [6, 2]) done.push(await pick(first, owner, coinDrop(first, qty, owner).dropId));
  const before = await first.save.getInventory(owner);
  assert.equal(coinsOf(before), 8);
  await first.save.close();

  const second = saves.open();
  assert.deepEqual(await second.save.getInventory(owner), before);
  const replay = await second.loot.pickup({ requestId: done[0]!.requestId, playerId: owner, playerX: 0, playerY: 0, dropId: done[0]!.dropId, now: 1 });
  assert.deepEqual(replay, done[0]);
  const more = await pick(second, owner, coinDrop(second, 4, owner).dropId);
  assert.deepEqual(more.stack, { ...before[0]!, qty: 12 }, "เหรียญใหม่หลังเปิดใหม่รวมเข้ากองเดิม");
  await second.save.close();

  const third = saves.open();
  assert.equal(coinsOf(await third.save.getInventory(owner)), 12);
});

// (รอบ 8) เหรียญอยู่ในกระเป๋าเงิน (players.coins) ไม่ใช่กอง: ไม่มีเพดานต่อกอง ไม่กินช่อง ไม่มีวัน bag-full
// เพดาน maxStack ของเหรียญเหลือความหมายเดียว = ดรอปครั้งเดียวได้ไม่เกินเท่านี้ (เทสต์ถัดไป)
test("เหรียญเกิน 999,999 รวมในกระเป๋าเงินบรรทัดเดียว ไม่แยกกอง ไม่ล้นไม่หาย", async (t) => {
  const s = await setup(t);
  await pick(s, s.owner, coinDrop(s, COIN_CAP - 2, s.owner).dropId);
  const full = await pick(s, s.owner, coinDrop(s, 2, s.owner).dropId);
  assert.deepEqual(full.stack, { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: COIN_CAP });
  const more = await pick(s, s.owner, coinDrop(s, 5, s.owner).dropId);
  assert.deepEqual(more.stack, { stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: COIN_CAP + 5 });
  assert.deepEqual(await s.save.getInventory(s.owner), [{ stackId: WALLET_STACK_ID, itemTypeId: COIN, qty: COIN_CAP + 5 }]);
});

test("กระเป๋าของเต็มทุกช่อง: เก็บเหรียญได้เสมอ (เข้ากระเป๋าเงิน) · ของอื่นยัง bag-full และอยู่บนพื้น", async (t) => {
  const s = await setup(t, { loot: { maxBagStacks: 1 } });
  const [jelly] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: s.owner, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 99 }] });
  await pick(s, s.owner, jelly!.dropId);
  const coin = await pick(s, s.owner, coinDrop(s, 3, s.owner).dropId);
  assert.equal(coin.ok, true, "เหรียญไม่ต้องใช้ช่อง");
  const [extra] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: s.owner, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  const blocked = await pick(s, s.owner, extra!.dropId);
  assert.equal(blocked.reason, "bag-full");
  assert.deepEqual(s.loot.listDrops().map((d) => d.dropId), [extra!.dropId]);
  const bag = await s.save.getInventory(s.owner);
  assert.equal(coinsOf(bag), 3);
  assert.equal(bag.filter((st) => st.stackId !== WALLET_STACK_ID).length, 1, "ของในกระเป๋ายังเต็ม 1 ช่อง");
});

test("ดรอปเหรียญเกินเพดานกองในครั้งเดียวถูกปฏิเสธตั้งแต่ตอนสร้าง", async (t) => {
  const s = await setup(t);
  assert.throws(() => coinDrop(s, COIN_CAP + 1, null), TypeError);
  assert.deepEqual(s.loot.listDrops(), []);
});

test("เยลลี่ใช้เพดานของตัวเอง (99) จากตารางเดียวกัน", async (t) => {
  const s = await setup(t);
  const jellyCap = ITEM_TYPES[ITEM.slimeJelly]!.maxStack;
  assert.equal(jellyCap, 99);
  for (const qty of [60, 39, 1]) {
    const [d] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: null, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty }] });
    await pick(s, s.owner, d!.dropId);
  }
  assert.deepEqual((await s.save.getInventory(s.owner)).map((st) => st.qty), [99, 1]);
  assert.throws(
    () => s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: null, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 100 }] }),
    TypeError,
  );
});
