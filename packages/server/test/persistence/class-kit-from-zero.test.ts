// (G5.92 + G7.120 แชมป์ ทีม H 26 ธ.ค. 2026 เจ้าของสั่ง) เปลี่ยนอาชีพแล้ว: สกิลอาชีพเริ่ม 0 ได้ 5 แต้ม และได้ชุดอาชีพสวมทันที
// - ชุด (CLASS_KITS) สวมทั้ง 4 ช่อง หมวก (CLASS_KIT_HATS) ลงกระเป๋า ของเดิมเข้ากระเป๋าพร้อมตัวตนเดิม (ล็อก) · ส่งซ้ำ/เปิดเซฟใหม่ไม่ได้ของซ้ำ
// - กระเป๋าไม่พอ = bag-full บอกช่องที่ต้องว่างและที่ว่าง ไม่เปลี่ยนอะไรเลย
// - ตัวที่เปลี่ยนอาชีพก่อนรุ่นนี้: ระดับฟรีเดิมย้ายเข้า skill_ranks ครั้งเดียวตอนเข้าเกม ระดับและแต้มคงเหลือเท่าเดิม
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { CLASS_ARMS, CLASS_KIT_HATS, CLASS_KITS, ITEM } from "@upclass/shared/data/items.ts";
import { allowsEquipment, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { FREE_RANKS_BEFORE_G592, GROWTH } from "@upclass/shared/data/growth.ts";
import { itemOrigins } from "@upclass/shared/data/item-origins.ts";
import { skillPointsEarned } from "@upclass/shared/rules/growth.ts";
import type { FirstClass } from "@upclass/shared/data/novice.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { CLASS_ARM_REWARD, CLASS_KIT_REWARD, CLASS_SKILLS_REWARD } from "../../src/persistence/sqlite-backend.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { tempSaves } from "./temp-save.ts";

afterEach(() => setNoviceMode(false));
type S = DurableServices;

function sql<T>(file: string, fn: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(file);
  try { return fn(db); } finally { db.close(); }
}
const receipt = (file: string, id: string, reward: string) =>
  sql(file, (db) => Number((db.prepare("SELECT COUNT(*) AS n FROM applied_rewards WHERE player_id=? AND reward_id=?").get(id, reward) as { n: number }).n));
const worn = async (s: S, id: string) => Object.fromEntries((await s.save.getEquipped(id)).map((x) => [x.slot, x.itemTypeId]));
const bagIds = async (s: S, id: string) => (await s.save.getInventory(id)).map((x) => x.itemTypeId).sort();
async function give(s: S, playerId: string, itemTypeId: string, requestId: string) {
  await s.save.commitBuy({ requestId, playerId, npcId: "qa", itemTypeId, qty: 1, unitPrice: 0, bagRules: { maxBagStacks: BAG_MAX_STACKS, maxStackQty: 1, stackable: false, maxWeight: Infinity } });
  return (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId === itemTypeId).at(-1)!.stackId;
}
async function novice10(s: S, key: string) {
  const { playerId } = await s.save.loadOrCreatePlayer(key, "Ten");
  await s.save.applyKillReward({ rewardId: "to10-" + key, playerId, expGained: 4240, newLevel: 10, newExp: 0, newJobLevel: 5, newJobExp: 0, rewardJobId: "hunter-trainee" });
  return playerId;
}

test("G7.120 ชุดอาชีพ: ทุกชิ้นมีจริง ช่องตรง อาชีพนั้นสวมได้ที่ Lv 10 และบอกที่มาว่าได้จากการเปลี่ยนอาชีพ", () => {
  for (const [job, kit] of Object.entries(CLASS_KITS)) {
    assert.deepEqual(kit.map(([slot]) => slot).sort(), ["body", "left-hand", "legs", "right-hand"], job);
    for (const [slot, id] of [...kit, ["head", CLASS_KIT_HATS[job]!] as const]) {
      const def = equipmentOf(id);
      assert.ok(def, `${job} ${id} ไม่ใช่อุปกรณ์`);
      assert.equal(def.slot, slot, `${job} ${id}`);
      assert.ok(def.minLevel <= 10, `${job} ${id} Lv ${def.minLevel}`);
      assert.ok(allowsEquipment(def, job as FirstClass), `${job} สวม ${id} ไม่ได้`);
      assert.ok(itemOrigins(id).some((o) => o.kind === "class-change"), `${id} ไม่บอกว่าได้จากการเปลี่ยนอาชีพ`);
    }
  }
});

for (const job of ["warrior", "archer", "mage", "assassin", "cleric", "soul-binder"] as const) {
  test(`G7.120 + G5.92 ${job}: สวมชุดทันที ของเดิมเข้ากระเป๋า สกิลเริ่ม 0 ส่งซ้ำและเปิดเซฟใหม่ไม่ได้ของซ้ำ`, async (t) => {
    setNoviceMode(true);
    const saves = tempSaves(t);
    let s = saves.open();
    const playerId = await novice10(s, "kit-" + job);
    // หมวกที่ผู้เล่นสวมและล็อกไว้ไม่ถูกถอด · หมวกของอาชีพลงกระเป๋า
    const cap = await give(s, playerId, ITEM.leatherCap, "cap");
    await s.save.commitEquip({ requestId: "wear-cap", playerId, stackId: cap, judge: () => "head", maxBagStacks: 999 });
    sql(saves.file, (db) => db.prepare("UPDATE equipped_items SET locked=1 WHERE player_id=? AND slot='head'").run(playerId));
    const before = await worn(s, playerId);
    const bagBefore = await bagIds(s, playerId);

    const out = await s.save.changeFirstClass!({ playerId, jobId: job, level: 10 });
    assert.equal(out.ok, true);
    assert.deepEqual(out.growth.record.skillsLearned, {}, "สกิลเริ่ม 0 ไม่มีแถว");
    const kit: Record<string, string> = { ...Object.fromEntries(CLASS_KITS[job]!), head: ITEM.leatherCap };
    const replaced = Object.entries(before).filter(([slot]) => slot !== "head").map(([, item]) => item);
    assert.deepEqual(await worn(s, playerId), kit, "สวมอาวุธ มือรอง เสื้อ กางเกง · หมวกที่ผู้เล่นสวมอยู่ยังอยู่บนหัว");
    assert.deepEqual(await bagIds(s, playerId), [...bagBefore, ...replaced, CLASS_KIT_HATS[job]!].sort(), "ของเดิมที่ถูกแทนและหมวกของอาชีพเข้ากระเป๋า");
    const capRow = (await s.save.getEquipped(playerId)).find((x) => x.stackId === cap);
    assert.ok(capRow, "หมวกเดิมยังเป็นกองเดิม");
    assert.equal(capRow.locked, true, "ล็อกยังอยู่");
    for (const r of [CLASS_KIT_REWARD, CLASS_ARM_REWARD, CLASS_SKILLS_REWARD]) assert.equal(receipt(saves.file, playerId, r), 1, r);

    const again = await s.save.changeFirstClass!({ playerId, jobId: job, level: 10 });
    assert.equal(again.ok, true);
    assert.equal(again.repeated, true);
    const bagAfter = await bagIds(s, playerId);
    await s.save.close();
    s = saves.open();
    await s.save.loadOrCreatePlayer("kit-" + job, "Ten");
    assert.deepEqual(await worn(s, playerId), kit, "เข้าเกมใหม่ไม่เปลี่ยนชุด");
    assert.deepEqual(await bagIds(s, playerId), bagAfter, "ไม่มีของซ้ำ (ไม่มีธนูหรือคทาเดี่ยวเพิ่ม)");
    assert.deepEqual((await s.save.loadGrowth(playerId)).record.skillsLearned, {}, "ตัวที่เปลี่ยนจากรุ่นนี้ไม่ถูกแปลงระดับฟรีเดิม");

    // แต้ม 5 ตั้งแต่ Job 1 · ทุกท่า 0 · ผัง Novice ไม่ได้แต้มนี้
    const seat = new GrowthSeat(await s.save.loadGrowth(playerId), 10);
    if (job === "archer") seat.configureTrial(true, true);
    if (job === "mage") seat.configureTrial(true, false);
    if (job === "cleric") seat.configureTrial(true,false,false,true);
    if (job === "assassin") seat.configureTrial(false, false, true);
    const g = seat.snapshot(10);
    assert.equal(g.skillPoints, GROWTH.skillPoints.classStart);
    assert.ok(Object.values(g.skillRanks).every((r) => r === 0), JSON.stringify(g.skillRanks));
  });
}

test("G7.120 กระเป๋าไม่พอ: bag-full บอกช่องที่ต้องว่างและที่ว่าง ไม่เปลี่ยนอาชีพ ไม่ถอดของ ไม่มีใบรับ", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  const s = saves.open();
  const playerId = await novice10(s, "kit-full");
  // ของเดิมที่ถูกแทน 1 ช่องต่อชิ้น + หมวกของอาชีพ 1 ช่อง
  const need = (await s.save.getEquipped(playerId)).filter((x) => CLASS_KITS.archer!.some(([slot]) => slot === x.slot)).length + 1;
  assert.ok(need >= 3, `ตัวใหม่สวมดาบและโล่เริ่มต้น (${need})`);
  for (let i = (await s.save.getInventory(playerId)).length; i < BAG_MAX_STACKS - need + 1; i++) await give(s, playerId, ITEM.leatherCap, "fill-" + i);
  const free = BAG_MAX_STACKS - (await s.save.getInventory(playerId)).length;
  assert.equal(free, need - 1);
  const before = await worn(s, playerId);
  const out = await s.save.changeFirstClass!({ playerId, jobId: "archer", level: 10 });
  assert.equal(out.ok, false);
  assert.equal(out.reason, "bag-full");
  assert.equal(out.bagNeed, need);
  assert.equal(out.bagFree, need - 1);
  assert.equal((await s.save.loadGrowth(playerId)).jobId, "hunter-trainee");
  assert.deepEqual(await worn(s, playerId), before);
  for (const r of [CLASS_KIT_REWARD, CLASS_ARM_REWARD, CLASS_SKILLS_REWARD]) assert.equal(receipt(saves.file, playerId, r), 0, r);
});

// ตัวที่เปลี่ยนอาชีพก่อนรุ่นนี้ (job อาชีพแรก ไม่มีใบรับ class-skills:from-zero:v1) · ranks เดิม = startRank เดิม + learned
const OLD: Record<Exclude<FirstClass, "assassin"|"cleric"|"soul-binder">, { jobLevel: number; learned: Record<string, number> }> = {
  // ดาบกวาด 2+1 = 3 · ผ่าหนักต้องดาบกวาด 3 (ลงไว้ 1)
  warrior: { jobLevel: 4, learned: { "warrior.skill1": 1, "warrior.cleave": 1 } },
  // ศรตีตรา 1+1 = 2 · ฝนศรต้องศรตีตรา 2
  archer: { jobLevel: 3, learned: { "archer.brand": 1, "archer.rain": 1 } },
  mage: { jobLevel: 6, learned: { "mage541.fire.1": 4, "mage541.fire.2": 1 } },
};
for (const job of ["warrior", "archer", "mage"] as const) {
  test(`G5.92 ${job} ที่เปลี่ยนอาชีพไปก่อนแล้ว: ระดับฟรีเดิมย้ายเข้า skill_ranks ครั้งเดียว ระดับและแต้มคงเหลือเท่าเดิม`, async (t) => {
    setNoviceMode(true);
    const saves = tempSaves(t);
    let s = saves.open();
    const { playerId } = await s.save.loadOrCreatePlayer("old-" + job, "Old");
    const old = OLD[job];
    sql(saves.file, (db) => {
      db.prepare("UPDATE players SET job_id=?, job_level=?, level=12 WHERE player_id=?").run(job, old.jobLevel, playerId);
      for (const [id, n] of Object.entries(old.learned)) db.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?,?,?,0)").run(playerId, id, n);
      db.prepare("DELETE FROM applied_rewards WHERE player_id=? AND reward_id=?").run(playerId, CLASS_SKILLS_REWARD);
    });
    const free = FREE_RANKS_BEFORE_G592[job]!;
    const oldRank = (id: string) => (free[id] ?? 0) + (old.learned[id] ?? 0);
    const oldLeft = Math.max(0, skillPointsEarned(old.jobLevel) - Object.values(old.learned).reduce((a, b) => a + b, 0));
    await s.save.close();
    s = saves.open();
    await s.save.loadOrCreatePlayer("old-" + job, "Old");
    await s.save.loadOrCreatePlayer("old-" + job, "Old");
    assert.equal(receipt(saves.file, playerId, CLASS_SKILLS_REWARD), 1);
    const load = await s.save.loadGrowth(playerId);
    for (const id of new Set([...Object.keys(free), ...Object.keys(old.learned)])) {
      assert.equal(load.record.skillsLearned[id], oldRank(id), `${id} ย้ายครั้งเดียว ไม่ซ้ำตอนเข้าเกมรอบสอง`);
    }
    const seat = new GrowthSeat(load, 12);
    if (job === "archer") seat.configureTrial(true, true);
    if (job === "mage") seat.configureTrial(true, false);
    const g = seat.snapshot(12);
    for (const id of Object.keys(free)) assert.equal(g.skillRanks[id], oldRank(id), `${id} ระดับเท่าเดิม`);
    // แต้มคงเหลือไม่ลด: Warrior เท่าเดิมพอดี (ระดับฟรี 5 = แต้มตั้งต้น 5) · Archer และ Mage ได้เพิ่ม
    assert.equal(g.skillPoints, oldLeft + (job==="mage"?skillPointsEarned(old.jobLevel):0) + GROWTH.skillPoints.classStart - Object.values(free).reduce((a, b) => a + b, 0));
    assert.ok(g.skillPoints >= oldLeft, `แต้ม ${g.skillPoints} ต่ำกว่าเดิม ${oldLeft}`);
    // (G5.111) เงื่อนไขทุกขั้นเป็นระดับ 5 แล้ว ผังเก่าจึงไม่ครบเงื่อนไขได้ · ตอนเข้าเกมได้แต้มคืนทั้งหมด (rooms/skill-refund.test.ts)
  });
}

/** ตัวที่เปลี่ยนอาชีพก่อน G7.120: มีอาชีพแล้ว ไม่มีใบรับชุด · armed = ได้ธนูหรือคทาเดี่ยว (G7.106) ไปแล้ว */
function oldClass(file: string, playerId: string, job: string, armed: boolean) {
  sql(file, (db) => {
    db.prepare("UPDATE players SET job_id=?, job_level=2, level=12 WHERE player_id=?").run(job, playerId);
    if (armed) db.prepare("INSERT OR IGNORE INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES (?,?,0,1)").run(playerId, CLASS_ARM_REWARD);
  });
}

for (const job of ["warrior", "archer", "mage"] as const) {
  test(`G7.122 ${job} ที่เปลี่ยนอาชีพไปก่อนแล้ว: ชุดและหมวกลงกระเป๋าครั้งเดียวตอนเข้าเกม ของที่สวมไม่ถูกแตะ`, async (t) => {
    setNoviceMode(true);
    const saves = tempSaves(t);
    let s = saves.open();
    const playerId = await novice10(s, "late-" + job);
    const wornBefore = await worn(s, playerId), bagBefore = await bagIds(s, playerId);
    oldClass(saves.file, playerId, job, job !== "warrior");
    await s.save.close();
    s = saves.open();
    await Promise.all([1, 2, 3].map(() => s.save.loadOrCreatePlayer("late-" + job, "Ten")));
    // ธนูและคทาได้ไปแล้วตาม G7.106 จึงไม่ซ้ำ · Warrior ได้ดาบด้วย
    const due = [...CLASS_KITS[job]!.map(([, id]) => id).filter((id) => id !== CLASS_ARMS[job]), CLASS_KIT_HATS[job]!];
    assert.equal(due.length, job === "warrior" ? 5 : 4);
    assert.deepEqual(await bagIds(s, playerId), [...bagBefore, ...due].sort());
    assert.deepEqual(await worn(s, playerId), wornBefore, "ของที่สวมอยู่เท่าเดิม");
    for (const r of [CLASS_KIT_REWARD, CLASS_ARM_REWARD]) assert.equal(receipt(saves.file, playerId, r), 1, r);
    // ขายหรือทิ้งแล้วเข้าใหม่ไม่ได้อีก
    sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId));
    await s.save.close();
    s = saves.open();
    await s.save.loadOrCreatePlayer("late-" + job, "Ten");
    assert.deepEqual(await bagIds(s, playerId), []);
  });
}

test("G7.122 กระเป๋าไม่พอทั้งชุด: ไม่ให้บางชิ้น ไม่มีใบรับ เข้าเกมรอบที่มีที่ว่างจึงได้ · Novice ไม่ได้", async (t) => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  const s = saves.open();
  const playerId = await novice10(s, "late-full");
  await s.save.loadOrCreatePlayer("late-full", "Ten");
  assert.equal(receipt(saves.file, playerId, CLASS_KIT_REWARD), 0, "Novice ไม่ได้ชุด");
  oldClass(saves.file, playerId, "archer", true);
  for (let i = (await s.save.getInventory(playerId)).length; i < BAG_MAX_STACKS - 3; i++) await give(s, playerId, ITEM.leatherCap, "fill-" + i);
  const full = await bagIds(s, playerId);
  await s.save.loadOrCreatePlayer("late-full", "Ten");
  assert.deepEqual(await bagIds(s, playerId), full);
  assert.equal(receipt(saves.file, playerId, CLASS_KIT_REWARD), 0);
  sql(saves.file, (db) => db.prepare("DELETE FROM item_stacks WHERE stack_id=(SELECT stack_id FROM item_stacks WHERE player_id=? AND item_type_id=? LIMIT 1)").run(playerId, ITEM.leatherCap));
  await s.save.loadOrCreatePlayer("late-full", "Ten");
  assert.equal((await s.save.getInventory(playerId)).length, BAG_MAX_STACKS);
  assert.equal(receipt(saves.file, playerId, CLASS_KIT_REWARD), 1);
});

test("G5-c111 Soul Binder replaces only a receipted starter kit, including offline characters, exactly once", async t => {
  setNoviceMode(true);
  const saves = tempSaves(t);
  let s = saves.open();
  const playerId = await novice10(s, "soul-kit-original");
  assert.ok((await s.save.changeFirstClass!({playerId, jobId:"soul-binder", level:10})).ok);
  const items = await worn(s, playerId);
  const hood = CLASS_KIT_HATS["soul-binder"]!;
  assert.equal(items["right-hand"],"sb-gear-requiem-scythe");
  assert.equal(items["left-hand"],"sb-gear-requiem-lantern");
  assert.equal(hood,"sb-gear-requiem-head");
  const drop = await give(s,playerId,"sb-gear-bud-scythe","independent-scythe");
  await s.save.close();
  const records = (db: DatabaseSync) => ["equipped_items","item_stacks"].flatMap(table =>
    db.prepare(`SELECT stack_id, item_type_id, created_at, locked, quality_json FROM ${table} WHERE player_id=? ORDER BY stack_id`).all(playerId));
  const expected = sql(saves.file,db=>{
    db.prepare("UPDATE item_stacks SET created_at=created_at+3000 WHERE stack_id=?").run(drop);
    db.prepare("UPDATE equipped_items SET locked=1 WHERE player_id=? AND slot='right-hand'").run(playerId);
    const original = records(db);
    for (const table of ["equipped_items","item_stacks"]) {
      db.prepare(`UPDATE ${table} SET item_type_id=replace(item_type_id,'sb-gear-requiem-','sb-gear-bud-') WHERE player_id=?`).run(playerId);
    }
    return original;
  });
  for(let i=0;i<2;i++){
    s=saves.open();
    assert.deepEqual(sql(saves.file,records),expected);
    assert.equal(receipt(saves.file,playerId,CLASS_KIT_REWARD),1);
    await s.save.close();
  }
});
