// (G5.77 แชมป์ 22 ธ.ค.) แถบลัดของตัวละครที่เปลี่ยนอาชีพจาก Novice Lv.10 (?entry=1) รู้อาชีพจากเซิร์ฟเวอร์
// ตัวลองชุดและตัวทดลอง (?archer=1 / ?mage=1) ต้องเหมือนเดิมทุกอย่าง · ยาที่ผู้เล่นวางไว้ (ช่อง 3–7) อยู่ครบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHER_SKILL_BOOK, BRAND, SEED, TEMPEST, VOLLEY } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { skillRanksOf } from "@upclass/shared/rules/growth.ts";
import { DEFAULT_SKILL_ID, HOTBAR_LAYOUT_KEY, HotbarItems, hotbarJob } from "../src/logic/hotbar-items.ts";
import { playerSlot } from "../src/logic/player-slot.ts";

function memory(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}
/** ระดับตอนเพิ่งเปลี่ยนอาชีพ: (G5.92) ทุกท่าเริ่ม 0 · ลงแต้มแล้วได้ระดับจากเซิร์ฟเวอร์ */
const ARCHER_START = Object.fromEntries([...ARCHER_SKILL_BOOK.values()].map(s => [s.id, s.startRank]));
const MAGE_START = Object.fromEntries([...MAGE_SKILL_BOOK.values()].map(s => [s.id, s.startRank]));
const FIRE = "mage541.fire.1";
const ARCHER_THREE = { ...ARCHER_START, [VOLLEY.id]: 1, [BRAND.id]: 1, [SEED.id]: 1 };
const ENTRY = playerSlot("?entry=1&slot=main");
const S = ITEM.hpPotionS, M = ITEM.hpPotionM;
/** แถบ Novice เดิมในเครื่อง: ดาบกวาดช่อง 1 ยาช่อง 3 และ 4 */
const NOVICE_BAR = JSON.stringify({ "1": { kind: "skill", id: DEFAULT_SKILL_ID }, "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });

test("G5.107 saved Assassin keeps potions, places learned attacks and restores the layout", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const job = hotbarJob({ jobId: "assassin", combat: { profile: "novice" } });
  assert.equal(job, "assassin");
  const h = new HotbarItems(store, ENTRY);
  h.setJob(job);
  const ranks = {"assassin.gust": 1};
  h.syncTree("assassin", ranks);
  assert.deepEqual(h.entries(), { "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });
  assert.equal(h.placeSkill("2","assassin.gust",ranks),true);
  assert.equal(h.placeSkill("1","assassin.spin",ranks),false);
  const back = new HotbarItems(store, ENTRY);
  back.setJob(job);
  back.syncTree("assassin", ranks);
  assert.equal(back.keyOfSkill("assassin.gust"),"2");
  assert.deepEqual(back.entries(), h.entries());
  back.syncTree("assassin", {});
  assert.equal(back.keyOfSkill("assassin.gust"),undefined);
});

test("the hotbar class comes from the server: state flags first, then the Novice-profile job", () => {
  assert.equal(hotbarJob({ jobId: "archer", combat: { profile: "novice" } }), "archer");
  assert.equal(hotbarJob({ jobId: "mage", combat: { profile: "novice" } }), "mage");
  for (const jobId of ["novice", "warrior"]) assert.equal(hotbarJob({ jobId, combat: { profile: "novice" } }), undefined, jobId);
  assert.equal(hotbarJob({ jobId: "archer" }), undefined, "ไม่ใช่สาย Novice ไม่เดาจาก jobId");
  assert.equal(hotbarJob(undefined, { archerTrial: true }), "archer");
  assert.equal(hotbarJob({ jobId: "novice", combat: { profile: "novice" } }, { mageTrial: true }), "mage");
});

test("G5.92 a class-changed Archer drops the Warrior skill, keeps the potions and gets no skills on the bar by itself", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const h = new HotbarItems(store, ENTRY);
  assert.equal(h.archer, false);
  assert.equal(h.setJob("archer"), true);
  assert.equal(h.archer, true);
  h.syncArcher(ARCHER_START);
  h.syncArcher(ARCHER_THREE);
  assert.deepEqual(h.entries(), { "3": { kind: "item", id: S }, "4": { kind: "item", id: M } }, "ผู้เล่นลากเอง แม้เรียนแล้ว");
  assert.equal(store.data.get(HOTBAR_LAYOUT_KEY), NOVICE_BAR, "แถบเดิมของ Warrior/Novice ในเครื่องนี้ไม่ถูกเขียนทับ");
  assert.ok(store.data.has(`${HOTBAR_LAYOUT_KEY}.job.archer.main`));
  assert.equal(h.placeSkill("1", VOLLEY.id, ARCHER_START), false, "ยังไม่เรียน (ระดับ 0) วางไม่ได้");
  assert.equal(h.placeSkill("1", VOLLEY.id, ARCHER_THREE), true, "ลากสกิล Archer ที่เรียนแล้วมาวางได้");
  assert.equal(h.placeSkill("2", TEMPEST.id, { ...ARCHER_THREE, [TEMPEST.id]: 1 }), true);
  assert.equal(h.setJob("archer"), false, "ตั้งซ้ำไม่ทำอะไร");
});

test("G5.92 potions on every key stay after the class change and a full bar is never touched", () => {
  const full = JSON.stringify({ "3": { kind: "item", id: S }, "4": { kind: "item", id: M }, "5": { kind: "item", id: ITEM.mpPotionS }, "6": { kind: "item", id: ITEM.hpPotionL }, "7": { kind: "item", id: ITEM.mpPotionM } });
  const h = new HotbarItems(memory({ [HOTBAR_LAYOUT_KEY]: full }), ENTRY);
  h.setJob("archer");
  h.syncArcher(ARCHER_THREE);
  assert.deepEqual(h.entries(), JSON.parse(full));
});

test("after a reload the Archer bar comes back as the player left it", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const first = new HotbarItems(store, ENTRY);
  first.setJob("archer");
  assert.equal(first.placeSkill("1", VOLLEY.id, ARCHER_THREE), true);
  assert.equal(first.placeSkill("8", SEED.id, ARCHER_THREE), true);
  assert.equal(first.move("1", "2"), true);
  assert.equal(first.clear("8"), true);
  const again = new HotbarItems(store, ENTRY);
  assert.deepEqual(again.entries(), JSON.parse(NOVICE_BAR), "ก่อนรู้อาชีพ อ่านแถบเดิม");
  again.setJob("archer");
  again.syncArcher(ARCHER_THREE);
  assert.deepEqual(again.entries(), first.entries());
  assert.equal(again.keyOfSkill(SEED.id), undefined);
});

// ---------- Mage ที่เปลี่ยนอาชีพ · (G5.92 เจ้าของสั่ง 25 ธ.ค.) ยกเลิกการลงแถบเองของ G5.79: ผู้เล่นลากเอง ----------
const MAGE_KEY = `${HOTBAR_LAYOUT_KEY}.job.mage.main`;
const ICE = "mage541.ice.1", PASSIVE = "mage541.ice.passive";
const learned = (...ids: string[]) => ({ ...MAGE_START, ...Object.fromEntries(ids.map((id) => [id, 1])) });
function newMage(seed: Record<string, string> = { [HOTBAR_LAYOUT_KEY]: NOVICE_BAR }) {
  const store = memory(seed);
  const h = new HotbarItems(store, ENTRY);
  h.setJob("mage");
  return { store, h };
}

test("G5.92 what a new class-changed Mage has learned: every Mage skill at 0, Fire Ball I included", () => {
  // ห้องตั้ง mageTrial = jobId === "mage" ตอนเปลี่ยนอาชีพ (change-job.ts) แล้วส่ง skillRanksOf(skillsLearned, MAGE_SKILL_BOOK) (room-growth.ts)
  const fresh = skillRanksOf({}, MAGE_SKILL_BOOK.values());
  assert.deepEqual(Object.entries(fresh).filter(([, r]) => r > 0), []);
  assert.equal(fresh[FIRE], 0);
  assert.deepEqual(fresh, MAGE_START);
});

test("G5.92 a class-changed Mage drops the Warrior skill, keeps the potions and places learned spells only when dragged", () => {
  const { store, h } = newMage();
  assert.deepEqual(h.entries(), { "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });
  assert.equal(h.syncMage(learned(FIRE, ICE)), false, "ไม่ลงแถบเอง");
  assert.deepEqual(h.entries(), { "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });
  assert.equal(h.archer, false);
  h.syncArcher(ARCHER_THREE);
  assert.equal(Object.keys(h.entries()).length, 2, "syncArcher ไม่ทำอะไรกับ Mage");
  assert.equal(h.placeSkill("1", FIRE, MAGE_START), false, "ยังไม่เรียน วางไม่ได้");
  assert.equal(h.placeSkill("1", FIRE, learned(FIRE)), true);
  assert.equal(h.placeSkill("2", PASSIVE, learned(FIRE, PASSIVE)), false, "สกิลติดตัวไม่ลงแถบ");
  assert.equal(store.data.get(HOTBAR_LAYOUT_KEY), NOVICE_BAR, "แถบ Warrior/Novice เดิมในเครื่องไม่ถูกเขียนทับ");
  const again = new HotbarItems(store, ENTRY);
  again.setJob("mage");
  assert.deepEqual(again.entries(), h.entries(), "เปิดใหม่ได้แถบที่ผู้เล่นวางไว้");
});

test("G5.79 a Mage bar saved earlier (with or without the introduced list) still loads as it was", () => {
  for (const old of [JSON.stringify({ "2": { kind: "skill", id: ICE }, "3": { kind: "item", id: S } }),
    JSON.stringify({ "1": { kind: "skill", id: FIRE }, "3": { kind: "item", id: S }, introduced: [FIRE] })]) {
    const { h } = newMage({ [MAGE_KEY]: old });
    const { introduced: _, ...bar } = JSON.parse(old);
    assert.deepEqual(h.entries(), bar);
    h.syncMage(learned(FIRE, ICE));
    assert.deepEqual(h.entries(), bar);
  }
});

test("G5.79 ?mage=1 trial, Archer, Warrior and Novice bars do not change with Mage ranks", () => {
  const trialStore = memory();
  const trial = new HotbarItems(trialStore, playerSlot("?mage=1"));
  assert.equal(trial.setJob("mage"), false);
  assert.equal(trial.syncMage(learned(ICE)), false);
  assert.deepEqual(trial.entries(), {}, "ตัว ?mage=1 ยังเริ่มแถบว่าง ผู้เล่นลากเอง");
  assert.deepEqual([...trialStore.data.keys()], []);
  assert.equal(trial.placeSkill("1", FIRE, learned(FIRE)), true, "ลากสกิลมาวางเองได้เหมือนเดิม");
  const archerStore = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const archer = new HotbarItems(archerStore, ENTRY);
  archer.setJob("archer");
  archer.syncArcher(ARCHER_THREE);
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
  // ตัวลองชุด ?archer=1 ยังลงสามท่าเองแบบเดิมเมื่อเรียนแล้ว (G5.92: เริ่ม 0 จึงยังไม่ลงก่อนเรียน)
  h.syncArcher(ARCHER_START);
  assert.deepEqual(h.entries(), {});
  h.syncArcher(ARCHER_THREE);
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
  h.syncArcher(ARCHER_THREE);
  assert.deepEqual(h.entries(), JSON.parse(NOVICE_BAR));
  assert.deepEqual([...store.data.keys()], [HOTBAR_LAYOUT_KEY]);
});
