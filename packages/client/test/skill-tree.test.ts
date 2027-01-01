// หน้าต่างสกิลแบบ B (G4.6 · แชมป์ 15 ธ.ค. 2026): สถานะช่อง ปุ่มอัป ผัง และคำขอ learnSkills
import { test } from "node:test";
import assert from "node:assert/strict";
import type { GrowthSnapshot, LearnSkillsMessage, LearnSkillsResult, RejectedEvent } from "@upclass/shared";
import { FREE_RANKS_BEFORE_G592, GROWTH, SKILL_BY_ID, SKILL_STEP_RANK, SKILLS } from "@upclass/shared/data/growth.ts";
import { decideLearn, skillPointsLeft, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import {
  learnBlock,
  lineCount,
  needChain,
  nextRankRequest,
  nodeState,
  rankOf,
  SKILL_LINES,
  SKILL_NODES,
  SKILL_WINDOW,
  skillLinks,
} from "../src/logic/skill-tree.ts";
import { GrowthControl } from "../src/scenes/growth-control.ts";
import { rejectText, TH } from "../src/logic/text-th.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { skillNameOf } from "../src/scenes/hotbar-control.ts";

// (G5.92) ทุกท่าเริ่ม 0: ตัวอย่างเรียนระดับเท่าระดับฟรีเดิมไว้แล้ว (ดาบกวาด 2 แทงเปิดทาง กระแทกโล่ ตั้งหลัก 1)
// (G5.111) เงื่อนไขทุกขั้นเป็นระดับ 5: ตัวอย่างมีแทงเปิดทาง 5
const START = skillRanksOf({ ...FREE_RANKS_BEFORE_G592.warrior!, "warrior.thrust": 5 });

test("every skill in the game table has one place on the V47 board, inside the board, no two overlapping", () => {
  assert.deepEqual(Object.keys(SKILL_NODES).sort(), SKILLS.map((s) => s.id).sort());
  const [, , bw, bh] = SKILL_WINDOW.board;
  const half = SKILL_WINDOW.node / 2;
  const list = Object.entries(SKILL_NODES);
  for (const [id, n] of list) {
    assert.ok(n.x - 70 >= 0 && n.x + 70 <= bw, `${id} name fits the board width`);
    assert.ok(n.y - half >= 0 && n.y + half + 38 < SKILL_WINDOW.legend, `${id} (and its name row) above the legend`);
    assert.ok(SKILL_LINES.some((l) => l.id === n.line));
  }
  assert.ok(SKILL_WINDOW.legend + 36 <= bh, "legend inside the board");
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const [a, A] = list[i]!;
      const [b, B] = list[j]!;
      // ช่อง 52 + ชื่อ 18 + แถวป้าย 18 (ล่างสุด y + 26 + 38) ต้องไม่ถึงขอบบนของช่องถัดไป (y − 26)
      const apart = Math.abs(A.x - B.x) >= 140 || Math.abs(A.y - B.y) >= SKILL_WINDOW.node + 38;
      assert.ok(apart, `${a} and ${b} overlap`);
    }
  // หน้าต่างอยู่ในผัง 1440 × 810 และแผงซ้าย/ขวาไม่ทับกัน
  const [fx, fy, fw, fh] = SKILL_WINDOW.frame;
  assert.ok(fx >= 0 && fy >= 0 && fx + fw <= 1440 && fy + fh <= 810);
  const [bx, , bww] = SKILL_WINDOW.board;
  const [dx, , dw] = SKILL_WINDOW.detail;
  assert.ok(bx + bww < dx && dx + dw <= fw);
});

test("prerequisite lines go left to right and carry the rank from the skill table", () => {
  const links = skillLinks(START);
  assert.equal(links.length, SKILLS.filter((s) => s.needs).length);
  for (const l of links) {
    assert.ok(SKILL_NODES[l.from]!.x < SKILL_NODES[l.to]!.x, `${l.from} → ${l.to} goes right`);
    assert.equal(l.rank, SKILL_BY_ID.get(l.to)!.needs!.rank);
  }
  // แทงเปิดทาง 5 → ดาบกวาด ครบ · ดาบกวาด 2 → ผ่าหนัก (ต้อง 5) ยังไม่ครบ
  assert.equal(links.find((l) => l.to === "warrior.skill1")?.met, true);
  assert.equal(links.find((l) => l.to === "warrior.cleave")?.met, false);
  assert.deepEqual(needChain("warrior.hunt"), [
    { skillId: "warrior.steadfast", rank: SKILL_STEP_RANK },
    { skillId: "warrior.breather", rank: SKILL_STEP_RANK },
  ]);
  assert.deepEqual(needChain("warrior.thrust"), []);
  assert.deepEqual(lineCount("blade", START), { learned: 2, total: 5 });
});

test("node states: learned, ready, locked, and grey for skills not in the game yet", () => {
  assert.equal(nodeState("warrior.skill1", START, 0), "learned");
  assert.equal(Object.keys(SKILL_NODES).length, 16);
  assert.equal(nodeState("warrior.thrust", START, 3), "learned");
  assert.equal(nodeState("warrior.steadfast", START, 3), "learned", "start rank is active");
  assert.equal(nodeState("warrior.riposte", START, 3), "locked");
  assert.equal(rankOf(undefined, "warrior.skill1"), 0, "no data yet = table start rank (G5.92: 0)");
  assert.equal(nodeState("warrior.skill1", skillRanksOf({}), 5), "locked", "(G5.92) ตัวใหม่: ดาบกวาดต้องแทงเปิดทาง 5 ก่อน");
  assert.equal(nodeState("warrior.thrust", skillRanksOf({}), 5), "ready");
  assert.equal(rankOf({ "warrior.skill1": 5 }, "warrior.skill1"), 5);
  assert.equal(learnBlock("warrior.skill1", undefined, undefined), "no-data");
  assert.equal(learnBlock("warrior.skill1", START, 0), "no-points");
  assert.equal(learnBlock("warrior.skill1", START, 1), undefined);
  assert.equal(learnBlock("warrior.skill1", { ...START, "warrior.skill1": 10 }, 4), "max");
  assert.equal(learnBlock("warrior.skill1", { ...START, "warrior.thrust": 4 }, 4), "needs");
  assert.equal(learnBlock("nope", START, 4), "unknown");
});

test("the up button agrees with the server rule (decideLearn) for every skill, Job level and rank", () => {
  for (const jobLevel of [1, 2, 5, GROWTH.job.maxLevel]) {
    for (const learned of [{}, { "warrior.thrust": 4 }, { "warrior.thrust": 5 }, { "warrior.thrust": 5, "warrior.skill1": 5 }] as Array<Record<string, number>>) {
      const ranks = skillRanksOf(learned);
      const points = skillPointsLeft(jobLevel, learned);
      for (const s of SKILLS) {
        const can = learnBlock(s.id, ranks, points) === undefined;
        const server = decideLearn(jobLevel, learned, nextRankRequest(s.id, ranks));
        assert.equal(can, server.ok, `${s.id} Job ${jobLevel} ${JSON.stringify(learned)}: button ${can}, server ${server.ok} ${server.ok ? "" : server.reason}`);
      }
    }
  }
  assert.deepEqual(nextRankRequest("warrior.skill1", START), { "warrior.skill1": 3 }, "target rank, not +1");
});

// ---------- คำขออัปสกิล ----------

function snapshot(over: Partial<GrowthSnapshot> = {}): GrowthSnapshot {
  return {
    jobId: "warrior",
    jobLevel: 2,
    jobMaxLevel: 10,
    jobExp: 0,
    jobExpToNext: 30,
    mp: 30,
    maxMp: 30,
    stats: { ...GROWTH.stats.base },
    statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    statPoints: 0,
    skillRanks: { ...START },
    skillPoints: 1,
    ...over,
  };
}

function rig(connected = true) {
  const sent: LearnSkillsMessage[] = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const outcomes: Array<{ kind: string; ok: boolean }> = [];
  const applied: GrowthSnapshot[] = [];
  let n = 0;
  const control = new GrowthControl({
    link: { status: connected ? "connected" : "reconnecting", sendLearnSkills: (m: LearnSkillsMessage) => (sent.push(m), true) } as never,
    hud: { notice: (text: string, tone: string) => notices.push({ text, tone }), growthOutcome: (o: { kind: string; ok: boolean }) => outcomes.push(o) } as never,
    newRequestId: () => `s${++n}`,
    applyGrowth: (g) => applied.push(g),
  });
  return { control, sent, notices, outcomes, applied };
}

test("learn sends one request with the target rank, one at a time, never while offline", () => {
  const { control, sent } = rig();
  assert.equal(control.requestLearn({ "warrior.skill1": 3 }), true);
  assert.deepEqual(sent, [{ requestId: "s1", ranks: { "warrior.skill1": 3 } }]);
  assert.equal(control.learnBusy, true);
  assert.equal(control.busy, false, "stat queue is separate");
  assert.equal(control.requestLearn({ "warrior.skill1": 4 }), false, "one at a time");
  assert.equal(control.requestLearn({}), false);
  const off = rig(false);
  assert.equal(off.control.requestLearn({ "warrior.skill1": 3 }), false);
  assert.equal(off.sent.length, 0);
  assert.equal(off.notices[0]?.text, TH.notConnected);
});

test("learn result: server growth replaces ours, outcome once, the rank shown is the server's, repeats change nothing", () => {
  const { control, outcomes, applied, notices } = rig();
  control.requestLearn({ "warrior.skill1": 3 });
  const after = snapshot({ skillRanks: { ...START, "warrior.skill1": 3 }, skillPoints: 0 });
  const r: LearnSkillsResult = { requestId: "s1", ok: true, ranks: { "warrior.skill1": 3 }, spent: 1, growth: after };
  control.onLearnResult(r);
  control.onLearnResult({ ...r, repeated: true });
  assert.deepEqual(outcomes, [{ kind: "skills", ok: true }]);
  assert.equal(applied.length, 2, "every answer carries the latest growth");
  assert.deepEqual(notices, [{ text: TH.skills.learned("ดาบกวาด", 3), tone: "good" }]);
  assert.equal(control.learnBusy, false);
  assert.deepEqual(
    control.log.map((l) => [l.kind, l.ok, l.duplicate]),
    [
      ["skills", true, false],
      ["skills", true, true],
    ],
  );
});

test("the learned notice names the skill of every class, never its code", () => {
  const ids = [...SKILL_BY_ID.keys(), ...ARCHER_SKILL_BOOK.keys(), ...MAGE_SKILL_BOOK.keys(), ...NOVICE_SKILL_BOOK.keys()];
  assert.ok(ids.length > 40, String(ids.length));
  for (const id of ids) assert.notEqual(skillNameOf(id), id, id);
  assert.equal(TH.skills.learned(skillNameOf("mage541.fire.1"), 1), "Fire Ball เป็น Lv. 1 แล้ว");
});

test("learn failure and early reject: Thai reason, outcome false, button free again", () => {
  const { control, outcomes, notices } = rig();
  control.requestLearn({ "warrior.skill1": 3 });
  control.onLearnResult({ requestId: "s1", ok: false, reason: "not-enough-points", skillId: "warrior.skill1", spent: 0, growth: snapshot({ skillPoints: 0 }) });
  assert.equal(notices[0]?.text, TH.skills.reasons["not-enough-points"]);
  control.requestLearn({ "warrior.skill1": 3 });
  const e: RejectedEvent = { requestId: "s2", reason: "save-error" };
  assert.equal(control.onRejected(e), true);
  assert.deepEqual(outcomes, [
    { kind: "skills", ok: false, text: TH.skills.reasons["not-enough-points"] },
    { kind: "skills", ok: false, text: rejectText("save-error") },
  ]);
  assert.equal(control.learnBusy, false);
  assert.equal(control.onRejected({ requestId: "other", reason: "bad-request" }), false, "not ours");
});

test("reconnect resends the waiting learn request with the same id (server remembers, no double spend)", () => {
  const { control, sent } = rig();
  control.requestLearn({ "warrior.skill1": 3 });
  control.resend();
  assert.deepEqual(
    sent.map((m) => m.requestId),
    ["s1", "s1"],
  );
  assert.deepEqual(sent[1]?.ranks, { "warrior.skill1": 3 });
  for (const reason of ["bad-request", "unknown-skill", "skill-not-ready", "rank-down", "nothing-to-learn", "over-cap", "needs-prerequisite", "not-enough-points"])
    assert.ok(TH.skills.reasons[reason], `Thai text for ${reason}`);
});
