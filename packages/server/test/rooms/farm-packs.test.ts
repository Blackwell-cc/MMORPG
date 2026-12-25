// (G6.95 แชมป์ ทีม G 25 ธ.ค. 2026) มอนเป็นฝูงในแมพอื่นที่เปิดอยู่ รอบ 1: ป่าโพรงไม้ บันไดป่า หอคอย · รอบ 2: ค่ายกระโจม กังหันลม ป่ารากอำพัน
// หัวหน้าสั่ง: นอกทุ่งมอนเข้าตีก่อน 180 px ช่วยกันในวง 260 สูงสุด 3 ตัว (G6.93) จึงใช้ฝูงละ 3–5 ตัว · ตีฝูงหนึ่งแล้วไม่ลากฝูงข้างๆ
// เว้นถนนอย่างน้อย 200 px · จำนวนรวมไม่น้อยกว่าเดิม · จุดมอนเดิมของ Codex คงรหัส ชนิด เลเวลครบ · เส้นถนนที่จางเติมมือได้
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { FARM_CROWD, FARM_PACK_WANDER } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { FARM_PACK_RULES, farmPackSize } from "@upclass/shared/data/farm-packs.ts";
import { matchMin, packMembers, roadGapOf } from "@upclass/shared/data/field-packs.ts";
import { FIELD_ROADS } from "@upclass/shared/data/field-roads.ts";
import { AMBER_SITES, CAMP_SITES, FOREST_SITES, MILL_SITES, STAIRS_SITES, TOWER_SITES } from "@upclass/shared/data/forest-monsters.ts";
import { AMBER_ROOT, CARAVAN_CAMP, FOREST_STAIRS, HOLLOWWOOD_01, WATCHTOWER, WINDMILL_BLUFF, type MapLayout } from "@upclass/shared/data/maps.ts";
import { PACK_DEFAULT, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { YoungleafSite } from "@upclass/shared/data/youngleaf.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { planYoungleaf } from "../../src/rooms/spawns.ts";
import { openReports } from "../../../../tools/farm-crowd-plan.mts";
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
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const oldSites = (layout: MapLayout, codex: readonly YoungleafSite[]) =>
  planYoungleaf(compileCollision(layout), layout.spawn, codex).map((p) => ({ id: p.id, key: p.def.codexKey!, level: p.def.level!, x: p.home.x, y: p.home.y }));

test("ฝูงนอกทุ่ง: กติกามาจากการเข้าตีก่อนและช่วยกัน (G6.93) · ห่างฝูงอื่น 340 ห่างขอบถนน 220 ฝูงละ 3–5 ตัว", async () => {
  const R = FARM_PACK_RULES;
  assert.equal(R.wander, FARM_PACK_WANDER);
  // ตัวที่โดนตีเรียกเพื่อนในวง 260 ของตัวมันเอง · ทั้งสองฝั่งเดินเล่นได้ 40
  assert.equal(R.apart, PACK_DEFAULT.helpRadius + 2 * FARM_PACK_WANDER);
  assert.equal(R.apart, 340);
  // ผู้เล่นเดินชิดขอบถนน มอนเดินเล่นออกมา 40 ยังไม่ถึงระยะเข้าตีก่อน 180 · หัวหน้าขออย่างน้อย 200
  assert.equal(R.roadClear, PACK_DEFAULT.aggroRadius + FARM_PACK_WANDER);
  assert.ok(R.roadClear >= 200);
  assert.deepEqual([R.minSize, R.maxSize], [3, 5]);
  assert.deepEqual(await packedMapIds(), PACKED.map((m) => m.layout.id).sort());
  assert.deepEqual(Object.keys(FARM_PACKS).sort(), PACKED.map((m) => m.layout.id).sort());
  for (const { layout } of PACKED) {
    assert.equal(FARM_CROWD[layout.id]!.packed, true, layout.id);
    // (G6.94) ระยะทั้งหมดเท่ากติกากลาง (ระยะห่างฝูงคิดจากค่านี้) · เพดานเข้าตีก่อน maxAggro ตั้งต่อแมพได้ (บันไดป่า 1)
    const { maxAggro: _own, ...rule } = packRuleFor(layout.id)!;
    const { maxAggro: _base, ...base } = PACK_DEFAULT;
    assert.deepEqual(rule, base, `${layout.id} ใช้กติกากลางของ G6.93`);
    // ค่าถนนต่อแมพอยู่ใน tools/roads · เส้นที่เติมมือในข้อมูลตรงกับในค่า
    const config = JSON.parse(readFileSync(`${ROOT}/tools/roads/${layout.id}.json`, "utf8")) as { world: number[]; hand?: unknown[] };
    assert.deepEqual(config.world, [layout.width, layout.height], layout.id);
    assert.equal(FIELD_ROADS[layout.id]!.filter((r) => r.hand).length, config.hand?.length ?? 0, layout.id);
    assert.ok(existsSync(`${ROOT}/${(config as unknown as { image: string }).image}`), `${layout.id} ไม่มีภาพแผนที่`);
  }
});

test("ฝูงนอกทุ่ง: ทุกฝูง 3–5 ตัวชิดกัน · ทุกตัวห่างตัวของฝูงอื่นอย่างน้อย 340 และห่างขอบถนนอย่างน้อย 220 · รวมไม่น้อยกว่าเดิม", () => {
  const R = FARM_PACK_RULES;
  for (const { layout, codex, before } of PACKED) {
    const packs = FARM_PACKS[layout.id]!;
    const members = packMembers(packs);
    const gap = roadGapOf(FIELD_ROADS[layout.id]!);
    assert.ok(members.length >= before && members.length <= R.limit, `${layout.id} รวม ${members.length} (เดิม ${before})`);
    assert.equal(new Set(members.map((m) => m.id)).size, members.length, `${layout.id} รหัสซ้ำ`);
    for (const p of packs) {
      assert.ok(p.members.length >= R.minSize! && p.members.length <= R.maxSize!, `${layout.id} ${p.id} ${p.members.length} ตัว`);
      for (const m of p.members) {
        const mates = p.members.filter((o) => o !== m);
        assert.ok(Math.min(...mates.map((o) => dist(m, o))) <= R.memberMax, `${layout.id} ${m.id} ห่างฝูง`);
        for (const o of mates) assert.ok(dist(m, o) >= R.memberMin, `${layout.id} ${m.id} ชิด ${o.id}`);
        assert.ok(gap(m) >= R.roadClear, `${layout.id} ${m.id} ห่างถนน ${gap(m).toFixed(0)}`);
        for (const q of packs) if (q !== p) for (const o of q.members) assert.ok(dist(m, o) >= R.apart!, `${layout.id} ${m.id} (${p.id}) ชิด ${o.id} (${q.id}) ${dist(m, o).toFixed(0)}`);
      }
    }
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
      if (p.members.every((s) => /^x\d+$/.test(s.id))) assert.ok(p.members.length <= size(p.key), `${layout.id} ${p.id} ${p.members.length} ตัว`);
    }
    // ฟาร์มได้ทุกชนิดเดิม
    for (const k of new Set(old.map((o) => o.key))) assert.ok(members.filter((m) => m.key === k).length >= old.filter((o) => o.key === k).length, `${layout.id} ${k}`);
  }
});

test("ฝูงนอกทุ่ง: รันตัววางใหม่ได้ผลเท่าไฟล์ · ทุกตัววางได้ทั้งตอนไม่เปิดสวิตช์ ชุดของลิงก์ออนไลน์ และเปิดทุกแมพ", async () => {
  for (const { layout } of PACKED) {
    const reports = openReports(layout.id, 20);
    assert.deepEqual(reports.map((r) => r.set), ["none", "live", "all"]);
    const sets = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
    for (const m of packMembers(FARM_PACKS[layout.id]!)) sets.forEach((s, i) => assert.ok(s.has(`${m.x},${m.y}`), `${layout.id} ${m.id} วางไม่ได้ในชุด ${reports[i]!.set}`));
    const { packs } = await planMapPacks(layout.id, reports);
    assert.deepEqual(packs, FARM_PACKS[layout.id], `${layout.id}: รันใหม่ node --import tsx tools/map-packs-plan.mts`);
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
