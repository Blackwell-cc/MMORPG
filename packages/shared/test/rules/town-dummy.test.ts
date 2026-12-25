// (G3.12) ที่ตั้งหุ่นวัดดาเมจ ระยะตี และการนับรอบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOWN_01 } from "../../src/data/maps.ts";
import { CLASS_TRAINER_ID } from "../../src/data/class-path-quest.ts";
import { NPCS } from "../../src/data/npcs.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { compileCollision, isBlocked } from "../../src/rules/collision.ts";
import { DUMMY_ROUND_GAP_MS, TOWN_DUMMY, countDummyHit, dummyDps, dummyFits, dummyRange, dummyRoundOver, nearDummy } from "../../src/data/town-dummy.ts";

const world = compileCollision(TOWN_01);

test("ที่ตั้ง: ลานฝึกข้างครูนาเดีย ว่างรอบตัว ห่าง NPC และประตู และไม่ใช่มอนในสมุด", () => {
  assert.equal(TOWN_01.id, TOWN_DUMMY.mapId);
  assert.ok(dummyFits(TOWN_01, world));
  for (let a = 0; a < 16; a++) {
    const t = (a * Math.PI) / 8;
    for (const r of [70, 120]) assert.ok(!isBlocked(world, TOWN_DUMMY.x + Math.cos(t) * r, TOWN_DUMMY.y + Math.sin(t) * r, 16), `ยืนตีได้ มุม ${a} ระยะ ${r}`);
  }
  const away = (p: { x: number; y: number }) => Math.hypot(p.x - TOWN_DUMMY.x, p.y - TOWN_DUMMY.y);
  for (const n of NPCS) if (n.mapId === TOWN_01.id) assert.ok(away(n) >= 200, `${n.id} ${Math.round(away(n))}`);
  for (const l of TOWN_01.links ?? []) assert.ok(away(l) > 1000, l.id);
  const trainer = NPCS.find((n) => n.id === CLASS_TRAINER_ID)!;
  assert.ok(away(trainer) >= 300 && away(trainer) <= 350, "เห็นจากที่ยืนคุยกับครู แต่ไม่ทับแสงเปลี่ยนอาชีพ");
  assert.equal(MONSTER_TYPES[TOWN_DUMMY.typeId], undefined);
  assert.equal(dummyFits({ id: "town-01", width: 1600, height: 900 }, world), false, "ผังทดสอบเล็กไม่มีหุ่น");
});

test("ระยะตี: ประชิดสั้นกว่านักยิง นอกระยะตีไม่ได้", () => {
  const at = (d: number) => ({ x: TOWN_DUMMY.x + d, y: TOWN_DUMMY.y });
  assert.ok(dummyRange({}, 0) < dummyRange({ mageTrial: true }, 0));
  assert.ok(nearDummy(at(300), 0) && !nearDummy(at(301), 0));
  assert.ok(!nearDummy(TOWN_01.spawn, 0) && !nearDummy({ ...TOWN_01.spawn, archerTrial: true }, 0), "จุดเกิดเมืองไม่มีการต่อสู้ทุกอาชีพ");
  assert.ok(nearDummy({ ...at(550), archerTrial: true }, 0) && !nearDummy({ ...at(600), archerTrial: true }, 0));
});

test("นับรอบ: รวม แรงสุด ต่อวินาที และเริ่มใหม่เมื่อหยุดเกินกำหนด", () => {
  let r = countDummyHit(undefined, 40, 10_300, 10_000);
  assert.deepEqual(r, { round: 1, total: 40, hits: 1, best: 40, startedAt: 10_000, lastAt: 10_300 });
  assert.equal(dummyDps(r), 40, "ฮิตเดียวคิดเหมือน 1 วินาที");
  r = countDummyHit(r, 60, 12_000, 11_800);
  assert.deepEqual([r.total, r.hits, r.best, dummyDps(r)], [100, 2, 60, 50]);
  assert.equal(dummyRoundOver(r, 12_000 + DUMMY_ROUND_GAP_MS), false);
  assert.equal(dummyRoundOver(r, 12_001 + DUMMY_ROUND_GAP_MS), true);
  r = countDummyHit(r, 10, 12_001 + DUMMY_ROUND_GAP_MS, 0);
  assert.deepEqual([r.round, r.total, r.hits], [2, 10, 1]);
  assert.equal(r.startedAt, r.lastAt - 2000, "ลูกศรลอยไม่เกิน 2 วินาที");
});
