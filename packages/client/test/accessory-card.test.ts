// (G7.195 แชมป์ ทีม H 2 ม.ค. 2027) การ์ดของเครื่องประดับ 31 ชิ้น ครบ 5 เกรด: พลังเฉพาะขึ้นเฉพาะสีส้ม แยกจากออปชั่นที่สุ่มได้
// ค่าที่การ์ดบอกต้องเท่ากับที่เซิร์ฟเวอร์คิด (rules/gear-stats.ts) และกล่องเซตบอกครบทุกขั้นกับจำนวนที่ใส่อยู่
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCESSORIES, ACCESSORY_GRADES, ACCESSORY_SETS } from "@upclass/shared/data/accessories.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { MEADOW_GRADES, OPTIONS, optionText, rollAccessoryQuality, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { GearComparer } from "../src/logic/gear-compare.ts";
import { GRADE_INK, itemCardData, type ItemCardData, type ItemCardSet } from "../src/logic/item-card.ts";
import { TH } from "../src/logic/text-th.ts";

const FIRST = { common: 0.1, uncommon: 0.7, rare: 0.9, epic: 0.96, legendary: 0.99 } as const;
type Grade = keyof typeof FIRST;
const GRADES = Object.keys(FIRST) as Grade[];
/** เลขตัวแรกเลือกเกรด ที่เหลือเลือกออปชั่น */
function roll(id: string, grade: Grade, rest = 0.5): Quality {
  let n = 0;
  const q = rollAccessoryQuality(id, `${id}-${grade}-${rest}`, () => (n++ ? rest : FIRST[grade]))!;
  assert.equal(q.grade, grade);
  return q;
}
const card = (id: string, quality?: Quality, equipped: { slot: string; itemTypeId: string }[] = []): ItemCardData =>
  itemCardData({ itemTypeId: id, name: id, ...(quality ? { quality } : {}) }, { equipped, equipmentClass: "warrior", level: 80 });

test("G7.195 ครบ 31 ชิ้น 5 เกรด: พลังเฉพาะขึ้นเฉพาะสีส้ม ออปชั่นที่สุ่มยังเป็น 0/1/2/3/3 และของในเซฟไม่ถูกแตะ", () => {
  assert.equal(ACCESSORIES.length, 31);
  assert.deepEqual(GRADES, ACCESSORY_GRADES.map((g) => g.id));
  for (const a of ACCESSORIES) for (const [i, grade] of GRADES.entries()) {
    const quality = roll(a.id, grade), saved = structuredClone(quality), c = card(a.id, quality), at = `${a.id} ${grade}`;
    assert.deepEqual(c.options!.map((o) => `${o.label} ${o.value}`), quality.options.map(optionText), at);
    assert.equal(c.options!.length, [0, 1, 2, 3, 3][i], at);
    assert.ok(c.sub.startsWith(MEADOW_GRADES[grade].name + " · "), at);
    assert.equal(c.subColor, GRADE_INK[grade], at);
    if (grade === "legendary") {
      assert.equal(c.unique?.name, a.orange.name, at);
      assert.deepEqual(c.unique!.lines.map((l) => `${l.label} ${l.value}`), Object.entries(a.orange.power).map(([id, value]) => optionText({ id: id as keyof typeof OPTIONS, value: value! })), at);
      assert.ok(c.unique!.lines.length > 0, at);
    } else assert.equal(c.unique, undefined, at);
    assert.deepEqual(quality, saved, at);
  }
});

test("G7.195 ของเก่าที่ไม่มีเกรด และอุปกรณ์อื่นที่ไม่ใช่เครื่องประดับ ไม่ขึ้นพลังเฉพาะ", () => {
  for (const a of ACCESSORIES) assert.equal(card(a.id).unique, undefined, a.id);
  const fake = { version: 1, instanceId: "x", grade: "legendary", options: [] } as Quality;
  assert.equal(card("hw-maple-saber", fake).unique, undefined);
});

test("G7.195 ค่าบนการ์ดตรงกับที่เซิร์ฟเวอร์บวกให้: ส้มกับม่วงที่ออปชั่นเดียวกันต่างกันเท่าพลังเฉพาะพอดี", () => {
  for (const a of ACCESSORIES) {
    const orange = roll(a.id, "legendary"), purple: Quality = { ...orange, grade: "epic" };
    const sum = (quality: Quality) => activeGearTotals([{ slot: "accessory-1", itemTypeId: a.id, quality }], "warrior").bonus ?? {};
    const more = Object.entries(OPTIONS).flatMap(([id]) => {
      const k = id as keyof typeof OPTIONS, value = (sum(orange)[k] ?? 0) - (sum(purple)[k] ?? 0);
      return value ? [optionText({ id: k, value })] : [];
    });
    assert.deepEqual(card(a.id, orange).unique!.lines.map((l) => `${l.label} ${l.value}`).sort(), more.sort(), a.id);
  }
});

test("G7.195 กล่องเทียบนับพลังเฉพาะด้วย: ม่วงเปลี่ยนเป็นส้มที่ออปชั่นเดียวกัน แถวของพลังนั้นต้องขึ้น ▲ เท่าพลังเฉพาะ", () => {
  for (const a of ACCESSORIES) {
    const orange = roll(a.id, "legendary"), purple: Quality = { ...orange, instanceId: a.id + "-worn", grade: "epic" };
    // ช่อง 2 มีชิ้นเดียวกันอีกชิ้น จึงเทียบกับช่อง 1 (G7.205)
    const cmp = new GearComparer({ equipped: [{ slot: "accessory-1", itemTypeId: a.id, name: a.name, quality: purple }, { slot: "accessory-2", itemTypeId: a.id, name: a.name, quality: { ...purple, instanceId: a.id + "-second" } }], equipmentClass: "warrior", level: 80 })
      .compare({ itemTypeId: a.id, name: a.name, quality: orange })!;
    const changed = cmp.rows.filter((r) => r.chip.tone === "up").map((r) => [r.key, r.chip.text]);
    const want = Object.entries(a.orange.power).map(([k, v]) => [k, k === "hp" || k === "mp" ? `▲ ${v}` : `▲ ${v! / 100}%`]);
    assert.deepEqual(changed, want, a.id);
    assert.ok(cmp.rows.every((r) => r.chip.tone === "up" || r.chip.tone === "same"), a.id);
  }
});

test("G7.195 กล่องเซต: บอกทุกขั้นเป็นจำนวนชิ้น และใส่อยู่กี่ชิ้นตอนนี้ ตรงกับเซิร์ฟเวอร์ทุกจำนวน", () => {
  for (const plan of ACCESSORY_SETS) {
    if (!plan.accessoryId) continue;
    const mine = Object.keys(SET_BY_ID).filter((id) => SET_BY_ID[id] === plan.id);
    const equipped: { slot: string; itemTypeId: string }[] = [];
    for (const id of [undefined, plan.accessoryId, ...mine]) {
      if (id) {
        const slot = equipmentOf(id)!.slot;
        if (equipped.some((e) => e.slot === slot)) continue;
        equipped.push({ slot, itemTypeId: id });
      }
      const set: ItemCardSet = card(plan.accessoryId, roll(plan.accessoryId, "common"), equipped).set!;
      const server = gearSets(equipped, "maple", "warrior");
      const count = server.counts[plan.id as keyof typeof server.counts];
      // ชุดราชสีห์เหมันต์นับดาบกับโล่แยกชิ้น จึงมี 6 ชิ้นและขั้น 4/5/6 (G6.105)
      const steps = plan.id === "rimelion" || plan.id === "mirrorfang" ? [4, 5, 6] : [3, 4, 5];
      assert.deepEqual([set.have, set.need, set.tiers.map((t) => t.count)], [count, steps[2], steps], plan.id);
      assert.deepEqual(set.tiers.map((t) => t.on), steps.map((n) => count >= n), `${plan.id} ${count}`);
      assert.equal(set.parts.find((p) => p.label === TH.itemCard.parts["accessory-1"])!.worn, equipped.some((e) => e.slot === "accessory-1"), plan.id);
    }
  }
  assert.deepEqual([TH.itemCard.setHave(4, 5), TH.itemCard.tier(5)], ["ใส่แล้ว 4/5 ชิ้น", "ครบ 5 ชิ้น"]);
  // ชิ้นที่ไม่อยู่ในเซตไหนบอกตรง ๆ
  for (const a of ACCESSORIES) assert.equal(!!card(a.id).set, a.setId !== null, a.id);
});
