// (G10.95 เจ้าของสั่ง 1 ม.ค. 2027) จุดสำรวจทุกจุดทุกแมพอยู่ห่างมอน เดินถึงได้ และยืนสำรวจแล้วไม่โดนรุม
// ไล่จากเควสและมอนจริงของเกม: เพิ่มแมพ มอน หรือเควสใหม่ ชุดนี้ตรวจให้เอง
import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRST_MAP } from "@upclass/shared";
import { FARM_CROWD, FARM_PACK_WANDER, farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { reachFrom } from "@upclass/shared/data/field-crowd.ts";
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { MAIN_QUEST_REGIONAL_POINTS, mainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import * as MAPS from "@upclass/shared/data/maps.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { PACK_HAVEN, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { SURVEY_POINTS } from "@upclass/shared/data/survey.ts";
import { SURVEY_PLACES, SURVEY_QUIET } from "@upclass/shared/data/survey-places.ts";
import { NATIVE_CROWD, WILD_CROWD, wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { havensOf } from "../../src/rooms/monster-pack.ts";

interface Home { id: string; x: number; y: number; wander: number }
/** บ้านมอนทุกตัวของแมพ: ตัวเพิ่ม ตัวเดี่ยว และจุดเดิมของ Codex ที่อยู่ในฝูง */
function homesOf(mapId: string): Home[] {
  const plans = FARM_CROWD[mapId] ? farmCrowdPlans(mapId) : wildCrowdPlans(mapId);
  const packed = (FARM_PACKS[mapId] ?? []).flatMap((p) => p.members).map((m) => ({ id: m.id, x: m.x, y: m.y, wander: FARM_PACK_WANDER }));
  return [...plans.map((p) => ({ id: p.id, x: p.home.x, y: p.home.y, wander: p.def.wanderRadius })), ...packed];
}
const layoutOf = (mapId: string): MapLayout => (Object.values(MAPS) as unknown as MapLayout[]).find((m) => m?.id === mapId && Array.isArray(m.props))!;
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** ทุ่งใบอ่อนมอนรอให้ถูกตีก่อนทั้งแมพ */
const SURVEYS = SURVEY_POINTS.filter((p) => p.mapId !== FIRST_MAP.id);

test("ทุกจุดสำรวจนอกทุ่งใบอ่อน: บ้านมอนห่างอย่างน้อย 260 บวกระยะเดินเล่น และห่างลานบอส", () => {
  assert.ok(SURVEYS.length >= 86);
  for (const p of SURVEYS) {
    for (const h of homesOf(p.mapId)) assert.ok(far(h, p) >= SURVEY_QUIET + h.wander, `${p.mapId} ${p.id}: ${h.id} ห่าง ${Math.round(far(h, p))}`);
    for (const b of FIELD_BOSSES) if (b.mapId === p.mapId) for (const h of b.homes) assert.ok(far(h, p) >= 800, `${p.id} อยู่ในลานบอส`);
  }
});

test("ทุกจุดในตารางเป็นจุดสำรวจจริง ย้ายเฉพาะพิกัด และเดินถึงจากประตูทุกบานที่เปิด", () => {
  const known = new Set(SURVEY_POINTS.map((p) => p.id));
  const reachOf = new Map<string, ReturnType<typeof reachFrom>>();
  for (const [ref, at] of Object.entries(SURVEY_PLACES)) {
    assert.ok(known.has(ref), ref);
    const old = (MAIN_QUEST_REGIONAL_POINTS as Record<string, { id: string; mapId: string; label: string }>)[ref]!, now = mainQuestPoint(ref);
    assert.deepEqual([now.id, now.mapId, now.label, now.x, now.y], [old.id, old.mapId, old.label, at.x, at.y]);
    const layout = layoutOf(now.mapId);
    const entrance = layout.links!.find((l) => l.id === (FARM_CROWD[now.mapId] ?? WILD_CROWD[now.mapId] ?? NATIVE_CROWD[now.mapId])!.entrance)!;
    const reach = reachOf.get(now.mapId) ?? reachFrom(compileCollision(layout), entrance.arrive, 20, 22);
    reachOf.set(now.mapId, reach);
    assert.ok(reach(at.x, at.y), `${ref} เดินไม่ถึง`);
  }
});

test("จุดสำรวจในแมพเดียวกันไม่ซ้อนกัน", () => {
  for (const a of SURVEYS) for (const b of SURVEYS) if (a.id < b.id && a.mapId === b.mapId) assert.ok(far(a, b) >= 400, `${a.id} ${b.id} ห่าง ${Math.round(far(a, b))}`);
});

test("ทุกจุดที่แมพมีมอนเข้าตีก่อนเป็นเขตพักรัศมี 200", () => {
  for (const p of SURVEYS) {
    if (!homesOf(p.mapId).length || packRuleFor(p.mapId)?.calm) continue;
    assert.ok(havensOf(layoutOf(p.mapId)).some((h) => far(h, p) < 1 && h.r === PACK_HAVEN.talkRadius), p.id);
  }
});
