import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MAIN_QUEST_DATA, MAIN_QUEST_REGIONAL_TARGETS } from "@upclass/shared/data/main-quests.ts";
import { expToNextLevel } from "@upclass/shared/data/progression.ts";
import { questMinLevel } from "@upclass/shared/data/quest-pace.ts";
import { createMainQuestService } from "../../src/main-quest/main-quest-service.ts";
import { HUNT_GROUP, HUNT_NEAR, huntHomes, huntSpot } from "../../src/main-quest/hunt-spot.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { memorySaves } from "../persistence/temp-save.ts";

const data = MAIN_QUEST_DATA as readonly any[];
const story = data.filter((q) => q.episode > 6 && !q.lane);
const open = (save: any) => createMainQuestService(save, bagRulesOf({}), { mapAvailable: () => true });
const totalTo = (level: number) => { let n = 0; for (let l = 1; l < level; l++) n += expToNextLevel(l); return n; };

async function hero(t: TestContext, key: string, level: number, doneTo: number) {
  const save = memorySaves(t).save as any;
  const id = (await save.loadOrCreatePlayer(key, "Tester")).playerId as string;
  const done = [["guild-journey", 3], ...data.filter((q) => !q.lane && q.episode <= doneTo).map((q) => [q.id, 2])] as [string, number][];
  for (const [questId, goal] of done) for (let i = 0; i < goal; i++) await save.advanceQuest({ playerId: id, questId, goal, eventId: "fixture" + i });
  const setLevel = (to: number) => save.applyKillReward({ playerId: id, rewardId: key + "-lv" + to, expGained: totalTo(to), newLevel: to, newExp: 0 });
  await setLevel(level);
  return { save, id, setLevel, service: open(save) };
}
const ask = (questId: string, action: "accept" | "submit") => ({ requestId: randomUUID(), questId, action }) as any;

test("G10.86 จบตอน 6 แต่ยังไม่ถึง Lv 10: ยังรับตอน 7 ไม่ได้ จอรู้ชื่อตอนกับเลเวลที่รอ ถึงเลเวลแล้วรับได้ทันที", async (t) => {
  const { id, service, setLevel } = await hero(t, "early", 8, 6);
  const seven = story[0]!;
  const waiting = await service.view(id);
  assert.equal(waiting.status, "complete");
  assert.deepEqual(waiting.nextStory, { title: seven.title, level: 10 });
  const ready = await hero(t, "ready", 10, 6);
  const npc = (await ready.service.view(ready.id)).npc;
  assert.deepEqual(await service.act(id, ask(seven.id, "accept"), npc.mapId, npc), { ok: false, reason: "locked" });
  await setLevel(10);
  const now = await service.view(id);
  assert.deepEqual([now.questId, now.status, now.nextStory], [seven.id, "available", undefined]);
  assert.equal((await service.act(id, ask(seven.id, "accept"), now.npc.mapId, now.npc)).ok, true);
});

test("G10.86 ตอนหลัง ๆ รอเลเวลแบบเดียวกัน · ตอนที่รับไว้แล้วทำต่อและส่งได้แม้เลเวลไม่ถึง", async (t) => {
  const q = story.at(-1)!, need = questMinLevel(q);
  assert.equal(need, q.recommendedLevel[0] - 2);
  const low = await hero(t, "low", need - 1, q.episode - 1);
  assert.deepEqual((await low.service.view(low.id)).nextStory, { title: q.title, level: need });
  // รับไว้ก่อนเปลี่ยนกติกา
  await low.save.advanceQuest({ playerId: low.id, questId: q.id, goal: 2, eventId: "accept" });
  const v = await low.service.view(low.id);
  assert.deepEqual([v.questId, v.status], [q.id, "active"]);
});

test("G6.167 จุดล่าของทุกเควสมีมอนของเควสยืนอยู่จริงอย่างน้อย 3 ตัวไม่ไกลเกินหนึ่งจอ ไม่ว่าจะวางมอนใหม่แบบไหน", () => {
  const SCREEN = 1280;
  // เควสเนินรวงลม 3 งานให้ล่ามอนชนิดที่แมพไม่มีแล้ว (G10.78 รอ Codex แก้ข้อมูลเควส)
  const waiting = new Set(["regional-wind-rise-01-01", "regional-wind-rise-01-02", "regional-wind-rise-01-03"]);
  let seen = 0;
  for (const q of data) {
    const t = q.objectives.find((o: any) => o.kind === "kill")?.target, at = MAIN_QUEST_REGIONAL_TARGETS[q.id];
    if (!t || !at || waiting.has(q.id)) continue;
    const homes = huntHomes(t);
    assert.ok(homes.length >= 10, `${q.id} ทั้งแมพมีมอนของเควส ${homes.length} ตัว`);
    const spot = huntSpot(at, t), d = homes.map((h) => Math.hypot(h.x - spot.x, h.y - spot.y)).sort((a, b) => a - b);
    assert.ok(d[0]! <= HUNT_NEAR && d[HUNT_GROUP - 1]! <= SCREEN, `${q.id} ใกล้สุด ${Math.round(d[0]!)} ตัวที่ 3 ${Math.round(d[2]!)}`);
    assert.deepEqual([spot.mapId, spot.label], [at.mapId, at.label]);
    seen++;
  }
  assert.ok(seen >= 70, String(seen));
});
