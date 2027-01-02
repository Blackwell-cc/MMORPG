// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) มอนเป็นฝูงในแมพอื่นที่เปิดอยู่ รอบ 1: ป่าโพรงไม้ บันไดป่า หอคอย · รอบ 2: ค่ายกระโจม กังหันลม ป่ารากอำพัน
// รอบ 3: แมพว่างที่เปิดออนไลน์ (wild-crowd.ts) ถ้ำผลึก ที่ราบอัสนีบาต ลานผาอัคนี เหมืองวงเหล็ก ซากเรือวิญญาณ ศาลาม่านเงา · รอบ 4: แอ่งน้ำแข็งแก้ว
// หัวหน้าสั่ง: นอกทุ่งมอนเข้าตีก่อน 180 px ช่วยกันในวง 260 สูงสุด 3 ตัว (G6.93) จึงใช้ฝูงละ 3–5 ตัว · ตีฝูงหนึ่งแล้วไม่ลากฝูงข้างๆ
// เว้นถนนอย่างน้อย 200 px · จำนวนรวมไม่น้อยกว่าเดิม · จุดมอนเดิมของ Codex คงรหัส ชนิด เลเวลครบ · เส้นถนนที่จางเติมมือได้
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { FARM_CROWD, FARM_PACK_WANDER, LOOSE_WANDER, looseSitesOf } from "@upclass/shared/data/farm-crowd.ts";
import { SURVEY_POINTS } from "@upclass/shared/data/survey.ts";
import { SURVEY_QUIET } from "@upclass/shared/data/survey-places.ts";
import { FIELD_LOOSE } from "@upclass/shared/data/field-loose-data.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { FARM_PACK_RULES, FIELD_TOTAL, farmPackSize, fieldPackRules, outsideNoPack, PACK_FLOOR, PACK_SHARE } from "@upclass/shared/data/farm-packs.ts";
import { matchMin, packMembers, roadGapOf, type Pack } from "@upclass/shared/data/field-packs.ts";
import { FIELD_NO_PACK, FIELD_ROADS } from "@upclass/shared/data/field-roads.ts";
import { AMBER_SITES, CAMP_SITES, FOREST_SITES, MILL_SITES, STAIRS_SITES, TOWER_SITES } from "@upclass/shared/data/forest-monsters.ts";
import { AMBER_ROOT, BELL_PINES, CARAVAN_CAMP, CRYSTAL_CAVERN, EMBERCLIFF_FLATS, FOREST_STAIRS, FROSTGLASS_BASIN, HOLLOWWOOD_01, IRONWHORL_QUARRY, MOON_MIRROR, PLUM_RIDGE, POLLEN, SHADOWVEIL_PAVILION, SPIRIT_WRECK, SUN_RUINS, THUNDER_PLATEAU, WATCHTOWER, WILDWOOD, WINDMILL_BLUFF, WIND_RISE, type MapLayout } from "@upclass/shared/data/maps.ts";
import { PACK_DEFAULT, PACK_PLAN_HELP, PACK_PLAN_SIGHT, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { NATIVE_CROWD, WILD_CROWD, wildCrowdPlans, wildSiteDef } from "@upclass/shared/data/wild-crowd.ts";
import { WILD_PACKS } from "@upclass/shared/data/wild-packs-data.ts";
import type { YoungleafSite } from "@upclass/shared/data/youngleaf.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { planYoungleaf } from "../../src/rooms/spawns.ts";
import { openReports } from "../../../../tools/farm-crowd-plan.mts";
import { cellFill, looseSpots } from "../../../../tools/monster-spread-measure.mts";
import { packedMapIds, planMapPacks } from "../../../../tools/map-packs-plan.mts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
/** แมพที่จัดฝูงแล้ว · จำนวนก่อนจัดฝูง (จุดเดิมของ Codex + จุดเพิ่ม G6.78) */
const PACKED: { layout: MapLayout; codex: readonly YoungleafSite[]; before: number }[] = [
  // รอบ 1
  { layout: HOLLOWWOOD_01, codex: FOREST_SITES, before: 36 + 67 },
  { layout: FOREST_STAIRS, codex: STAIRS_SITES, before: 36 + 60 },
  { layout: WATCHTOWER, codex: TOWER_SITES, before: 38 + 20 },
  // รอบ 2
  { layout: CARAVAN_CAMP, codex: CAMP_SITES, before: 38 + 72 },
  { layout: WINDMILL_BLUFF, codex: MILL_SITES, before: 38 + 24 },
  { layout: AMBER_ROOT, codex: AMBER_SITES, before: 38 + 72 },
];
/** (G6.111 รวม G6.101) 7 แมพที่เปิด 27 ธ.ค. */
const NEW_PACKED: readonly MapLayout[] = [POLLEN, WIND_RISE, BELL_PINES, MOON_MIRROR, PLUM_RIDGE, SUN_RUINS, WILDWOOD];
/** (รอบ 3) แมพว่างที่จัดฝูงแล้ว */
const WILD_PACKED: readonly MapLayout[] = [CRYSTAL_CAVERN, THUNDER_PLATEAU, IRONWHORL_QUARRY, SPIRIT_WRECK, SHADOWVEIL_PAVILION, FROSTGLASS_BASIN, ...NEW_PACKED];
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** ฝูงละ 3–5 ตัวชิดกัน · ห่างตัวของฝูงอื่นอย่างน้อย apart · ห่างขอบถนนอย่างน้อย roadClear · รหัสไม่ซ้ำ */
function checkPackShape(id: string, packs: readonly Pack[]): void {
  const R = FARM_PACK_RULES;
  const members = packMembers(packs);
  const gap = roadGapOf(FIELD_ROADS[id]!);
  assert.equal(new Set(members.map((m) => m.id)).size, members.length, `${id} รหัสซ้ำ`);
  for (const p of packs) {
    assert.ok(p.members.length >= R.minSize! && p.members.length <= R.maxSize!, `${id} ${p.id} ${p.members.length} ตัว`);
    for (const m of p.members) {
      const mates = p.members.filter((o) => o !== m);
      assert.ok(Math.min(...mates.map((o) => dist(m, o))) <= R.memberMax, `${id} ${m.id} ห่างฝูง`);
      for (const o of mates) assert.ok(dist(m, o) >= R.memberMin, `${id} ${m.id} ชิด ${o.id}`);
      assert.ok(gap(m) >= R.roadClear, `${id} ${m.id} ห่างถนน ${gap(m).toFixed(0)}`);
      for (const q of packs) if (q !== p) for (const o of q.members) assert.ok(dist(m, o) >= R.apart!, `${id} ${m.id} (${p.id}) ชิด ${o.id} (${q.id}) ${dist(m, o).toFixed(0)}`);
    }
  }
}

/** ค่าถนนต่อแมพอยู่ใน tools/roads · เส้นที่เติมมือในข้อมูลตรงกับในค่า · (รอบ 4) กรอบห้ามฝูงในข้อมูลตรงกับในค่า อยู่ในแมพ */
function checkRoadConfig(layout: MapLayout): void {
  const config = JSON.parse(readFileSync(`${ROOT}/tools/roads/${layout.id}.json`, "utf8")) as { world: number[]; hand?: unknown[]; image: string; noPack?: number[][] };
  assert.deepEqual(config.world, [layout.width, layout.height], layout.id);
  assert.equal(FIELD_ROADS[layout.id]!.filter((r) => r.hand).length, config.hand?.length ?? 0, layout.id);
  assert.ok(existsSync(`${ROOT}/${config.image}`), `${layout.id} ไม่มีภาพแผนที่`);
  const boxes = FIELD_NO_PACK[layout.id] ?? [];
  assert.equal(boxes.length, config.noPack?.length ?? 0, `${layout.id} กรอบห้ามฝูง: รันใหม่ tools/map-roads-trace.mjs --all`);
  for (const b of config.noPack ?? []) assert.ok(b.length === 4 && b.every(Number.isInteger) && b[0]! < b[2]! && b[1]! < b[3]!, `${layout.id} กรอบ ${JSON.stringify(b)}`);
  for (const [x0, y0, x1, y1] of boxes) assert.ok(x0 >= 0 && y0 >= 0 && x1 <= layout.width + 8 && y1 <= layout.height + 8 && x0 < x1 && y0 < y1, `${layout.id} กรอบนอกแมพ`);
}
/** (G6.111) เต็มพื้นที่: หนึ่งในสี่จอที่วางมอนได้มีมอนอย่างน้อย 90% · จากที่วางได้ทุกจุด มอนใกล้สุดไม่เกิน 500 */
async function checkFill(id: string, reports: ReturnType<typeof openReports>): Promise<void> {
  const homes = [...packMembers(FARM_PACKS[id] ?? WILD_PACKS[id]!), ...looseSitesOf(id)];
  const spots = await looseSpots(id, reports);
  const cells = cellFill(homes, spots);
  assert.ok(cells.open >= 30 && cells.share >= 0.9, `${id} ช่องที่มีมอน ${cells.filled}/${cells.open}`);
  // (G10.95) รอบจุดสำรวจของเควสตั้งใจให้ว่าง (บ้านตัวเดี่ยวห่าง 380): ไม่นับเป็นที่โล่งที่ขาดมอน
  const quiet = SURVEY_POINTS.filter((p) => p.mapId === id);
  const far = Math.max(...spots.filter((s) => quiet.every((q) => dist(q, s) > SURVEY_QUIET + 2 * LOOSE_WANDER)).map((s) => Math.min(...homes.map((m) => dist(m, s)))));
  assert.ok(far <= 500, `${id} จุดที่ไกลมอนที่สุด ${far.toFixed(0)}`);
}
const oldSites = (layout: MapLayout, codex: readonly YoungleafSite[]) =>
  planYoungleaf(compileCollision(layout), layout.spawn, codex).map((p) => ({ id: p.id, key: p.def.codexKey!, level: p.def.level!, x: p.home.x, y: p.home.y }));

test("ฝูงนอกทุ่ง: กติกามาจากการเข้าตีก่อนและช่วยกัน (G6.93) · ห่างฝูงอื่น 340 ห่างขอบถนน 220 ฝูงละ 3–5 ตัว", async () => {
  const R = FARM_PACK_RULES;
  assert.equal(R.wander, FARM_PACK_WANDER);
  // ตัวที่โดนตีเรียกเพื่อนในวง 260 ของตัวมันเอง · ทั้งสองฝั่งเดินเล่นได้ 40
  assert.equal(R.apart, PACK_PLAN_HELP + 2 * FARM_PACK_WANDER);
  assert.equal(R.apart, 340);
  // (G6.102) จุดฝูงวางด้วยระยะเห็นตอนวางแผน 180 (PACK_PLAN_SIGHT) ระยะเห็นจริงไกลกว่า: มอนออกมาหาบนถนนได้
  // ผู้เล่นเดินชิดขอบถนน มอนเดินเล่นออกมา 40 ยังไม่ถึง 180 · หัวหน้าขออย่างน้อย 200
  assert.equal(R.roadClear, PACK_PLAN_SIGHT + FARM_PACK_WANDER);
  assert.ok(R.roadClear >= 200);
  assert.deepEqual([R.minSize, R.maxSize], [3, 5]);
  assert.deepEqual(await packedMapIds("farm"), PACKED.map((m) => m.layout.id).sort());
  assert.deepEqual(await packedMapIds("wild"), WILD_PACKED.map((m) => m.id).sort());
  assert.deepEqual(await packedMapIds(), [...PACKED.map((m) => m.layout.id), ...WILD_PACKED.map((m) => m.id)].sort());
  assert.deepEqual(Object.keys(FARM_PACKS).sort(), PACKED.map((m) => m.layout.id).sort());
  assert.deepEqual(Object.keys(WILD_PACKS).sort(), WILD_PACKED.map((m) => m.id).sort());
  for (const { layout } of PACKED) {
    assert.equal(FARM_CROWD[layout.id]!.packed, true, layout.id);
    // (G6.94) ระยะทั้งหมดเท่ากติกากลาง (ระยะห่างฝูงคิดจากค่านี้) · เพดานเข้าตีก่อน maxAggro ตั้งต่อแมพได้ (บันไดป่า 1)
    const { maxAggro: _own, ...rule } = packRuleFor(layout.id)!;
    const { maxAggro: _base, ...base } = PACK_DEFAULT;
    assert.deepEqual(rule, base, `${layout.id} ใช้กติกากลางของ G6.93`);
    checkRoadConfig(layout);
  }
  for (const layout of WILD_PACKED) {
    assert.equal(WILD_CROWD[layout.id]!.packed, true, layout.id);
    const { maxAggro: _own, ...rule } = packRuleFor(layout.id)!;
    const { maxAggro: _base, ...base } = PACK_DEFAULT;
    assert.deepEqual(rule, base, `${layout.id} ใช้กติกากลางของ G6.93`);
    checkRoadConfig(layout);
  }
});

test("ฝูงนอกทุ่ง: ทุกฝูง 3–5 ตัวชิดกัน · ทุกตัวห่างตัวของฝูงอื่นอย่างน้อย 340 และห่างขอบถนนอย่างน้อย 220 · รวมไม่น้อยกว่าเดิม", () => {
  for (const { layout, codex, before } of PACKED) {
    const packs = FARM_PACKS[layout.id]!;
    const members = packMembers(packs);
    // (G6.111) ฝูงไม่เกินเพดานของแมพ · จำนวนก่อนจัดฝูงนับรวมตัวเดี่ยวและคู่แล้ว
    assert.ok(members.length <= fieldPackRules(layout.id).limit, `${layout.id} ฝูง ${members.length}`);
    assert.ok(members.length + looseSitesOf(layout.id).length >= before, `${layout.id} รวมน้อยกว่าเดิม ${before}`);
    checkPackShape(layout.id, packs);
    // จุดเดิมของ Codex อยู่ครบทุกตัว รหัส ชนิด เลเวลเดิม · ตัวใหม่ใช้แถวมอนที่มีอยู่ เลเวลในช่วงของชนิดนั้นในแมพ
    const old = oldSites(layout, codex);
    assert.equal(old.length, codex.length, layout.id);
    for (const o of old) {
      const m = members.find((s) => s.id === o.id);
      assert.ok(m, `${layout.id} ไม่มี ${o.id}`);
      assert.deepEqual([m.key, m.level], [o.key, o.level], o.id);
    }
    const size = farmPackSize(old);
    for (const p of packs) {
      for (const m of p.members.filter((s) => /^x\d+$/.test(s.id))) {
        assert.ok(MONSTER_TYPES[`hollow.${m.key}.${m.level}`], `${layout.id} ${m.id} ไม่มีแถว hollow.${m.key}.${m.level}`);
        const levels = old.filter((o) => o.key === m.key).map((o) => o.level);
        assert.ok(m.level >= Math.min(...levels) && m.level <= Math.max(...levels), `${layout.id} ${m.id} Lv ${m.level}`);
      }
      // ฝูงที่ไม่มีจุดเดิม: ขนาดตามชนิด (ไม่เกิน) · ชนิดเลเวลต่ำฝูงใหญ่ ชนิดเลเวลสูงฝูงเล็ก
      // (G6.111) ชนิดเลเวลต่ำมีฝูง 5 ตัวบ้าง (BIG_EVERY)
      if (p.members.every((s) => /^x\d+$/.test(s.id))) assert.ok(p.members.length <= size(p.key) + (size(p.key) === 4 ? 1 : 0), `${layout.id} ${p.id} ${p.members.length} ตัว`);
    }
    // ฟาร์มได้ทุกชนิดเดิม
    for (const k of new Set(old.map((o) => o.key))) assert.ok([...members, ...looseSitesOf(layout.id)].filter((m) => m.key === k).length >= old.filter((o) => o.key === k).length, `${layout.id} ${k}`);
  }
});

test("ฝูงแมพว่าง: กติกาฝูงเดียวกับแมพฟาร์ม · (G6.111) วางใหม่จากถิ่น: ชนิดเดียวต่อฝูง อยู่ในถิ่นและป้ายเลเวลของแมพ · รหัส x1, x2, ... · 7 แมพใหม่จัดฝูงแล้ว", () => {
  for (const layout of WILD_PACKED) {
    const map = WILD_CROWD[layout.id]!;
    const packs = WILD_PACKS[layout.id]!;
    const members = packMembers(packs);
    assert.deepEqual(map.sites, members, `${layout.id} ห้องใช้ตัวของฝูง`);
    assert.ok(members.length <= fieldPackRules(layout.id).limit, `${layout.id} ฝูง ${members.length}`);
    checkPackShape(layout.id, packs);
    assert.deepEqual(members.map((m) => m.id).sort(), members.map((_m, i) => `x${i + 1}`).sort(), layout.id);
    const keys = new Set(map.habitats.map((h) => h.key));
    for (const m of [...members, ...looseSitesOf(layout.id)]) {
      assert.ok(keys.has(m.key), `${layout.id} ${m.id} ${m.key} ไม่มีในถิ่น`);
      assert.ok(wildSiteDef(m), `${layout.id} ${m.id} ไม่มีแถว ${m.key} Lv ${m.level}`);
    }
    // Check effective levels after the local species have been assigned to the pack and loose seeds.
    for (const {def, id} of wildCrowdPlans(layout.id)) {
      assert.ok(def.level! >= map.band[0] && def.level! <= map.band[1], layout.id + " " + id + " Lv " + def.level);
    }
    for (const p of packs) assert.equal(new Set(p.members.map((m) => m.key)).size, 1, `${layout.id} ${p.id} ปนชนิด`);
    // เดินเล่นไม่เกิน FARM_PACK_WANDER (ฝูงไม่แตก)
    // (G6.100) ยกเว้นตัวเดี่ยวและคู่ (def.loose) ที่เดินเล่น LOOSE_WANDER
    for (const plan of wildCrowdPlans(layout.id)) assert.ok(plan.def.wanderRadius <= (plan.def.loose ? LOOSE_WANDER : FARM_PACK_WANDER), plan.id);
  }
});

/** แมพที่มอนมากที่สุด (ป่าพฤกษาบรรพกาล) */
const MOST_MONSTERS = 464;
test("(G6.111) กระจายเต็มแมพ: จำนวนรวมตรง FIELD_TOTAL ไม่เกินที่ลองโหลดแล้ว · ตัวในฝูงไม่เกิน 45% ของแมพ (หอคอย 49%: จุดเดิมของ Codex 38 จุดอยู่ในฝูง) · ฝูง 5 ตัวเป็นส่วนน้อย", () => {
  const all = [...PACKED.map((m) => m.layout), ...WILD_PACKED];
  assert.deepEqual(Object.keys(FIELD_TOTAL).sort(), [...all.map((m) => m.id), EMBERCLIFF_FLATS.id, "whitecrown-glacier-01", "cloudwing-ridge-01"].sort());
  assert.equal(PACK_SHARE, 0.45);
  assert.deepEqual(PACK_FLOOR, { "watchtower-01": 40 });
  for (const { id } of all) {
    const packs = FARM_PACKS[id] ?? WILD_PACKS[id]!;
    const inPacks = packMembers(packs).length;
    const total = inPacks + looseSitesOf(id).length;
    assert.equal(total, FIELD_TOTAL[id], `${id} รวม ${total}`);
    // (G6.167 เจ้าของสั่ง 1 ม.ค. 2027) แน่นเท่าทุ่งใบอ่อนตามขนาดแมพ: เพดานเดิม 285 ใช้กับแมพเท่าทุ่ง · เพดานใหม่มาจากรอบโหลด
    assert.ok(total <= MOST_MONSTERS, id);
    assert.ok(inPacks / total <= (id === "watchtower-01" ? 0.5 : 0.455), `${id} ฝูง ${((inPacks / total) * 100).toFixed(1)}%`);
    const big = packs.filter((p) => p.members.length === 5).length;
    assert.ok(big <= packs.length * 0.2, `${id} ฝูง 5 ตัว ${big}/${packs.length}`);
  }
});

test("ฝูงนอกทุ่ง (รอบ 4): ไม่มีตัวในฝูงยืนบนสิ่งของใหญ่ที่ collision ยังเดินผ่านได้ (FIELD_NO_PACK) รวมระยะเดินเล่น 40", () => {
  // กรอบขยายด้วยระยะเดินเล่น: จุดกลางกรอบ ขอบกรอบ และห่างขอบไม่ถึง 40 = ห้าม · ห่างเกิน 40 = ได้
  const clear = outsideNoPack([[100, 100, 200, 200]]);
  for (const p of [{ x: 150, y: 150 }, { x: 100, y: 200 }, { x: 61, y: 150 }, { x: 150, y: 239 }]) assert.equal(clear(p), false, JSON.stringify(p));
  for (const p of [{ x: 59, y: 150 }, { x: 150, y: 241 }, { x: 241, y: 241 }]) assert.equal(clear(p), true, JSON.stringify(p));
  assert.equal(outsideNoPack()({ x: 0, y: 0 }), true);
  const packed = [...PACKED.map((m) => m.layout), ...WILD_PACKED];
  // กรอบมีเฉพาะแมพที่จัดฝูงแล้ว · หัวหน้าสั่งรอบ 4: ตัวเรือ เปลือกหอยยักษ์ ศาลา เสาประตูโค้ง
  // ที่ราบอัสนีบาต (ท่อส่งน้ำ เมซา) ไม่ใส่กรอบ (หัวหน้าเลือก): จุดเดิม 106 = เพดานความหนาแน่น ไม่มีที่ว่างใกล้ถิ่น ใส่แล้วฝูงจิ้งจกไปอีกฟากแมพ
  for (const id of Object.keys(FIELD_NO_PACK)) assert.ok(packed.some((m) => m.id === id) || NATIVE_CROWD[id]?.packed, id);
  for (const layout of [SPIRIT_WRECK, IRONWHORL_QUARRY, SHADOWVEIL_PAVILION, EMBERCLIFF_FLATS]) assert.ok((FIELD_NO_PACK[layout.id]?.length ?? 0) > 0, layout.id);
  assert.equal(FIELD_NO_PACK[THUNDER_PLATEAU.id], undefined);
  // (G6.111) 7 แมพใหม่: บ้าน ซุ้มระฆัง ต้นไม้ใหญ่ รูปปั้น พิณหิน และน้ำในทะเลสาบจันทราที่ collision ยังเดินได้
  for (const layout of NEW_PACKED) assert.ok((FIELD_NO_PACK[layout.id]?.length ?? 0) > 0, layout.id);
  for (const layout of packed) {
    const ok = outsideNoPack(FIELD_NO_PACK[layout.id]);
    const packs = FARM_PACKS[layout.id] ?? WILD_PACKS[layout.id]!;
    for (const m of packMembers(packs)) assert.ok(ok(m), `${layout.id} ${m.id} (${m.x}, ${m.y}) อยู่บนสิ่งของใหญ่`);
  }
});

// (G6.229) แมพที่มอนวางเองทั้งแมพ (NATIVE_CROWD) ต้องเว้นสิ่งของใหญ่เหมือนกัน · ลานผาอัคนียังมีตัวที่ยืนใต้ซุ้มหินและขอบบ่อ รอย้ายจุด
test("(G6.229) แมพที่มอนวางเองทั้งแมพ: ไม่มีตัวไหนเกิดบนสิ่งของใหญ่", { todo: "G6.229 ย้ายจุดเกิดของลานผาอัคนี" }, () => {
  for (const id of Object.keys(NATIVE_CROWD)) {
    const ok = outsideNoPack(FIELD_NO_PACK[id]);
    const on = wildCrowdPlans(id).filter((m) => !ok(m.home));
    assert.deepEqual(on.map((m) => m.id), [], `${id} ${on.length} ตัวอยู่บนสิ่งของใหญ่`);
  }
});

test("ฝูงนอกทุ่ง: รันตัววางใหม่ได้ผลเท่าไฟล์ · ทุกตัววางได้ทั้งตอนไม่เปิดสวิตช์ ชุดของลิงก์ออนไลน์ และเปิดทุกแมพ", async () => {
  for (const { layout } of PACKED) {
    const reports = openReports(layout.id, 20);
    assert.deepEqual(reports.map((r) => r.set), ["none", "live", "all"]);
    const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
    // (G6.100) ตัวเดี่ยวและคู่ (field-loose-data.ts) ด้วย
    for (const m of [...packMembers(FARM_PACKS[layout.id]!), ...looseSitesOf(layout.id)]) sets.forEach((s, i) => assert.ok(s.has(`${m.x},${m.y}`), `${layout.id} ${m.id} วางไม่ได้ในชุด ${reports[i]!.set}`));
    await checkFill(layout.id, reports);
    const { packs, loose } = await planMapPacks(layout.id, reports);
    assert.deepEqual(loose, FIELD_LOOSE[layout.id], `${layout.id}: ตัวเดี่ยว รันใหม่ node --import tsx tools/map-packs-plan.mts`);
    assert.deepEqual(packs, FARM_PACKS[layout.id], `${layout.id}: รันใหม่ node --import tsx tools/map-packs-plan.mts`);
  }
  for (const layout of WILD_PACKED) {
    const reports = openReports(layout.id, 20);
    const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
    for (const m of [...packMembers(WILD_PACKS[layout.id]!), ...looseSitesOf(layout.id)]) sets.forEach((s, i) => assert.ok(s.has(`${m.x},${m.y}`), `${layout.id} ${m.id} วางไม่ได้ในชุด ${reports[i]!.set}`));
    await checkFill(layout.id, reports);
    const { packs, loose } = await planMapPacks(layout.id, reports);
    assert.deepEqual(loose, FIELD_LOOSE[layout.id], `${layout.id}: ตัวเดี่ยว รันใหม่ node --import tsx tools/map-packs-plan.mts`);
    assert.deepEqual(packs, WILD_PACKS[layout.id], `${layout.id}: รันใหม่ node --import tsx tools/map-packs-plan.mts`);
  }
});

test("จับคู่ระยะรวมน้อยที่สุด (matchMin): ได้ผลดีที่สุด · แถวมากกว่าคอลัมน์ แถวที่เหลือ = -1", () => {
  // ทางโลภเลือก 0→0 (1) แล้ว 1→1 (100) = 101 · ดีที่สุด 0→1 (2) 1→0 (3) = 5
  assert.deepEqual(matchMin(2, 2, (i, j) => [[1, 2], [3, 100]][i]![j]!), [1, 0]);
  assert.deepEqual(matchMin(2, 3, (i, j) => [[5, 1, 9], [1, 5, 9]][i]![j]!), [1, 0]);
  const three = matchMin(3, 2, (i, j) => [[1, 9], [9, 1], [2, 2]][i]![j]!);
  assert.deepEqual(three.slice(0, 2), [0, 1]);
  assert.equal(three[2], -1);
  assert.deepEqual(matchMin(0, 4, () => 0), []);
});
