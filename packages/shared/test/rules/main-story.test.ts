// (G10.22 แชมป์ 16 ธ.ค. 2026) เควสหลัก 6 ตอน: ข้อมูลในโค้ดตรงไฟล์ของ Codex (รูปแบบ 2 ตัวเลขที่เจ้าของรับ G10.26) · ตัวตรวจจับข้อมูลเสีย
// · ค่าที่ยังว่างเป็น "รอกำหนด" ไม่ใช่ 0
// · สถานะ ลำดับขั้น และเครดิตล่า (ตีโดนจริงเท่านั้น)
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  decideAccept,
  decideJellyKill,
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
const ctxOf = (saves: StoryQuestSave[], tutorialReported = true): StoryContext => ({ saves: new Map(saves.map((s) => [s.questId, s])), tutorialReported });
const save = (questId: MainStoryId, objectives: Record<string, [number, number]>, status: "active" | "completed" = "active"): StoryQuestSave => ({
  questId,
  status,
  format: 1,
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

test("ตัวเลขที่เจ้าของรับ (G10.26): เป้าล่า 3/8/12 รางวัลรวม 800/400/128/ยา 12 · ตอน 1 G10.2 จ่าย · ยังรอกำหนดเพราะรหัสคน พิกัด และ Codex ยังไม่เปิดใช้", () => {
  const s = loadMainStory();
  assert.equal(s.parameters["episode02.slimeGoal"], 8);
  assert.equal(s.parameters["episode04.slimeGoal"], 12);
  assert.equal(s.byId.get("main-return-02")!.objectives.find((o) => o.key === "hunt")!.goal, 8);
  assert.equal(s.byId.get("main-return-04")!.objectives.find((o) => o.key === "hunt")!.goal, 12);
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
  assert.deepEqual(episodeGate(s, "main-return-02", { tutorialLinked: true }).missing.map((m) => m.key).sort(), ["npc:kai", "point:kai-return", "runtime:disabled"]);
  assert.deepEqual(ownerDecisionsPending(s), [], "จำนวนและรางวัลไม่ต้องรอเจ้าของแล้ว");
  // บทสอนยังไม่ต่อ = ทุกตอนรอ G10.2
  assert.ok(episodeGate(s, "main-return-01", { tutorialLinked: false }).missing.some((m) => m.key === "tutorial:G10.2"));
});

test("ค่าที่ยังว่าง (null) คงเป็นรอกำหนดไม่ใช่ 0: เป้าล่าว่างหรือรางวัลยังไม่กำหนด = ตอนล็อกและขึ้นในรายการที่เจ้าของต้องเลือก", () => {
  const raw = structuredClone(MAIN_STORY_RAW) as any;
  raw.parameters["episode02.slimeGoal"] = null;
  raw.quests[4].reward = { kind: "unconfigured", coins: null, experience: null, jobExperience: null, items: null };
  const { story, errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
  assert.deepEqual(errors, []);
  assert.equal(story!.byId.get("main-return-02")!.objectives[0]!.goal, null);
  assert.deepEqual(ownerDecisionsPending(story!), ["main-return-02 goal:episode02.slimeGoal", "main-return-05 reward"]);
});

test("ตัวตรวจจับข้อมูลเสีย: เป้า 0 รางวัล 0 ที่ควรว่าง ลำดับย้อน ชนิดแปลก มอนไม่มีจริง คิวหาย เปลี่ยนอาชีพ", () => {
  const bad = (mutate: (raw: any) => void, pattern: RegExp) => {
    const raw = structuredClone(MAIN_STORY_RAW) as any;
    mutate(raw);
    const { story, errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
    assert.equal(story, null);
    assert.ok(errors.some((e) => pattern.test(e)), `${pattern} ไม่อยู่ใน ${JSON.stringify(errors)}`);
  };
  bad((r) => (r.parameters["episode02.slimeGoal"] = 0), /parameters\.episode02\.slimeGoal/);
  bad((r) => (r.quests[2].objectives[0].goal = 0), /ห้าม 0/);
  bad((r) => (r.quests[1].reward.coins = null), /reward\.coins: ต้องเป็นจำนวนเต็มตั้งแต่ 0/);
  bad((r) => (r.quests[2].reward.items = [{ itemTypeId: "potion.fake", qty: 1 }]), /ไม่มีไอเทม potion\.fake/);
  bad((r) => (r.quests[3].reward.authority = "G10.2/tutorial-completion"), /authority ต้องเป็น G10\.22/);
  bad((r) => (r.quests[1].reward = { kind: "unconfigured", coins: 0, experience: null, jobExperience: null, items: null }), /ยังไม่กำหนดต้องเป็น null/);
  bad((r) => (r.quests[3].objectives[1].after = ["survey-return"]), /after survey-return/);
  bad((r) => (r.quests[1].objectives[0].kind = "teleport"), /ไม่รู้จักชนิด/);
  bad((r) => (r.quests[1].objectives[0].target = "dragon.red"), /มอนที่มีในเกม/);
  bad((r) => r.quests[2].acceptCues.push("E9-99"), /ไม่มีคิว E9-99/);
  bad((r) => (r.quests[5].completionEffect.changeClass = true), /ห้ามเปลี่ยนอาชีพ/);
  bad((r) => (r.quests[3].prerequisites = []), /prerequisites/);
  bad((r) => (r.quests[0].reward.additionalGrant = true), /additionalGrant/);
  bad((r) => (r.formatVersion = 1), /formatVersion/);
  bad((r) => r.quests.pop(), /ต้องมี 6 ตอน/);
});

test("ค่าที่เติมครบแล้วจึงเปิดตอน · ตอน 1 ยังรอบทสอนต่อเข้ามา", () => {
  const s = filled();
  for (const id of MAIN_STORY_KEYS) assert.equal(episodeGate(s, id, { tutorialLinked: true }).open, true, id);
  assert.equal(episodeGate(s, "main-return-03", { tutorialLinked: false }).open, false);
  assert.deepEqual(ownerDecisionsPending(s), []);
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
  const gate = { tutorialLinked: true };
  assert.deepEqual(decideAccept(s, "main-return-03", ctxOf([]), gate), { ok: false, reason: "locked" });
  assert.deepEqual(decideAccept(s, "main-return-01", ctxOf([], false), gate), { ok: false, reason: "tutorial-episode" });
  assert.deepEqual(decideAccept(s, "nope", ctxOf([]), gate), { ok: false, reason: "unknown-quest" });
  assert.deepEqual(decideAccept(loadMainStory(), "main-return-02", ctxOf([]), gate), { ok: false, reason: "pending" }, "รหัสคนและพิกัดยังรอ");
  assert.deepEqual(decideAccept(s, "main-return-02", ctxOf([]), gate), { ok: true, objectives: [{ key: "hunt", goal: 8 }, { key: "hear-return-route", goal: 1 }] });
  assert.deepEqual(decideAccept(s, "main-return-02", ctxOf([save("main-return-02", { hunt: [0, 3], "hear-return-route": [0, 1] })]), gate), { ok: false, reason: "already-active" });
});

test("ลำดับขั้น: คุยไคได้หลังล่าครบ · ตอน 4 ป้ายหลังต้องหลังล่า ทางอ้อมต้องหลังป้าย · ล่าก่อนรับไม่นับ", () => {
  const s = filled();
  const ep2 = s.byId.get("main-return-02")!;
  const hunting = save("main-return-02", { hunt: [1, 3], "hear-return-route": [0, 1] });
  assert.deepEqual(openObjectives(ep2, hunting).map((o) => o.key), ["hunt"]);
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, { kind: "confirm", pointKey: "kai-return" }), { ok: false, reason: "not-open" });
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, { kind: "kill", typeId: "slime.leaf" }), { ok: true, objectiveKey: "hunt" });
  assert.deepEqual(decideObjective(s, "main-return-02", hunting, { kind: "kill", typeId: "puffcap.sleepy" }), { ok: false, reason: "wrong-target" });
  assert.deepEqual(decideObjective(s, "main-return-02", undefined, { kind: "kill", typeId: "slime.leaf" }), { ok: false, reason: "not-active" }, "ยังไม่รับ = ไม่นับ");
  const hunted = save("main-return-02", { hunt: [3, 3], "hear-return-route": [0, 1] });
  assert.deepEqual(decideObjective(s, "main-return-02", hunted, { kind: "kill", typeId: "slime.leaf" }), { ok: false, reason: "not-open" }, "ครบแล้วไม่นับเกิน");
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
  const ctx = (ep6: [number, number], status: "active" | "completed" = "active") => ctxOf([...all, save("main-return-06", { "review-report": ep6 }, status)]);
  assert.deepEqual(decideSubmit(s, "main-return-06", ctx([0, 1])), { ok: false, reason: "not-ready" });
  assert.deepEqual(decideSubmit(s, "main-return-06", ctx([1, 1])), { ok: true });
  assert.deepEqual(decideSubmit(s, "main-return-06", ctx([1, 1], "completed")), { ok: false, reason: "completed" });
  assert.deepEqual(decideSubmit(s, "main-return-05", ctxOf(all.slice(0, 3))), { ok: false, reason: "not-active" });
});

test("(G10.26) รับประกันเยลลี่: อ่านกติกาที่เจ้าของรับ · ตัดสินตัวที่ 1–3 · ปิดช่วงแล้วไม่นับ · ข้อมูลผิดกติกาถูกปฏิเสธ", () => {
  const rule = loadMainStory().jelly;
  assert.deepEqual(rule, { monsterTypeId: "slime.leaf", itemTypeId: "mat.slime-jelly", minQty: 1, withinKills: 3, topUpAtKill: 3 });
  const start = { kills: 0, outcome: null };
  assert.deepEqual(decideJellyKill(rule, start, false), { next: { kills: 1, outcome: null }, topUp: false });
  assert.deepEqual(decideJellyKill(rule, { kills: 2, outcome: null }, false), { next: { kills: 3, outcome: "top-up" }, topUp: true });
  assert.deepEqual(decideJellyKill(rule, { kills: 2, outcome: null }, true), { next: { kills: 3, outcome: "natural" }, topUp: false }, "ผลสุ่มตัวที่ 3 ตรวจก่อนชดเชย");
  assert.equal(decideJellyKill(rule, { kills: 1, outcome: "natural" }, false), null);
  assert.equal(decideJellyKill(rule, { kills: 3, outcome: "top-up" }, false), null);
  for (const [mutate, pattern] of [
    [(g: any) => (g.topUpAtKill = 2), /topUpAtKill/],
    [(g: any) => (g.itemTypeId = "mat.fake"), /ไม่มีไอเทม/],
    [(g: any) => (g.persistentEntitlement = false), /persistentEntitlement/],
    [(g: any) => (g.approval.status = "proposed"), /เจ้าของรับ/],
  ] as const) {
    const raw = structuredClone(MAIN_STORY_RAW) as any;
    mutate(raw.tutorialJellyGuarantee);
    const { errors } = validateMainStory(raw, { cueIds: MAIN_STORY_CUE_IDS });
    assert.ok(errors.some((e) => pattern.test(e)), String(pattern));
  }
});

test("เครดิตล่า: เฉพาะคนที่ตีโดนจริง (ดาเมจมากกว่า 0) ไม่ซ้ำ เรียงคงที่", () => {
  assert.deepEqual(storyKillCredit([["b", 12], ["a", 3], ["c", 0], ["a", 5]]), ["a", "b"]);
  assert.deepEqual(storyKillCredit(new Map([["x", 0]])), []);
});
