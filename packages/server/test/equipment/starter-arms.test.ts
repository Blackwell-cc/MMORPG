// (G7.105 แชมป์ 22 ธ.ค. 2026 เจ้าของสั่ง) Novice ไม่เคยมือเปล่า: ดาบเริ่มต้นกับโล่เริ่มต้น
// ตัวใหม่สวมทันที · เซฟเก่าที่มือถืออาวุธว่างได้ครั้งเดียว (ใบรับ starter-kit:novice-arms:v1) แม้เปิดใหม่หรือเข้าพร้อมกันสองครั้ง
// มือไม่ว่างหรืออาชีพถือไม่ได้ = เข้ากระเป๋า · กระเป๋าไม่พอ = รอเข้าเกมครั้งหน้า ไม่เขียนใบรับ
// ช่องอาวุธเปลี่ยนเป็นอาวุธอื่นได้แต่ถอดให้ว่างไม่ได้ (weapon-required) · โล่ต้องสลับ ชุดยังถอดได้ · ค่าพลัง 0
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { CLASS_ARMS, CLASS_KITS, ITEM } from "@upclass/shared/data/items.ts";
import { allowsEquipment, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { activeGearTotals, emptyGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { CLASS_ARM_REWARD, STARTER_ARMS_REWARD } from "../../src/persistence/sqlite-backend.ts";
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

test("G7.105 ตัวใหม่ (Novice): สวมดาบเริ่มต้นและโล่เริ่มต้นทันที กระเป๋ามีแค่ยาเริ่มเกมและใบวาป ใบรับ 1 ค่าจากอุปกรณ์เป็น 0", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  const s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("new-novice", "Newbie");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", SWORD]]);
  assert.deepEqual((await s.save.getInventory(playerId)).map((x) => x.itemTypeId).sort(), [ITEM.hpPotionS, ITEM.mpPotionS, ITEM.townScroll].sort(), "G7.116 G7.175");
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
  assert.equal(await inBag(s, playerId, SWORD), 0);
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", SWORD]]);
});

test("G7.105 มือหลักมีของอยู่แล้ว เติมเฉพาะมือรอง", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("armed", "Armed");
  await wear(s, playerId, ITEM.travelerSword, "right-hand");
  await s.save.close();
  setNoviceMode(true);
  s = saves.open();
  await s.save.loadOrCreatePlayer("armed", "Armed");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", ITEM.travelerSword]]);
  assert.equal(await owned(s, playerId, SWORD) + await owned(s, playerId, SHIELD), 1);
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
  assert.deepEqual(await hands(s, mage), HANDS("mage"), "repair both hands");
  assert.equal(await inBag(s, mage, SWORD), 1);
  assert.equal(await inBag(s, mage, SHIELD), 1);
});

test("G7.105 กระเป๋าเต็ม: เติมมือว่างโดยไม่เปลี่ยนโล่เดิม · มือว่างทั้งสองไม่ต้องใช้ที่ = แจกได้", async (t) => {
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
  assert.deepEqual(await hands(s, full), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]], "repair does not occupy a bag slot");
  assert.equal(receipts(saves.file, full), 0);
  await s.save.loadOrCreatePlayer("roomy", "Roomy");
  assert.deepEqual(await hands(s, roomy), [["left-hand", SHIELD], ["right-hand", SWORD]]);
  await s.save.close();

  sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id='full-0'").run());
  s = saves.open();
  await s.save.loadOrCreatePlayer("full", "Full");
  assert.deepEqual(await hands(s, full), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);
  assert.equal(await inBag(s, full, SHIELD), 0);
  assert.equal(receipts(saves.file, full), 0);
});

test("G7.105 ช่องอาวุธเปลี่ยนได้แต่ถอดให้ว่างไม่ได้ · ส่งซ้ำได้ผลเดิม · โล่สลับได้ หมวกถอดได้", async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open();
  const { playerId } = await s.save.loadOrCreatePlayer("rule", "Rule");
  const ask = (kind: EquipRequest["kind"], requestId: string, extra: Partial<EquipRequest>) =>
    s.equipment.answer({ playerId, requestId, kind, level: 1, role: "novice", dead: false, ...extra });

  const off = await ask("unequip", "weapon-off", { slot: "right-hand" });
  assert.deepEqual(off, { requestId: "weapon-off", ok: false, reason: "weapon-required", slot: "right-hand" });
  assert.deepEqual(await ask("unequip", "weapon-off", { slot: "right-hand" }), off, "sent twice");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", SWORD]]);

  assert.equal((await ask("unequip", "shield-off", { slot: "left-hand" })).reason, "weapon-required");
  const shield = await give(s, playerId, ITEM.travelerShield, "new-shield");
  const swapShield = await ask("equip", "shield-swap", { stackId: shield });
  assert.equal(swapShield.ok, true);
  assert.deepEqual(await ask("equip", "shield-swap", { stackId: shield }), swapShield);
  assert.equal(await inBag(s, playerId, SHIELD), 1);
  assert.equal((await ask("equip", "bad-swap", { stackId: "missing" })).ok, false);
  assert.deepEqual(await hands(s, playerId), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);
  const cap = await give(s, playerId, ITEM.leatherCap, "cap");
  assert.ok((await ask("equip", "cap-on", { stackId: cap })).ok);
  assert.ok((await ask("unequip", "cap-off", { slot: "head" })).ok, "armour still comes off");

  const other = await give(s, playerId, ITEM.travelerSword, "other-sword");
  const swap = await ask("equip", "swap", { stackId: other });
  assert.deepEqual(swap, { requestId: "swap", ok: true, slot: "right-hand" });
  assert.deepEqual(await hands(s, playerId), [["left-hand", ITEM.travelerShield], ["right-hand", ITEM.travelerSword]]);
  assert.equal(await inBag(s, playerId, SWORD), 1);
  assert.equal((await ask("unequip", "weapon-off-2", { slot: "right-hand" })).reason, "weapon-required");
  const back = (await s.save.getInventory(playerId)).find((x) => x.itemTypeId === SWORD)!.stackId;
  assert.ok((await ask("equip", "swap-back", { stackId: back })).ok);
  assert.deepEqual(await hands(s, playerId), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);

  setNoviceMode(false);
  assert.ok((await ask("unequip", "old-rule", { slot: "right-hand" })).ok, "outside the Novice game the old rule stands");
});

// ---------- (G7.107 แชมป์ 22 ธ.ค. 2026) เปลี่ยนอาชีพ: Archer และ Mage ถือดาบโล่เริ่มต้นไม่ได้ ----------
// ย้ายสองชิ้นจากมือเข้ากระเป๋าในรายการเดียวกับการเปลี่ยนอาชีพ · กระเป๋าไม่พอ = ไม่เปลี่ยน (bag-full) ไม่มีอะไรขยับ
// (G7.120) ทั้งสามอาชีพสวมชุดของอาชีพแทน (อาวุธและมือรองตรวจที่นี่ ครบทุกช่องตรวจใน class-kit-from-zero.test.ts) · ส่งซ้ำและเปิดใหม่ไม่ย้ายซ้ำ
async function novice10(s: S, key: string) {
  const { playerId } = await s.save.loadOrCreatePlayer(key, key);
  await s.save.applyKillReward({ rewardId: "to10-" + key, playerId, expGained: 2460, newLevel: 10, newExp: 0 });
  return playerId;
}
/** (G7.120) what each class holds right after the change, in the order hands() returns */
const HANDS = (jobId: string) => CLASS_KITS[jobId]!.filter(([slot]) => slot.endsWith("-hand")).map((row) => [...row]).sort();
const change = (s: S, playerId: string, jobId: "warrior" | "mage" | "archer") => s.save.changeFirstClass!({ playerId, jobId, level: 10 });

test("G7.107 Novice เปลี่ยนอาชีพ: ดาบและโล่เริ่มต้นเข้ากระเป๋า (stack เดิม) ถืออาวุธและมือรองของอาชีพ (G7.120) · ส่งซ้ำและเปิดใหม่ไม่ย้ายซ้ำ", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  let s = saves.open();
  for (const jobId of ["warrior", "archer", "mage"] as const) {
    const playerId = await novice10(s, "to-" + jobId);
    const worn = await s.save.getEquipped(playerId);
    const stacks = worn.filter((x) => x.slot.endsWith("-hand")).map((x) => x.stackId).sort();
    const [first, again] = await Promise.all([change(s, playerId, jobId), change(s, playerId, jobId)]);
    assert.deepEqual([first.ok, again.ok], [true, true]);
    assert.deepEqual([first.repeated, again.repeated].sort(), [false, true]);
    assert.deepEqual(await hands(s, playerId), HANDS(jobId), jobId);
    const bag = (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId === SWORD || x.itemTypeId === SHIELD);
    assert.deepEqual(bag.map((x) => x.stackId).sort(), stacks, "the same two stacks, moved once");
    assert.equal((await change(s, playerId, jobId)).repeated, true);
    assert.equal(await inBag(s, playerId, SWORD) + await inBag(s, playerId, SHIELD), 2);
  }
  await s.save.close();
  s = saves.open();
  for (const jobId of ["warrior", "archer", "mage"] as const) {
    const { playerId } = await s.save.loadOrCreatePlayer("to-" + jobId, "to-" + jobId);
    assert.deepEqual(await hands(s, playerId), HANDS(jobId), "relog: same hands, no regrant");
    for (const [, type] of CLASS_KITS[jobId]!) assert.equal(await owned(s, playerId, type), 1, type);
    assert.equal(await owned(s, playerId, SWORD), 1);
    assert.equal(await owned(s, playerId, SHIELD), 1);
    assert.equal(receipts(saves.file, playerId), 1);
  }
});

test("G7.107 Novice เป็น Warrior: ถือดาบฝึกหัดและโล่นักเดินทาง (G7.120) · ยังถอดดาบให้มือว่างไม่ได้", async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open();
  const playerId = await novice10(s, "to-warrior");
  assert.equal((await change(s, playerId, "warrior")).ok, true);
  assert.deepEqual(await hands(s, playerId), [["left-hand", ITEM.travelerShield], ["right-hand", "weapon.training-sword"]]);
  const off = await s.equipment.answer({ playerId, requestId: "w-off", kind: "unequip", slot: "right-hand", level: 10, role: "warrior", dead: false });
  assert.equal(off.reason, "weapon-required");
});

test("G7.107 กระเป๋าไม่พอ: ไม่เปลี่ยนอาชีพ bag-full ของยังอยู่ในมือ · บอกช่องที่ต้องใช้ · ว่างพอแล้วเปลี่ยนได้ · โล่ที่ผู้เล่นหามาเองก็เข้ากระเป๋า ไม่หาย (G7.120)", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("full-class", "Full");
  await wear(s, playerId, ITEM.travelerShield, "left-hand");
  await s.save.close();
  setNoviceMode(true);
  s = saves.open();
  await novice10(s, "full-class");
  assert.deepEqual(await hands(s, playerId), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);
  const room = BAG_MAX_STACKS - (await s.save.getInventory(playerId)).length;
  await s.save.close();
  sql(saves.file, (db) => {
    const q = db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)");
    for (let i = 0; i < room; i++) q.run("fill-" + i, playerId, ITEM.slimeJelly, 1, 0);
  });
  s = saves.open();
  const old = new Map((await s.save.getEquipped(playerId)).map((x) => [x.itemTypeId, x.stackId]));
  // The sword and the shield both leave the hands and the class hat goes to the bag (G7.120), so three slots are needed:
  // 0, 1 and 2 free are all refused whole.
  for (const free of [0, 1, 2]) {
    const refused = await change(s, playerId, "archer");
    assert.deepEqual([refused.ok, refused.reason, refused.bagNeed, refused.bagFree, refused.growth.jobId], [false, "bag-full", 3, free, "hunter-trainee"]);
    assert.deepEqual(await hands(s, playerId), [["left-hand", ITEM.travelerShield], ["right-hand", SWORD]]);
    assert.equal((await s.save.getInventory(playerId)).length, BAG_MAX_STACKS - free);
    await s.save.close();
    sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id=?").run("fill-" + free));
    s = saves.open();
  }
  const done = await change(s, playerId, "archer");
  assert.equal(done.ok, true);
  assert.deepEqual(await hands(s, playerId), HANDS("archer"));
  const bag = await s.save.getInventory(playerId);
  assert.equal(bag.length, BAG_MAX_STACKS);
  for (const type of [SWORD, ITEM.travelerShield]) assert.equal(bag.find((x) => x.itemTypeId === type)?.stackId, old.get(type), `${type}: the same piece, now in the bag`);
});

test("G7.107 กติกามือหลัก: Archer ที่เปลี่ยนอาชีพก่อน G7.120 สลับดาบเป็นธนูได้ · Novice ยังถอดไม่ได้", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("bare-archer", "Bare");
  await wear(s, playerId, ITEM.travelerSword, "right-hand");
  await s.save.close();
  setNoviceMode(true);
  s = saves.open();
  await novice10(s, "bare-archer");
  const ask = (role: EquipRequest["role"], requestId: string) =>
    s.equipment.answer({ playerId, requestId, kind: "unequip", slot: "right-hand", level: 10, role, dead: false });
  assert.equal((await ask("novice", "novice-off")).reason, "weapon-required");
  // An Archer from before G7.120: the class was set while the hand still held the sword.
  await s.save.close();
  sql(saves.file, (db) => db.prepare("UPDATE players SET job_id='archer' WHERE player_id=?").run(playerId));
  s = saves.open();
  await s.save.loadOrCreatePlayer("bare-archer", "Bare");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", ITEM.travelerSword]], "the login grant leaves a held weapon alone");
  assert.equal((await ask("archer", "archer-off")).reason, "weapon-required");
  for (const [slot, id] of CLASS_KITS.archer!) {
    if (!slot.endsWith("-hand")) continue;
    const stack = (await s.save.getInventory(playerId)).find(i => i.itemTypeId === id)!;
    assert.ok((await s.equipment.answer({playerId, requestId:"swap-"+slot,kind:"equip",stackId:stack.stackId,level:10,role:"archer",dead:false})).ok);
  }
  assert.deepEqual(await hands(s, playerId), HANDS("archer"));
});

const armReceipts = (file: string, id: string) =>
  sql(file, (db) => Number((db.prepare("SELECT COUNT(*) AS n FROM applied_rewards WHERE player_id=? AND reward_id=?").get(id, CLASS_ARM_REWARD) as { n: number }).n));

test("G7.106 ตารางอาวุธตอนเปลี่ยนอาชีพ: อาชีพนั้นถือได้ที่ Lv.10 และ Warrior ไม่มีแถว", () => {
  assert.deepEqual(Object.keys(CLASS_ARMS).sort(), ["archer", "cleric", "mage"]);
  for (const [job, id] of Object.entries(CLASS_ARMS)) {
    const def = equipmentOf(id)!;
    assert.equal(def.slot, "right-hand", id);
    assert.ok(def.minLevel <= 10, id);
    assert.ok(allowsEquipment(def, job as "archer" | "cleric" | "mage"), id);
  }
});

test("G7.106 เปลี่ยนอาชีพได้อาวุธ 1 ชิ้นเท่านั้น: ส่งซ้ำพร้อมกันและเข้าเกมใหม่ไม่ได้เพิ่ม ซ่อมมือว่างในเซฟเก่าได้ครั้งเดียว", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  let s = saves.open();
  const playerId = await novice10(s, "one-bow");
  await Promise.all([change(s, playerId, "archer"), change(s, playerId, "archer"), change(s, playerId, "archer")]);
  assert.equal(await owned(s, playerId, ITEM.acornBow), 1);
  assert.equal(armReceipts(saves.file, playerId), 1);
  await s.save.close();
  sql(saves.file, (db) => db.prepare("DELETE FROM equipped_items WHERE player_id=? AND slot='right-hand'").run(playerId));
  s = saves.open();
  await s.save.loadOrCreatePlayer("one-bow", "one-bow");
  assert.equal(await owned(s, playerId, ITEM.acornBow), 1, "one legacy repair");
});

test("G7.106 ตัวละครเดิมที่เปลี่ยนอาชีพไปก่อนหน้านี้: มือว่างได้ตอนเข้าเกม · มีอาวุธของอาชีพอยู่แล้วไม่ได้ · Warrior ไม่ได้", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const ids: Record<string, string> = {};
  for (const key of ["empty-archer", "armed-archer", "old-warrior"]) ids[key] = (await s.save.loadOrCreatePlayer(key, key)).playerId;
  await wear(s, ids["armed-archer"]!, ITEM.acornBow, "right-hand");
  await s.save.close();
  sql(saves.file, (db) => {
    const q = db.prepare("UPDATE players SET job_id=? WHERE player_id=?");
    q.run("archer", ids["empty-archer"]!);
    q.run("archer", ids["armed-archer"]!);
    q.run("warrior", ids["old-warrior"]!);
  });
  setNoviceMode(true);
  s = saves.open();
  for (const key of Object.keys(ids)) await s.save.loadOrCreatePlayer(key, key);
  assert.deepEqual(await hands(s, ids["empty-archer"]!), HANDS("archer"));
  assert.equal(await owned(s, ids["armed-archer"]!, ITEM.acornBow), 1);
  // (G7.122) ชุดอาชีพย้อนหลังออกใบรับอาวุธไปด้วย ธนูที่ถืออยู่ไม่ซ้ำ และรอบหน้ามือว่างก็ไม่ได้เพิ่ม
  assert.equal(armReceipts(saves.file, ids["armed-archer"]!), 1);
  assert.equal(armReceipts(saves.file, ids["old-warrior"]!), 1);
});

test("G7.106 ตัวละครเดิมที่มือถือของอาชีพอื่นอยู่: อาวุธเข้ากระเป๋า · กระเป๋าเต็ม = รอเข้าเกมครั้งหน้า", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("sworded", "Sworded");
  await wear(s, playerId, ITEM.travelerSword, "right-hand");
  await s.save.close();
  setNoviceMode(true);
  s = saves.open();
  await novice10(s, "sworded");
  const room = BAG_MAX_STACKS - (await s.save.getInventory(playerId)).length;
  await s.save.close();
  sql(saves.file, (db) => {
    const q = db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)");
    for (let i = 0; i < room; i++) q.run("fill-" + i, playerId, ITEM.slimeJelly, 1, 0);
  });
  sql(saves.file, (db) => db.prepare("UPDATE players SET job_id='mage' WHERE player_id=?").run(playerId)); // changed class before G7.120
  s = saves.open();
  await s.save.loadOrCreatePlayer("sworded", "Sworded");
  assert.equal(await owned(s, playerId, ITEM.leafStaff), 0);
  assert.equal(armReceipts(saves.file, playerId), 0);
  await s.save.close();
  sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id='fill-0'").run());
  s = saves.open();
  await s.save.loadOrCreatePlayer("sworded", "Sworded");
  assert.deepEqual(await hands(s, playerId), [["left-hand", SHIELD], ["right-hand", ITEM.travelerSword]], "the worn item is left alone");
  assert.equal(await inBag(s, playerId, ITEM.leafStaff), 1);
  assert.equal((await s.save.getInventory(playerId)).length, BAG_MAX_STACKS);
});
