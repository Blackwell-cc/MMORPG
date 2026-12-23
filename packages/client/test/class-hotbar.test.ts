// (G5.77 แชมป์ 22 ธ.ค.) แถบลัดของตัวละครที่เปลี่ยนอาชีพจาก Novice Lv.10 (?entry=1) รู้อาชีพจากเซิร์ฟเวอร์
// ตัวลองชุดและตัวทดลอง (?archer=1 / ?mage=1) ต้องเหมือนเดิมทุกอย่าง · ยาที่ผู้เล่นวางไว้ (ช่อง 3–7) อยู่ครบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHER_SKILL_BOOK, BRAND, SEED, TEMPEST, VOLLEY } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { skillRanksOf } from "@upclass/shared/rules/growth.ts";
import { DEFAULT_SKILL_ID, HOTBAR_LAYOUT_KEY, HotbarItems, MAGE_FILL_ORDER, hotbarJob } from "../src/logic/hotbar-items.ts";
import { playerSlot } from "../src/logic/player-slot.ts";

function memory(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}
/** ระดับตอนเพิ่งเปลี่ยนเป็น Archer: สามท่าเริ่มต้นระดับ 1 */
const ARCHER_START = Object.fromEntries([...ARCHER_SKILL_BOOK.values()].map(s => [s.id, s.startRank]));
const MAGE_START = Object.fromEntries([...MAGE_SKILL_BOOK.values()].map(s => [s.id, s.startRank]));
const FIRE = [...MAGE_SKILL_BOOK.values()].find(s => s.startRank > 0)!.id;
const ENTRY = playerSlot("?entry=1&slot=main");
const S = ITEM.hpPotionS, M = ITEM.hpPotionM;
/** แถบ Novice เดิมในเครื่อง: ดาบกวาดช่อง 1 ยาช่อง 3 และ 4 */
const NOVICE_BAR = JSON.stringify({ "1": { kind: "skill", id: DEFAULT_SKILL_ID }, "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });

test("the hotbar class comes from the server: state flags first, then the Novice-profile job", () => {
  assert.equal(hotbarJob({ jobId: "archer", combat: { profile: "novice" } }), "archer");
  assert.equal(hotbarJob({ jobId: "mage", combat: { profile: "novice" } }), "mage");
  for (const jobId of ["novice", "warrior"]) assert.equal(hotbarJob({ jobId, combat: { profile: "novice" } }), undefined, jobId);
  assert.equal(hotbarJob({ jobId: "archer" }), undefined, "ไม่ใช่สาย Novice ไม่เดาจาก jobId");
  assert.equal(hotbarJob(undefined, { archerTrial: true }), "archer");
  assert.equal(hotbarJob({ jobId: "novice", combat: { profile: "novice" } }, { mageTrial: true }), "mage");
});

test("a class-changed Archer drops the Warrior skill, keeps the potions and gets volley, brand and seed on 1, 5 and 8", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const h = new HotbarItems(store, ENTRY);
  assert.equal(h.archer, false);
  assert.equal(h.setJob("archer"), true);
  assert.equal(h.archer, true);
  h.syncArcher(ARCHER_START);
  assert.deepEqual(h.entries(), {
    "1": { kind: "skill", id: VOLLEY.id }, "3": { kind: "item", id: S }, "4": { kind: "item", id: M },
    "5": { kind: "skill", id: BRAND.id }, "8": { kind: "skill", id: SEED.id },
  });
  assert.equal(store.data.get(HOTBAR_LAYOUT_KEY), NOVICE_BAR, "แถบเดิมของ Warrior/Novice ในเครื่องนี้ไม่ถูกเขียนทับ");
  assert.ok(store.data.has(`${HOTBAR_LAYOUT_KEY}.job.archer.main`));
  assert.equal(h.placeSkill("2", TEMPEST.id, { ...ARCHER_START, [TEMPEST.id]: 1 }), true, "ลากสกิล Archer ที่เรียนแล้วมาวางได้");
  assert.equal(h.setJob("archer"), false, "ตั้งซ้ำไม่ทำอะไร");
});

test("potions on the preferred keys stay; the skills take free keys and nothing is overwritten", () => {
  const full = JSON.stringify({ "3": { kind: "item", id: S }, "4": { kind: "item", id: M }, "5": { kind: "item", id: ITEM.mpPotionS }, "6": { kind: "item", id: ITEM.hpPotionL }, "7": { kind: "item", id: ITEM.mpPotionM } });
  const h = new HotbarItems(memory({ [HOTBAR_LAYOUT_KEY]: full }), ENTRY);
  h.setJob("archer");
  h.syncArcher(ARCHER_START);
  const e = h.entries();
  for (const k of ["3", "4", "5", "6", "7"] as const) assert.equal(e[k]?.kind, "item", k);
  assert.deepEqual([e["1"]?.id, e["2"]?.id, e["8"]?.id].sort(), [VOLLEY.id, BRAND.id, SEED.id].sort());
});

test("after a reload the Archer bar comes back as the player left it, and moved or removed skills are not re-added", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const first = new HotbarItems(store, ENTRY);
  first.setJob("archer");
  first.syncArcher(ARCHER_START);
  assert.equal(first.move("1", "2"), true);
  assert.equal(first.clear("8"), true);
  const again = new HotbarItems(store, ENTRY);
  assert.deepEqual(again.entries(), JSON.parse(NOVICE_BAR), "ก่อนรู้อาชีพ อ่านแถบเดิม");
  again.setJob("archer");
  again.syncArcher(ARCHER_START);
  assert.deepEqual(again.entries(), first.entries());
  assert.equal(again.keyOfSkill(SEED.id), undefined);
});

// ---------- (G5.79 แชมป์ 23 ธ.ค.) Mage ที่เปลี่ยนอาชีพได้สกิลที่เรียนแล้วลงแถบเอง ครั้งเดียว ----------
const MAGE_KEY = `${HOTBAR_LAYOUT_KEY}.job.mage.main`;
const ICE = "mage541.ice.1", SHIELD = "mage541.shield", HASTE = "mage541.haste", MANA = "mage541.mana", SLOW = "mage541.slow";
const POTIONS_3_TO_7 = { "3": { kind: "item", id: S }, "4": { kind: "item", id: M }, "5": { kind: "item", id: ITEM.mpPotionS }, "6": { kind: "item", id: ITEM.hpPotionL }, "7": { kind: "item", id: ITEM.mpPotionM } } as const;
const learned = (...ids: string[]) => ({ ...MAGE_START, ...Object.fromEntries(ids.map((id) => [id, 1])) });
function newMage(seed: Record<string, string> = { [HOTBAR_LAYOUT_KEY]: NOVICE_BAR }) {
  const store = memory(seed);
  const h = new HotbarItems(store, ENTRY);
  h.setJob("mage");
  return { store, h };
}

test("G5.79 what a new class-changed Mage has learned: the server sends Mage ranks with only Fire Ball I at rank 1", () => {
  // ห้องตั้ง mageTrial = jobId === "mage" ตอนเปลี่ยนอาชีพ (change-job.ts) แล้วส่ง skillRanksOf(skillsLearned, MAGE_SKILL_BOOK) (room-growth.ts)
  const fresh = skillRanksOf({}, MAGE_SKILL_BOOK.values());
  assert.deepEqual(Object.entries(fresh).filter(([, r]) => r > 0), [[FIRE, 1]]);
  assert.equal(FIRE, "mage541.fire.1");
  assert.deepEqual(fresh, MAGE_START);
});

test("G5.79 a class-changed Mage drops the Warrior skill, keeps the potions and gets Fire Ball I on 1", () => {
  const { store, h } = newMage();
  assert.equal(h.syncMage(MAGE_START), true);
  assert.deepEqual(h.entries(), { "1": { kind: "skill", id: FIRE }, "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });
  assert.equal(h.archer, false);
  assert.equal(h.syncMage(MAGE_START), false, "ครั้งที่สองไม่เปลี่ยนอะไร");
  h.syncArcher(MAGE_START);
  assert.equal(Object.keys(h.entries()).length, 3, "syncArcher ไม่ทำอะไรกับ Mage");
  assert.equal(store.data.get(HOTBAR_LAYOUT_KEY), NOVICE_BAR, "แถบ Warrior/Novice เดิมในเครื่องไม่ถูกเขียนทับ");
  assert.deepEqual(JSON.parse(store.data.get(MAGE_KEY)!).introduced, [FIRE]);
});

test("G5.79 the bar fills as each Mage skill is learned: next free key 1, 2, 8 before the potion keys", () => {
  const { h } = newMage();
  h.syncMage(MAGE_START);
  h.syncMage(learned(ICE));
  assert.equal(h.keyOfSkill(ICE), "2");
  h.syncMage(learned(ICE, SHIELD));
  assert.equal(h.keyOfSkill(SHIELD), "8");
  h.syncMage(learned(ICE, SHIELD, HASTE));
  assert.equal(h.keyOfSkill(HASTE), "5", "ช่อง 3 และ 4 มียา: ลงช่องยาที่ว่างช่องแรก");
  assert.equal(h.get("3"), S);
  assert.equal(h.get("4"), M);
  h.syncMage(learned(ICE, SHIELD, HASTE, MANA));
  assert.equal(h.keyOfSkill(MANA), undefined, "สกิลติดตัวไม่ลงแถบ");
});

test("G5.79 potions and skills the player placed are never replaced", () => {
  const { h } = newMage({ [MAGE_KEY]: JSON.stringify({ "1": { kind: "skill", id: ICE }, ...POTIONS_3_TO_7 }) });
  h.syncMage(learned(ICE, SHIELD));
  const e = h.entries();
  assert.equal(e["1"]?.id, ICE, "สกิลที่ผู้เล่นวางช่อง 1 อยู่ที่เดิม");
  for (const [k, v] of Object.entries(POTIONS_3_TO_7)) assert.deepEqual(e[k as keyof typeof e], v, k);
  assert.equal(e["2"]?.id, FIRE);
  assert.equal(e["8"]?.id, SHIELD);
  assert.equal(h.keyOfSkill(ICE), "1", "อยู่บนแถบแล้ว ไม่ลงซ้ำ");
});

test("G5.79 a moved or removed skill is not put back, also after a reload", () => {
  const { store, h } = newMage();
  h.syncMage(learned(ICE));
  assert.equal(h.move("1", "8"), true);
  // วันนี้แถบ Mage ยังกันสกิลหลุด (keepSkills) · เปิดให้เอาออกได้ = ความจำ introduced ต้องกันไม่ให้ใส่กลับ
  h.keepSkills = false;
  assert.equal(h.clear("2"), true);
  h.syncMage(learned(ICE));
  assert.equal(h.keyOfSkill(ICE), undefined);
  assert.equal(h.keyOfSkill(FIRE), "8");
  const again = new HotbarItems(store, ENTRY);
  again.setJob("mage");
  assert.equal(again.syncMage(learned(ICE)), false);
  assert.deepEqual(again.entries(), h.entries());
});

test("G5.79 a Mage bar saved before G5.79 (no introduced list) still loads; learned skills fill free keys once", () => {
  const old = JSON.stringify({ "2": { kind: "skill", id: ICE }, "3": { kind: "item", id: S } });
  const { store, h } = newMage({ [MAGE_KEY]: old });
  assert.deepEqual(h.entries(), JSON.parse(old));
  h.syncMage(learned(ICE));
  assert.deepEqual(h.entries(), { "1": { kind: "skill", id: FIRE }, "2": { kind: "skill", id: ICE }, "3": { kind: "item", id: S } });
  assert.deepEqual(JSON.parse(store.data.get(MAGE_KEY)!).introduced.sort(), [FIRE, ICE].sort());
});

test("G5.79 attack skills first; a full bar stops quietly and a skill that did not fit never pops in later", () => {
  const attack = MAGE_FILL_ORDER.slice(0, MAGE_FILL_ORDER.indexOf(SHIELD));
  assert.ok(attack.length >= 15 && attack.every((id) => /\.(fire|ice|lightning|earth|spirit)\./.test(id)), "สกิลโจมตีทั้งหมดก่อน");
  assert.deepEqual(MAGE_FILL_ORDER.slice(-5).sort(), [SHIELD, HASTE, "mage541.power", SLOW, "mage541.reveal"].sort(), "สกิลเสริมท้ายสุด");
  assert.ok(!MAGE_FILL_ORDER.includes(MANA) && !MAGE_FILL_ORDER.includes("mage541.mastery"));
  const { h } = newMage({ [MAGE_KEY]: JSON.stringify(POTIONS_3_TO_7) });
  h.syncMage(learned(HASTE, SHIELD, ICE, SLOW));
  assert.deepEqual([h.keyOfSkill(FIRE), h.keyOfSkill(ICE), h.keyOfSkill(SHIELD)], ["1", "2", "8"], "โจมตีก่อนแม้เรียนสกิลเสริมก่อน");
  assert.equal(h.keyOfSkill(HASTE), undefined, "ช่องเต็ม หยุดเงียบ ๆ");
  assert.equal(h.keyOfSkill(SLOW), undefined);
  for (const k of ["3", "4", "5", "6", "7"]) assert.equal(h.entry(k)?.kind, "item", k);
  assert.equal(h.clear("7"), true, "ผู้เล่นเอายาช่อง 7 ออก");
  h.syncMage(learned(HASTE, SHIELD, ICE, SLOW));
  assert.equal(h.entry("7"), undefined, "สกิลที่ไม่ได้ลงตอนช่องเต็ม ไม่โผล่ทีหลัง");
});

test("G5.79 ?mage=1 trial, Archer, Warrior and Novice bars do not change with Mage ranks", () => {
  const trialStore = memory();
  const trial = new HotbarItems(trialStore, playerSlot("?mage=1"));
  assert.equal(trial.setJob("mage"), false);
  assert.equal(trial.syncMage(learned(ICE)), false);
  assert.deepEqual(trial.entries(), {}, "ตัว ?mage=1 ยังเริ่มแถบว่าง ผู้เล่นลากเอง");
  assert.deepEqual([...trialStore.data.keys()], []);
  assert.equal(trial.placeSkill("1", FIRE, MAGE_START), true, "ลากสกิลมาวางเองได้เหมือนเดิม");
  const archerStore = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const archer = new HotbarItems(archerStore, ENTRY);
  archer.setJob("archer");
  archer.syncArcher(ARCHER_START);
  const before = archer.entries();
  assert.equal(archer.syncMage(learned(ICE)), false);
  assert.deepEqual(archer.entries(), before);
  const warriorStore = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const warrior = new HotbarItems(warriorStore, ENTRY);
  assert.equal(warrior.syncMage(learned(ICE)), false);
  assert.deepEqual(warrior.entries(), JSON.parse(NOVICE_BAR));
  assert.deepEqual([...warriorStore.data.keys()], [HOTBAR_LAYOUT_KEY]);
});

test("try-outfits and trial slots (?archer=1, ?mage=1) ignore the server job and keep their own storage", () => {
  const slot = playerSlot("?slot=wardrobe-review&archer=1");
  const store = memory();
  const h = new HotbarItems(store, slot);
  assert.equal(h.setJob("archer"), false);
  assert.equal(h.setJob("mage"), false);
  h.syncArcher(ARCHER_START);
  assert.deepEqual(Object.keys(h.entries()), ["1", "5", "8"]);
  assert.deepEqual([...store.data.keys()], [`${HOTBAR_LAYOUT_KEY}.archer.wardrobe-review`]);
  const mage = new HotbarItems(memory(), playerSlot("?mage=1"));
  assert.equal(mage.setJob("archer"), false);
  assert.equal(mage.archer, false);
});

test("a Warrior or Novice bar never changes without a server job", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const h = new HotbarItems(store, ENTRY);
  assert.equal(h.setJob(undefined), false);
  h.syncArcher(ARCHER_START);
  assert.deepEqual(h.entries(), JSON.parse(NOVICE_BAR));
  assert.deepEqual([...store.data.keys()], [HOTBAR_LAYOUT_KEY]);
});
