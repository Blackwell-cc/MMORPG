// (G5.77 แชมป์ 22 ธ.ค.) แถบลัดของตัวละครที่เปลี่ยนอาชีพจาก Novice Lv.10 (?entry=1) รู้อาชีพจากเซิร์ฟเวอร์
// ตัวลองชุดและตัวทดลอง (?archer=1 / ?mage=1) ต้องเหมือนเดิมทุกอย่าง · ยาที่ผู้เล่นวางไว้ (ช่อง 3–7) อยู่ครบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHER_SKILL_BOOK, BRAND, SEED, TEMPEST, VOLLEY } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { DEFAULT_SKILL_ID, HOTBAR_LAYOUT_KEY, HotbarItems, hotbarJob } from "../src/logic/hotbar-items.ts";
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

test("a class-changed Mage drops the Warrior skill, keeps the potions and is not auto-filled, like the ?mage=1 bar", () => {
  const store = memory({ [HOTBAR_LAYOUT_KEY]: NOVICE_BAR });
  const h = new HotbarItems(store, ENTRY);
  assert.equal(h.setJob("mage"), true);
  h.syncArcher(MAGE_START);
  assert.deepEqual(h.entries(), { "3": { kind: "item", id: S }, "4": { kind: "item", id: M } });
  assert.equal(h.archer, false);
  assert.equal(h.placeSkill("1", FIRE, MAGE_START), true, "ลากสกิลเริ่มต้นของ Mage มาวางเองได้");
  assert.equal(store.data.get(HOTBAR_LAYOUT_KEY), NOVICE_BAR);
  const trial = new HotbarItems(memory(), playerSlot("?mage=1"));
  assert.deepEqual(trial.entries(), {}, "ตัว ?mage=1 เริ่มแถบว่างเหมือนกัน");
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
