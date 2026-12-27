// (G6.100 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของสั่ง: มอนทั้งเป็นฝูงและเดินเดี่ยว กระจายทั่วแมพ · ตัวเดี่ยวและคู่ระหว่างฝูง (field-loose-data.ts)
// ตรวจข้อมูล: กลุ่ม 1–2 ตัว ระยะห่างฝูง ถนน กรอบห้ามฝูง เพดานจำนวน · ทุ่งใบอ่อน: ใกล้ประตูหมู่บ้าน Lv 1–2 จุดเควสครบ ตัววางรันใหม่ได้ผลเท่าไฟล์
// แมพอื่นรันตัววางใหม่ใน farm-packs.test.ts (ช้า) · ตัวเดี่ยวไม่ตีก่อน ไม่เรียกเพื่อน ไม่ไปช่วย: monster-pack.test.ts
// ความทั่วแมพ (จอว่าง จำนวนต่อจอ) วัดด้วย tools/monster-spread-measure.mts (สุ่มหลายพันจุด ช้าเกินเทสต์)
import assert from "node:assert/strict";
import { test } from "node:test";
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, FARM_PACK_WANDER, LOOSE_WANDER, farmCrowdPlans, looseSitesOf } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { FARM_LOOSE_RULES, looseLimit, outsideNoPack } from "@upclass/shared/data/farm-packs.ts";
import { FIELD_LOOSE } from "@upclass/shared/data/field-loose-data.ts";
import { packMembers, planLoose, roadGapOf, type Pack } from "@upclass/shared/data/field-packs.ts";
import { FIELD_NO_PACK, FIELD_ROADS } from "@upclass/shared/data/field-roads.ts";
import { MAIN_QUEST_SITES } from "@upclass/shared/data/main-quests.ts";
import {
  MEADOW_CROWD_RESPAWN_MS, MEADOW_LOOSE_RULES, MEADOW_LOOSE_SITES, MEADOW_PACK_RULES, MEADOW_PACK_SITES, MEADOW_PACKS, MEADOW_QUEST_TALK_POINTS,
  meadowCrowdPlans, meadowLooseInput, meadowRoadGap, meadowStart,
} from "@upclass/shared/data/meadow-crowd.ts";
import { PACK_DEFAULT, PACK_PLAN_SIGHT } from "@upclass/shared/data/monster-pack.ts";
import { PINES_OPEN } from "@upclass/shared/data/west-access.ts";
import { FIELD_LINKS } from "@upclass/shared/data/meadow-gates.ts";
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
    // เพดาน: ทุ่งใบอ่อน 300 · แมพอื่นไม่เกิน 2 เท่าของจำนวนในฝูงและ 300 · รวมกับฝูงไม่เกิน 2 เท่าของฝูง (ภาระเซิร์ฟเวอร์ หัวหน้าตั้งเป้า 1.6–2 เท่า)
    assert.ok(members.length <= (id === MEADOW ? MEADOW_LOOSE_RULES.limit : looseLimit(packed)), `${id} ${members.length} ตัว`);
    assert.ok(members.length + packed <= 2 * packed, `${id} รวม ${members.length + packed} ฝูง ${packed}`);
  }
});

test("(G6.100) ระยะ: ห่างตัวในฝูง ≥ 420 นอกทุ่ง (220 ในทุ่ง) · ห่างขอบถนน ≥ 40 · นอกกรอบห้ามฝูงรวมเดินเล่น 120 · ห่างตัวเดี่ยวกลุ่มอื่น ≥ 90", () => {
  // ผู้เล่นตีตัวเดี่ยวที่เดินเล่นสุด 120 ด้วยระยะประชิด ~60 · ตัวในฝูงเดินเล่นสุด 40: ยังห่างตัวในฝูงเกินระยะตีก่อน 180 (420 − 120 − 40 − 60 = 200)
  assert.equal(FARM_LOOSE_RULES.packClear, PACK_PLAN_SIGHT + FARM_PACK_WANDER + LOOSE_WANDER + 80);
  assert.equal(FARM_LOOSE_RULES.wander, LOOSE_WANDER);
  assert.ok(FARM_LOOSE_RULES.packClear - FARM_PACK_WANDER - LOOSE_WANDER - 60 > PACK_PLAN_SIGHT);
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
  // (G6.108) รายการวางตอนด่านเหนือยังปิดทั้งแถบ · เปิดหุบสนแล้วด่านกลายเป็นประตูสองเสา (meadow-gates.ts) ที่ว่างเปลี่ยน ลำดับสุ่มจึงเลื่อน
  // เปิดหุบสน = จุดเดิมต้องยังยืนได้ทุกจุด · ไม่เปิด = รันตัววางใหม่ต้องได้ไฟล์เดิม
  // l38 ตัวเดียวห่างจุดโผล่จากหุบสน 338 px (กติกาวางใหม่ 380) แต่ยังไกลกว่าระยะที่มอนเห็นผู้เล่น จึงไม่ย้าย
  const input = meadowLooseInput(currentFieldRoomConfig().collision);
  if (PINES_OPEN) {
    const tight = MEADOW_LOOSE_SITES.filter((s) => !input.open(s));
    assert.deepEqual(tight.map((s) => s.id), ["l38"]);
    for (const s of tight) assert.ok(d(s, FIELD_LINKS.find((g) => g.id === "reserve-gate")!.arrive) > PACK_DEFAULT.aggroRadius, s.id);
  }
  else assert.deepEqual(planLoose(input), FIELD_LOOSE[MEADOW], "รันใหม่ node --import tsx tools/map-packs-plan.mts");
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
