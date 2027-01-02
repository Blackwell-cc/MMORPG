// (G10.97 + คำสั่งเจ้าของ 1 ม.ค. 2027 "อย่าให้จุดเควสทับมอน") คนรับส่งเควสประจำแมพยืนในที่ที่มอนไม่รุม และเดินถึงจากประตู
// ไล่จากรายชื่อคนและมอนจริงของเกม: เพิ่มคน แมพ หรือมอนใหม่ ชุดนี้ตรวจให้เอง
import assert from "node:assert/strict";
import { test } from "node:test";
import { FARM_CROWD, FARM_PACK_WANDER, farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { reachFrom } from "@upclass/shared/data/field-crowd.ts";
import * as MAPS from "@upclass/shared/data/maps.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { MAIN_QUEST_REACH } from "@upclass/shared/data/main-quests.ts";
import { REGIONAL_QUEST_NPCS } from "@upclass/shared/data/regional-quest-npcs.ts";
import { NATIVE_CROWD, WILD_CROWD, wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { havensOf } from "../../src/rooms/monster-pack.ts";

const layoutOf = (mapId: string): MapLayout => (Object.values(MAPS) as unknown as MapLayout[]).find((m) => m?.id === mapId && Array.isArray(m.props))!;
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
function homesOf(mapId: string): { id: string; x: number; y: number; wander: number }[] {
  const plans = FARM_CROWD[mapId] ? farmCrowdPlans(mapId) : wildCrowdPlans(mapId);
  const packed = (FARM_PACKS[mapId] ?? []).flatMap((p) => p.members).map((m) => ({ id: m.id, x: m.x, y: m.y, wander: FARM_PACK_WANDER }));
  return [...plans.map((p) => ({ id: p.id, x: p.home.x, y: p.home.y, wander: p.def.wanderRadius })), ...packed];
}

test("คนรับส่งเควสทุกคนยืนในเขตพักที่มอนไม่เข้าตีก่อน และไม่มีบ้านมอนในระยะคุย", () => {
  assert.ok(REGIONAL_QUEST_NPCS.length >= 18);
  let checked = 0;
  for (const n of REGIONAL_QUEST_NPCS) {
    const homes = homesOf(n.mapId);
    if (!homes.length) continue; // แมพที่ยังไม่มีมอน: ตรวจเองเมื่อมอนมา
    checked++;
    const deep = Math.max(...havensOf(layoutOf(n.mapId)).map((h) => h.r - far(h, n)));
    const near = homes.map((h) => ({ id: h.id, gap: Math.round(far(h, n) - h.wander) })).sort((a, b) => a.gap - b.gap)[0];
    assert.ok(deep >= 60, `${n.mapId}: ${n.speaker} อยู่ในเขตพักลึก ${Math.round(deep)}`);
    assert.ok(near!.gap >= MAIN_QUEST_REACH, `${n.mapId}: ${near!.id} เดินมาใกล้ ${n.speaker} ได้ถึง ${near!.gap}`);
  }
  assert.ok(checked >= 14, `ตรวจได้ ${checked} แมพ`);
});

test("เดินจากประตูของแมพถึงคนรับส่งเควสทุกคนได้", () => {
  for (const n of REGIONAL_QUEST_NPCS) {
    const layout = layoutOf(n.mapId), link = (layout.links ?? []).find((l) => l.id === (FARM_CROWD[n.mapId] ?? WILD_CROWD[n.mapId] ?? NATIVE_CROWD[n.mapId])?.entrance) ?? layout.links![0]!;
    assert.ok(reachFrom(compileCollision(layout), link.arrive, 20, 60)(n.x, n.y), `${n.mapId}: เดินไม่ถึง ${n.speaker}`);
  }
});
