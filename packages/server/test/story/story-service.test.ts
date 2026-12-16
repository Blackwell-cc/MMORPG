// (G10.22 แชมป์ 16–17 ธ.ค. 2026) เควสหลักตอน 2–6 บนตารางภารกิจเดิม (ไม่มีรุ่นฐานข้อมูลใหม่) · quests.json รูปแบบ 3 (ล่าตามชนิด แมพ ช่วงเลเวล)
// Q03 ล็อก · Q04 ผิดแมพหรือไกล · Q05 ไม่ยกยอด · Q06 ผู้เล่นแยกกัน · Q07 ลำดับ · Q11 พร้อมส่งไม่จบเอง · Q14 ปิดเปิด · Q15 ส่งซ้ำ/พร้อมกันได้ผลครั้งเดียว
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAIN_STORY_CUE_IDS, MAIN_STORY_RAW } from "@upclass/shared/data/main-story.generated.ts";
import { validateMainStory, type MainStory } from "@upclass/shared/data/main-story.ts";
import { TUTORIAL_MILESTONES, TUTORIAL_QUEST_ID } from "@upclass/shared/data/tutorial.ts";
import type { ItemStack } from "@upclass/shared";
import type { SaveBackend } from "../../src/persistence/types.ts";
import { createStoryService, type StoryPlace, type StoryService } from "../../src/story/story-service.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const TOWN: StoryPlace = { mapId: "town-test", x: 0, y: 0 };
const BAG = (maxBagStacks = 200) => () => ({ maxBagStacks, maxStackQty: 9999, stackable: true });

function filledStory(): MainStory {
  const raw = structuredClone(MAIN_STORY_RAW) as any;
  raw.status.runtimeEnabled = true;
  for (const e of Object.values(raw.entities) as any[]) if (!e.npcId && ["kai", "luna", "zen", "nadia"].includes(e.ref)) e.npcId = `test-${e.ref}`;
  let x = 0;
  for (const p of Object.values(raw.points) as any[]) Object.assign(p, { mapId: "field-test", x: (x += 1000), y: 0 });
  const { story, errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
  assert.deepEqual(errors, []);
  return story!;
}
const STORY = filledStory();
const at = (k: string): StoryPlace => { const p = STORY.points.get(k)!; return { mapId: p.mapId!, x: p.x!, y: p.y! }; };
const service = (save: SaveBackend, maxBagStacks?: number): StoryService =>
  createStoryService({ store: save, story: STORY, bagRules: BAG(maxBagStacks), npcPlace: () => TOWN });
/** มอนที่ตายในห้องทุ่ง (เลเวลจากนิยามฝั่งเซิร์ฟเวอร์) */
const PUFF = { typeId: "puffcap.sleepy", mapId: "meadow-01", level: 2 };
const qty = (bag: ItemStack[], id: string) => bag.filter((s) => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0);
const statusOf = async (s: StoryService, p: string) => Object.fromEntries((await s.snapshot(p)).quests.map((q) => [q.id, q.status]));
/** บทสอน G10.2 ส่งแล้ว (หลักชัย 3 ในแถว guild-journey) */
async function reportTutorial(save: SaveBackend, playerId: string) {
  for (let i = 0; i < TUTORIAL_MILESTONES; i++) await save.advanceQuest({ playerId, questId: TUTORIAL_QUEST_ID, eventId: `t${i}`, goal: TUTORIAL_MILESTONES });
}

test("ข้อมูลจริง (ยังขาดรหัสคน การเปิดใช้ และมอนเลเวลใหม่): รับไม่ได้ ไม่บันทึก · เป้าเห็ด 5 และรางวัลตอน 2 ตามที่เจ้าของรับ · ตอน 3 รอมอนเลเวล", async (t) => {
  const { save } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("story-pending", "A");
  const real = createStoryService({ store: save, bagRules: BAG(), npcPlace: () => TOWN });
  const ep2 = (await real.snapshot(playerId)).quests[1]!;
  assert.equal(ep2.gate.open, false);
  assert.equal(ep2.objectives[0]!.goal, 5);
  assert.deepEqual(ep2.objectives[0]!.hunt, { mapId: "meadow-01", typeId: "puffcap.sleepy", minLevel: 2, maxLevel: 3, enforceLevel: true });
  assert.ok((await real.snapshot(playerId)).quests[2]!.gate.missing.includes("monster-level:bun.sprout:4-5"), "ตอน 3 รอกระต่าย Lv4–5 (G6.28)");
  assert.deepEqual(ep2.reward, { coins: 18, baseExp: 80, jobExp: 40, items: [{ itemTypeId: ITEM.hpPotionS, qty: 2 }], paidBy: "G10.22/quest-completion" });
  assert.deepEqual(await real.accept({ playerId, questId: "main-return-02", at: TOWN }), { ok: false, reason: "pending" });
  assert.equal((await save.getQuests(playerId)).length, 0);
});

test("ตอน 2 ครบวง: ล็อกก่อนบทสอน · ไม่ยกยอด · ลำดับ · ระยะ · พร้อมส่งไม่จบเอง · รางวัลครั้งเดียว · ปิดเปิดยังอยู่", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  let s1 = saves.open();
  const { playerId } = await s1.save.loadOrCreatePlayer("story-a", "A");
  let svc = service(s1.save);
  assert.equal((await statusOf(svc, playerId))["main-return-02"], "locked");
  assert.deepEqual(await svc.accept({ playerId, questId: "main-return-02", at: TOWN }), { ok: false, reason: "locked" });
  await reportTutorial(s1.save, playerId);
  assert.deepEqual(await svc.onKill({ playerId, ...PUFF, eventId: "m1" }), [], "ล่าก่อนรับไม่นับ");
  assert.deepEqual(await svc.accept({ playerId, questId: "main-return-02", at: { ...TOWN, x: 500 } }), { ok: false, reason: "too-far" });
  assert.deepEqual(await svc.accept({ playerId, questId: "main-return-02", at: { ...TOWN, mapId: "x" } }), { ok: false, reason: "wrong-map" });
  assert.deepEqual(await svc.accept({ playerId, questId: "main-return-02", at: TOWN }), { ok: true, kind: "accept", questId: "main-return-02" });
  assert.deepEqual(await svc.accept({ playerId, questId: "main-return-02", at: TOWN }), { ok: false, reason: "already-active" });
  assert.deepEqual(await svc.confirm({ playerId, questId: "main-return-02", pointKey: "kai-return", at: at("kai-return") }), { ok: false, reason: "not-open" });
  assert.deepEqual(await svc.onKill({ playerId, typeId: "slime.leaf", mapId: "meadow-01", level: 1, eventId: "s1" }), [], "ชนิดอื่นไม่นับแทน");
  assert.deepEqual(await svc.onKill({ playerId, ...PUFF, level: 4, eventId: "p4" }), [], "เลเวลนอกช่วงไม่นับ");
  assert.deepEqual(await svc.onKill({ playerId, ...PUFF, mapId: "forest-01", eventId: "pf" }), [], "แมพอื่นไม่นับ");
  assert.deepEqual(await svc.onKill({ playerId, ...PUFF, level: Number.NaN, eventId: "pn" }), [], "เลเวลเสียไม่นับ");
  assert.deepEqual(await svc.onKill({ playerId, ...PUFF, eventId: "m2" }), [{ questId: "main-return-02", objectiveKey: "hunt", progress: 1, goal: 5 }]);
  assert.deepEqual(await svc.onKill({ playerId, ...PUFF, eventId: "m2" }), [], "รหัสเดิมไม่นับซ้ำ");
  await s1.save.close();
  s1 = saves.open();
  svc = service(s1.save);
  assert.equal((await svc.snapshot(playerId)).quests[1]!.objectives[0]!.progress, 1);
  for (let m = 3; m <= 10; m++) await svc.onKill({ playerId, ...PUFF, level: 3, eventId: `m${m}` });
  assert.equal((await svc.snapshot(playerId)).quests[1]!.objectives[0]!.progress, 5, "ไม่เกินเป้า");
  const kai = at("kai-return");
  assert.deepEqual(await svc.confirm({ playerId, questId: "main-return-02", pointKey: "kai-return", at: { ...kai, x: kai.x + 200 } }), { ok: false, reason: "too-far" });
  assert.equal((await svc.confirm({ playerId, questId: "main-return-02", pointKey: "kai-return", at: kai })).ok, true);
  assert.equal((await statusOf(svc, playerId))["main-return-02"], "ready");
  const coins = qty(await s1.save.getInventory(playerId), ITEM.coin);
  assert.deepEqual(await service(s1.save, 0).submit({ playerId, questId: "main-return-02", at: TOWN }), { ok: false, reason: "bag-full" });
  assert.equal(qty(await s1.save.getInventory(playerId), ITEM.coin), coins, "กระเป๋าเต็มย้อนทั้งหมด");
  const done = await svc.submit({ playerId, questId: "main-return-02", at: TOWN });
  assert.equal(done.ok, true);
  assert.equal(done.ok && done.after?.exp !== undefined, true);
  assert.deepEqual(await svc.submit({ playerId, questId: "main-return-02", at: TOWN }), { ok: false, reason: "completed" });
  await s1.save.close();
  s1 = saves.open();
  svc = service(s1.save);
  assert.equal(qty(await s1.save.getInventory(playerId), ITEM.coin), coins + 18);
  assert.equal(qty(await s1.save.getInventory(playerId), ITEM.hpPotionS), 2);
  const st = await statusOf(svc, playerId);
  assert.deepEqual([st["main-return-02"], st["main-return-03"]], ["completed", "available"]);
});

test("Q06 ผู้เล่นสองคนแยกกัน · Q15 ส่งพร้อมกันสองคำขอ จบและได้รางวัลครั้งเดียว", async (t) => {
  const { save } = memorySaves(t);
  const a = (await save.loadOrCreatePlayer("p1", "A")).playerId;
  const b = (await save.loadOrCreatePlayer("p2", "B")).playerId;
  await reportTutorial(save, a);
  await reportTutorial(save, b);
  const svc = service(save);
  await svc.accept({ playerId: a, questId: "main-return-02", at: TOWN });
  await svc.accept({ playerId: b, questId: "main-return-02", at: TOWN });
  await svc.onKill({ playerId: a, ...PUFF, eventId: `m1:${a}` });
  await svc.onKill({ playerId: b, ...PUFF, eventId: `m1:${b}` });
  await svc.onKill({ playerId: a, ...PUFF, eventId: `m2:${a}` });
  assert.deepEqual([(await svc.snapshot(a)).quests[1]!.objectives[0]!.progress, (await svc.snapshot(b)).quests[1]!.objectives[0]!.progress], [2, 1]);
  assert.equal(await svc.markFlag(a, "E2-scene"), true);
  assert.equal(await svc.markFlag(a, "E2-scene"), false);
  assert.deepEqual((await svc.snapshot(b)).flags, []);
  for (let m = 3; m <= 5; m++) await svc.onKill({ playerId: a, ...PUFF, eventId: `m${m}` });
  await svc.confirm({ playerId: a, questId: "main-return-02", pointKey: "kai-return", at: at("kai-return") });
  const coins = qty(await save.getInventory(a), ITEM.coin);
  const r = await Promise.all([1, 2].map(() => svc.submit({ playerId: a, questId: "main-return-02", at: TOWN })));
  assert.equal(r.filter((x) => x.ok).length, 1);
  assert.equal(qty(await save.getInventory(a), ITEM.coin), coins + 18);
});
