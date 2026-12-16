// (G10.22 แชมป์ 16–17 ธ.ค. 2026) เควสหลัก 6 ตอน: ข้อมูลในโค้ดตรงไฟล์ของ Codex (รูปแบบ 3 · ลำดับมอนที่เจ้าของรับ G10.29) · ตัวตรวจจับข้อมูลเสีย
// · มอนหรือเลเวลที่ยังไม่มีในเกม = ตอนล็อกรอมอน/แมพ ไม่ใช้มอนอื่นแทน
// · ค่าที่ยังว่างเป็น "รอกำหนด" ไม่ใช่ 0
// · สถานะ ลำดับขั้น และเครดิตล่า (ตีโดนจริงเท่านั้น)
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  decideAccept,
  decideObjective,
  decideSubmit,
  episodeGate,
  loadMainStory,
  MAIN_STORY_KEYS,
  openObjectives,
  ownerDecisionsPending,
  PENDING_LABEL,
  storyKillCredit,
  storyStatus,
  validateMainStory,
  type GameMonsterSpawn,
  type MainStoryId,
  type StoryContext,
  type StoryQuestSave,
} from "@upclass/shared/data/main-story.ts";
import { MAIN_STORY_CUE_IDS, MAIN_STORY_DIALOGUE_SHA256, MAIN_STORY_QUESTS_SHA256, MAIN_STORY_RAW } from "@upclass/shared/data/main-story.generated.ts";

const root = new URL("../../../../", import.meta.url);
const text = (rel: string) => readFileSync(new URL(rel, root), "utf8").replace(/\r\n/g, "\n");
const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

/** ข้อมูลจริงที่เติมเฉพาะส่วนที่ยังรอ (รหัสคนใหม่ พิกัดจุด เปิดใช้) ด้วยค่าทดสอบ · จำนวนและรางวัลใช้ค่าที่เจ้าของรับ */
export function filledRaw(mutate?: (raw: any) => void): unknown {
  const raw = structuredClone(MAIN_STORY_RAW) as any;
  raw.status.runtimeEnabled = true;
  for (const name of Object.keys(raw.entities)) {
    const e = raw.entities[name];
    if (e.ref === "kai") Object.assign(e, { npcId: "test-kai", mapId: "town-01" });
    if (e.ref === "luna") Object.assign(e, { npcId: "test-luna", mapId: "town-01" });
  }
  let x = 100;
  for (const p of Object.values(raw.points) as any[]) Object.assign(p, { mapId: "meadow-01", x: (x += 1000), y: 500 });
  mutate?.(raw);
  return raw;
}
const filled = (mutate?: (raw: any) => void) => {
  const { story, errors } = validateMainStory(filledRaw(mutate), { cueIds: MAIN_STORY_CUE_IDS });
  assert.deepEqual(errors, []);
  return story!;
};
/** มอนครบทุกชนิดและเลเวลตามเป้า (สมมติ G6.28 เสร็จ) · ใช้ทดสอบลำดับและการตัดสินโดยไม่ผูกกับมอนที่วางตอนนี้ */
const ALL_MONSTERS: GameMonsterSpawn[] = ["puffcap.sleepy", "bun.sprout", "crab.pebble", "beetle.acorn", "goblin.rookie"].map((typeId) => ({
  typeId,
  mapId: "meadow-01",
  levels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
}));
const GATE = { tutorialLinked: true, monsters: ALL_MONSTERS };
const kill = (typeId: string, level: number, mapId = "meadow-01") => ({ kind: "kill" as const, typeId, mapId, level });
const ctxOf = (saves: StoryQuestSave[], tutorialReported = true): StoryContext => ({ saves: new Map(saves.map((s) => [s.questId, s])), tutorialReported });
const save = (questId: MainStoryId, objectives: Record<string, [number, number]>, status: "active" | "completed" = "active"): StoryQuestSave => ({
  questId,
  status,
  objectives: Object.fromEntries(Object.entries(objectives).map(([k, [progress, goal]]) => [k, { progress, goal }])),
});

test("ข้อมูลในโค้ดตรงไฟล์ Codex (sha256) · รันซ้ำ tools/sync-main-story.mjs เมื่อ Codex แก้ JSON", () => {
  assert.equal(sha(text("data/Quest/main-story/quests.json")), MAIN_STORY_QUESTS_SHA256, "quests.json เปลี่ยน: รัน node tools/sync-main-story.mjs");
  assert.equal(sha(text("data/Quest/main-story/dialogue.json")), MAIN_STORY_DIALOGUE_SHA256, "dialogue.json เปลี่ยน: รัน node tools/sync-main-story.mjs");
  assert.deepEqual(MAIN_STORY_RAW, JSON.parse(text("data/Quest/main-story/quests.json")));
  assert.equal(MAIN_STORY_CUE_IDS.length, 189, "บท 189 คิว (155 หลัก + 34 คุยซ้ำ)");
});

test("ข้อมูลจริงผ่านตัวตรวจ: 6 ตอนตามคีย์ที่จอง ลำดับก่อนหลังถูก คิวทุกตัวมีในบท", () => {
  const s = loadMainStory();
  assert.deepEqual(s.quests.map((q) => q.id), [...MAIN_STORY_KEYS]);
  assert.deepEqual(s.quests.map((q) => q.prerequisites), [[], ["main-return-01"], ["main-return-02"], ["main-return-03"], ["main-return-04"], ["main-return-05"]]);
  assert.deepEqual(s.quests.map((q) => q.unlock), ["main-return-02", "main-return-03", "main-return-04", "main-return-05", "main-return-06", null]);
  assert.equal(s.quests[0]!.reward.kind, "external", "ตอน 1 ไม่ให้ของเพิ่มจากบทสอน");
  assert.ok(s.quests[0]!.objectives.every((o) => o.kind === "external-tutorial-step"));
});

test("ตัวเลขที่เจ้าของรับ (G10.26 รางวัล · G10.29 มอน): ตอน 1–6 ล่า 6 ชนิด 27 ตัว (ตอน 2–6 ตามช่วงเลเวล) · รางวัลรวม 800/400/128/ยา 12 · ยังรอกำหนดเพราะรหัสคน พิกัด และ Codex ยังไม่เปิดใช้", () => {
  const s = loadMainStory();
  const hunts = s.quests.slice(1).map((q) => {
    const o = q.objectives.find((x) => x.key === "hunt")!;
    return [q.id, o.hunt!.typeId, o.hunt!.mapId, o.hunt!.minLevel, o.hunt!.maxLevel, o.goal];
  });
  assert.deepEqual(hunts, [
    ["main-return-02", "puffcap.sleepy", "meadow-01", 2, 3, 5],
    ["main-return-03", "bun.sprout", "meadow-01", 4, 5, 5],
    ["main-return-04", "crab.pebble", "meadow-01", 6, 7, 6],
    ["main-return-05", "beetle.acorn", "meadow-01", 8, 8, 5],
    ["main-return-06", "goblin.rookie", "meadow-01", 9, 9, 3],
  ]);
  assert.equal(hunts.reduce((n, h) => n + (h[5] as number), 0) + 3, 27, "ตอน 2–6 รวม 24 ตัว + สไลม์ 3 ตัวในบทสอนตอน 1 = 27 (6 ชนิด)");
  const total = { base: 0, job: 0, coins: 0, potions: 0 };
  for (const q of s.quests) {
    const r = q.reward;
    assert.ok(r.kind === "configured" || r.kind === "external", q.id);
    if (r.kind !== "configured" && r.kind !== "external") continue;
    total.base += r.baseExp;
    total.job += r.jobExp;
    total.coins += r.coins;
    total.potions += r.items.filter((i) => i.itemTypeId === "potion.hp-s").reduce((n, i) => n + i.qty, 0);
  }
  assert.deepEqual(total, { base: 800, job: 400, coins: 128, potions: 12 });
  assert.equal(s.quests[0]!.reward.kind, "external", "ตอน 1 รางวัลจ่ายโดย G10.2 ตัวเชื่อมห้ามจ่ายซ้ำ");
  assert.deepEqual(s.byId.get("main-return-02")!.reward, { kind: "configured", authority: "G10.22/quest-completion", coins: 18, baseExp: 80, jobExp: 40, items: [{ itemTypeId: "potion.hp-s", qty: 2 }] });

  assert.equal(s.runtimeEnabled, false, "Codex ยังไม่เปิดใช้ในเกม");
  for (const id of MAIN_STORY_KEYS) {
    const g = episodeGate(s, id, { tutorialLinked: true });
    assert.equal(g.open, false, id);
    assert.equal(g.label, PENDING_LABEL);
    assert.ok(g.missing.some((m) => m.key === "runtime:disabled"));
  }
  assert.deepEqual(episodeGate(s, "main-return-02", { tutorialLinked: true }).missing.map((m) => m.key).sort(), ["npc:kai", "runtime:disabled"], "เห็ด Lv2 มีในทุ่งแล้ว · จุดคุยไควางแล้วในรูปแบบ 3 (G10.30)");
  assert.deepEqual(ownerDecisionsPending(s), [], "จำนวนและรางวัลไม่ต้องรอเจ้าของแล้ว");
  // บทสอนยังไม่ต่อ = ทุกตอนรอ G10.2
  assert.ok(episodeGate(s, "main-return-01", { tutorialLinked: false }).missing.some((m) => m.key === "tutorial:G10.2"));
});

test("ค่าที่ยังว่าง (null) คงเป็นรอกำหนดไม่ใช่ 0: เป้าล่าว่างหรือรางวัลยังไม่กำหนด = ตอนล็อกและขึ้นในรายการที่เจ้าของต้องเลือก", () => {
  const raw = structuredClone(MAIN_STORY_RAW) as any;
  raw.parameters["episode02.monsterGoal"] = null;
  raw.quests[4].reward = { kind: "unconfigured", coins: null, experience: null, jobExperience: null, items: null };
  const { story, errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
  assert.deepEqual(errors, []);
  assert.equal(story!.byId.get("main-return-02")!.objectives[0]!.goal, null);
  assert.deepEqual(ownerDecisionsPending(story!), ["main-return-02 goal:episode02.monsterGoal", "main-return-05 reward"]);
});

test("ตัวตรวจจับข้อมูลเสีย: เป้า 0 รางวัล 0 ที่ควรว่าง ลำดับย้อน ชนิดแปลก มอนไม่มีจริง คิวหาย เปลี่ยนอาชีพ", () => {
  const bad = (mutate: (raw: any) => void, pattern: RegExp) => {
    const raw = structuredClone(MAIN_STORY_RAW) as any;
    mutate(raw);
    const { story, errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
    assert.equal(story, null);
    assert.ok(errors.some((e) => pattern.test(e)), `${pattern} ไม่อยู่ใน ${JSON.stringify(errors)}`);
  };
  bad((r) => (r.parameters["episode02.monsterGoal"] = 0), /parameters\.episode02\.monsterGoal/);
  bad((r) => (r.quests[2].objectives[0].goal = 0), /ห้าม 0/);
  bad((r) => (r.quests[1].reward.coins = null), /reward\.coins: ต้องเป็นจำนวนเต็มตั้งแต่ 0/);
  bad((r) => (r.quests[2].reward.items = [{ itemTypeId: "potion.fake", qty: 1 }]), /ไม่มีไอเทม potion\.fake/);
  bad((r) => (r.quests[3].reward.authority = "G10.2/tutorial-completion"), /authority ต้องเป็น G10\.22/);
  bad((r) => (r.quests[1].reward = { kind: "unconfigured", coins: 0, experience: null, jobExperience: null, items: null }), /ยังไม่กำหนดต้องเป็น null/);
  bad((r) => (r.quests[3].objectives[1].after = ["survey-return"]), /after survey-return/);
  bad((r) => (r.quests[1].objectives[0].kind = "teleport"), /ไม่รู้จักชนิด/);
  bad((r) => (r.quests[1].objectives[0].target = "puffcap.sleepy"), /ต้องมี typeId และ mapId/);
  bad((r) => (r.quests[2].objectives[0].target.minLevel = 9), /min ≤ max/);
  bad((r) => (r.quests[3].objectives[0].target.quantity = 7), /quantity 7 ต้องเท่ากับเป้า 6/);
  bad((r) => delete r.quests[4].objectives[0].target.enforceLevelFilter, /enforceLevelFilter/);
  bad((r) => (r.quests[5].objectives[0].readLevelFrom = "client"), /readLevelFrom/);
  bad((r) => r.quests[2].acceptCues.push("E9-99"), /ไม่มีคิว E9-99/);
  bad((r) => (r.quests[5].completionEffect.changeClass = true), /ห้ามเปลี่ยนอาชีพ/);
  bad((r) => (r.quests[3].prerequisites = []), /prerequisites/);
  bad((r) => (r.quests[0].reward.additionalGrant = true), /additionalGrant/);
  bad((r) => (r.formatVersion = 1), /formatVersion/);
  bad((r) => r.quests.pop(), /ต้องมี 6 ตอน/);
});

test("ค่าที่เติมครบแล้วจึงเปิดตอน · ตอน 1 ยังรอบทสอนต่อเข้ามา", () => {
  const s = filled();
  for (const id of MAIN_STORY_KEYS) assert.equal(episodeGate(s, id, GATE).open, true, id);
  assert.equal(episodeGate(s, "main-return-03", { ...GATE, tutorialLinked: false }).open, false);
  assert.deepEqual(ownerDecisionsPending(s), []);
});

test("รอมอน/แมพ: มอนที่วางในเกมตอนนี้ (เลเวลคงที่ต่อชนิด) เปิดได้แค่ตอน 2 · ตอน 3–6 ล็อกบอกชนิดและช่วงเลเวลที่ขาด · ไม่ใช้มอนอื่นแทน", () => {
  const s = filled();
  const now = (id: MainStoryId) => episodeGate(s, id, { tutorialLinked: true }).missing.map((m) => m.key);
  assert.deepEqual(now("main-return-02"), [], "เห็ด Lv2 อยู่ในช่วง 2–3");
  assert.deepEqual(now("main-return-03"), ["monster-level:bun.sprout:4-5"]);
  assert.deepEqual(now("main-return-04"), ["monster-level:crab.pebble:6-7"]);
  assert.deepEqual(now("main-return-05"), ["monster-level:beetle.acorn:8-8"]);
  assert.deepEqual(now("main-return-06"), ["monster-level:goblin.rookie:9-9"]);
  assert.ok(now("main-return-03").every((k) => !k.startsWith("goal") && k !== "reward"), "ไม่ใช่เรื่องที่เจ้าของต้องเลือก");
  const gone = (monsters: GameMonsterSpawn[]) => episodeGate(s, "main-return-02", { tutorialLinked: true, monsters }).missing.map((m) => m.key);
  assert.deepEqual(gone([]), ["monster:puffcap.sleepy"], "ยังไม่มีชนิดนี้ในเกม");
  assert.deepEqual(gone([{ typeId: "puffcap.sleepy", mapId: "forest-01", levels: [2] }]), ["map:meadow-01:puffcap.sleepy"], "มีแต่อยู่แมพอื่น");
  assert.deepEqual(decideAccept(s, "main-return-03", ctxOf([save("main-return-02", {}, "completed")]), { tutorialLinked: true }), { ok: false, reason: "pending" });
});

test("สถานะตามตัวละคร: locked → available → active → ready → completed · ตอน 1 อ่านผลบทสอน (first-steps ไม่นับ)", () => {
  const s = filled();
  assert.equal(storyStatus(s, "main-return-01", ctxOf([], false)), "available");
  assert.equal(storyStatus(s, "main-return-02", ctxOf([], false)), "locked", "บทสอนยังไม่ reported");
  assert.equal(storyStatus(s, "main-return-02", ctxOf([])), "available");
  assert.equal(storyStatus(s, "main-return-03", ctxOf([])), "locked");
  assert.equal(storyStatus(s, "main-return-02", ctxOf([save("main-return-02", { hunt: [3, 3], "hear-return-route": [0, 1] })])), "active");
  assert.equal(storyStatus(s, "main-return-02", ctxOf([save("main-return-02", { hunt: [3, 3], "hear-return-route": [1, 1] })])), "ready");
  const done2 = save("main-return-02", { hunt: [3, 3], "hear-return-route": [1, 1] }, "completed");
  assert.equal(storyStatus(s, "main-return-02", ctxOf([done2])), "completed");
  assert.equal(storyStatus(s, "main-return-03", ctxOf([done2])), "available");
});

test("รับตอน: ต้องจบตอนก่อน · รอกำหนดรับไม่ได้ · ตอน 1 รับผ่านบทสอนเท่านั้น · รับซ้ำไม่ได้", () => {
  const s = filled();
  const gate = GATE;
  assert.deepEqual(decideAccept(s, "main-return-03", ctxOf([]), gate), { ok: false, reason: "locked" });
  assert.deepEqual(decideAccept(s, "main-return-01", ctxOf([], false), gate), { ok: false, reason: "tutorial-episode" });
  assert.deepEqual(decideAccept(s, "nope", ctxOf([]), gate), { ok: false, reason: "unknown-quest" });
  assert.deepEqual(decideAccept(loadMainStory(), "main-return-02", ctxOf([]), gate), { ok: false, reason: "pending" }, "รหัสคนและพิกัดยังรอ");
  assert.deepEqual(decideAccept(s, "main-return-02", ctxOf([]), gate), { ok: true, objectives: [{ key: "hunt", goal: 5 }, { key: "hear-return-route", goal: 1 }] });
  assert.deepEqual(decideAccept(s, "main-return-02", ctxOf([save("main-return-02", { hunt: [0, 3], "hear-return-route": [0, 1] })]), gate), { ok: false, reason: "already-active" });
});

test("ลำดับขั้น: คุยไคได้หลังล่าครบ · ตอน 4 ป้ายหลังต้องหลังล่า ทางอ้อมต้องหลังป้าย · ล่าก่อนรับไม่นับ", () => {
  const s = filled();
  const ep2 = s.byId.get("main-return-02")!;
  const hunting = save("main-return-02", { hunt: [1, 3], "hear-return-route": [0, 1] });
  assert.deepEqual(openObjectives(ep2, hunting).map((o) => o.key), ["hunt"]);
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, { kind: "confirm", pointKey: "kai-return" }), { ok: false, reason: "not-open" });
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, kill("puffcap.sleepy", 2)), { ok: true, objectiveKey: "hunt" });
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, kill("puffcap.sleepy", 3)), { ok: true, objectiveKey: "hunt" });
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, kill("puffcap.sleepy", 4)), { ok: false, reason: "wrong-target" }, "เลเวลนอกช่วงไม่นับ");
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, kill("puffcap.sleepy", 2, "forest-01")), { ok: false, reason: "wrong-target" }, "แมพอื่นไม่นับ");
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, kill("slime.leaf", 2)), { ok: false, reason: "wrong-target" }, "ชนิดอื่นไม่นับแทน");
  assert.deepEqual(decideObjective(s, "main-return-02", undefined, kill("puffcap.sleepy", 2)), { ok: false, reason: "not-active" }, "ยังไม่รับ = ไม่นับ");
  const hunted = save("main-return-02", { hunt: [3, 3], "hear-return-route": [0, 1] });
  assert.deepEqual(decideObjective(s, "main-return-02", hunted, kill("puffcap.sleepy", 2)), { ok: false, reason: "not-open" }, "ครบแล้วไม่นับเกิน");
  assert.deepEqual(decideObjective(s, "main-return-02", hunted, { kind: "confirm", pointKey: "kai-return" }), { ok: true, objectiveKey: "hear-return-route" });

  const ep4 = s.byId.get("main-return-04")!;
  const fresh4 = save("main-return-04", { hunt: [0, 2], "inspect-back": [0, 1], "survey-return": [0, 1] });
  assert.deepEqual(openObjectives(ep4, fresh4).map((o) => o.key), ["hunt"]);
  assert.deepEqual(decideObjective(s, "main-return-04", fresh4, { kind: "confirm", pointKey: "old-sign-back" }), { ok: false, reason: "not-open" });
  const back4 = save("main-return-04", { hunt: [2, 2], "inspect-back": [0, 1], "survey-return": [0, 1] });
  assert.deepEqual(openObjectives(ep4, back4).map((o) => o.key), ["inspect-back"]);
  const survey4 = save("main-return-04", { hunt: [2, 2], "inspect-back": [1, 1], "survey-return": [0, 1] });
  assert.deepEqual(openObjectives(ep4, survey4).map((o) => o.key), ["survey-return"]);
});

test("ส่งงาน: ครบทุกขั้นเท่านั้น · จบแล้วส่งซ้ำไม่ได้ · ตอน 6 จบได้โดยไม่เปลี่ยนอาชีพ", () => {
  const s = filled();
  const all = MAIN_STORY_KEYS.slice(1, 5).map((id) => save(id, {}, "completed"));
  const ctx = (ep6: [number, number], status: "active" | "completed" = "active") => ctxOf([...all, save("main-return-06", { hunt: [3, 3], "review-report": ep6 }, status)]);
  assert.deepEqual(decideSubmit(s, "main-return-06", ctx([0, 1])), { ok: false, reason: "not-ready" });
  assert.deepEqual(decideSubmit(s, "main-return-06", ctx([1, 1])), { ok: true });
  assert.deepEqual(decideSubmit(s, "main-return-06", ctx([1, 1], "completed")), { ok: false, reason: "completed" });
  assert.deepEqual(decideSubmit(s, "main-return-05", ctxOf(all.slice(0, 3))), { ok: false, reason: "not-active" });
});

test("เครดิตล่า: เฉพาะคนที่ตีโดนจริง (ดาเมจมากกว่า 0) ไม่ซ้ำ เรียงคงที่", () => {
  assert.deepEqual(storyKillCredit([["b", 12], ["a", 3], ["c", 0], ["a", 5]]), ["a", "b"]);
  assert.deepEqual(storyKillCredit(new Map([["x", 0]])), []);
});
