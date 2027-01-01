// (G7.3) เซิร์ฟเวอร์ตรวจน้ำหนักในรายการเดียวกับการเพิ่มของ: เก็บ ซื้อ ซื้อคืน ผสม ถอนจากคลัง
// ของแจก รางวัลเควส และการถอดของไม่ชั่ง · ปฏิเสธแล้วไม่มีอะไรหาย
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { bagCapacity, bagWeight, itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { setCarryBonus } from "../../src/persistence/carry-bonus.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { tempSaves } from "../persistence/temp-save.ts";

const JELLY = ITEM.slimeJelly, HP = ITEM.hpPotionS, COIN = ITEM.coin;
const rules = bagRulesOf(undefined);
const loose = bagRulesOf({ maxBagWeight: Infinity });
let n = 0;
const J = itemWeight(JELLY);

async function hero(t: TestContext) {
  setNoviceMode(true);
  t.after(() => setNoviceMode(false));
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("wt", "Heavy");
  const bag = async () => (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId !== COIN);
  const weight = async () => bagWeight(await bag());
  const buy = (itemTypeId: string, qty: number, r = rules, unitPrice = 0, requestId = `b${++n}`) =>
    s.save.commitBuy({ requestId, playerId, npcId: "qa", itemTypeId, qty, unitPrice, bagRules: r(itemTypeId) });
  const pick = (itemTypeId: string, qty: number, dropId = `d${++n}`, requestId = `p${++n}`) =>
    s.save.commitPickup({ requestId, playerId, dropId, itemTypeId, qty }, rules(itemTypeId));
  /** เติมเยลลี่ (2 WT) ให้เหลือที่ว่างตามที่บอก · เศษ 1 WT ใช้การ์ด (1 WT) */
  const leave = async (room: number, cap = bagCapacity(5)) => {
    const need = cap - room - (await weight());
    if (need % J) assert.equal(typeof (await buy(ITEM.statResetCard, 1, loose)), "object");
    assert.equal(typeof (await buy(JELLY, Math.floor(need / J), loose)), "object");
    assert.equal(await weight(), cap - room);
  };
  return { saves, s, playerId, bag, weight, buy, pick, leave };
}

test("pickup: fits up to the limit, then bag-full; the drop stays and coins still go in", async (t) => {
  const h = await hero(t);
  await h.leave(J);
  assert.equal((await h.pick(JELLY, 1)).ok, true);
  assert.equal(await h.weight(), 5250);
  const no = await h.pick(JELLY, 1, "stay");
  assert.deepEqual([no.ok, no.ok ? "" : no.reason], [false, "bag-full"]);
  assert.equal((await h.pick(COIN, 50)).ok, true);
  // ทิ้งน้ำหนักลงแล้วเก็บชิ้นเดิมได้ (คำขอใหม่)
  const stack = (await h.bag()).find((x) => x.itemTypeId === JELLY)!;
  assert.equal(typeof (await h.s.save.commitDeposit({ requestId: "dep", playerId: h.playerId, stackId: stack.stackId, qty: 1, maxSlots: 10, stackCap: () => 9999 })), "object");
  assert.equal((await h.pick(JELLY, 1, "stay")).ok, true);
  assert.equal(await h.weight(), 5250);
});

test("buy and cart: over the limit costs nothing and gives nothing; a repeat of an accepted buy returns the first result", async (t) => {
  const h = await hero(t);
  await h.pick(COIN, 1000);
  await h.leave(5); // ยาเล็ก 2 WT: 2 ขวดพอ 3 ขวดเกิน
  assert.equal(await h.buy(HP, 3, rules, 10), "bag-full");
  assert.deepEqual(await h.s.save.commitBuyCart({ requestId: "c1", playerId: h.playerId, npcId: "qa", bagRules: rules, lines: [{ itemTypeId: HP, qty: 2, price: 10 }, { itemTypeId: ITEM.mpPotionS, qty: 1, price: 10 }] }), { reason: "bag-full", itemTypeId: ITEM.mpPotionS });
  const coins = async () => (await h.s.save.getInventory(h.playerId)).find((x) => x.itemTypeId === COIN)!.qty;
  assert.equal(await coins(), 1000);
  const first = await h.buy(HP, 2, rules, 10, "same");
  assert.equal(typeof first, "object");
  assert.deepEqual(await h.buy(HP, 2, rules, 10, "same"), first);
  assert.equal(await coins(), 980);
  assert.equal(await h.weight(), 5249);
});

test("storage: withdraw more than fits is refused and stays in storage; a smaller amount works", async (t) => {
  const h = await hero(t);
  await h.buy(JELLY, 90);
  const stack = (await h.bag()).find((x) => x.itemTypeId === JELLY)!;
  await h.s.save.commitDeposit({ requestId: "in", playerId: h.playerId, stackId: stack.stackId, qty: 90, maxSlots: 10, stackCap: () => 9999 });
  await h.leave(30 * J);
  const out = async (requestId: string, qty: number) => h.s.save.commitWithdraw({ requestId, playerId: h.playerId, slot: (await h.s.save.getStorage(h.playerId))[0]!.slot, qty, bagRules: rules });
  assert.deepEqual(await out("w1", 31), { reason: "bag-full" });
  assert.equal((await h.s.save.getStorage(h.playerId))[0]!.qty, 90);
  assert.equal(typeof (await out("w2", 30)), "object");
  assert.equal((await h.s.save.getStorage(h.playerId))[0]!.qty, 60);
  assert.equal(await h.weight(), 5250);
});

test("above the limit: starter gifts and quest rewards still arrive, nothing owned is lost, unequip works", async (t) => {
  setNoviceMode(true);
  t.after(() => setNoviceMode(false));
  const saves = tempSaves(t);
  let s = saves.open();
  setNoviceMode(false);
  const { playerId } = await s.save.loadOrCreatePlayer("gift", "Gift");
  await s.save.commitBuy({ requestId: "fill", playerId, npcId: "qa", itemTypeId: JELLY, qty: 9000, unitPrice: 0, bagRules: loose(JELLY) });
  setNoviceMode(true);
  await s.save.loadOrCreatePlayer("gift", "Gift"); // ยาเริ่มต้น + ดาบโล่
  const bag = async () => bagWeight(await s.save.getInventory(playerId));
  const afterGift = await bag();
  assert.ok(afterGift > 9000, String(afterGift));
  const grant = { coins: 0, items: [{ itemTypeId: HP, qty: 5 }] };
  await s.save.commitQuestStep({ playerId, questId: "qa-quest", goal: 1, expectProgress: 0, eventId: "e1", grant, bagRules: rules });
  assert.equal(await bag(), afterGift + 5 * itemWeight(HP));
  const [worn] = await s.save.getEquipped(playerId);
  const off = await s.save.commitUnequip({ requestId: "off", playerId, slot: worn!.slot, maxBagStacks: 1000 });
  assert.ok("kind" in off, JSON.stringify(off));
  const total = await bag();
  await s.save.close();
  s = saves.open();
  await s.save.loadOrCreatePlayer("gift", "Gift");
  assert.equal(await bag(), total, "เปิดไฟล์ใหม่ ของครบ");
});

test("STR added raises the limit by 50 WT at once", async (t) => {
  const h = await hero(t);
  await h.leave(0);
  assert.equal(await h.buy(JELLY, 1), "bag-full");
  const db = new DatabaseSync(h.saves.file);
  db.prepare("UPDATE players SET str_added=2 WHERE player_id=?").run(h.playerId);
  db.close();
  assert.equal(await h.buy(JELLY, 100 / J + 1), "bag-full");
  assert.equal(typeof (await h.buy(JELLY, 100 / J)), "object");
});

test("G11.118 party of four: the server lets the bag hold 5% more, and only while the bonus lasts", async (t) => {
  const h = await hero(t);
  t.after(() => setCarryBonus(() => 0));
  await h.leave(0);
  assert.equal((await h.pick(JELLY, 1)).ok, false);
  setCarryBonus((id) => (id === h.playerId ? 5 : 0));
  const more = Math.floor((bagCapacity(5) * 5) / 100);
  assert.equal(more, 262);
  assert.equal((await h.pick(JELLY, Math.floor(more / J))).ok, true);
  assert.equal((await h.pick(JELLY, Math.ceil(more / J))).ok, false);
  setCarryBonus(() => 0);
  const no = await h.pick(JELLY, 1);
  assert.deepEqual([no.ok, no.ok ? "" : no.reason], [false, "bag-full"]);
});
