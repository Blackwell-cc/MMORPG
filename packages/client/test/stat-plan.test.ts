// หน้าต่างสเตตัส (G4.4 · แชมป์ 15 ธ.ค. 2026): แต้มที่จัดไว้ในเครื่อง + คำขอลงแต้ม
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AllocateStatsResult, AllocateStatsMessage, GrowthSnapshot, RejectedEvent } from "@upclass/shared";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { decideAllocate } from "@upclass/shared/rules/growth.ts";
import { addPoint, canAdd, canRemove, capStats, emptyPlan, fitPlan, planLeft, planToAdd, planTotal, removePoint, type StatSource } from "../src/logic/stat-plan.ts";
import { GrowthControl } from "../src/scenes/growth-control.ts";
import { V88_PANELS, V88_STAT } from "../src/logic/bag-v88.ts";
import { TH } from "../src/logic/text-th.ts";

const BASE = GROWTH.stats.base;
const src = (statPoints: number, stats = BASE): StatSource => ({ stats: { ...stats }, statPoints });

test("+ spends only points that are left, − only takes back what was planned here", () => {
  let plan = emptyPlan();
  const s = src(2);
  assert.equal(canRemove(plan, "str"), false, "nothing planned yet");
  plan = addPoint(s, plan, "str");
  plan = addPoint(s, plan, "luk");
  assert.deepEqual(planToAdd(plan), { str: 1, luk: 1 });
  assert.equal(planLeft(s, plan), 0);
  assert.equal(canAdd(s, plan, "agi"), false, "no points left");
  assert.equal(addPoint(s, plan, "agi"), plan, "unchanged when it cannot add");
  plan = removePoint(plan, "str");
  assert.equal(planTotal(plan), 1);
  assert.equal(removePoint(plan, "str"), plan, "never below what is confirmed");
  assert.equal(canAdd(undefined, emptyPlan(), "str"), false, "no growth yet = nothing to press");
});

test("the cap (99 including base) blocks + the same way the server does", () => {
  const nearCap = { ...BASE, str: GROWTH.stats.max - 1 };
  const s = src(5, nearCap);
  let plan = addPoint(s, emptyPlan(), "str");
  assert.equal(plan.str, 1);
  assert.equal(canAdd(s, plan, "str"), false);
  plan = addPoint(s, plan, "str");
  assert.equal(plan.str, 1);
  // ทุกแผนที่ปุ่มยอมให้ทำ เซิร์ฟเวอร์ตัดสินว่าผ่าน
  const added = { str: GROWTH.stats.max - 1 - BASE.str, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
  assert.equal(decideAllocate(40, added, planToAdd(plan)).ok, true, "Lv 40 has enough points left");
  assert.equal(decideAllocate(40, added, { str: 2 }).ok, false, "one past the cap");
});

test("a new snapshot trims the plan to what is left (from LUK back to STR)", () => {
  const plan = { str: 2, agi: 1, vit: 0, int: 0, dex: 0, luk: 2 };
  assert.deepEqual(fitPlan(src(5), plan), plan, "fits = unchanged");
  assert.deepEqual(fitPlan(src(3), plan), { str: 2, agi: 1, vit: 0, int: 0, dex: 0, luk: 0 });
  assert.deepEqual(fitPlan(src(0), plan), emptyPlan());
  assert.deepEqual(fitPlan(undefined, plan), emptyPlan());
  assert.deepEqual(fitPlan(src(5, { ...BASE, luk: GROWTH.stats.max }), plan).luk, 0, "already at cap");
});

test("V88 wide layout: stat column sits inside the character window, rows do not overlap the buttons", () => {
  const [cx, , cw] = V88_PANELS.character;
  const [bx] = V88_PANELS.bag;
  assert.ok(cx + cw < bx, "character and bag do not overlap");
  const R = V88_STAT.rows;
  assert.ok(V88_STAT.divider < R.key, "divider left of the column");
  assert.ok(R.valueRight <= R.minus && R.minus + R.button <= R.plus && R.plus + R.button <= cw - 20, "value | − | + inside the window");
  const lastBottom = R.y + 5 * R.gap + R.h / 2;
  assert.ok(lastBottom < V88_STAT.reset[1], "LUK row above the buttons");
  assert.ok(V88_STAT.reset[0] + V88_STAT.reset[2] < V88_STAT.confirm[0]);
  assert.equal(Object.keys(TH.v88.statNames).length, 6);
});

// ---------- คำขอลงแต้ม ----------

function snapshot(over: Partial<GrowthSnapshot> = {}): GrowthSnapshot {
  return {
    jobId: "hunter-trainee",
    jobLevel: 1,
    jobMaxLevel: 10,
    jobExp: 0,
    jobExpToNext: 10,
    mp: 30,
    maxMp: 30,
    stats: { ...BASE },
    statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    statPoints: 5,
    skillRanks: {},
    skillPoints: 0,
    ...over,
  };
}

function rig(connected = true) {
  const sent: AllocateStatsMessage[] = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const outcomes: Array<{ kind: string; ok: boolean }> = [];
  const applied: GrowthSnapshot[] = [];
  let n = 0;
  const control = new GrowthControl({
    link: { status: connected ? "connected" : "reconnecting", sendAllocateStats: (m: AllocateStatsMessage) => (sent.push(m), true) } as never,
    hud: { notice: (text: string, tone: string) => notices.push({ text, tone }), growthOutcome: (o: { kind: string; ok: boolean }) => outcomes.push(o) } as never,
    newRequestId: () => `r${++n}`,
    applyGrowth: (g) => applied.push(g),
  });
  return { control, sent, notices, outcomes, applied };
}

test("confirm sends one request with only the planned stats, and nothing while it waits", () => {
  const { control, sent } = rig();
  assert.equal(control.requestAllocate({ str: 1, agi: 0 }), true);
  assert.deepEqual(sent, [{ requestId: "r1", add: { str: 1 } }]);
  assert.equal(control.busy, true);
  assert.equal(control.requestAllocate({ luk: 1 }), false, "one at a time");
  assert.equal(control.requestAllocate({}), false, "empty plan is never sent");
  assert.equal(sent.length, 1);
});

test("not connected: nothing is sent and the player is told", () => {
  const { control, sent, notices } = rig(false);
  assert.equal(control.requestAllocate({ str: 1 }), false);
  assert.equal(sent.length, 0);
  assert.equal(notices[0]?.text, TH.notConnected);
});

test("result: growth from the server replaces ours, outcome once, repeated answers change nothing", () => {
  const { control, outcomes, applied, notices } = rig();
  control.requestAllocate({ str: 1 });
  const g = snapshot({ stats: { ...BASE, str: BASE.str + 1 }, statPoints: 4 });
  const ok: AllocateStatsResult = { requestId: "r1", ok: true, added: { str: 1 }, spent: 1, growth: g };
  control.onResult(ok);
  assert.equal(applied.at(-1)?.stats.str, BASE.str + 1);
  assert.deepEqual(outcomes, [{ kind: "stats", ok: true }]);
  assert.equal(notices.at(-1)?.text, TH.growth.statDone(1));
  // คำตอบเดิมมาซ้ำ (ส่งซ้ำหลังต่อใหม่): ใช้ข้อมูลล่าสุด ไม่แจ้งซ้ำ ไม่มีผลรอบสอง
  control.onResult({ ...ok, repeated: true });
  assert.equal(outcomes.length, 1);
  assert.equal(notices.length, 1);
  assert.equal(control.log.at(-1)?.duplicate, true);
  assert.equal(control.busy, false);
});

test("a failed result keeps the plan open with the server's reason; pre-checks free the window too", () => {
  const { control, outcomes, notices } = rig();
  control.requestAllocate({ str: 6 });
  control.onResult({ requestId: "r1", ok: false, reason: "not-enough-points", spent: 0, growth: snapshot() });
  assert.deepEqual(outcomes.at(-1), { kind: "stats", ok: false });
  assert.equal(notices.at(-1)?.text, TH.growth.statReasons["not-enough-points"]);
  control.requestAllocate({ str: 1 });
  const rejected: RejectedEvent = { requestId: "r2", reason: "save-error" } as RejectedEvent;
  assert.equal(control.onRejected(rejected), true);
  assert.deepEqual(outcomes.at(-1), { kind: "stats", ok: false });
  assert.equal(control.busy, false);
  assert.equal(control.onRejected({ requestId: "other", reason: "busy" } as RejectedEvent), false, "not ours");
});

test("reconnect resends the same request id (the server answers the same, no second spend)", () => {
  const { control, sent } = rig();
  control.requestAllocate({ vit: 2 });
  control.resend();
  assert.deepEqual(sent, [
    { requestId: "r1", add: { vit: 2 } },
    { requestId: "r1", add: { vit: 2 } },
  ]);
  // กดยืนยันซ้ำด้วยรหัสเดิม (ส่งซ้ำ) ยอมได้
  assert.equal(control.requestAllocate({ vit: 2 }, "r1"), true);
  assert.equal(sent.at(-1)?.requestId, "r1");
});

test("(G7.108) cap check: Novice shown stats include gear and Sight, but the server cap counts only base, job and points", () => {
  const shown = { ...BASE, str: 99, dex: 40 };
  // 2 STR from the sword and 1 DEX from Sight: allocated STR is 97, so + is still allowed (the server allows up to 99)
  const s: StatSource = { stats: capStats(shown, 1, { str: 2 }), statPoints: 5 };
  assert.equal(s.stats.str, 97);
  assert.equal(s.stats.dex, 39);
  assert.equal(shown.str, 99, "the shown numbers are not changed");
  let plan = addPoint(s, emptyPlan(), "str");
  plan = addPoint(s, plan, "str");
  assert.equal(plan.str, 2);
  assert.equal(canAdd(s, plan, "str"), false, "99 reached by points alone");
  assert.deepEqual(capStats(shown), shown, "no Sight and no gear: same numbers");
});
