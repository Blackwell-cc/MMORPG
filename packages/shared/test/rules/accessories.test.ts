// (G7.193 · ทีม H 1 ม.ค. 2027) เครื่องประดับ 31 ชิ้น: ข้อมูลตรงทะเบียน ทอย 5 เกรด พลังเฉพาะส้ม เซ็ต 3/4/5 ดรอปประจำแมพ ราคา น้ำหนัก และของเดิมในเซฟ
// โอกาสทุกแถวของ 319 โปรไฟล์เทียบก่อนและหลัง: node --import tsx coord/accessory-runtime-qa/check.mjs (ตัวตรวจรับของ Codex)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  ACCESSORIES, ACCESSORY_GRADES, ACCESSORY_SETS, NEW_ACCESSORIES, accessoryDrops, accessoryOf, accessoryPower, type AccessoryRow,
} from "../../src/data/accessories.ts";
import { ASSASSIN_SET_BY_ID, FIELD_GEAR, FOREST_GEAR, SETS, SET_BY_ID } from "../../src/data/field-catalog.ts";
import { activeEquipment, equipmentOf } from "../../src/data/equipment.ts";
import { ITEM, ITEM_TYPES, itemGrade } from "../../src/data/items.ts";
import { CAPS, MEADOW_GRADES, rollAccessoryQuality, rollForestQuality, rollMeadowQuality, type Quality } from "../../src/data/meadow-quality.ts";
import { SELL_PRICES, sellPriceOf } from "../../src/data/shop.ts";
import { MONSTER_TYPES, type DropChance } from "../../src/data/slime.ts";
import { fieldDrops } from "../../src/rules/assassin-drops.ts";
import { itemWeightOf } from "../../src/rules/bag-weight.ts";
import { dropOdds, pickDrop, pickOdds, rollDrops } from "../../src/rules/combat.ts";
import { withAccessories } from "../../src/rules/accessory-drops.ts";
import { isSoulGear } from "./soul-rows.ts";
import { gearSets, type SetKey } from "../../src/rules/gear-sets.ts";
import { activeGearTotals, type WornGear } from "../../src/rules/gear-stats.ts";
import { tradable } from "../../src/rules/tradable.ts";

interface Allocation { mapId: string; typeId: string; retireAmberPpm: number; add: { id: string; ppm: number }[]; rawNoDropAfterPpm: number }
const register = JSON.parse(readFileSync(new URL("../../../../data/Item/accessories-v1/catalog.json", import.meta.url), "utf8")) as { allocations: Allocation[] };
const GRADES = ACCESSORY_GRADES.map((g) => g.id);
const near = (a: number, b: number, what: string, by = 1e-10) => assert.ok(Math.abs(a - b) < by, `${what}: ${a} != ${b}`);
/** first = the grade draw · rest = every later draw */
const dice = (first: number, rest = 0.5) => { let n = 0; return () => (n++ ? rest : first); };
const worn = (itemTypeId: string, quality?: Quality): WornGear => ({ slot: "accessory-1", itemTypeId, ...(quality && { quality }) });
const plain = (id: string, grade: Quality["grade"] = "common", options: Quality["options"] = []): Quality => ({ version: 1, instanceId: id, grade, options });

test("G7.193 ไฟล์ข้อมูลในเกมตรงกับทะเบียนของ Codex ทุกตัวเลข", () => {
  const tool = fileURLToPath(new URL("../../../../tools/accessories/build-runtime.mjs", import.meta.url));
  assert.match(execFileSync(process.execPath, [tool, "--check"], { encoding: "utf8" }), /matches the register/);
  assert.equal(ACCESSORIES.length, 31);
  assert.equal(NEW_ACCESSORIES.length, 26);
  for (const a of ACCESSORIES) {
    assert.equal(ITEM_TYPES[a.id]?.name, a.name, a.id);
    assert.equal(ITEM_TYPES[a.id]!.maxStack, 1, a.id);
    assert.equal(itemGrade(a.id), a.id === ITEM.amberRing ? "epic" : "common", a.id);
    assert.equal(equipmentOf(a.id)?.minLevel, a.level, a.id);
  }
  // ไม่มีภาพสวมบนตัว จึงต้องไม่แทรกในเลขรูปลักษณ์ที่เซฟเก่าและห้องใช้
  assert.ok(FOREST_GEAR.every((g) => !accessoryOf(g.id)));
});

test("G7.193 ทอยเกรด 59/25/11/3/2 ได้ออปชัน 0/1/2/3/3 ไม่ซ้ำชนิด ครบ 31 ชิ้น", () => {
  for (const a of ACCESSORIES) {
    const count: Record<string, number> = {};
    for (let i = 0; i < 100; i++) {
      const q = rollAccessoryQuality(a.id, `q${i}`, dice((i + 0.5) / 100, (i * 0.37) % 1))!;
      count[q.grade] = (count[q.grade] ?? 0) + 1;
      assert.equal(q.options.length, MEADOW_GRADES[q.grade].count, a.id);
      assert.equal(new Set(q.options.map((o) => o.id)).size, q.options.length, a.id);
      assert.equal(q.instanceId, `q${i}`);
    }
    assert.deepEqual(GRADES.map((g) => count[g]), [59, 25, 11, 3, 2], a.id);
  }
});

test("G7.193 น้ำหนักชนิดออปชันตามประเภท และขนาดออปชันตามเลเวล", () => {
  const first = (id: string, u: number, size = 0) => { const draws = [0.7, u, size]; return rollAccessoryQuality(id, "x", () => draws.shift()!)!.options[0]!; };
  const share = (id: string) => {
    const n: Record<string, number> = {};
    for (let i = 0; i < 100; i++) { const o = first(id, (i + 0.5) / 100); n[o.id] = (n[o.id] ?? 0) + 1; }
    return n;
  };
  assert.deepEqual(share("acc-storm-seal"), { damage: 25, crit: 25, break: 20, hp: 15, mp: 10, guard: 5 });
  assert.deepEqual(share("acc-maple-fang"), { hp: 30, mp: 25, guard: 20, damage: 10, break: 10, crit: 5 });
  assert.deepEqual(share("acc-pine-bell"), { crit: 30, damage: 20, mp: 20, break: 15, hp: 10, guard: 5 });
  assert.deepEqual(share("acc-iron-spiral"), { break: 30, guard: 25, hp: 20, damage: 10, mp: 10, crit: 5 });
  // ดาเมจ 35/55/75 × ตัวคูณเลเวล 1 · 1.25 · 1.5 · 2
  const damage = (id: string, size: number) => { for (let i = 0; i < 100; i++) { const o = first(id, (i + 0.5) / 100, size); if (o.id === "damage") return o.value; } return 0; };
  assert.deepEqual(["ring.amber", "acc-crystal-prism", "acc-maple-fang", "acc-storm-seal"].map((id) => damage(id, 0)), [35, 44, 53, 70]);
  assert.deepEqual([0.64, 0.66, 0.96].map((u) => damage("ring.amber", u)), [35, 55, 75]);
});

test("G7.193 ห้าเกรดเฉพาะเครื่องประดับและราชสีห์เหมันต์: อุปกรณ์อื่นทอยทางเดิม ไม่ใช้ลูกเต๋าเพิ่ม และไม่เกินฟ้า", () => {
  const never = () => assert.fail("ห้ามทอย");
  for (const g of FIELD_GEAR) {
    if (accessoryOf(g.id)) { assert.equal(rollForestQuality(g.id, "x", never), undefined, g.id); continue; }
    assert.equal(rollAccessoryQuality(g.id, "x", never), undefined, g.id);
    const top = rollForestQuality(g.id, "x", dice(0.9999))!;
    assert.equal(top.grade, /^(fg-warrior|sv-assassin|ec-berserker|wc-lion|wc-drake|pb40|sr-45|sr-50)-/.test(g.id) ? "legendary" : "rare", g.id);
  }
  assert.equal(rollMeadowQuality(ITEM.amberRing, "x", never), undefined);
  assert.equal(rollAccessoryQuality(ITEM.slimeJelly, "x", never), undefined);
});

test("G7.193 ของเดิมในเซฟ: แหวนอำพันไม่มีเกรดและแหวนบอสที่ทอยแล้วได้พลังเท่าเดิมทุกค่า", () => {
  // ค่าที่เขียนไว้ตรงนี้คือค่าจากเกมก่อน G7.193
  const before: [string, Quality | undefined, object][] = [
    [ITEM.amberRing, undefined, { hp: 25, mp: 15, vit: 2, luk: 2, bonus: undefined, window: undefined }],
    ["oakheart-sovereign-ring", plain("a"), { hp: 60, mp: 35, vit: 4, luk: 3, bonus: { break: 300 }, window: undefined }],
    ["guardian-pendant", plain("b", "rare", [{ id: "crit", value: 83 }, { id: "hp", value: 12 }]), { hp: 82, mp: 40, vit: 5, luk: 4, bonus: { crit: 233, hp: 12 }, window: undefined }],
    ["fsq-ring", plain("c", "uncommon", [{ id: "mp", value: 8 }]), { hp: 85, mp: 58, vit: 6, luk: 5, bonus: { mp: 8 }, window: 5 }],
    ["wtfb-ring", plain("d", "uncommon", [{ id: "guard", value: 60 }]), { hp: 100, mp: 60, vit: 7, luk: 6, bonus: { guard: 60 }, window: 6 }],
  ];
  for (const [id, quality, want] of before) {
    const t = activeGearTotals([worn(id, quality)], "warrior");
    assert.deepEqual({ hp: t.hp, mp: t.mp, vit: t.stats.vit, luk: t.stats.luk, bonus: t.bonus, window: t.breakWindowPct }, want, id);
  }
});

test("G7.193 แหวนบอสเก่าที่ทอยเกรดไว้แล้ว: ทุกออปชันที่เกมเดิมทอยได้ยังนับครบ ทุกอาชีพ", () => {
  // ตารางทอยเดิมของช่องเครื่องประดับ: HP MP ลดเจ็บ คริติคอล อย่างละ 3 ค่า คูณ 1.5 (เลเวล 15 ขึ้นไป) · ขาว 0 เขียว 1 ฟ้า 2 บรรทัด
  const values = { hp: [6, 9, 12], mp: [5, 6, 8], guard: [30, 45, 60], crit: [38, 60, 83] } as const;
  const lines = (Object.keys(values) as (keyof typeof values)[]).flatMap((id) => values[id].map((value) => ({ id, value })));
  const old: Quality[] = [plain("w"), ...lines.map((o) => plain("g", "uncommon", [o])), ...lines.flatMap((a) => lines.filter((b) => b.id !== a.id).map((b) => plain("r", "rare", [a, b])))];
  assert.equal(old.length, 1 + 12 + 108);
  for (const id of ["wtfb-ring", "fsq-ring", "guardian-pendant", "oakheart-sovereign-ring"]) for (const role of ["warrior", "mage", "archer", "assassin", "cleric"] as const) {
    const base = activeGearTotals([worn(id, plain("base"))], role);
    for (const quality of old) {
      const t = activeGearTotals([worn(id, JSON.parse(JSON.stringify(quality)) as Quality)], role);
      assert.deepEqual([t.hp - (t.bonus?.hp ?? 0), t.mp - (t.bonus?.mp ?? 0), t.stats], [base.hp - (base.bonus?.hp ?? 0), base.mp - (base.bonus?.mp ?? 0), base.stats], id);
      for (const { id: key, value } of quality.options) assert.equal((t.bonus?.[key] ?? 0) - (base.bonus?.[key] ?? 0), value, `${id} ${key}`);
    }
  }
});

test("G7.193 พลังเฉพาะมีเฉพาะสีส้ม คิดจากเกรดทุกครั้งโดยไม่เก็บในเซฟ และรวมครั้งเดียวในเพดาน", () => {
  for (const a of ACCESSORIES) {
    for (const grade of GRADES) {
      const extra = { ...accessoryPower(a.id, grade) };
      for (const [k, v] of Object.entries(a.passive ?? {})) if (k in extra) extra[k as keyof typeof extra]! -= v;
      const own = Object.fromEntries(Object.entries(extra).filter(([, v]) => v));
      assert.deepEqual(own, grade === "legendary" ? a.orange.power : {}, `${a.id} ${grade}`);
    }
  }
  assert.deepEqual(accessoryPower("hw-maple-saber", "legendary"), {});
  const spiral = activeGearTotals([worn("acc-iron-spiral", plain("s", "legendary", [{ id: "break", value: 240 }]))], "warrior");
  assert.equal(spiral.bonus!.break, 240 + 110);
  const over = activeGearTotals([worn("oakheart-sovereign-ring", plain("o", "rare", [{ id: "break", value: 600 }]))], "warrior");
  assert.equal(over.bonus!.break, CAPS.break);
  // HP และ MP เฉพาะของส้มเข้าค่ารวมของตัวละครด้วย
  const heart = (grade: Quality["grade"]) => activeGearTotals([worn("acc-amber-root", plain("h", grade))], "mage");
  assert.equal(heart("legendary").hp - heart("epic").hp, 16);
});

/** ชุดครบ 4 กลุ่มของอาชีพนี้ · ไม่ครบ = undefined */
function outfit(set: string, role: "warrior" | "mage" | "archer" | "assassin" | "cleric"): WornGear[] | undefined {
  const parts = new Map<string, WornGear>();
  for (const [id, family] of Object.entries(ASSASSIN_SET_BY_ID)) {
    const d = equipmentOf(id)!;
    if (family !== set || d.slot === "accessory-1" || !activeEquipment(d.slot, id, role)) continue;
    parts.set(d.slot.endsWith("-hand") ? "hand" : d.slot, { slot: d.slot, itemTypeId: id });
  }
  const list = ["head", "body", "legs", "hand"].map((g) => parts.get(g));
  return list.every(Boolean) ? (list as WornGear[]) : undefined;
}

test("G7.193 เซ็ตเปิดที่ 3/4/5 หรือ 3/4 ประดับขาวนับเท่าส้ม และมือนับครั้งเดียว", () => {
  const body = outfit("maple", "warrior")!;
  const on = (rows: WornGear[]) => gearSets(rows, "maple", "warrior");
  assert.equal(on(body.slice(0, 2)).active, null);
  assert.deepEqual(on(body.slice(0, 3)).bonus, { damage: 100 });
  assert.deepEqual(on(body).bonus, { damage: 100, crit: 75, break: 150 });
  for (const grade of ["common", "legendary"] as const) {
    const five = on([...body, worn("acc-maple-fang", plain("m", grade))]);
    assert.deepEqual([five.active, five.counts.maple], ["maple", 5]);
    assert.deepEqual(five.bonus, { damage: 150, crit: 75, break: 150 });
  }
  // ประดับแทนส่วนที่ขาดได้: เสื้อ กางเกง และประดับ = 3 ส่วน
  assert.equal(on([...body.slice(1, 3), worn("acc-maple-fang")]).active, "maple");
  const hands = ["hw-maple-saber", "hw-maple-wall"].map((id) => ({ slot: equipmentOf(id)!.slot, itemTypeId: id }));
  assert.equal(on(hands).counts.maple, 1);
  // ประดับของเซ็ตอื่นไม่นับ
  assert.equal(on([...body, worn("acc-crystal-prism")]).counts.maple, 4);
});

test("G7.225 Jade Seal: ring completes five groups, duplicate ring does not double count", () => {
  const body = outfit("jadeseal", "cleric")!;
  assert.ok(body);
  const on = (rows: WornGear[]) => gearSets(rows, "jadeseal", "cleric");
  assert.equal(on(body.slice(0, 2)).active, null);
  assert.deepEqual(on(body.slice(0, 3)).bonus, { hp: 34, mp: 24 });
  assert.deepEqual(on(body).bonus, { hp: 34, mp: 24, break: 215, guard: 95 });
  const ring = worn("acc-jade-sky", plain("jade"));
  for (const slot of ["accessory-1", "accessory-2"] as const) {
    const five = on([...body, { ...ring, slot }]);
    assert.equal(five.counts.jadeseal, 5);
    assert.deepEqual(five.bonus, { hp: 34, mp: 32, break: 215, guard: 130 });
  }
  assert.equal(on([...body, ring, { ...ring, slot: "accessory-2" }]).counts.jadeseal, 5);
});

test("G7.225 Solar Scribe: existing ring completes the five-piece Mage set", () => {
  const body = outfit("solarscribe", "mage")!;
  assert.ok(body);
  const on = (rows: WornGear[]) => gearSets(rows, "solarscribe", "mage");
  assert.equal(on(body.slice(0, 2)).active, null);
  assert.deepEqual(on(body.slice(0, 3)).bonus, { hp: 30, mp: 22 });
  assert.deepEqual(on(body).bonus, { hp: 30, mp: 22, crit: 75, break: 175 });
  const ring = worn("acc-sun-stone", plain("sun"));
  for (const slot of ["accessory-1", "accessory-2"] as const) {
    const five = on([...body, { ...ring, slot }]);
    assert.equal(five.counts.solarscribe, 5);
    assert.deepEqual(five.bonus, { hp: 30, mp: 34, crit: 75, break: 175, damage: 85 });
  }
  assert.equal(on([...body, ring, { ...ring, slot: "accessory-2" }]).counts.solarscribe, 5);
});

test("G7.193 เซ็ตมีดคู่เก่า 6 ตระกูลยังเป็น 2/3 และไม่ถูกเซ็ตที่ยังไม่ครบขั้นบัง", () => {
  const old = ACCESSORY_SETS.filter((s) => s.waitsForHead).map((s) => s.id);
  assert.deepEqual(old, ["traveler", "tracker", "training", "wolf", "moon", "wasp"]);
  for (const s of ACCESSORY_SETS) {
    assert.deepEqual(SETS[s.id as SetKey].tiers.map((t) => t.count), s.id==="rimelion"||s.id==="mirrorfang" ? [4,5,6] : old.includes(s.id) ? [2, 3] : s.accessoryId ? [3, 4, 5] : [3, 4], s.id);
    if (s.accessoryId) assert.equal(SET_BY_ID[s.accessoryId], s.id);
  }
  const knife = Object.keys(ASSASSIN_SET_BY_ID).find((id) => ASSASSIN_SET_BY_ID[id] === "wolf" && equipmentOf(id)?.hand === "dagger")!;
  const rows: WornGear[] = [
    { slot: "right-hand", itemTypeId: knife }, { slot: "body", itemTypeId: ITEM.azureWolfOutfit },
    { slot: "legs", itemTypeId: "hw-maple-legs" }, worn("acc-maple-fang"),
  ];
  assert.ok(equipmentOf("hw-maple-legs"));
  const got = gearSets(rows, "maple", "assassin");
  assert.deepEqual([got.counts.maple, got.counts.wolf, got.active], [2, 2, "wolf"]);
  assert.deepEqual(got.bonus, { hp: 8 });
});

// own = the table with accessories only · table = the live one, where a Soul Binder piece may have come in after them (G5.243, soul-drops.test.ts)
const live = register.allocations.map((a) => ({ ...a, monster: MONSTER_TYPES[a.typeId]!, own: withAccessories(a.mapId, a.typeId, MONSTER_TYPES[a.typeId]!.drops), table: fieldDrops(a.mapId, MONSTER_TYPES[a.typeId]!) }));
const nothing = (rows: readonly DropChance[]) => 1 - [...pickOdds(rows).values()].reduce((x, y) => x + y, 0);
const isAccessoryRow = (d: DropChance) => !!accessoryOf(d.itemTypeId);

test("G7.193 ดรอปเฉพาะมอนท้องถิ่น 22 แมพ 386 โปรไฟล์ และใช้เฉพาะส่วนที่เดิมไม่ตกของ", () => {
  assert.equal(live.length, 386); // G6.104 ซากนครสุริยศิลา +18
  assert.equal(new Set(live.map((a) => a.mapId)).size, 22);
  for (const a of live) {
    near(nothing(a.own), a.rawNoDropAfterPpm / 1e6, `${a.typeId} ส่วนที่ไม่ตก`, 1.1e-6);
    // ของ Soul Binder ใช้ส่วนที่ไม่ตกได้ไม่เกินโอกาสของชิ้นตัวเอง
    const soul = a.table.find((d) => isSoulGear(d.itemTypeId))?.chance ?? 0, used = nothing(a.own) - nothing(a.table);
    assert.ok(used > -1e-9 && used <= soul + 1e-9, `${a.typeId}: ${used} / ${soul}`);
    const got = Object.fromEntries([...dropOdds(a.table, a.monster.level)].filter(([id]) => accessoryOf(id)));
    const want = Object.fromEntries(a.add.map(({ id, ppm }) => [id, ppm / 1e6]));
    if (a.mapId === "meadow-01") want[ITEM.amberRing] = 0.0005;
    assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort(), a.typeId);
    for (const [id, p] of Object.entries(want)) near(got[id]!, p, `${a.typeId} ${id}`);
  }
  for (const a of NEW_ACCESSORIES) {
    const maps = new Set(live.filter((l) => l.table.some((d) => d.itemTypeId === a.id)).map((l) => l.mapId));
    assert.deepEqual([...maps], a.stage === "new" ? [a.mapId] : [], a.id);
  }
});

test("G7.193 แมพที่ยืมมอนทุ่งใบอ่อนไม่ตกเครื่องประดับเลย และของอื่นเรทเท่าเดิม", () => {
  for (const a of ACCESSORIES.filter((x) => x.stage === "future-map")) for (const key of ["slime.leaf", "goblin.rookie"]) {
    const m = MONSTER_TYPES[key]!;
    assert.deepEqual(accessoryDrops(a.mapId, key), []);
    const got = dropOdds(fieldDrops(a.mapId, m), m.level);
    for (const [id, p] of dropOdds(m.drops, m.level)) near(got.get(id) ?? 0, accessoryOf(id) ? 0 : p, `${a.mapId} ${id}`);
  }
});

test("G7.193 ตารางที่สุ่มแยกแถว: ประดับออกเมื่อไม่มีของอื่นชนะเท่านั้น โอกาสพอดี ทั้งคนเดียวและปาร์ตี้", () => {
  // (G7.214) ตารางก่อนใส่ของ Soul Binder: ตัวที่มีของอาชีพนี้แปลงเป็นสุ่มครั้งเดียวแล้ว ข้อนี้ตรวจวิธีใส่ประดับในตารางสุ่มแยกแถว
  const mixed = live.map((a) => ({ ...a, table: a.own })).filter((a) => a.table[0]!.selection !== "exclusive" && a.table[0]!.itemTypeId.startsWith("hw-"));
  assert.ok(mixed.length >= 6);
  for (const a of mixed) {
    const base = a.table.filter((d) => !isAccessoryRow(d));
    for (const factor of [1, 0.55, 0.22]) {
      const scale = (rows: readonly DropChance[]) => rows.map((r) => ({ ...r, chance: r.chance * factor }));
      const [now, old] = [pickOdds(scale(a.table)), pickOdds(scale(base))].map((m) => new Map([...m].map(([r, p]) => [r.itemTypeId, p])));
      for (const [id, p] of old!) near(now!.get(id)!, p, `${a.typeId} ×${factor} ${id}`);
      near(now!.get("acc-maple-fang")!, 0.0001 * factor, `${a.typeId} ×${factor}`);
      // ลูกเต๋าจริง: ทุกแถวเดิมพลาด แล้วทอยอีกครั้งในส่วนที่เหลือ
      const left = 1 - [...old!.values()].reduce((x, y) => x + y, 0);
      const rows = scale(a.table);
      const roll = (last: number) => { let n = rows.filter((r) => r.pool !== "mapRare").length + 1; return pickDrop(rows, () => (n-- > 0 ? 0.999999 : last))?.itemTypeId; };
      assert.equal(roll((0.0001 * factor) / left - 1e-9), "acc-maple-fang");
      assert.equal(roll((0.0001 * factor) / left + 1e-9), undefined);
    }
  }
});

test("G7.193 มอน 1 ตัวได้ไม่เกิน 1 ชิ้น และประดับไม่ถูกลดตามเพดานอุปกรณ์", () => {
  const a = live.find((l) => l.mapId === "plum-ridge-01")!;
  const before = a.table.filter((d) => !isAccessoryRow(d)).reduce((n, d) => n + d.chance, 0);
  assert.deepEqual(rollDrops(a.table, () => before + 0.00005, a.monster.level), [{ itemTypeId: "acc-plum-stone", qty: 1 }]);
  assert.deepEqual(rollDrops(a.table, () => before + 0.00015, a.monster.level), []);
});

test("G7.193 ราคาและน้ำหนักใช้กติกาที่มีอยู่: ของหายากประจำแมพที่สวมได้เลเวลเดียวกัน และ 3 WT", () => {
  const price = (a: AccessoryRow) => sellPriceOf(a.id);
  const worth: Record<number, string> = { 10: "hw-moss-crown", 15: "hw-gate-lantern", 20: "fs-sun-band", 25: "wt-diadem", 30: "cc-diadem", 35: "wb-diadem", 40: "ag-diadem" };
  for (const a of NEW_ACCESSORIES) {
    assert.equal(itemWeightOf(a.id), 3, a.id);
    if (worth[a.level]) assert.equal(price(a), sellPriceOf(worth[a.level]!), a.id);
    else if (a.id==="acc-whitecrown") assert.equal(price(a),2288,a.id);
    else if (a.id==="acc-shadow-veil"||a.id==="acc-ember-core") assert.equal(price(a),1760,a.id);
    else if (a.level === 45) assert.equal(price(a), 1600, a.id); // 1,400 × ดาบ Lv.45 ÷ ดาบ Lv.40
    else assert.ok(!Object.hasOwn(SELL_PRICES, a.id) && !tradable(a.id), a.id);
    if (a.stage === "new") assert.ok(tradable(a.id), a.id);
  }
  assert.deepEqual([ITEM.amberRing, "oakheart-sovereign-ring", "guardian-pendant", "fsq-ring", "wtfb-ring"].map((id) => sellPriceOf(id)), [150, 2500, 3200, 4200, 5200]);
});
