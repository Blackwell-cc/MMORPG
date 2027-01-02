// (G10.78) ผู้เล่นแจ้ง 1 ม.ค. 2027: เควสให้ล่าเกาลัดหนาม Lv10–11 ที่เนินรวงลม แต่แมพนั้นเปลี่ยนเป็นมอน Lv36–42 ไปแล้ว
// เปลี่ยนมอนประจำแมพเมื่อไร เทสต์นี้ต้องล้มจนกว่าเควสของแมพจะตามทัน: มอนมีจริง ชื่อตรง เลเวลตรง รางวัลสมเลเวล
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { MAP_SWITCHES } from "../../../../tools/farm-crowd-plan.mts";

for (const name of MAP_SWITCHES) process.env[name] = "1";
const { MAIN_QUEST_POINTS, MAIN_QUEST_REGIONAL_TARGETS } = await import("@upclass/shared/data/main-quests.ts");
const { QUEST_CATALOGUE, QUEST_CUES } = await import("@upclass/shared/data/quest-catalogue.ts");
const { questMinLevel } = await import("@upclass/shared/data/quest-pace.ts");
const { EXP_TO_NEXT } = await import("@upclass/shared/data/progression.ts");
const { meadowCrowdPlans } = await import("@upclass/shared/data/meadow-crowd.ts");
const { MONSTER_TYPES } = await import("@upclass/shared/data/slime.ts");
const { huntHomes, huntSpot } = await import("../../src/main-quest/hunt-spot.ts");
const { createMainQuestService } = await import("../../src/main-quest/main-quest-service.ts");
const { bagRulesOf } = await import("../../src/shop/shop-service.ts");
const { memorySaves } = await import("../persistence/temp-save.ts");

const quests = QUEST_CATALOGUE as readonly any[];
const cue = new Map((QUEST_CUES as readonly any[]).map((c) => [c.id, c.text as string]));
const hunts = quests.flatMap((q) => q.objectives.filter((o: any) => o.kind === "kill").map((o: any) => ({ q, t: o.target })));
const meadow = meadowCrowdPlans().map((p) => ({ typeId: p.def.typeId, level: p.def.level ?? 1, ...p.home }));
const homes = (t: any) =>
  t.mapId === "meadow-01"
    ? meadow.filter((m) => (t.typeIds ?? [t.typeId]).includes(m.typeId) && m.level >= t.minLevel && m.level <= t.maxLevel)
    : huntHomes(t);
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test("ทุกเควสล่ามอน: มอนชนิดและเลเวลที่เควสขอยืนอยู่ในแมพจริง ครบทุกรหัสที่เควสนับ", () => {
  assert.equal(hunts.length, 87);
  for (const { q, t } of hunts) {
    const here = homes(t);
    assert.ok(here.length >= 8, `${q.id} มี ${here.length} ตัว`);
    for (const id of t.typeIds ?? [t.typeId]) assert.ok(here.some((m: any) => m.typeId === id), `${q.id} ไม่มี ${id}`);
    const levels = here.map((m: any) => m.level);
    assert.deepEqual([Math.min(...levels), Math.max(...levels)], [t.minLevel, t.maxLevel], q.id);
  }
});

test("เควสของแมพ: บทพูด เป้าหมาย และป้ายจุดสำรวจเรียกชื่อมอนและแมพถูก · นำทางไปถึงตัวมอน", () => {
  const regional = hunts.filter((h) => h.q.category === "regional");
  assert.equal(regional.length, 45);
  for (const { q, t } of regional) {
    const name = MONSTER_TYPES[t.typeId]!.name, at = MAIN_QUEST_REGIONAL_TARGETS[q.id]!;
    assert.ok(q.about.includes(`ล่า${name} Lv${t.minLevel}`) && q.about.includes(q.mapName), q.about);
    assert.ok(cue.get(q.acceptCues[0])!.includes(name) && cue.get(q.acceptCues[0])!.includes(q.mapName), q.id);
    assert.ok(at.label.startsWith(name), at.label);
    assert.equal(at.mapId, t.mapId);
    const look = MAIN_QUEST_POINTS[q.objectives.find((o: any) => o.kind === "inspect-confirm").target]!;
    assert.deepEqual([look.mapId, look.label], [t.mapId, `แนวล่า${name}`], q.id);
    const go = huntSpot(at, t);
    assert.ok(homes(t).some((m: any) => far(m, go) <= 150), `${q.id} นำทางไม่ถึงมอน`);
  }
});

test("เควสของแมพ: เลเวลที่รับได้และยาที่แจกตามมอนที่ให้ล่า", () => {
  for (const { q, t } of hunts.filter((h) => h.q.category === "regional")) {
    assert.deepEqual(q.recommendedLevel, [t.minLevel, t.maxLevel], q.id);
    assert.equal(questMinLevel(q), Math.max(10, t.minLevel - 1), q.id); // เควสของแมพเริ่มหลังเนื้อเรื่องช่วงแรก Lv 10
    const size = t.minLevel >= 31 ? "l" : t.minLevel >= 16 ? "m" : "s";
    assert.deepEqual(q.reward.items.map((i: any) => i.itemTypeId), [`potion.hp-${size}`, `potion.mp-${size}`], q.id);
    assert.equal(q.reward.coins, 35 + t.minLevel * 5 + (Number(q.id.at(-1)) - 1) * 15, q.id);
  }
});

const ask = (questId: string, action: "accept" | "track") => ({ requestId: randomUUID(), questId, action });
async function hero(s: any, key: string, level: number, held: string[], lane: string) {
  const playerId = (await s.save.loadOrCreatePlayer(key, "Tester")).playerId as string;
  for (const [questId, goal] of [["guild-journey", 3], ...quests.filter((q) => q.episode <= 6).map((q) => [q.id, 2])] as [string, number][])
    for (let i = 0; i < goal; i++) await s.save.advanceQuest({ playerId, questId, goal, eventId: "fixture" + i });
  const exp = EXP_TO_NEXT.slice(0, level - 1).reduce((a: number, b: number) => a + b, 0);
  await s.save.applyKillReward({ playerId, rewardId: key, expGained: exp, newLevel: level, newExp: 0 });
  // รับไว้ก่อนแก้: แถวในเซฟเป็น 1 จาก 2 และเลือกติดตามเส้นทางนั้นอยู่
  for (const questId of held) await s.save.advanceQuest({ playerId, questId, goal: 2, eventId: "accept" });
  await s.save.selectMainQuestLane({ playerId, lane, requestId: randomUUID() });
  return playerId;
}

test("คนที่รับเควสเนินรวงลมไว้ตอนยังเป็นมอน Lv10: เลเวลไม่ถึงพักไว้และกลับไปเควสหลัก ถึงเลเวลแล้วทำต่อได้เอง", async (t) => {
  const s = memorySaves(t), service = createMainQuestService(s.save, bagRulesOf(), { mapAvailable: () => true });
  const id = "regional-wind-rise-01-01", lane = "wind-rise-01", q = quests.find((x) => x.id === id)!, hunt = q.objectives[0].target;
  const low = await hero(s, "low", 20, [id], lane);
  let v = await service.view(low);
  assert.deepEqual([v.questId, v.lane, v.status], ["main-return-07", "main", "available"]);
  assert.equal(v.routes!.some((r: any) => r.lane === lane), false);
  assert.equal((await service.act(low, ask(id, "track"), "town-01", { x: 0, y: 0 })).ok, false);
  assert.equal((await s.save.getQuests(low)).find((r: any) => r.questId === id)!.progress, 1); // ไม่ลบของที่รับไว้

  const high = await hero(s, "high", 40, [id], lane);
  v = await service.view(high);
  assert.deepEqual([v.questId, v.status, v.objective!.progress, v.objective!.target.mapId], [id, "active", 0, lane]);
  assert.ok(v.objective!.label.includes("เมล็ดวิ่งใบพัด"), v.objective!.label);
  await service.kill(high, { key: "one", typeId: hunt.typeId, level: hunt.minLevel, mapId: lane });
  assert.equal((await service.view(high)).objective!.progress, 1);

  // ล่าได้ตั้งแต่ตัวแรกแล้วไม่พักอีก แม้เลเวลยังไม่ถึงเลเวลรับใหม่
  await service.kill(low, { key: "one", typeId: hunt.typeId, level: hunt.minLevel, mapId: lane });
  v = await service.view(low);
  assert.deepEqual([v.questId, v.status, v.objective!.progress], [id, "active", 1]);
});

test("(G10.99) ซากนคร: คนที่ล่าค้างไว้นับต่อจากเดิม และมอนเลเวลที่เพิ่มเข้าเป้านับด้วย · งานที่สามรับได้ก่อนเพดานเลเวล", async (t) => {
  const s = memorySaves(t), service = createMainQuestService(s.save, bagRulesOf(), { mapAvailable: () => true });
  const lane = "sun-ruins-01", id = "regional-sun-ruins-01-02";
  const who = await hero(s, "sun", 48, [id], lane);
  for (const questId of ["regional-sun-ruins-01-01"]) for (let i = 0; i < 2; i++) await s.save.advanceQuest({ playerId: who, questId, goal: 2, eventId: "done" + i });
  for (let i = 0; i < 7; i++) await s.save.advanceQuest({ playerId: who, questId: id + ".hunt", goal: 25, eventId: "before" + i });
  let v = await service.view(who);
  assert.deepEqual([v.questId, v.status, v.objective!.progress], [id, "active", 7]);
  await service.kill(who, { key: "new-level", typeId: "hollow.sr-codex.48", level: 48, mapId: lane });
  v = await service.view(who);
  assert.equal(v.objective!.progress, 8);
  assert.ok(questMinLevel(quests.find((q) => q.id === "regional-sun-ruins-01-03")!) <= 50);
});

test("เควสที่รับไว้ในแมพซึ่งปิดอยู่: พักไว้ ไม่นำทางไปแมพที่เข้าไม่ได้ เปิดแมพแล้วทำต่อ", async (t) => {
  const s = memorySaves(t), closed = new Set(["frostglass-basin-01", "winterstorm-pass-01"]);
  const service = createMainQuestService(s.save, bagRulesOf(), { mapAvailable: (id: string) => !closed.has(id) });
  for (const [id, lane] of [["regional-frostglass-basin-01-01", "frostglass-basin-01"], ["survey-winterstorm-pass-01-01", "winterstorm-pass-01"]] as const) {
    const who = await hero(s, "closed-" + lane, 48, [id], lane);
    let v = await service.view(who);
    assert.deepEqual([v.lane, v.status, v.routes!.some((r: any) => r.lane === lane)], ["main", "available", false], id);
    closed.delete(lane);
    v = await service.view(who);
    assert.deepEqual([v.questId, v.status], [id, "active"]);
  }
});
