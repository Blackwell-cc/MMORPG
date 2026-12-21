// (G7.105 แชมป์ 22 ธ.ค. 2026 เจ้าของสั่ง) Novice ไม่เคยมือเปล่า: ดาบเริ่มต้นกับโล่เริ่มต้น
// ตัวใหม่สวมทันที · เซฟเก่าที่มือถืออาวุธว่างได้ครั้งเดียว (ใบรับ starter-kit:novice-arms:v1) แม้เปิดใหม่หรือเข้าพร้อมกันสองครั้ง
// มือไม่ว่างหรืออาชีพถือไม่ได้ = เข้ากระเป๋า · กระเป๋าไม่พอ = รอเข้าเกมครั้งหน้า ไม่เขียนใบรับ
// ช่องอาวุธเปลี่ยนเป็นอาวุธอื่นได้แต่ถอดให้ว่างไม่ได้ (weapon-required) · โล่และชุดยังถอดได้ · ค่าพลัง 0
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { activeGearTotals, emptyGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { STARTER_ARMS_REWARD } from "../../src/persistence/sqlite-backend.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import type { EquipRequest } from "../../src/items/equipment-service.ts";
import { tempSaves } from "../persistence/temp-save.ts";

afterEach(() => setNoviceMode(false));

const SWORD = ITEM.starterSword, SHIELD = ITEM.starterShield;
type S = DurableServices;

const hands = async (s: S, id: string) =>
  (await s.save.getEquipped(id)).filter((x) => x.slot === "right-hand" || x.slot === "left-hand").map((x) => [x.slot, x.itemTypeId]).sort();
const owned = async (s: S, id: string, type: string) =>
  [...(await s.save.getEquipped(id)), ...(await s.save.getInventory(id))].filter((x) => x.itemTypeId === type).length;
const inBag = async (s: S, id: string, type: string) => (await s.save.getInventory(id)).filter((x) => x.itemTypeId === type).length;
function sql<T>(file: string, fn: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(file);
  try { return fn(db); } finally { db.close(); }
}
const receipts = (file: string, id: string) =>
  sql(file, (db) => Number((db.prepare("SELECT COUNT(*) AS n FROM applied_rewards WHERE player_id=? AND reward_id=?").get(id, STARTER_ARMS_REWARD) as { n: number }).n));
async function give(s: S, playerId: string, itemTypeId: string, requestId: string) {
  await s.save.commitBuy({ requestId, playerId, npcId: "qa", itemTypeId, qty: 1, unitPrice: 0, bagRules: { maxBagStacks: 200, maxStackQty: 1, stackable: false } });
  return (await s.save.getInventory(playerId)).find((x) => x.itemTypeId === itemTypeId)!.stackId;
}
async function wear(s: S, playerId: string, itemTypeId: string, slot: "right-hand" | "left-hand" | "head") {
  const stackId = await give(s, playerId, itemTypeId, "give-" + itemTypeId);
  await s.save.commitEquip({ requestId: "wear-" + itemTypeId, playerId, stackId, judge: () => slot, maxBagStacks: 200 });
}

test("G7.105 ตัวใหม่ (Novice): สวมดาบเริ่มต้นและโล่เริ่มต้นทันที กระเป๋าว่าง ใบรับ 1 ค่าจากอุปกรณ์เป็น 0", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("new-novice", "Newbie");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", SWORD]]);
  assert.deepEqual(await s.save.getInventory(playerId), []);
  assert.equal(receipts(saves.file, playerId), 1);
  assert.deepEqual(activeGearTotals(await s.save.getEquipped(playerId), "novice"), emptyGearTotals());
});

test("G7.105 หน้า C และค่าพลังเซิร์ฟเวอร์ไม่เปลี่ยน: ที่นั่ง Novice สวมดาบกับโล่เริ่มต้น = มือเปล่า", async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open();
  const { playerId } = await s.save.loadOrCreatePlayer("stats", "Stats");
  const worn = await s.save.getEquipped(playerId);
  const ledger = createMemoryGrowthLedger();
  for (const level of [1, 10]) {
    const bare = new GrowthSeat(await ledger.loadGrowth("bare"), level);
    const armed = new GrowthSeat(await ledger.loadGrowth("armed"), level);
    assert.ok(armed.noviceProfile);
    armed.setGear(activeGearTotals(worn, "novice"), true);
    assert.deepEqual(seatCombatStats(armed, level), seatCombatStats(bare, level), `Lv.${level} server stats`);
    assert.deepEqual(armed.snapshot(level), bare.snapshot(level), `Lv.${level} S2C.growth for the C window`);
  }
});

test("G7.105 เซฟเก่ามือว่าง: ได้ครั้งเดียว แม้เข้าพร้อมกันสองครั้งและเปิดใหม่ · มือว่างทีหลังไม่ได้ซ้ำ", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("old", "Old");
  assert.deepEqual(await s.save.getEquipped(playerId), [], "Novice game off: no grant");
  assert.equal(receipts(saves.file, playerId), 0);
  await s.save.close();

  setNoviceMode(true);
  s = saves.open();
  await Promise.all([s.save.loadOrCreatePlayer("old", "Old"), s.save.loadOrCreatePlayer("old", "Old")]);
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", SWORD]]);
  await s.save.close();
  s = saves.open();
  await s.save.loadOrCreatePlayer("old", "Old");
  assert.equal(await owned(s, playerId, SWORD), 1);
  assert.equal(await owned(s, playerId, SHIELD), 1);
  assert.equal(receipts(saves.file, playerId), 1);

  // The hand emptied later (here by the ledger directly): the receipt keeps it to one grant.
  await s.save.commitUnequip({ playerId, requestId: "ledger-off", slot: "right-hand", maxBagStacks: 200 });
  await s.save.loadOrCreatePlayer("old", "Old");
  assert.equal(await owned(s, playerId, SWORD), 1);
  assert.equal(await inBag(s, playerId, SWORD), 1);
});

test("G7.105 มือถืออาวุธมีของอยู่แล้ว = ไม่แจก ไม่เขียนใบรับ", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("armed", "Armed");
  await wear(s, playerId, ITEM.travelerSword, "right-hand");
  await s.save.close();
  setNoviceMode(true);
  s = saves.open();
  await s.save.loadOrCreatePlayer("armed", "Armed");
  assert.deepEqual(await hands(s, playerId), [["right-hand", ITEM.travelerSword]]);
  assert.equal(await owned(s, playerId, SWORD) + await owned(s, playerId, SHIELD), 0);
  assert.equal(receipts(saves.file, playerId), 0);
});

test("G7.105 มือรองมีโล่อยู่ = ดาบสวม โล่เริ่มต้นเข้ากระเป๋า · Mage ถือดาบโล่ไม่ได้ = เข้ากระเป๋าทั้งคู่", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId: shielded } = await s.save.loadOrCreatePlayer("shielded", "Shielded");
  await wear(s, shielded, ITEM.travelerShield, "left-hand");
  const { playerId: mage } = await s.save.loadOrCreatePlayer("mage", "Mage");
  await s.save.close();
  sql(saves.file, (db) => db.prepare("UPDATE players SET job_id='mage' WHERE player_id=?").run(mage));

  setNoviceMode(true);
  s = saves.open();
  await s.save.loadOrCreatePlayer("shielded", "Shielded");
  assert.deepEqual(await hands(s, shielded), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);
  assert.equal(await inBag(s, shielded, SHIELD), 1);
  await s.save.loadOrCreatePlayer("mage", "Mage");
  assert.deepEqual(await hands(s, mage), []);
  assert.equal(await inBag(s, mage, SWORD), 1);
  assert.equal(await inBag(s, mage, SHIELD), 1);
});

test("G7.105 กระเป๋าเต็ม: ชิ้นที่ต้องเข้ากระเป๋าไม่มีที่ = รอครั้งหน้าทั้งชุด · มือว่างทั้งสองไม่ต้องใช้ที่ = แจกได้", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId: full } = await s.save.loadOrCreatePlayer("full", "Full");
  await wear(s, full, ITEM.travelerShield, "left-hand");
  const { playerId: roomy } = await s.save.loadOrCreatePlayer("roomy", "Roomy");
  await s.save.close();
  sql(saves.file, (db) => {
    const q = db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)");
    for (let i = 0; i < BAG_MAX_STACKS; i++) { q.run("full-" + i, full, ITEM.slimeJelly, 1, 0); q.run("roomy-" + i, roomy, ITEM.slimeJelly, 1, 0); }
  });

  setNoviceMode(true);
  s = saves.open();
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual(await hands(s, full), [["left-hand", ITEM.travelerShield]], "no partial grant");
  assert.equal(receipts(saves.file, full), 0);
  await s.save.loadOrCreatePlayer("roomy", "Roomy");
  assert.deepEqual(await hands(s, roomy), [["left-hand", SHIELD], ["right-hand", SWORD]]);
  await s.save.close();

  sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id='full-0'").run());
  s = saves.open();
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual(await hands(s, full), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);
  assert.equal(await inBag(s, full, SHIELD), 1);
  assert.equal(receipts(saves.file, full), 1);
});

test("G7.105 ช่องอาวุธเปลี่ยนได้แต่ถอดให้ว่างไม่ได้ · ส่งซ้ำได้ผลเดิม · โล่และหมวกถอดได้ · ปิดโหมด Novice = กติกาเดิม", async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open();
  const { playerId } = await s.save.loadOrCreatePlayer("rule", "Rule");
  const ask = (kind: EquipRequest["kind"], requestId: string, extra: Partial<EquipRequest>) =>
    s.equipment.answer({ playerId, requestId, kind, level: 1, role: "novice", dead: false, ...extra });

  const off = await ask("unequip", "weapon-off", { slot: "right-hand" });
  assert.deepEqual(off, { requestId: "weapon-off", ok: false, reason: "weapon-required", slot: "right-hand" });
  assert.deepEqual(await ask("unequip", "weapon-off", { slot: "right-hand" }), off, "sent twice");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", SWORD]]);

  assert.ok((await ask("unequip", "shield-off", { slot: "left-hand" })).ok, "shield still comes off");
  const cap = await give(s, playerId, ITEM.leatherCap, "cap");
  assert.ok((await ask("equip", "cap-on", { stackId: cap })).ok);
  assert.ok((await ask("unequip", "cap-off", { slot: "head" })).ok, "armour still comes off");

  const other = await give(s, playerId, ITEM.travelerSword, "other-sword");
  const swap = await ask("equip", "swap", { stackId: other });
  assert.deepEqual(swap, { requestId: "swap", ok: true, slot: "right-hand" });
  assert.deepEqual(await hands(s, playerId), [["right-hand", ITEM.travelerSword]]);
  assert.equal(await inBag(s, playerId, SWORD), 1);
  assert.equal((await ask("unequip", "weapon-off-2", { slot: "right-hand" })).reason, "weapon-required");
  const back = (await s.save.getInventory(playerId)).find((x) => x.itemTypeId === SWORD)!.stackId;
  assert.ok((await ask("equip", "swap-back", { stackId: back })).ok);
  assert.deepEqual(await hands(s, playerId), [["right-hand", SWORD]]);

  setNoviceMode(false);
  assert.ok((await ask("unequip", "old-rule", { slot: "right-hand" })).ok, "outside the Novice game the old rule stands");
});
