// (G7.129 · แชมป์ 27 ธ.ค.) เทียบอุปกรณ์ที่ชี้กับชิ้นที่ใส่อยู่: ตัวตัดสิน แถวสองฝั่ง โบนัสเซต และเครื่องหมาย ▲
// ค่าที่คาดคิดจาก noviceCombat + activeGearTotals ตามทางของเซิร์ฟเวอร์ (room-growth.ts noviceGear) ไม่พิมพ์ตัวเลขเอง
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { StatBlock } from "@upclass/shared";
import { sightBonus, SIGHT } from "@upclass/shared/data/archer.ts";
import { EQUIPMENT_ITEM_IDS, allowsEquipment, equipmentOf, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { SETS, SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { OPTIONS, meadowLevel, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { FIELD_ATTRIBUTES } from "@upclass/shared/data/training.ts";
import { activeGearTotals, gearCombat, type WornGear } from "@upclass/shared/rules/gear-stats.ts";
import { noviceCombat, noviceStats, type NoviceCombat } from "@upclass/shared/rules/novice.ts";
import { GearComparer, MAX_CHANGES, compareKey, judge, type CompareContext, type CompareLine, type CompareWorn } from "../src/logic/gear-compare.ts";
import { NOVICE_OPTION_LIVE } from "../src/logic/novice-live.ts";
import { TH } from "../src/logic/text-th.ts";

type Job = "novice" | "warrior" | "mage" | "archer" | "cleric";
const T = TH.compare;
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
let serial = 0;
const quality = (...options: Quality["options"]): Quality => ({ version: 1, instanceId: `q${++serial}`, grade: "rare", options });
const wear = (itemTypeId: string, more: Partial<CompareWorn> = {}): CompareWorn => ({ slot: equipmentOf(itemTypeId)!.slot, itemTypeId, stackId: `worn-${itemTypeId}`, name: itemTypeId, ...more });

/** ค่าที่เซิร์ฟเวอร์คิดเมื่อสวมชุดนี้ (seatCombatStats ของทาง Novice) */
function serverCombat(level: number, job: Job, added: Partial<StatBlock>, worn: readonly WornGear[], sight = 0): NoviceCombat {
  const t = activeGearTotals(worn, job);
  return noviceCombat(level, job, { ...added, dex: (added.dex ?? 0) + sight }, { atk: t.atk, matk: t.matk, def: t.def, hp: t.hp, mp: t.mp, mdef: t.mdef, stats: t.stats });
}

/** ตัวละครแบบที่หน้าต่างได้จากเซิร์ฟเวอร์ (S2C.growth) */
function character(job: Job, level: number, equipped: CompareWorn[], added: Partial<StatBlock> = {}, skillRanks: Record<string, number> = {}, sightDex = 0): CompareContext {
  const stats = noviceStats({ ...added, dex: (added.dex ?? 0) + sightDex }, job);
  const t = activeGearTotals(equipped, job);
  for (const id of STAT_IDS) stats[id] += t.stats[id];
  return { equipped, equipmentClass: job as EquipmentClass, level, source: { level, jobId: job, stats, skillRanks, combat: serverCombat(level, job, added, equipped, sightDex), sightDex } };
}

const gearFor = (role: Job, slot: string) => EQUIPMENT_ITEM_IDS.filter((id) => equipmentOf(id)!.slot === slot && allowsEquipment(equipmentOf(id)!, role));
const SLOTS = ["right-hand", "left-hand", "head", "body", "legs"];

test("G7.129 ผลเทียบตรงกับค่าที่เซิร์ฟเวอร์คิดหลังสวมจริง ทุกคู่ชิ้น ทุกช่อง ทุกอาชีพ", () => {
  let pairs = 0;
  for (const job of ["novice", "warrior", "mage", "archer", "cleric"] as const) for (const slot of SLOTS) {
    // (G7.156) Cleric ตีด้วยเวทเหมือน Mage: เทียบพลังโจมตีเวทและเจาะเกราะเวท
    const caster = job === "mage" || job === "cleric";
    const ids = gearFor(job, slot);
    for (const from of ids) {
      const worn = wear(from, FIELD_ATTRIBUTES[from] ? { quality: quality({ id: "hp", value: 6 }) } : { forgeLevel: 2 });
      const ctx = character(job, 60, [worn], { str: 3, vit: 4, int: 2, dex: 5 });
      const comparer = new GearComparer(ctx);
      for (const to of ids) {
        const line = { itemTypeId: to, name: to, ...(FIELD_ATTRIBUTES[to] ? { quality: quality({ id: "mp", value: 4 }) } : {}) };
        const got = comparer.compare(line);
        assert.ok(got?.verdict, `${job} ${from} → ${to}`);
        const a = ctx.source!.combat as NoviceCombat, b = serverCombat(60, job, { str: 3, vit: 4, int: 2, dex: 5 }, [{ slot, ...line }]);
        const keys = [caster ? "matk" : "atk", "maxHp", "def", "maxMp", "critPct", "critDamagePct", "attackSpeedPct", "dodgePct", caster ? "magicPenetrationPct" : "penetrationPct", "castSpeedPct"] as const;
        const diff = keys.map((k) => Math.round((b[k] - a[k]) * 100));
        const up = diff.some((d) => d > 0), down = diff.some((d) => d < 0);
        const kind = got.verdict.kind;
        if (up && !down) assert.equal(kind, "better", `${job} ${from} → ${to}`);
        else if (down && !up) assert.equal(kind, "worse", `${job} ${from} → ${to}`);
        else if (!up) assert.equal(kind, "same", `${job} ${from} → ${to}`);
        else assert.ok(["better-overall", "worse-overall", "mixed"].includes(kind), `${job} ${from} → ${to} ${kind}`);
        assert.ok(got.verdict.gains.length + got.verdict.losses.length <= MAX_CHANGES);
        assert.equal(got.verdict.gains.length > 0, up);
        assert.equal(got.verdict.losses.length > 0, down, "มีค่าที่เสีย ต้องบอกเสมอ");
        pairs++;
      }
    }
  }
  assert.ok(pairs > 1000, String(pairs));
});

test("G7.129 สัญลักษณ์และคำบอกผลเสมอ ไม่ใช้สีอย่างเดียว · ค่าบนแถบเรียงโจมตี เลือด ป้องกัน แล้วค่าที่เปลี่ยนมากสุด", () => {
  const base = { atk: 100, maxHp: 1000, def: 50, critPct: 5, critDamagePct: 150, attackSpeedPct: 100, dodgePct: 0, maxMp: 100 };
  const better = judge(base, { ...base, atk: 105, maxHp: 1004, attackSpeedPct: 100.6 }, 20);
  assert.equal(better.title, "▲ ดีกว่าที่ใส่อยู่");
  assert.deepEqual(better.gains, ["โจมตี +5", "เลือด +4", "ตีไว +0.6%"]);
  assert.deepEqual(better.losses, []);
  assert.equal(judge(base, { ...base, def: 49 }, 20).title, "▼ ด้อยกว่าที่ใส่อยู่");
  assert.equal(judge(base, { ...base }, 20).title, "= เท่ากัน");
  // ตี +10% ความทน −0.3% = ดีกว่าโดยรวม และยังบอกที่เสีย
  const overall = judge(base, { ...base, atk: 110, maxHp: 997 }, 20);
  assert.equal(overall.title, "▲ ดีกว่าโดยรวม");
  assert.deepEqual([overall.gains, overall.losses], [["โจมตี +10"], ["เลือด -3"]]);
  assert.equal(judge(base, { ...base, atk: 90, maxHp: 1003 }, 20).title, "▼ ด้อยกว่าโดยรวม");
  // ห่างไม่เกิน 2 = เด่นคนละด้าน
  assert.equal(judge(base, { ...base, atk: 105, maxHp: 960 }, 20).title, "● เด่นคนละด้าน");
  // เปลี่ยนเกิน 4 ค่าและค่าที่เสียเป็นค่ารอง: ค่าที่เสียยังอยู่บนแถบ
  const many = judge(base, { ...base, atk: 110, maxHp: 1100, def: 60, attackSpeedPct: 110, critPct: 9, dodgePct: 3, maxMp: 99 }, 20);
  assert.equal(many.gains.length + many.losses.length, MAX_CHANGES);
  assert.deepEqual(many.losses, ["มานา -1"]);
  for (const t of [T.better, T.worse, T.betterOverall, T.worseOverall, T.mixed, T.same, T.betterThanNone, T.sameAsNone]) assert.match(t, /^[▲▼●=] \S/);
});

test("G7.129 แถวสองฝั่งเรียงเหมือนกัน · มีฝั่งเดียวอีกฝั่งเป็น – · เท่ากันบอกว่าเท่ากัน", () => {
  const [a, b] = gearFor("archer", "right-hand").filter((id) => FIELD_ATTRIBUTES[id]);
  const worn = wear(a!, { quality: quality({ id: "crit", value: 40 }) });
  const got = new GearComparer(character("archer", 60, [worn])).compare({ itemTypeId: b!, name: b!, quality: quality({ id: "guard", value: 30 }) })!;
  const row = (key: string) => got.rows.find((r) => r.key === key)!;
  assert.deepEqual([row("crit").left, row("crit").right], ["0.4%", "–"]);
  assert.deepEqual([row("guard").left, row("guard").right, row("guard").chip], ["–", "0.3%", { text: "▲ 0.3%", tone: "up" }]);
  assert.equal(got.rows[0]!.key, "atk");
  assert.equal(new Set(got.rows.map((r) => r.key)).size, got.rows.length);
  for (const r of got.rows) {
    if (r.left === r.right) assert.deepEqual(r.chip, { text: "เท่ากัน", tone: "same" });
    else if (r.chip.tone !== "off") assert.match(r.chip.text, /^[▲▼] [\d.]+%?$/);
  }
});

test("G7.129 กล่องเดียวแบบเดิม: ไม่ใช่อุปกรณ์ · อาชีพใส่ไม่ได้ · ชี้ชิ้นที่ใส่อยู่เอง · ยังไม่รู้อาชีพ", () => {
  const bow = gearFor("archer", "right-hand")[0]!, sword = gearFor("warrior", "right-hand")[0]!;
  const q = quality();
  const ctx = character("archer", 60, [wear(bow, { stackId: "s1", quality: q })]);
  const c = new GearComparer(ctx);
  assert.equal(c.compare({ itemTypeId: ITEM.hpPotionS, name: "ยา" }), undefined);
  assert.equal(c.compare({ itemTypeId: sword, name: sword }), undefined);
  assert.equal(c.compare({ itemTypeId: bow, name: bow, stackId: "s1" }), undefined);
  assert.equal(c.compare({ itemTypeId: bow, name: bow, quality: q }), undefined);
  assert.ok(c.compare({ itemTypeId: bow, name: bow, stackId: "s2" }));
  assert.equal(new GearComparer({ equipped: [] }).compare({ itemTypeId: bow, name: bow }), undefined);
});

test("G7.129 ช่องว่าง · เลเวลไม่ถึง · ชิ้นเก่าของอาชีพอื่นไม่นับค่า", () => {
  const bows = gearFor("archer", "right-hand").sort((a, b) => equipmentOf(a)!.minLevel - equipmentOf(b)!.minLevel);
  const best = bows.at(-1)!;
  const none = new GearComparer(character("archer", 60, [])).compare({ itemTypeId: best, name: best })!;
  assert.equal(none.worn, undefined);
  assert.equal(none.verdict!.title, "▲ ใส่แล้วเก่งขึ้น");
  assert.ok(none.rows.every((r) => r.left === "–"));
  const low = new GearComparer(character("archer", 10, [])).compare({ itemTypeId: best, name: best })!;
  assert.equal(low.levelNote, `ใส่ได้ที่ Lv. ${equipmentOf(best)!.minLevel}`);
  assert.ok(low.verdict);
  // เพิ่งเปลี่ยนอาชีพ: ดาบยังอยู่ในมือ แต่ Archer ไม่ได้ค่าจากดาบ
  const sword = gearFor("warrior", "right-hand").at(-1)!;
  const changed = new GearComparer(character("archer", 60, [wear(sword)])).compare({ itemTypeId: bows[0]!, name: bows[0]! })!;
  assert.equal(changed.wornInactive, true);
  assert.equal(changed.worn!.itemTypeId, sword);
  assert.ok(changed.rows.every((r) => r.left === "–"));
  assert.ok(["better", "same"].includes(changed.verdict!.kind));
});

test("G7.129 โบนัสเซตที่ได้ เสีย และลดขั้น บอกชื่อเซตทุกเซต", () => {
  let steps = 0;
  for (const key of Object.keys(SETS) as (keyof typeof SETS)[]) {
    const counts = SETS[key].tiers.map((t) => t.count), first = counts[0]!;
    for (const job of ["warrior", "mage", "archer"] as const) {
      const pick = (slot: string) => gearFor(job, slot).find((id) => SET_BY_ID[id] === key);
      const other = (slot: string) => gearFor(job, slot).find((id) => !Object.hasOwn(SET_BY_ID, id))!;
      const ids = [...SLOTS, "accessory-1"].map(pick).filter((x): x is string => !!x);
      const parts = ids.filter((id, i) => ids.findIndex((o) => equipmentOf(o)!.slot.endsWith("-hand") === equipmentOf(id)!.slot.endsWith("-hand") && (equipmentOf(id)!.slot.endsWith("-hand") || o === id)) === i);
      if (parts.length < first) continue;
      const open = parts.slice(0, first), last = open.at(-1)!, slot = equipmentOf(last)!.slot;
      const swap = other(slot);
      if (!swap) continue;
      const name = SETS[key].name;
      // (G7.205) ช่องประดับ 2 มีชิ้นแรงกว่าอยู่แล้ว ชิ้นใหม่จึงแทนชิ้นของเซ็ตในช่อง 1 · ช่อง 2 ว่าง = ไม่เสียเซ็ต
      const second = (id: string) => equipmentOf(id)!.slot === "accessory-1"
        ? [wear(id, { slot: "accessory-2", stackId: "second", quality: quality({ id: "damage", value: 500 }, { id: "hp", value: 100 }, { id: "mp", value: 65 }) })] : [];
      if (slot === "accessory-1") assert.deepEqual(new GearComparer(character(job, 60, open.map((i) => wear(i)))).compare({ itemTypeId: swap, name: swap })!.sets, [], `${key} ${job}`);
      const lost = new GearComparer(character(job, 60, [...open.map((i) => wear(i)), ...second(swap)])).compare({ itemTypeId: swap, name: swap })!;
      assert.deepEqual(lost.sets, [{ text: `เสียโบนัสเซต${name}`, tone: "down" }], `${key} ${job}`);
      const gained = new GearComparer(character(job, 60, [...open.slice(0, -1).map((i) => wear(i)), wear(swap)])).compare({ itemTypeId: last, name: last })!;
      assert.deepEqual(gained.sets, [{ text: `ได้โบนัสเซต${name} ครบ ${first}`, tone: "up" }], `${key} ${job}`);
      // ทุกขั้นถัดไป (G7.193 รวมชิ้นที่ 5 เครื่องประดับ): ถอดหนึ่งส่วนลดลงหนึ่งขั้น
      for (const count of counts.slice(1)) {
        if (parts.length < count) continue;
        const plain = other(equipmentOf(parts[count - 1]!)!.slot);
        if (!plain) continue;
        const dropped = new GearComparer(character(job, 60, [...parts.slice(0, count).map((i) => wear(i)), ...second(plain)])).compare({ itemTypeId: plain, name: plain })!;
        assert.deepEqual(dropped.sets, [{ text: `โบนัสเซต${name}เหลือแค่ครบ ${count - 1}`, tone: "down" }], `${key} ${job} ${count}`);
        steps++;
      }
    }
  }
  assert.ok(steps >= 60, `${steps}`);
});

test("G7.129 โบนัสเซตที่เป็นเลือดเข้าค่าของตัวละคร ไม่ใช่แค่ข้อความ", () => {
  const [hand, legs, body] = ["left-hand", "legs", "body"].map((slot) => gearFor("warrior", slot).find((id) => SET_BY_ID[id] === "slate"));
  if (!hand || !legs || !body) return assert.fail("ไม่พบเซตเกล็ดศิลาของ Warrior");
  const bare = new GearComparer(character("warrior", 60, [])).compare({ itemTypeId: body, name: body })!;
  const withSet = new GearComparer(character("warrior", 60, [wear(hand), wear(legs)])).compare({ itemTypeId: body, name: body })!;
  const hp = (list: string[]) => Number(list.find((t) => t.startsWith("เลือด"))?.split("+")[1] ?? 0);
  assert.equal(hp(withSet.verdict!.gains) - hp(bare.verdict!.gains), SETS.slate.tiers[0]!.bonus.hp);
});

test("G7.129 เครื่องหมาย ▲: เฉพาะของที่ใส่ได้ตอนนี้และดีกว่า · ตรงกับแถบสรุปทุกชิ้น", () => {
  const worn = gearFor("archer", "right-hand")[0]!;
  for (const level of [10, 30, 60]) {
    const c = new GearComparer(character("archer", level, [wear(worn)]));
    for (const id of EQUIPMENT_ITEM_IDS) {
      const line = { itemTypeId: id, name: id };
      const can = allowsEquipment(equipmentOf(id)!, "archer") && equipmentOf(id)!.minLevel <= level;
      const tone = c.compare(line)?.verdict?.tone;
      assert.equal(c.upgrade(line), can && tone === "up", id);
      assert.equal(c.upgrade(line), can && tone === "up", "ครั้งที่สองจากที่จำไว้");
    }
  }
  const c = new GearComparer(character("archer", 60, [wear(worn)]));
  assert.equal(c.upgrade(undefined), false);
  assert.equal(c.upgrade({ itemTypeId: ITEM.hpPotionS, name: "ยา" }), false);
  // ของมีระดับคุณภาพใช้เลเวลของระดับคุณภาพ
  const rolled = gearFor("archer", "body").find((id) => FIELD_ATTRIBUTES[id])!;
  const low = new GearComparer(character("archer", meadowLevel(rolled) - 1, []));
  assert.equal(low.upgrade({ itemTypeId: rolled, name: rolled, quality: quality() }), false);
});

test("G7.129 เนตรเวหา: DEX นับเมื่อถือธนู · เปลี่ยนจากดาบเก่าเป็นธนูจึงได้ DEX ส่วนนี้ด้วย", () => {
  const bow = gearFor("archer", "right-hand")[0]!, bow2 = gearFor("archer", "right-hand")[1]!, sword = gearFor("warrior", "right-hand")[0]!;
  const ranks = { [SIGHT.id]: 5 }, sight = sightBonus(5);
  const attack = (g: string[]) => Number(g.find((t) => t.startsWith("โจมตี"))?.split("+")[1] ?? 0);
  const from = new GearComparer(character("archer", 60, [wear(sword)], {}, ranks, 0)).compare({ itemTypeId: bow, name: bow })!;
  const want = serverCombat(60, "archer", {}, [{ slot: "right-hand", itemTypeId: bow }], sight).atk - serverCombat(60, "archer", {}, [{ slot: "right-hand", itemTypeId: sword }]).atk;
  assert.equal(attack(from.verdict!.gains), want);
  const swap = new GearComparer(character("archer", 60, [wear(bow)], {}, ranks, sight)).compare({ itemTypeId: bow2, name: bow2 })!;
  const step = serverCombat(60, "archer", {}, [{ slot: "right-hand", itemTypeId: bow2 }], sight).atk - serverCombat(60, "archer", {}, [{ slot: "right-hand", itemTypeId: bow }], sight).atk;
  assert.equal(attack(swap.verdict!.gains), Math.max(0, step), "ธนูต่อธนูไม่นับซ้ำ");
});

test("G7.129 ค่าในเครื่องยังไม่ตรงกับเซิร์ฟเวอร์ = เทียบค่าบนชิ้นได้ แต่ไม่ตัดสินและไม่ขึ้น ▲", () => {
  const [a, b] = gearFor("warrior", "right-hand");
  const ctx = character("warrior", 60, [wear(a!)]);
  const stale = new GearComparer({ ...ctx, source: { ...ctx.source!, combat: { ...ctx.source!.combat, atk: ctx.source!.combat.atk + 7 } } });
  const got = stale.compare({ itemTypeId: b!, name: b! })!;
  assert.equal(got.verdict, undefined);
  assert.ok(got.rows.length > 0);
  assert.equal(stale.upgrade({ itemTypeId: b!, name: b! }), false);
  assert.equal(new GearComparer({ ...ctx, source: undefined }).compare({ itemTypeId: b!, name: b! })!.verdict, undefined);
});

test("G7.129 ออปชั่นที่เซิร์ฟเวอร์ออนไลน์ยังไม่ใช้: แถวบอกว่ายังไม่มีผล ไม่ใช้ตัดสินว่าดีกว่า · เตือนเมื่อเซิร์ฟเวอร์เปลี่ยน", () => {
  const id = gearFor("archer", "right-hand").find((i) => FIELD_ATTRIBUTES[i])!;
  const c = new GearComparer(character("archer", 60, [wear(id, { quality: quality() })]));
  for (const key of Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]) {
    const got = c.compare({ itemTypeId: id, name: id, quality: quality({ id: key, value: 40 }) })!;
    assert.equal(got.verdict!.kind, NOVICE_OPTION_LIVE[key] ? "better" : "same", key);
    assert.equal(got.rows.some((r) => r.chip.tone === "off"), !NOVICE_OPTION_LIVE[key], key);
  }
  // ตารางนี้ต้องตรงกับโค้ดเซิร์ฟเวอร์: ข้อไหนเปลี่ยน แก้ NOVICE_OPTION_LIVE ใน logic/novice-live.ts ตาม
  const critCounts = noviceCombat(20, "archer", {}, gearCombat({ ...activeGearTotals([], "archer"), bonus: { crit: 400 } })).critPct !== noviceCombat(20, "archer", {}).critPct;
  assert.equal(critCounts, NOVICE_OPTION_LIVE.crit, "noviceCombat อ่าน crit จากอุปกรณ์แล้วหรือยัง");
  const room = readFileSync(new URL("../../server/src/rooms/FieldRoom.ts", import.meta.url), "utf8");
  assert.equal(/const bonus = effects \|\| rt\.growth\.noviceProfile \? rt\.growth\.worn\.bonus : undefined;/.test(room), NOVICE_OPTION_LIVE.damage, "damage ใน FieldRoom");
  assert.equal(NOVICE_OPTION_LIVE.break, NOVICE_OPTION_LIVE.damage, "damage และ break อ่านจากตัวแปรเดียวกันใน FieldRoom");
});

test("G7.129 compareKey เปลี่ยนเฉพาะข้อมูลที่ทำให้ผลเทียบเปลี่ยน", () => {
  const [a, b] = gearFor("warrior", "right-hand");
  const ctx = character("warrior", 60, [wear(a!)]);
  assert.equal(compareKey(ctx), compareKey(character("warrior", 60, [wear(a!)])));
  assert.notEqual(compareKey(ctx), compareKey(character("warrior", 60, [wear(b!)])));
  assert.notEqual(compareKey(ctx), compareKey(character("warrior", 61, [wear(a!)])));
  assert.notEqual(compareKey(ctx), compareKey(character("warrior", 60, [wear(a!, { forgeLevel: 1 })])));
  assert.doesNotMatch(src("logic/gear-compare.ts"), /document\.|window\./, "ตรรกะล้วน");
});

test("G7.205 เครื่องประดับสองช่อง: เทียบกับช่องว่างก่อน เต็มแล้วเทียบกับชิ้นที่จะถูกแทน ตรงกับที่เซิร์ฟเวอร์เลือก", () => {
  const RING = "acc-maple-fang", name = "แหวน";
  const added = { str: 30, int: 30, vit: 10 };
  const ring = (slot: string, q?: Quality) => wear(RING, { slot, stackId: slot, ...(q && { quality: q }) });
  const strong = () => quality({ id: "damage", value: 100 }, { id: "hp", value: 20 }, { id: "guard", value: 60 });
  for (const job of ["warrior", "mage", "archer", "cleric"] as const) {
    const look = (equipped: CompareWorn[], line: CompareLine = { itemTypeId: RING, name, quality: quality({ id: "hp", value: 20 }) }) => {
      const comparer = new GearComparer(character(job, 45, equipped, added));
      return { got: comparer.compare(line)!, slot: comparer.accessorySlot(line), up: comparer.upgrade(line) };
    };
    const empty = look([]);
    assert.deepEqual([empty.slot, empty.got.slot, empty.got.worn, empty.up], ["accessory-1", "accessory-1", undefined, true]);
    const half = look([ring("accessory-1", strong())]);
    assert.deepEqual([half.slot, half.got.worn, half.got.verdict!.kind, half.up], ["accessory-2", undefined, "better", true]);
    for (const [weak, other] of [["accessory-2", "accessory-1"], ["accessory-1", "accessory-2"]] as const) {
      const full = look([ring(other, strong()), ring(weak)]);
      assert.deepEqual([full.slot, full.got.slot, full.got.worn!.stackId, full.got.verdict!.kind], [weak, weak, weak, "better"], job);
      // อ่อนกว่าทั้งสองชิ้น: บอกว่าด้อยกว่าชิ้นที่จะถูกแทน ไม่มีเครื่องหมาย ▲
      const worse = look([ring(other, strong()), ring(weak, quality({ id: "hp", value: 8 }))], { itemTypeId: RING, name });
      assert.deepEqual([worse.got.worn!.stackId, worse.got.verdict!.kind, worse.up], [weak, "worse", false], job);
    }
    const even = look([ring("accessory-1"), ring("accessory-2")], { itemTypeId: RING, name });
    assert.deepEqual([even.slot, even.got.verdict!.kind], ["accessory-1", "same"]);
  }
  // ชี้ชิ้นที่ใส่อยู่ช่องไหนก็ไม่เทียบกับตัวเอง · ของอย่างอื่นไม่มีช่องประดับ
  const worn = [ring("accessory-1", strong()), ring("accessory-2", strong())];
  const comparer = new GearComparer(character("warrior", 45, worn, added));
  for (const w of worn) assert.equal(comparer.compare(w), undefined);
  assert.equal(comparer.accessorySlot({ itemTypeId: gearFor("warrior", "head")[0]!, name }), undefined);
  // ยังไม่มีค่าพลังจากเซิร์ฟเวอร์: ช่องว่างก่อน เต็มแล้วช่อง 1
  assert.equal(new GearComparer({ equipped: worn, equipmentClass: "warrior", level: 45 }).accessorySlot({ itemTypeId: RING, name }), "accessory-1");
});
