// (G10.22 แชมป์ 16 ธ.ค. 2026) บริการและการบันทึกเควสหลัก (ฐานข้อมูลรุ่น 11)
// ครอบคลุม acceptance Q03 ล็อก · Q04 ผิดแมพหรือไกล · Q05 ไม่ยกยอด · Q06/Q13 ผู้เล่นแยกกัน · Q07/Q09 ลำดับ · Q11 พร้อมส่งไม่จบเอง
// · Q14 ปิดเปิดยังอยู่ · Q15 ส่งซ้ำพร้อมกันไม่ซ้ำผล · Q23 ย้ายรุ่นเก็บข้อมูลเดิม · ค่ารอกำหนดรับไม่ได้
// ใช้ข้อมูลจริงของ Codex ที่เติมค่าทดสอบ (ไม่ใช่ค่าที่เจ้าของเลือก)
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAIN_STORY_CUE_IDS, MAIN_STORY_RAW } from "@upclass/shared/data/main-story.generated.ts";
import { PENDING_LABEL, validateMainStory, type MainStory } from "@upclass/shared/data/main-story.ts";
import type { ItemStack } from "@upclass/shared";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import type { SaveBackend } from "../../src/persistence/types.ts";
import { createStoryService, type StoryPlace, type StoryService } from "../../src/story/story-service.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const TOWN: StoryPlace = { mapId: "town-test", x: 0, y: 0 };
const BAG = (maxBagStacks = 200) => () => ({ maxBagStacks, maxStackQty: 9999, stackable: true });

/** ข้อมูลจริงที่เติมค่าทดสอบ: เป้าล่า 3 และ 2 · รางวัล 10 เหรียญ (ตอน 3 ได้ยาเล็ก 2) · จุดทุกจุดบนแมพ field-test ห่างกัน 1,000 */
function filledStory(): MainStory {
  const raw = structuredClone(MAIN_STORY_RAW) as any;
  raw.status.runtimeEnabled = true;
  raw.parameters["episode02.slimeGoal"] = 3;
  raw.parameters["episode04.slimeGoal"] = 2;
  for (const e of Object.values(raw.entities) as any[]) if (!e.npcId && ["kai", "luna", "zen", "nadia"].includes(e.ref)) e.npcId = `test-${e.ref}`;
  let x = 0;
  for (const p of Object.values(raw.points) as any[]) Object.assign(p, { mapId: "field-test", x: (x += 1000), y: 0 });
  for (const q of raw.quests)
    if (q.reward.kind === "unconfigured")
      q.reward = { kind: "configured", coins: 10, experience: { base: 0, job: 0 }, items: q.id === "main-return-03" ? [{ itemTypeId: ITEM.hpPotionS, qty: 2 }] : [] };
  const { story, errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
  assert.deepEqual(errors, []);
  return story!;
}
const STORY = filledStory();
const at = (pointKey: string): StoryPlace => {
  const p = STORY.points.get(pointKey)!;
  return { mapId: p.mapId!, x: p.x!, y: p.y! };
};

function service(save: SaveBackend, opts: { reported?: Set<string>; story?: MainStory; maxBagStacks?: number } = {}): StoryService {
  const reported = opts.reported ?? null;
  return createStoryService({
    ledger: save,
    story: opts.story ?? STORY,
    tutorialReported: async (id) => reported === null || reported.has(id),
    bagRules: BAG(opts.maxBagStacks),
    npcPlace: () => TOWN,
  });
}
const qty = (bag: ItemStack[], typeId: string) => bag.filter((s) => s.itemTypeId === typeId).reduce((n, s) => n + s.qty, 0);
const statusOf = async (s: StoryService, playerId: string) => Object.fromEntries((await s.snapshot(playerId)).quests.map((q) => [q.id, q.status]));

test("ข้อมูลจริงของ Codex (ยังว่าง): ทุกตอนรอกำหนด รับไม่ได้ · ไม่ต่อบทสอน = ตอน 1 ก็รอ G10.2", async (t) => {
  const { save } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("story-pending", "A");
  const real = createStoryService({ ledger: save, bagRules: BAG(), npcPlace: () => TOWN });
  const snap = await real.snapshot(playerId);
  assert.ok(snap.quests.every((q) => !q.gate.open && q.gate.label === PENDING_LABEL));
  assert.ok(snap.quests[0]!.gate.missing.includes("tutorial:G10.2"));
  const ep2 = snap.quests[1]!;
  assert.equal(ep2.objectives[0]!.goal, null, "เป้าที่ยังไม่กำหนดแสดง null ไม่ใช่ 0");
  assert.deepEqual(await real.accept({ playerId, requestId: "a1", questId: "main-return-02", at: TOWN }), { ok: false, reason: "pending" });
  assert.equal((await save.storyOf(playerId)).quests.length, 0, "ถูกปฏิเสธไม่บันทึก");
});

test("ตอน 2 ครบวง: ล็อกก่อนบทสอน · ล่าก่อนรับไม่นับ · ลำดับ · ไกลหรือผิดแมพไม่นับ · พร้อมส่งไม่จบเอง · ส่งได้เงินครั้งเดียว · ปิดเปิดยังอยู่", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const reported = new Set<string>();
  let s1 = saves.open();
  const { playerId } = await s1.save.loadOrCreatePlayer("story-a", "A");
  let svc = service(s1.save, { reported });

  // Q03 ตอนก่อนยังไม่จบ = ล็อก
  assert.equal((await statusOf(svc, playerId))["main-return-02"], "locked");
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-early", questId: "main-return-02", at: TOWN }), { ok: false, reason: "locked" });
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-1", questId: "main-return-01", at: TOWN }), { ok: false, reason: "tutorial-episode" });
  reported.add(playerId);
  // Q05 ล่าก่อนรับไม่ยกยอด
  assert.deepEqual(await svc.onKill({ playerId, typeId: "slime.leaf", eventId: "field:m1:1:" + playerId }), []);
  // Q04 อยู่ไกลคนให้เควส
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-far", questId: "main-return-02", at: { ...TOWN, x: 500 } }), { ok: false, reason: "too-far" });
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-map", questId: "main-return-02", at: { ...TOWN, mapId: "elsewhere" } }), { ok: false, reason: "wrong-map" });
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-2", questId: "main-return-02", at: TOWN }), { ok: true, kind: "accept", questId: "main-return-02" });
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-2", questId: "main-return-02", at: TOWN }), { ok: true, kind: "accept", questId: "main-return-02" }, "รหัสเดิม = ผลเดิม");
  assert.deepEqual(await svc.accept({ playerId, requestId: "acc-3", questId: "main-return-02", at: TOWN }), { ok: false, reason: "already-active" });

  // Q07 คุยไคก่อนล่าครบไม่ได้
  assert.deepEqual(await svc.confirm({ playerId, requestId: "c-early", questId: "main-return-02", pointKey: "kai-return", at: at("kai-return") }), { ok: false, reason: "not-open" });
  assert.deepEqual(await svc.onKill({ playerId, typeId: "puffcap.sleepy", eventId: "field:p1:1:" + playerId }), [], "มอนชนิดอื่นไม่นับ");
  assert.deepEqual(await svc.onKill({ playerId, typeId: "slime.leaf", eventId: "field:m2:1:" + playerId }), [{ questId: "main-return-02", objectiveKey: "hunt", progress: 1, goal: 3 }]);
  assert.deepEqual(await svc.onKill({ playerId, typeId: "slime.leaf", eventId: "field:m2:1:" + playerId }), [], "รหัสรางวัลการฆ่าเดิมไม่นับซ้ำ");

  // Q14 ปิดเปิดเซิร์ฟเวอร์กลางตอน
  await s1.save.close();
  s1 = saves.open();
  svc = service(s1.save, { reported });
  assert.equal((await svc.snapshot(playerId)).quests[1]!.objectives[0]!.progress, 1);
  await svc.onKill({ playerId, typeId: "slime.leaf", eventId: "field:m3:1:" + playerId });
  await svc.onKill({ playerId, typeId: "slime.leaf", eventId: "field:m4:1:" + playerId });
  assert.deepEqual(await svc.onKill({ playerId, typeId: "slime.leaf", eventId: "field:m5:1:" + playerId }), [], "ครบแล้วไม่นับเกิน");

  // Q04 จุดคุย: ผิดแมพหรือไกล
  const kai = at("kai-return");
  assert.deepEqual(await svc.confirm({ playerId, requestId: "c-map", questId: "main-return-02", pointKey: "kai-return", at: { ...kai, mapId: "town-test" } }), { ok: false, reason: "wrong-map" });
  assert.deepEqual(await svc.confirm({ playerId, requestId: "c-far", questId: "main-return-02", pointKey: "kai-return", at: { ...kai, x: kai.x + 200 } }), { ok: false, reason: "too-far" });
  assert.deepEqual(await svc.confirm({ playerId, requestId: "c-sign", questId: "main-return-02", pointKey: "old-sign-front", at: at("old-sign-front") }), { ok: false, reason: "wrong-target" });
  const ok = { ok: true, kind: "confirm", questId: "main-return-02", objectiveKey: "hear-return-route", progress: 1, goal: 1 };
  assert.deepEqual(await svc.confirm({ playerId, requestId: "c-kai", questId: "main-return-02", pointKey: "kai-return", at: kai }), ok);
  assert.deepEqual(await svc.confirm({ playerId, requestId: "c-kai", questId: "main-return-02", pointKey: "kai-return", at: kai }), ok, "ยืนยันซ้ำรหัสเดิม = ผลเดิม");
  assert.deepEqual(await svc.submit({ playerId, requestId: "c-kai", questId: "main-return-02", at: TOWN }), { ok: false, reason: "bad-request" }, "รหัสเดิมคนละคำขอ");

  // Q11 พร้อมส่งแต่ไม่จบเอง
  assert.equal((await statusOf(svc, playerId))["main-return-02"], "ready");
  assert.equal((await statusOf(svc, playerId))["main-return-03"], "locked");
  const before = qty(await s1.save.getInventory(playerId), ITEM.coin);
  assert.deepEqual(await svc.submit({ playerId, requestId: "s-far", questId: "main-return-02", at: { ...TOWN, x: 999 } }), { ok: false, reason: "too-far" });
  assert.deepEqual(await svc.submit({ playerId, requestId: "s-2", questId: "main-return-02", at: TOWN }), { ok: true, kind: "submit", questId: "main-return-02" });
  assert.deepEqual(await svc.submit({ playerId, requestId: "s-2", questId: "main-return-02", at: TOWN }), { ok: true, kind: "submit", questId: "main-return-02" });
  assert.deepEqual(await svc.submit({ playerId, requestId: "s-3", questId: "main-return-02", at: TOWN }), { ok: false, reason: "completed" });

  await s1.save.close();
  s1 = saves.open();
  svc = service(s1.save, { reported });
  assert.equal(qty(await s1.save.getInventory(playerId), ITEM.coin), before + 10, "รางวัลครั้งเดียว อยู่หลังปิดเปิด");
  const st = await statusOf(svc, playerId);
  assert.equal(st["main-return-02"], "completed");
  assert.equal(st["main-return-03"], "available");
  // ส่งรหัสเดิมหลังปิดเปิด = ผลเดิม ไม่ให้ซ้ำ
  assert.deepEqual(await svc.submit({ playerId, requestId: "s-2", questId: "main-return-02", at: TOWN }), { ok: true, kind: "submit", questId: "main-return-02" });
  assert.equal(qty(await s1.save.getInventory(playerId), ITEM.coin), before + 10);
});

test("Q06/Q13 ผู้เล่นสองคนแยกกัน: ล่าตัวเดียวกันได้เครดิตทั้งคู่ (ห้องส่งต่อคน) · คืบหน้าและจบของคนหนึ่งไม่แตะอีกคน", async (t) => {
  const { save } = memorySaves(t);
  const a = (await save.loadOrCreatePlayer("story-p1", "A")).playerId;
  const b = (await save.loadOrCreatePlayer("story-p2", "B")).playerId;
  const svc = service(save);
  await svc.accept({ playerId: a, requestId: "a", questId: "main-return-02", at: TOWN });
  await svc.accept({ playerId: b, requestId: "a", questId: "main-return-02", at: TOWN });
  // มอนตัวเดียว ทั้งคู่ตีโดน: รหัสรางวัลแยกตามผู้เล่น (แบบเดียวกับบทสอน)
  await svc.onKill({ playerId: a, typeId: "slime.leaf", eventId: `field:m1:1:${a}` });
  await svc.onKill({ playerId: b, typeId: "slime.leaf", eventId: `field:m1:1:${b}` });
  await svc.onKill({ playerId: a, typeId: "slime.leaf", eventId: `field:m2:1:${a}` });
  const pa = (await svc.snapshot(a)).quests[1]!.objectives[0]!.progress;
  const pb = (await svc.snapshot(b)).quests[1]!.objectives[0]!.progress;
  assert.deepEqual([pa, pb], [2, 1]);
  await svc.markFlag(a, "E2-scene-once");
  assert.deepEqual((await svc.snapshot(b)).flags, []);
  assert.equal(await svc.markFlag(a, "E2-scene-once"), false, "จดซ้ำ = มีแล้ว");
});

test("Q09 ตอน 4 ตามลำดับ: ล่าครบ → ป้ายหลัง → ทางอ้อม · Q15 ส่งพร้อมกันสองคำขอ จบครั้งเดียว รางวัลครั้งเดียว", async (t) => {
  const { save } = memorySaves(t);
  const p = (await save.loadOrCreatePlayer("story-ep4", "A")).playerId;
  const svc = service(save);
  // ผ่านตอน 2 และ 3 เร็ว ๆ
  await svc.accept({ playerId: p, requestId: "a2", questId: "main-return-02", at: TOWN });
  for (const m of ["1", "2", "3"]) await svc.onKill({ playerId: p, typeId: "slime.leaf", eventId: `k${m}` });
  await svc.confirm({ playerId: p, requestId: "c2", questId: "main-return-02", pointKey: "kai-return", at: at("kai-return") });
  assert.equal((await svc.submit({ playerId: p, requestId: "s2", questId: "main-return-02", at: TOWN })).ok, true);
  await svc.accept({ playerId: p, requestId: "a3", questId: "main-return-03", at: TOWN });
  await svc.confirm({ playerId: p, requestId: "c3", questId: "main-return-03", pointKey: "old-sign-front", at: at("old-sign-front") });
  assert.equal((await svc.submit({ playerId: p, requestId: "s3", questId: "main-return-03", at: TOWN })).ok, true);
  assert.equal(qty(await save.getInventory(p), ITEM.hpPotionS), 2, "ของรางวัลเข้ากระเป๋า");

  assert.equal((await svc.accept({ playerId: p, requestId: "a4", questId: "main-return-04", at: TOWN })).ok, true);
  assert.deepEqual(await svc.confirm({ playerId: p, requestId: "c4-back-early", questId: "main-return-04", pointKey: "old-sign-back", at: at("old-sign-back") }), { ok: false, reason: "not-open" });
  await svc.onKill({ playerId: p, typeId: "slime.leaf", eventId: "k4-1" });
  await svc.onKill({ playerId: p, typeId: "slime.leaf", eventId: "k4-2" });
  assert.deepEqual(await svc.confirm({ playerId: p, requestId: "c4-route-early", questId: "main-return-04", pointKey: "return-route-observation", at: at("return-route-observation") }), { ok: false, reason: "not-open" });
  assert.equal((await svc.confirm({ playerId: p, requestId: "c4-back", questId: "main-return-04", pointKey: "old-sign-back", at: at("old-sign-back") })).ok, true);
  assert.equal((await svc.confirm({ playerId: p, requestId: "c4-route", questId: "main-return-04", pointKey: "return-route-observation", at: at("return-route-observation") })).ok, true);

  const coins = qty(await save.getInventory(p), ITEM.coin);
  const [x, y] = await Promise.all([
    svc.submit({ playerId: p, requestId: "s4-x", questId: "main-return-04", at: TOWN }),
    svc.submit({ playerId: p, requestId: "s4-y", questId: "main-return-04", at: TOWN }),
  ]);
  assert.equal([x, y].filter((r) => r.ok).length, 1, "จบครั้งเดียว");
  assert.equal(qty(await save.getInventory(p), ITEM.coin), coins + 10, "รางวัลครั้งเดียว");
});

test("บันทึก: กระเป๋าเต็มตอนส่ง = ย้อนทั้งหมด ยังพร้อมส่ง · เป้าล็อกตอนรับ · ขั้นเต็มไม่กินรหัสเหตุการณ์", async (t) => {
  const { save } = memorySaves(t);
  const p = (await save.loadOrCreatePlayer("story-ledger", "A")).playerId;
  assert.deepEqual(await save.commitStoryAccept({ playerId: p, requestId: "r1", questId: "main-return-03", format: 1, objectives: [{ key: "inspect-sign", goal: 1 }], result: { ok: true } }), { outcome: "accepted" });
  assert.deepEqual(await save.commitStoryProgress({ playerId: p, questId: "main-return-03", objectiveKey: "inspect-sign", eventId: "e1" }), { outcome: "advanced", progress: 1, goal: 1 });
  assert.deepEqual(await save.commitStoryProgress({ playerId: p, questId: "main-return-03", objectiveKey: "inspect-sign", eventId: "e2" }), { outcome: "full" });
  assert.deepEqual(await save.commitStoryProgress({ playerId: p, questId: "main-return-02", objectiveKey: "hunt", eventId: "e3" }), { outcome: "not-active" });
  const grant = { coins: 5, items: [{ itemTypeId: ITEM.hpPotionS, qty: 1 }] };
  assert.deepEqual(await save.commitStoryComplete({ playerId: p, requestId: "d1", questId: "main-return-03", grant, bagRules: BAG(0), result: {} }), { outcome: "bag-full" });
  const rec = await save.storyOf(p);
  assert.equal(rec.quests[0]!.status, "active", "ย้อนการจบ");
  assert.equal(qty(await save.getInventory(p), ITEM.coin), 0, "ย้อนเงิน");
  assert.equal(await save.findStoryRequest(p, "d1"), undefined, "ไม่จดคำขอที่ล้ม");
  assert.deepEqual(await save.commitStoryComplete({ playerId: p, requestId: "d1", questId: "main-return-03", grant, bagRules: BAG(), result: { ok: 1 } }), { outcome: "completed" });
  assert.deepEqual((await save.findStoryRequest(p, "d1"))?.result, { ok: 1 });
  await assert.rejects(save.commitStoryAccept({ playerId: "nobody", requestId: "x", questId: "main-return-02", format: 1, objectives: [{ key: "hunt", goal: 1 }], result: {} }));
  await assert.rejects(save.commitStoryAccept({ playerId: p, requestId: "x", questId: "main-return-02", format: 1, objectives: [{ key: "hunt", goal: 0 }], result: {} }), "เป้า 0 ไม่ถูกบันทึก");
});

test("Q23 ไฟล์รุ่น 10 อัปเดตเป็นรุ่น 11: ผู้เล่น ของ และภารกิจเดิมอยู่ครบ ทุกคนยังไม่รับเควสหลัก", async (t) => {
  assert.equal(SCHEMA_VERSION, 11);
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const db = new DatabaseSync(saves.file);
  migrate(db, 10);
  db.exec(`
    INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES ('p1', 'k1', 'Old', 4, 7, 0, 0);
    INSERT INTO quest_progress (player_id, quest_id, progress, goal, completed_at, updated_at) VALUES ('p1', 'first-steps', 1, 1, 5, 5);
  `);
  migrate(db);
  assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 11);
  db.close();
  const s = saves.open();
  const old = await s.save.loadOrCreatePlayer("k1", "x");
  assert.deepEqual([old.playerId, old.name, old.level, old.exp], ["p1", "Old", 4, 7]);
  assert.deepEqual(await s.save.storyOf("p1"), { quests: [], flags: [] });
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.deepEqual(raw.prepare("SELECT quest_id, completed_at FROM quest_progress WHERE player_id = 'p1'").all().map((r) => ({ ...r })), [{ quest_id: "first-steps", completed_at: 5 }]);
  } finally {
    raw.close();
  }
});
