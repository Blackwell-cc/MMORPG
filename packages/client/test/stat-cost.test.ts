// (G4.29 · แชมป์ ทีม G 23 ธ.ค. 2026 · เจ้าของอนุมัติ coord/balance-proposal-v2.md ข้อ 4) ค่ายิ่งสูง ยิ่งใช้แต้มมาก
// แผนลงแต้มในหน้าตัวละครนับ "แต้มที่ใช้" ด้วยกติกาเดียวกับเซิร์ฟเวอร์ (noviceStatCost / allocateNovice)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { StatBlock, StatId } from "@upclass/shared";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { allocateNovice, novicePlanCost, novicePointsLeft, noviceStats } from "@upclass/shared/rules/novice.ts";
import { addPoint, canAdd, emptyPlan, fitPlan, nextStep, planCost, planLeft, planToAdd, removePoint, stepCost, type StatPlan, type StatSource } from "../src/logic/stat-plan.ts";

const zero = (): StatBlock => ({ str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 });
/** ตัวละครทาง Novice: stats = ค่าที่เพดานใช้ (ฐาน + อาชีพ + ที่ลง) · added = แต้มที่ลงเอง */
function novice(added: Partial<StatBlock>, statPoints: number, job: "novice" | "warrior" | "mage" | "archer" = "novice"): StatSource {
  const a = { ...zero(), ...added };
  return { stats: noviceStats(a, job), statPoints, added: a };
}
const press = (src: StatSource, plan: StatPlan, id: StatId, times: number): StatPlan => {
  for (let i = 0; i < times; i++) plan = addPoint(src, plan, id);
  return plan;
};

test("G4.35 19 → 20 costs 2, the next step 20 → 21 costs 3", () => {
  const src = novice({ str: 14 }, 5); // STR 5 + 14 = 19
  assert.equal(stepCost(src, emptyPlan(), "str"), 2);
  let plan = addPoint(src, emptyPlan(), "str");
  assert.equal(plan.str, 1);
  assert.equal(planCost(src, plan), 2);
  assert.equal(stepCost(src, plan, "str"), 3, "now at 20: the next + uses 3");
  assert.equal(planLeft(src, plan), 3);
  plan = addPoint(src, plan, "str");
  assert.equal(plan.str, 2);
  assert.equal(planCost(src, plan), 5, "2 + 3");
  assert.equal(planLeft(src, plan), 0);
  assert.equal(canAdd(src, plan, "agi"), false, "nothing left, even for a cheap stat");
});

test("G4.35 9 → 10 costs 1, then 2; 29 → 30 costs 3, then 4; 39 → 40 costs 4, then 5", () => {
  const low = novice({ vit: 4 }, 5); // VIT 9
  assert.deepEqual([stepCost(low, emptyPlan(), "vit"), stepCost(low, { ...emptyPlan(), vit: 1 }, "vit")], [1, 2]);
  const a = novice({ agi: 24 }, 11); // AGI 29
  assert.equal(stepCost(a, emptyPlan(), "agi"), 3);
  const plan = addPoint(a, emptyPlan(), "agi");
  assert.equal(stepCost(a, plan, "agi"), 4);
  assert.equal(planCost(a, press(a, emptyPlan(), "agi", 3)), 3 + 4 + 4);
  const b = novice({ luk: 34 }, 20); // LUK 39
  assert.deepEqual([stepCost(b, emptyPlan(), "luk"), stepCost(b, { ...emptyPlan(), luk: 1 }, "luk")], [4, 5]);
});

test("G4.29 cost counts only the base 5 and points put in, not the class bonus", () => {
  // Warrior: STR shown 5 + 5 (class) + 14 = 24, but the cost looks at 5 + 14 = 19
  const w = novice({ str: 14 }, 5, "warrior");
  assert.equal(w.stats.str, 24);
  assert.equal(stepCost(w, emptyPlan(), "str"), 2);
});

test("G4.29 several stats together cost the same as the server charges", () => {
  const added = { str: 14, agi: 0, vit: 10, int: 0, dex: 0, luk: 24 };
  const level = 40;
  const left = novicePointsLeft(level, added);
  const src = novice(added, left);
  let plan = emptyPlan();
  plan = press(src, plan, "str", 2); // 19→20 (2) 20→21 (3)
  plan = press(src, plan, "agi", 1); // 5→6 (1)
  plan = press(src, plan, "vit", 1); // 15→16 (2)
  plan = press(src, plan, "luk", 2); // 29→30 (3) 30→31 (4)
  assert.deepEqual(planToAdd(plan), { str: 2, agi: 1, vit: 1, luk: 2 });
  assert.equal(planCost(src, plan), 2 + 3 + 1 + 2 + 3 + 4);
  assert.equal(planCost(src, plan), novicePlanCost(plan, added));
  const server = allocateNovice(level, "novice", { ...zero(), ...added }, planToAdd(plan));
  assert.equal(server.ok, true);
  assert.equal(server.ok && server.spent, planCost(src, plan), "the window and the server spend the same");
  assert.equal(planLeft(src, plan), left - planCost(src, plan));
});

test("G4.29 every plan the + buttons allow, the server accepts with the same cost", () => {
  // walk + in a fixed order until nothing more fits, at several levels
  let checked = 0;
  for (const level of [2, 5, 10, 15, 20, 25, 30, 40, 49]) {
    const added = { str: 12, agi: 3, vit: 8, int: 0, dex: 20, luk: 1 };
    const src = novice(added, novicePointsLeft(level, added));
    let plan = emptyPlan();
    for (let round = 0; round < 200; round++) {
      const before = plan;
      for (const id of ["str", "dex", "vit", "luk", "agi", "int"] as const) plan = addPoint(src, plan, id);
      if (plan === before || JSON.stringify(plan) === JSON.stringify(before)) break;
    }
    if (planCost(src, plan) === 0) continue;
    checked++;
    const server = allocateNovice(level, "novice", { ...zero(), ...added }, planToAdd(plan));
    assert.equal(server.ok, true, `Lv ${level}: ${JSON.stringify(plan)}`);
    assert.equal(server.ok && server.spent, planCost(src, plan));
    for (const id of ["str", "agi", "vit", "int", "dex", "luk"] as const) {
      assert.equal(canAdd(src, plan, id), false, `Lv ${level}: nothing more fits in ${id}`);
      const next = nextStep(src, plan, id)!;
      assert.ok(next.atCap || next.missing > 0);
      assert.equal(allocateNovice(level, "novice", { ...zero(), ...added }, planToAdd({ ...plan, [id]: plan[id] + 1 })).ok, false, "the server agrees it does not fit");
    }
  }
  assert.ok(checked >= 4, `only ${checked} levels had points to plan`);
});

test("G4.29 not enough points: + is off and says how many are missing", () => {
  const src = novice({ str: 15 }, 2); // STR 20: next + costs 3, only 2 left
  assert.equal(canAdd(src, emptyPlan(), "str"), false);
  assert.deepEqual(nextStep(src, emptyPlan(), "str"), { cost: 3, missing: 1, atCap: false, cap: NOVICE.statCap, counted: 20 });
  assert.equal(addPoint(src, emptyPlan(), "str").str, 0, "pressing does nothing");
  assert.equal(canAdd(src, emptyPlan(), "agi"), true, "a cheap stat still fits");
  const afterAgi = addPoint(src, emptyPlan(), "agi");
  assert.deepEqual(nextStep(src, afterAgi, "str"), { cost: 3, missing: 2, atCap: false, cap: NOVICE.statCap, counted: 20 }, "the plan already used one point");
});

test("G4.29 at the cap the + is off and the step says so", () => {
  const top = novice({ dex: NOVICE.statCap - 5 }, 50);
  assert.equal(top.stats.dex, NOVICE.statCap);
  const next = nextStep(top, emptyPlan(), "dex")!;
  assert.equal(next.atCap, true);
  assert.equal(canAdd(top, emptyPlan(), "dex"), false);
  const near = novice({ dex: NOVICE.statCap - 6 }, 50);
  const plan = addPoint(near, emptyPlan(), "dex");
  assert.equal(plan.dex, 1);
  assert.equal(nextStep(near, plan, "dex")!.atCap, true, "the planned point reaches the cap");
  // class bonus counts toward the cap (server: noviceStats(...) > statCap), not toward the cost
  const archer = novice({ dex: NOVICE.statCap - 10 }, 50, "archer");
  assert.equal(archer.stats.dex, NOVICE.statCap, "Archer DEX +5 from the class");
  assert.equal(canAdd(archer, emptyPlan(), "dex"), false);
});

test("G4.29 − takes back the most expensive step first", () => {
  const src = novice({ str: 14 }, 9);
  let plan = press(src, emptyPlan(), "str", 3); // 19→20 (2) 20→21 (3) 21→22 (3)
  assert.equal(planCost(src, plan), 8);
  const costs: number[] = [];
  while (plan.str > 0) {
    const before = planCost(src, plan);
    plan = removePoint(plan, "str");
    costs.push(before - planCost(src, plan));
  }
  assert.deepEqual(costs, [3, 3, 2], "back in reverse: 3, 3, then 2");
  assert.equal(planLeft(src, plan), 9);
});

test("G4.29 new data from the server cuts the plan until its cost fits", () => {
  const plan = { ...emptyPlan(), str: 2, luk: 2 };
  // STR 19: 2 + 3 = 5 · LUK 29: 3 + 4 = 7 · total 12
  const full = novice({ str: 14, luk: 24 }, 12);
  assert.equal(planCost(full, plan), 12);
  assert.deepEqual(fitPlan(full, plan), plan, "fits = unchanged");
  // fewer points left: cut LUK first, one step at a time (its last step costs 4), then STR
  assert.deepEqual(fitPlan(novice({ str: 14, luk: 24 }, 8), plan), { ...emptyPlan(), str: 2, luk: 1 }, "2 + 3 + 3 = 8");
  assert.deepEqual(fitPlan(novice({ str: 14, luk: 24 }, 7), plan), { ...emptyPlan(), str: 2, luk: 0 }, "2 + 3 = 5");
  assert.deepEqual(fitPlan(novice({ str: 14, luk: 24 }, 4), plan), { ...emptyPlan(), str: 1, luk: 0 }, "2");
  // the same points confirmed in another window: STR is now 21 (added 16), so the plan costs more
  const moved = novice({ str: 16, luk: 24 }, 9);
  assert.equal(planCost(moved, plan), 3 + 3 + 3 + 4);
  const cut = fitPlan(moved, plan);
  assert.ok(planCost(moved, cut) <= 9, JSON.stringify(cut));
  assert.deepEqual(cut, { ...emptyPlan(), str: 2, luk: 1 }, "3 + 3 + 3 = 9");
  assert.deepEqual(fitPlan(novice({ str: 14 }, 0), plan), emptyPlan());
  assert.deepEqual(fitPlan(novice({ luk: NOVICE.statCap - 5 }, 50), plan).luk, 0, "already at the cap");
});

test("G4.29 legacy characters (no novice profile) still pay 1 per point, exactly as before", () => {
  const legacy: StatSource = { stats: { str: 40, agi: 30, vit: 25, int: 1, dex: 1, luk: 1 }, statPoints: 3 };
  assert.equal(stepCost(legacy, emptyPlan(), "str"), 1, "STR 40 still costs 1");
  let plan = press(legacy, emptyPlan(), "str", 5);
  assert.equal(plan.str, 3, "3 points = 3 presses");
  assert.equal(planCost(legacy, plan), 3);
  assert.equal(planLeft(legacy, plan), 0);
  assert.deepEqual(nextStep(legacy, plan, "agi"), { cost: 1, missing: 1, atCap: false, cap: 99 });
  plan = { ...emptyPlan(), str: 2, agi: 1, luk: 2 };
  assert.deepEqual(fitPlan({ ...legacy, statPoints: 3 }, plan), { ...emptyPlan(), str: 2, agi: 1 }, "cut from LUK back, 1 per point");
});

// ---- what the + button and the combat rows say (G4.29) ----
import { noviceCombat } from "@upclass/shared/rules/novice.ts";
import { plusView } from "../src/logic/stat-cost-view.ts";
import { TH } from "../src/logic/text-th.ts";
import { previewShort, previewText, statPreview, TH_PENDING, type PreviewSource } from "../src/logic/stat-preview.ts";
import { combatRows } from "../src/logic/combat-stats-view.ts";
import { detailRows, detailTitle } from "../src/ui/combat-details.ts";
import { NOVICE_LIVE } from "../src/logic/novice-live.ts";
import { basicCycle } from "@upclass/shared/rules/class-opening.ts";
const live = (key: string) => (NOVICE_LIVE as Record<string, boolean>)[key] !== false;
const mark = (key: string) => live(key) ? "" : ` ${TH_PENDING}`;

const previewOf = (added: Partial<StatBlock>, level = 10, job: "novice" | "warrior" | "mage" | "archer" = "novice"): PreviewSource => {
  const a = { ...zero(), ...added };
  return { level, jobId: job, stats: noviceStats(a, job), skillRanks: {}, combat: noviceCombat(level, job, a) };
};

test("G4.29 + text: cost, effect, missing points and the cap", () => {
  const src = novice({ str: 15 }, 3); // STR 20: next + costs 3
  const p = previewOf({ str: 15 });
  const effect = previewText("str", statPreview(p, { str: 1 }));
  // (G4.32) STR ยังเพิ่มน้ำหนักที่แบกได้ด้วย (rules/bag-weight.ts)
  assert.equal(effect, "STR +1 → พลังโจมตี +1 · น้ำหนักที่แบกได้ +50 WT");
  const dear = plusView("STR", nextStep(src, emptyPlan(), "str"), effect, true);
  assert.deepEqual([dear.off, dear.badge, dear.tone, dear.hint], [false, "3", "dear", `ใช้ 3 แต้ม · ${effect}`]);
  assert.deepEqual(plusView("STR", nextStep(src, emptyPlan(), "str"), { effect, short: "โจมตี +1", shown: 20 }, true).hints,
    [`ใช้ 3 แต้ม · ${effect}`, "ใช้ 3 แต้ม · โจมตี +1", "ใช้ 3 แต้ม"], "long to short; the window uses the first that fits");
  assert.equal(dear.aria, `เพิ่ม STR · ใช้ 3 แต้ม · ${effect}`);
  const cheap = plusView("AGI", nextStep(src, emptyPlan(), "agi"), "", true);
  assert.deepEqual([cheap.badge, cheap.tone, cheap.hint], ["1", "cheap", "ใช้ 1 แต้ม"]);
  const short = plusView("STR", nextStep(novice({ str: 15 }, 1), emptyPlan(), "str"), "", true);
  assert.deepEqual([short.off, short.badge, short.tone, short.hint], [true, "3", "short", "ใช้ 3 แต้ม · ขาดอีก 2 แต้ม"]);
  const cap = plusView("DEX", nextStep(novice({ dex: NOVICE.statCap - 5 }, 9), emptyPlan(), "dex"), "", true);
  assert.deepEqual([cap.off, cap.badge, cap.tone, cap.hint], [true, "", "cap", `DEX สูงสุดแล้ว (${NOVICE.statCap})`]);
  assert.deepEqual(plusView("STR", undefined, "", true), { off: true, badge: "", tone: "", hint: "", hints: [], title: "", aria: "เพิ่ม STR" });
});

test("G4.29 legacy + keeps the old look: no badge, no hint, title is the effect only", () => {
  const legacy: StatSource = { stats: { str: 40, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 }, statPoints: 2 };
  const v = plusView("STR", nextStep(legacy, emptyPlan(), "str"), "STR +1 → พลังโจมตี +1", false);
  assert.deepEqual(v, { off: false, badge: "", tone: "", hint: "", hints: [], title: "STR +1 → พลังโจมตี +1", aria: "เพิ่ม STR" });
  const none = plusView("STR", nextStep({ ...legacy, statPoints: 0 }, emptyPlan(), "str"), "", false);
  assert.deepEqual([none.off, none.title], [true, ""]);
});

test("G4.29 +AGI +LUK +DEX show their new values; only magic defence says it has no effect yet", () => {
  const p = previewOf({ agi: 5, luk: 5, dex: 5 });
  const agi = statPreview(p, { agi: 1 });
  assert.deepEqual(Object.fromEntries(agi.map((l) => [l.key, l.delta])), { attackSpeedPct: 0.6, dodgePct: 0.3 });
  assert.equal(previewText("agi", agi), `AGI +1 → ตีไว +0.6%${mark("attackSpeedPct")} · โอกาสหลบ +0.3%${mark("dodgePct")}`);
  const luk = statPreview(p, { luk: 1 });
  assert.deepEqual(Object.fromEntries(luk.map((l) => [l.key, l.delta])), { critPct: 0.4, critDamagePct: 1 });
  assert.equal(previewText("luk", luk), `LUK +1 → โอกาสคริติคอล +0.4%${mark("critPct")} · ความแรงคริติคอล +1%${mark("critDamagePct")}`);
  assert.equal(previewShort(luk), ["คริ +0.4%", "แรงคริ +1%"].filter((_, i) => live(["critPct", "critDamagePct"][i]!)).join(" · "), "short form leaves out values with no effect yet");
  const int = statPreview(p, { int: 1 });
  assert.equal(previewText("int", int), `INT +1 → MP สูงสุด +2 · พลังป้องกันเวท +1 ${TH_PENDING}`, "no monster attacks with magic yet");
  const mage = statPreview(previewOf({ dex: 5 }, 10, "mage"), { dex: 1 });
  assert.deepEqual(Object.fromEntries(mage.map((l) => [l.key, l.delta])), { penetrationPct: 0.5, magicPenetrationPct: 0.5, castSpeedPct: 0.5 }, "cast speed is Mage only");
  assert.deepEqual(Object.fromEntries(statPreview(p, { dex: 1 }).filter((l) => !l.unused).map((l) => [l.key, l.delta])), { penetrationPct: 0.5 }, "Novice DEX: no ATK, no cast speed");
  // every line marked pending is exactly a value the server does not use
  for (const l of [...agi, ...luk, ...mage, ...int]) assert.equal(!!l.pending, (NOVICE_LIVE as Record<string, boolean>)[l.key] === false, l.key);
});

test("G4.29 combat rows: attack speed gets its value for Novice; legacy rows unchanged", () => {
  const rows = Object.fromEntries(combatRows(noviceCombat(10, "novice", { agi: 10 })).map((r) => [r.id, r]));
  assert.equal(rows["stat-aspd"]!.value, "81%");
  assert.equal(rows["stat-aspd"]!.hint, `AGI +1 → +0.6% (สูงสุด +40%) · ${live("attackSpeedPct") ? "ตีธรรมดาและสกิลที่ไม่มีคูลดาวน์เร็วขึ้น" : "ยังไม่มีผลในเกม"}`);
  assert.equal(rows["stat-crit"]!.hint, `LUK +1 → +0.4% (สูงสุด 60%) · ตีแรง ${live("critDamagePct") ? "150% (LUK +1 → +1%)" : "×1.5"}`);
  const legacy = Object.fromEntries(combatRows({ atk: 10, def: 1, matk: 1, mdef: 1, maxHp: 50, critPct: 5, live: true }).map((r) => [r.id, r]));
  assert.equal(legacy["stat-aspd"]!.value, "—");
  assert.equal(legacy["stat-aspd"]!.hint, "ยังไม่มีระบบนี้");
});

test("G4.29 details sheet: new rows with a one-line note and planned values; Mage-only cast speed", () => {
  const p = previewOf({ agi: 5, luk: 5, dex: 5, int: 3 }, 10, "mage");
  const plan = { ...emptyPlan(), agi: 1, luk: 1, dex: 1, int: 1 };
  const { rows, footer } = detailRows(p, plan, "mage", 40);
  const by = Object.fromEntries(rows.map((r) => [r[0], r]));
  const note = (key: string, what: string) => live(key) ? what : "ยังไม่มีผลในเกม";
  assert.deepEqual(by["ตีไว"], ["ตีไว", "103%", "103.6%", `AGI +1 → +0.6% (สูงสุด +40%) · ${note("attackSpeedPct", "ตีธรรมดาและสกิลที่ไม่มีคูลดาวน์เร็วขึ้น")}`]);
  const perSecond = basicCycle("mage").perSecond, aspd = live("attackSpeedPct");
  // attacks per second = the basic cycle × attack speed (switch off = the cycle as today); the arrow shows only when the rounded number changes
  const now = (perSecond * (aspd ? 1.03 : 1)).toFixed(2), after = (perSecond * (aspd ? 1.036 : 1)).toFixed(2);
  assert.deepEqual(by["ความเร็วโจมตี"]!.slice(0, 3), ["ความเร็วโจมตี", now + " ครั้ง/วิ", after !== now ? after + " ครั้ง/วิ" : undefined]);
  // Mage DEX = 5 + 5 put in + 3 from the class = 13: 8 above 5 → 4% (the class bonus counts for the effect, not for the cost)
  assert.deepEqual(by["ร่ายเวทไว"], ["ร่ายเวทไว", "104%", "104.5%", `DEX +1 → +0.5% (สูงสุด 140%) · ${note("castSpeedPct", "ร่ายสกิลเมจเร็วขึ้น คูลดาวน์สั้นลง")}`]);
  assert.deepEqual(by["โอกาสคริติคอล"], ["โอกาสคริติคอล", "7%", "7.4%", `LUK +1 → +0.4% (สูงสุด 60%) · ${note("critPct", "ทุกการโจมตีที่คริติคอลได้")}`]);
  assert.deepEqual(by["ความแรงคริติคอล"], live("critDamagePct") ? ["ความแรงคริติคอล", "155%", "156%", "LUK +1 → +1% · ดาเมจตอนติดคริติคอล"]
    : ["ความแรงคริติคอล", "150%", undefined, "ตอนนี้คงที่ 150% · LUK เพิ่มความแรง ยังไม่มีผลในเกม"], "switch off = the ×1.5 the game uses");
  // penetration: no damage percentage promised (a monster's DEF equals its level)
  assert.deepEqual(by["เจาะเกราะ"], ["เจาะเกราะ", "4%", "4.5%", `DEX +1 → +0.5% (สูงสุด 50%) · ${note("penetrationPct", "ใช้กับโจมตีปกติเท่านั้น · สกิลใช้เจาะเกราะเวท")}`]);
  // (G4.53) Mage: INT 5 + 5 + 3 = 13 → 1.6% on top of DEX 4% · one more DEX and INT = +0.7%
  assert.deepEqual(by["เจาะเกราะเวท"], ["เจาะเกราะเวท", "5.6%", "6.3%", "DEX +1 → +0.5% · INT +1 → +0.2% (สูงสุด 50%) · ไม่นับเกราะเวทมอนส่วนนี้ · มอนเลเวลสูงและบอสเกราะหนา ยิ่งได้ผลมาก"]);
  const novice = Object.fromEntries(detailRows(previewOf({ dex: 4, int: 5 }, 10, "novice"), emptyPlan(), "warrior", 40).rows.map((r) => [r[0], r]));
  assert.match(novice["เจาะเกราะ"]![3]!, /ไม่นับเกราะมอนส่วนนี้/);
  assert.deepEqual(novice["เจาะเกราะเวท"]!.slice(0, 3), ["เจาะเกราะเวท", "3%", undefined]);
  assert.match(novice["เจาะเกราะเวท"]![3]!, /ใช้กับการโจมตีเวทของ Mage และ Cleric$/);
  // the part that comes from worn gear, in points of penetration; nothing worn = nothing said
  const worn = detailRows(p, emptyPlan(), "mage", 40, { str: 0, agi: 0, vit: 0, int: 3, dex: 2, luk: 0 }).rows;
  assert.match(worn.find((r) => r[0] === "เจาะเกราะเวท")![3]!, /จากไอเทม \+1\.6%$/);
  assert.match(worn.find((r) => r[0] === "เจาะเกราะ")![3]!, /จากไอเทม \+1%$/);
  assert.deepEqual(by["พลังป้องกันเวท"]![3], "INT +1 → +1 · ยังไม่มีมอนที่โจมตีด้วยเวท จึงยังไม่มีผล");
  assert.deepEqual(by["โอกาสหลบ"], ["โอกาสหลบ", "3%", "3.3%", `AGI +1 → +0.3% (สูงสุด 15%) · ${note("dodgePct", "โอกาสที่มอนตีพลาด")}`]);
  assert.deepEqual(by["MP สูงสุด"]!.slice(0, 3), ["MP สูงสุด", "40", "42"]);
  const anyOff = ["attackSpeedPct", "castSpeedPct", "critPct", "critDamagePct", "penetrationPct", "dodgePct"].some((k) => !live(k));
  assert.equal(/ยังไม่มีผลในเกม" คิดตามสูตร/.test(footer), anyOff, "the footer explains only while a switch is off");
  assert.equal(detailRows(previewOf({}, 10, "warrior"), emptyPlan(), "warrior", 30).rows.some((r) => r[0] === "ร่ายเวทไว"), false, "cast speed only for Mage");
  // a note says "no effect" exactly when its switch is off (magic defence: no monster attacks with magic)
  const SWITCH: Record<string, string> = { "ตีไว": "attackSpeedPct", "ร่ายเวทไว": "castSpeedPct", "โอกาสคริติคอล": "critPct", "ความแรงคริติคอล": "critDamagePct", "เจาะเกราะ": "penetrationPct", "โอกาสหลบ": "dodgePct", "พลังป้องกันเวท": "mdef" };
  for (const r of rows) assert.equal(/ยังไม่มีผล/.test(r[3] ?? ""), SWITCH[r[0]] !== undefined && !live(SWITCH[r[0]]!), r[0]);
});

test("G4.29 the cost counts only the player's own points: the hint says so when the shown value is in another cost step", () => {
  // Warrior: STR shown 22 = 5 + 12 put in + 5 from the class; the cost counts 5 + 12 = 17 → 2 points, though 22 looks like a 3-point value
  const w = novice({ str: 12 }, 4, "warrior");
  assert.equal(w.stats.str, 22);
  const next = nextStep(w, emptyPlan(), "str")!;
  assert.deepEqual([next.cost, next.counted], [2, 17]);
  const v = plusView("STR", next, { effect: "STR +1 → พลังโจมตี +1", short: "โจมตี +1", shown: 22 }, true);
  assert.equal(v.hint, "ใช้ 2 แต้ม (นับที่ลงเอง 17) · STR +1 → พลังโจมตี +1");
  assert.equal(v.hints.at(-1), "ใช้ 2 แต้ม (นับที่ลงเอง 17)", "even the shortest line keeps the counted value");
  // same cost step (shown 17, counted 17): no extra words
  assert.equal(plusView("STR", nextStep(novice({ str: 12 }, 4), emptyPlan(), "str"), { effect: "STR +1 → พลังโจมตี +1", shown: 17 }, true).hint, "ใช้ 2 แต้ม · STR +1 → พลังโจมตี +1");
  // not enough points with a class bonus: still the counted value
  const wShort = novice({ str: 15 }, 1, "warrior"); // shown 25, counted 20 → 3 points, 1 left
  assert.equal(plusView("STR", nextStep(wShort, emptyPlan(), "str"), { effect: "", shown: 25 }, true).hint, "ใช้ 3 แต้ม · ขาดอีก 2 แต้ม", "25 and 20 are both 3-point values");
  const wFar = novice({ str: 25 }, 1, "warrior"); // shown 35, counted 30 → 4 points
  assert.equal(plusView("STR", nextStep(wFar, emptyPlan(), "str"), { effect: "", shown: 35 }, true).hint, "ใช้ 4 แต้ม · ขาดอีก 3 แต้ม");
  const wMix = novice({ str: 14 }, 0, "warrior"); // shown 24 (3-point look), counted 19 → 2 points, 0 left
  assert.equal(plusView("STR", nextStep(wMix, emptyPlan(), "str"), { effect: "", shown: 24 }, true).hint, "ใช้ 2 แต้ม (นับที่ลงเอง 19) · ขาดอีก 2 แต้ม");
  assert.equal(TH.v88.statCostRule, "นับแต้มที่ลงเอง · ถึง 10 ใช้ 2 · ถึง 20 ใช้ 3", "built from the same constants the server charges with");
});

test("G4.29 the details sheet names a Novice as Novice, not as the Warrior whose sword moves it uses", () => {
  const at = (jobId: string, profile?: "novice") => ({ jobId, level: 7, combat: { ...(profile ? { profile } : {}) } }) as unknown as Parameters<typeof detailTitle>[0];
  assert.equal(detailTitle(at("novice", "novice"), "warrior"), "Novice  ·  Lv.7");
  assert.equal(detailTitle(at("warrior", "novice"), "warrior"), "Warrior  ·  Lv.7");
  assert.equal(detailTitle(at("mage", "novice"), "mage"), "Mage  ·  Lv.7");
  assert.equal(detailTitle(at("hunter-trainee"), "warrior"), "Warrior  ·  Lv.7", "the older path keeps its name");
});
