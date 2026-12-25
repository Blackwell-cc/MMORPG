// (แชมป์ 22 ธ.ค.) Archer ที่ได้จากการเปลี่ยนอาชีพ Novice Lv.10 (?entry=1) เทียบกับ Archer ทดลอง (?archer=1)
// ระดับสกิลชุดเดียวกับเทสต์เซิร์ฟเวอร์ server/test/rooms/archer-path.test.ts (ใช้ 9 แต้มครบ)
// เทสต์ todo คือช่องโหว่ที่ยังเปิดบนกระดาน: รันทุกครั้งแต่ไม่ทำให้ชุดเทสต์ล้ม แก้แล้วให้ลบ todo ออก
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHER_SKILL_BOOK, BRAND, EMBER, PIERCE, RAIN, SEED, TEMPEST, THORNS, VOLLEY, WING } from "@upclass/shared/data/archer.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { HotbarItems, isPlaceableSkill } from "../src/logic/hotbar-items.ts";
import { playerSlot } from "../src/logic/player-slot.ts";
import { AUTO_DEFAULT, huntingSkills } from "../src/logic/auto-hunt.ts";

const RANKS: Record<string, number> = {
  ...Object.fromEntries([...ARCHER_SKILL_BOOK.keys()].map(id => [id, 0])),
  [VOLLEY.id]: 3, [PIERCE.id]: 1, [WING.id]: 1, [TEMPEST.id]: 1, [BRAND.id]: 3, [RAIN.id]: 1, [EMBER.id]: 1, [SEED.id]: 1,
};
/** เรียนแล้วและกดใช้ได้ (ไม่ใช่ติดตัว) = ควรอยู่บนแถบลัด */
const PRESSABLE: string[] = [VOLLEY, PIERCE, WING, TEMPEST, BRAND, RAIN, SEED].map(s => s.id).sort();
/** ท่าโจมตีที่เรียนแล้ว = AUTO ควรใช้ได้ (บัฟปีกหนุนศรและติดตัวไม่ใช่) */
const ATTACKS: string[] = [VOLLEY, PIERCE, TEMPEST, BRAND, RAIN, SEED].map(s => s.id).sort();

function memory() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) } as unknown as Storage;
}
const barIds = (h: HotbarItems) => Object.values(h.entries()).flatMap(e => e?.kind === "skill" ? [e.id] : []).sort();

test("after class change the page keeps the ?entry=1 slot, while art, skill window and AUTO read the server's archerTrial", () => {
  assert.equal(playerSlot("?entry=1&slot=main"), "main", "เปลี่ยนอาชีพแล้ว reload ด้วย URL เดิม ไม่มี ?archer=1");
  assert.equal(playerSlot("?archer=1"), "archer.main.default");
  // หน้าต่างสกิลเปิดแผง Archer 15 ท่าจาก equipmentClass (art-hud.ts) ซึ่งมาจากสถานะเซิร์ฟเวอร์
  assert.equal(equipmentClassOf({ novice: false, archerTrial: true }), "archer");
  assert.equal(ARCHER_SKILL_BOOK.size, 15);
});

test("an Archer hotbar takes every learned skill that can be pressed, never passives or unlearned skills", () => {
  for (const id of ARCHER_SKILL_BOOK.keys()) assert.equal(isPlaceableSkill(id, RANKS, true), PRESSABLE.includes(id), id);
  const h = new HotbarItems(memory(), "archer.main.default");
  h.syncArcher(RANKS);
  assert.deepEqual(barIds(h), PRESSABLE);
  assert.equal(h.placeSkill("8", THORNS.id, RANKS), false, "ยังไม่เรียน");
  assert.equal(h.placeSkill("8", EMBER.id, RANKS), false, "ติดตัว");
});

test("AUTO never fires a buff or passive and only learned Archer attacks", () => {
  const h = new HotbarItems(memory(), "archer.main.default");
  h.syncArcher(RANKS);
  const picked = huntingSkills(AUTO_DEFAULT, h.entries(), RANKS, true);
  assert.ok(picked.length > 0);
  for (const id of picked) assert.ok(ATTACKS.includes(id), id);
});

test("G5.77 G5.92 a class-changed Archer (slot from ?entry=1) drags its learned skills onto the hotbar itself", () => {
  const h = new HotbarItems(memory(), playerSlot("?entry=1&slot=main"));
  h.setJob("archer");
  h.syncArcher(RANKS);
  // (G2.12 แชมป์ 25 ธ.ค.) แถบผู้เล่นใหม่มียาขวดเล็กช่อง 7 8 ติดมา: ยาไม่ถูกแทน สกิลที่เรียนแล้วลงช่องว่าง 1–6
  assert.deepEqual(h.all(), { "7": ITEM.hpPotionS, "8": ITEM.mpPotionS });
  // (G5.92) สกิลอาชีพเริ่ม 0: ไม่มีสกิลลงแถบเอง ผู้เล่นลากเอง
  assert.equal(barIds(h).length, 0);
  PRESSABLE.slice(0, 6).forEach((id, i) => assert.equal(h.placeSkill(String(i + 1), id, RANKS), true, id));
  // เอายาช่อง 7 ออกแล้ววางสกิลที่เหลือได้ · ย้ายสกิลไปช่อง 8 (สลับกับยา) ได้
  h.clear("7");
  const rest = PRESSABLE.find(id => !barIds(h).includes(id))!;
  assert.equal(h.placeSkill("7", rest, RANKS), true);
  assert.deepEqual(barIds(h), PRESSABLE);
  assert.equal(h.placeSkill("8", TEMPEST.id, RANKS), true);
});

test("G12.14 AUTO uses every learned Archer attack skill", () => {
  const h = new HotbarItems(memory(), "archer.main.default");
  h.syncArcher(RANKS);
  assert.deepEqual(huntingSkills(AUTO_DEFAULT, h.entries(), RANKS, true).sort(), ATTACKS);
});
