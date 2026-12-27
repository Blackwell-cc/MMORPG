// (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของสั่ง: มอนทั้งเป็นฝูงและเดินเดี่ยว กระจายทั่วแมพ · ตัวเดี่ยวและคู่ระหว่างฝูง (field-loose-data.ts)
// ตรวจข้อมูล: กลุ่ม 1–2 ตัว ระยะห่างฝูง ถนน กรอบห้ามฝูง เพดานจำนวน · ทุ่งใบอ่อน: ใกล้ประตูหมู่บ้าน Lv 1–2 จุดเควสครบ ตัววางรันใหม่ได้ผลเท่าไฟล์
// แมพอื่นรันตัววางใหม่ใน farm-packs.test.ts (ช้า) · ตัวเดี่ยวไม่ตีก่อน ไม่เรียกเพื่อน ไม่ไปช่วย: monster-pack.test.ts
// ความทั่วแมพ (จอว่าง จำนวนต่อจอ) วัดด้วย tools/monster-spread-measure.mts (สุ่มหลายพันจุด ช้าเกินเทสต์)
import assert from "node:assert/strict";
import { test } from "node:test";
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, FARM_PACK_WANDER, LOOSE_WANDER, farmCrowdPlans, looseSitesOf } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { FARM_LOOSE_RULES, FIELD_TOTAL, outsideNoPack } from "@upclass/shared/data/farm-packs.ts";
import { FIELD_LOOSE } from "@upclass/shared/data/field-loose-data.ts";
import { FILL_CELL, packMembers, planLoose, roadGapOf, type LoosePlanInput, type Pack } from "@upclass/shared/data/field-packs.ts";
import { FIELD_NO_PACK, FIELD_ROADS } from "@upclass/shared/data/field-roads.ts";
import { MAIN_QUEST_SITES } from "@upclass/shared/data/main-quests.ts";
import {
  MEADOW_CROWD_RESPAWN_MS, MEADOW_LOOSE_RULES, MEADOW_LOOSE_SITES, MEADOW_PACK_RULES, MEADOW_PACK_SITES, MEADOW_PACKS, MEADOW_QUEST_TALK_POINTS,
  meadowCrowdPlans, meadowLooseInput, meadowRoadGap, meadowStart,
} from "@upclass/shared/data/meadow-crowd.ts";
import { PACK_PLAN_SIGHT } from "@upclass/shared/data/monster-pack.ts";
import { PINES_OPEN } from "@upclass/shared/data/west-access.ts";
import { WILD_CROWD, wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { WILD_PACKS } from "@upclass/shared/data/wild-packs-data.ts";
import { currentFieldRoomConfig } from "../../src/rooms/config.ts";

type P = { x: number; y: number };
const d = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const MEADOW = "meadow-01";
const PACKED_FARM = Object.keys(FARM_CROWD).filter((id) => FARM_CROWD[id]!.packed);
const PACKED_WILD = Object.keys(WILD_CROWD).filter((id) => WILD_CROWD[id]!.packed);
const packsOf = (id: string): readonly Pack[] => (id === MEADOW ? MEADOW_PACKS : (FARM_PACKS[id] ?? WILD_PACKS[id])!);
const rulesOf = (id: string) => (id === MEADOW ? MEADOW_LOOSE_RULES : FARM_LOOSE_RULES);

test("(G6.100) ทุกแมพที่จัดฝูงมีตัวเดี่ยว · กลุ่มละ 1–2 ตัว คู่ห่างกัน 90–140 · รหัส s… l… ไม่ซ้ำ · ไม่เกินเพดาน · รวมกับฝูงไม่เกิน 2 เท่าของฝูง", () => {
  assert.deepEqual(Object.keys(FIELD_LOOSE).sort(), [MEADOW, ...PACKED_FARM, ...PACKED_WILD].sort());
  for (const [id, groups] of Object.entries(FIELD_LOOSE)) {
    const R = rulesOf(id);
    const members = packMembers(groups);
    const packed = packMembers(packsOf(id)).length;
    assert.ok(members.length > 0, id);
    assert.equal(new Set(groups.map((g) => g.id)).size, groups.length, `${id} รหัสกลุ่มซ้ำ`);
    assert.equal(new Set(members.map((m) => m.id)).size, members.length, `${id} รหัสซ้ำ`);
    for (const g of groups) {
      assert.match(g.id, /^s\d+$/, `${id} ${g.id}`);
      assert.ok(g.members.length >= 1 && g.members.length <= 2, `${id} ${g.id} ${g.members.length} ตัว`);
      for (const m of g.members) {
        assert.match(m.id, /^l\d+$/, `${id} ${m.id}`);
        assert.deepEqual([m.key, m.level], [g.key, g.level], `${id} ${m.id} ต่างชนิดจากกลุ่ม`);
      }
      if (g.members.length === 2) {
        const gap = d(g.members[0]!, g.members[1]!);
        assert.ok(gap >= R.pairMin && gap <= R.pairMax, `${id} ${g.id} คู่ห่าง ${gap.toFixed(0)}`);
      }
    }
    // (G6.111) เพดาน: จำนวนรวมของแมพ · ตัวเดี่ยวและคู่มากกว่าตัวในฝูง (เดิมรวมไม่เกิน 2 เท่าของฝูง) · ทุ่งใบอ่อนรวมเท่าก่อนกระจาย 284
    assert.equal(members.length + packed, id === MEADOW ? 284 : FIELD_TOTAL[id], `${id} ฝูง ${packed} เดี่ยวและคู่ ${members.length}`);
    assert.ok(members.length > packed, `${id} ฝูง ${packed} เดี่ยวและคู่ ${members.length}`);
    // มีทั้งตัวเดี่ยวและคู่ ตัวเดี่ยวมากกว่า
    const pairs = groups.filter((g) => g.members.length === 2).length;
    assert.ok(pairs >= 5 && groups.length - pairs > pairs, `${id} เดี่ยว ${groups.length - pairs} คู่ ${pairs}`);
  }
});

test("(G6.100) ระยะ: ห่างตัวในฝูง ≥ 340 นอกทุ่ง (220 ในทุ่ง) · ห่างขอบถนน ≥ 40 · นอกกรอบห้ามฝูงรวมเดินเล่น 120 · ห่างตัวเดี่ยวกลุ่มอื่น ≥ 90", () => {
  // (G6.111) ตัวเดี่ยวที่เดินเล่นสุด 120 กับตัวในฝูงที่เดินเล่นสุด 40 ยังห่างกัน 180 (เท่าระยะห่างฝูง) · เดิมเผื่ออีก 80 ที่ว่างรอบฝูงกว้างเกินไป
  assert.equal(FARM_LOOSE_RULES.packClear, PACK_PLAN_SIGHT + FARM_PACK_WANDER + LOOSE_WANDER);
  assert.equal(FARM_LOOSE_RULES.wander, LOOSE_WANDER);
  for (const [id, groups] of Object.entries(FIELD_LOOSE)) {
    const R = rulesOf(id);
    const pack = packMembers(packsOf(id));
    const road = id === MEADOW ? meadowRoadGap : roadGapOf(FIELD_ROADS[id] ?? []);
    const clear = outsideNoPack(FIELD_NO_PACK[id], R.wander);
    for (const g of groups) {
      for (const m of g.members) {
        const near = Math.min(...pack.map((p) => d(p, m)));
        assert.ok(near >= R.packClear, `${id} ${m.id} ห่างฝูง ${near.toFixed(0)}`);
        assert.ok(road(m) >= R.roadClear, `${id} ${m.id} ห่างถนน ${road(m).toFixed(0)}`);
        assert.ok(clear(m), `${id} ${m.id} อยู่ในกรอบห้ามฝูง`);
        for (const o of groups) if (o !== g) for (const n of o.members) assert.ok(d(m, n) >= R.pairMin, `${id} ${m.id} ชิด ${n.id}`);
      }
    }
  }
});

test("(G6.100) ทุ่งใบอ่อน: ใกล้ประตูหมู่บ้าน 1000 px สไลม์ใบไม้ Lv 1–2 · ห่างจุดคุยเควส ≥ 300 · 32 จุดเควสอยู่ในฝูงครบ · ตัววางรันใหม่ได้ผลเท่าไฟล์", () => {
  const start = meadowStart();
  const nearGate = MEADOW_LOOSE_SITES.filter((s) => d(s, start) < MEADOW_LOOSE_RULES.gateNearPx);
  assert.ok(nearGate.length >= 3, `ใกล้ประตู ${nearGate.length} ตัว`);
  for (const s of nearGate) assert.ok(s.key === "leaf-slime" && s.level <= 2, `${s.id} ${s.key} Lv ${s.level}`);
  for (const s of MEADOW_LOOSE_SITES) {
    for (const q of MEADOW_QUEST_TALK_POINTS) assert.ok(d(s, q) >= MEADOW_PACK_RULES.questSafe, `${s.id} ใกล้จุดคุยเควส`);
  }
  for (const q of MAIN_QUEST_SITES) assert.equal(MEADOW_PACK_SITES.filter((s) => s.id === q.id).length, 1, q.id);
  assert.ok(!MEADOW_LOOSE_SITES.some((s) => MAIN_QUEST_SITES.some((q) => q.id === s.id)));
  // (G6.111) วางใหม่ตอนหุบสนเปิดแล้ว (ด่านเหนือเป็นประตูสองเสา meadow-gates.ts): ทุกจุดวางได้ และรันตัววางใหม่ได้ไฟล์เดิม
  // ไม่เปิดหุบสน = ที่ว่างไม่เท่ากัน จึงเทียบเฉพาะตอนเปิด (ออนไลน์เปิดอยู่)
  if (PINES_OPEN) {
    const input = meadowLooseInput(currentFieldRoomConfig().collision);
    assert.deepEqual(MEADOW_LOOSE_SITES.filter((s) => !input.open(s)).map((s) => s.id), []);
    assert.deepEqual(planLoose(input), FIELD_LOOSE[MEADOW], "รันใหม่ node --import tsx tools/map-packs-plan.mts");
  }
});

test("(G6.111) planLoose: limit หยุดที่จำนวนรวม · jitter ให้ระยะไม่เท่ากันแต่ผลเดิมทุกครั้ง · cell เลือกหนึ่งในสี่จอที่ยังว่างก่อน", () => {
  const input = (rules: Partial<LoosePlanInput["rules"]>): LoosePlanInput => ({
    world: { width: 4100, height: 2310 },
    edge: { top: 0, bottom: 0, side: 0 },
    rules: { roadClear: 0, packClear: 300, gap: 150, pairMin: 90, pairMax: 140, pairEvery: 0, wander: 100, grid: 30, limit: 40, ...rules },
    open: () => true,
    packs: [{ members: [{ id: "x1", key: "leaf-slime", level: 1, x: 2000, y: 1100 }] }],
    kind: () => ({ key: "leaf-slime", level: 1 }),
  });
  const sites = (r: Partial<LoosePlanInput["rules"]>) => packMembers(planLoose(input(r)));
  const cells = (list: readonly P[]) => new Set([{ x: 2000, y: 1100 }, ...list].map((p) => `${Math.floor(p.x / FILL_CELL.w)},${Math.floor(p.y / FILL_CELL.h)}`)).size;
  const near = (list: readonly P[]) => list.map((p) => Math.round(Math.min(...list.filter((o) => o !== p).map((o) => d(o, p)))));
  const plain = sites({});
  const mixed = sites({ jitter: 0.2 });
  const filled = sites({ jitter: 0.2, cell: FILL_CELL });
  for (const list of [plain, mixed, filled]) assert.equal(list.length, 39);
  assert.deepEqual(sites({ jitter: 0.2, cell: FILL_CELL }), filled);
  assert.ok(new Set(near(mixed)).size > new Set(near(plain)).size, "ระยะถึงตัวใกล้สุดต่างกันมากขึ้น");
  for (const v of near(mixed)) assert.ok(v >= 150, `ชิดกัน ${v}`);
  assert.ok(cells(filled) >= cells(mixed) && cells(filled) >= 34, `${cells(filled)} จาก 42 ช่อง`);
});

test("(G6.100) ค่ามอนในห้อง: ตัวเดี่ยว loose เกิดใหม่ 4 วินาที เดินเล่น 150 ในทุ่ง 120 นอกทุ่ง · ตัวในฝูงไม่ใช่ loose · รหัส <ชนิด>-l…", () => {
  const meadow = meadowCrowdPlans();
  const mLoose = meadow.filter((p) => p.def.loose);
  assert.deepEqual(mLoose.map((p) => p.id), MEADOW_LOOSE_SITES.map((s) => `band-${s.id}`));
  for (const p of mLoose) assert.deepEqual([p.def.wanderRadius, p.def.respawnMs], [MEADOW_LOOSE_RULES.wander, MEADOW_CROWD_RESPAWN_MS], p.id);
  assert.equal(meadow.length - mLoose.length, MEADOW_PACK_SITES.length);
  for (const id of [...PACKED_FARM, ...PACKED_WILD]) {
    const plans = id in FARM_CROWD ? farmCrowdPlans(id) : wildCrowdPlans(id);
    const loose = plans.filter((p) => p.def.loose);
    const sites = looseSitesOf(id);
    assert.equal(loose.length, sites.length, id);
    loose.forEach((p, i) => {
      assert.ok(p.id.endsWith(`-${sites[i]!.id}`), `${id} ${p.id}`);
      assert.deepEqual([p.home.x, p.home.y, p.def.wanderRadius, p.def.respawnMs, p.def.loose], [sites[i]!.x, sites[i]!.y, LOOSE_WANDER, FARM_CROWD_RESPAWN_MS, true], p.id);
    });
    for (const p of plans) if (!p.def.loose) assert.equal(p.def.loose, undefined, p.id);
  }
});
