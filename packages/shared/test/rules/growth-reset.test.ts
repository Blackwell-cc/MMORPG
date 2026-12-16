// (G4.8 แชมป์ 17 ธ.ค. 2026) กติการีเซ็ตแต้ม decideReset · ค่าจริงปิดไว้ (ไม่มีตัวเลขที่เจ้าของยังไม่รับ)
import { test } from "node:test";
import assert from "node:assert/strict";
import { GROWTH_RESET, type GrowthResetRules } from "../../src/data/growth-reset.ts";
import { SKILL_BY_ID } from "../../src/data/growth.ts";
import { decideReset, freshGrowth, skillRankOf, zeroStats } from "../../src/rules/growth.ts";
import type { GrowthRecord } from "../../src/index.ts";

const TICKET = "test.reset-ticket";
const OPEN: GrowthResetRules = { enabled: true, freeBelowLevel: 30, ticketItemId: TICKET, scopes: ["stats", "skills", "all"] };
const spent: GrowthRecord = { statsAdded: { ...zeroStats(), str: 3, dex: 2 }, skillsLearned: { "warrior.skill1": 2, "warrior.steadfast": 1 } };

test("ค่าจริงในเกม: ปิดไว้ ไม่มีเลเวลฟรี ไม่มีตั๋ว ไม่เปิดขอบเขตไหน · คำขอทุกแบบได้ disabled", () => {
  assert.deepEqual(GROWTH_RESET, { enabled: false, freeBelowLevel: null, ticketItemId: null, scopes: [] });
  for (const scope of ["stats", "skills", "all", "x", undefined]) {
    assert.deepEqual(decideReset({ level: 1, record: spent, scope, ticketsOwned: 5 }), { ok: false, reason: "disabled" });
  }
});

test("ช่วงฟรี: สเตตัสกลับเป็น 0 สกิลกลับเป็นระดับเริ่มต้น (startRank ยังอยู่) · คืนแต้มตามที่ลงไว้", () => {
  const d = decideReset({ level: 29, record: spent, scope: "all", ticketsOwned: 0, rules: OPEN });
  assert.ok(d.ok);
  assert.deepEqual(d.cost, { kind: "free" });
  assert.deepEqual(d.record, freshGrowth());
  assert.deepEqual(d.refunded, { stats: 5, skills: 3 });
  // ระดับเริ่มต้นฟรีของสกิลไม่หาย
  const skill1 = SKILL_BY_ID.get("warrior.skill1")!;
  assert.equal(skillRankOf(spent.skillsLearned, skill1), skill1.startRank + 2);
  assert.equal(skillRankOf(d.record.skillsLearned, skill1), skill1.startRank);
});

test("ขอบเขต: stats ล้างเฉพาะสเตตัส · skills ล้างเฉพาะสกิล · ไม่มีอะไรในขอบเขตนั้น = nothing-to-reset", () => {
  const s = decideReset({ level: 1, record: spent, scope: "stats", ticketsOwned: 0, rules: OPEN });
  assert.ok(s.ok);
  assert.deepEqual(s.record, { statsAdded: zeroStats(), skillsLearned: spent.skillsLearned });
  assert.deepEqual(s.refunded, { stats: 5, skills: 0 });
  const k = decideReset({ level: 1, record: spent, scope: "skills", ticketsOwned: 0, rules: OPEN });
  assert.ok(k.ok);
  assert.deepEqual(k.record, { statsAdded: spent.statsAdded, skillsLearned: {} });
  assert.deepEqual(k.refunded, { stats: 0, skills: 3 });
  const onlyStats: GrowthRecord = { statsAdded: spent.statsAdded, skillsLearned: {} };
  assert.deepEqual(decideReset({ level: 1, record: onlyStats, scope: "skills", ticketsOwned: 1, rules: OPEN }), { ok: false, reason: "nothing-to-reset" });
  assert.deepEqual(decideReset({ level: 1, record: freshGrowth(), scope: "all", ticketsOwned: 1, rules: OPEN }), { ok: false, reason: "nothing-to-reset" });
});

test("พ้นช่วงฟรี: มีตั๋วใช้ 1 ใบ · ไม่มีตั๋ว needs-ticket · ยังไม่มีรหัสตั๋วในเกม rules-pending", () => {
  const t = decideReset({ level: 30, record: spent, scope: "all", ticketsOwned: 2, rules: OPEN });
  assert.ok(t.ok);
  assert.deepEqual(t.cost, { kind: "ticket", itemTypeId: TICKET });
  assert.deepEqual(decideReset({ level: 30, record: spent, scope: "all", ticketsOwned: 0, rules: OPEN }), { ok: false, reason: "needs-ticket" });
  const noTicket = { ...OPEN, ticketItemId: null };
  assert.deepEqual(decideReset({ level: 30, record: spent, scope: "all", ticketsOwned: 9, rules: noTicket }), { ok: false, reason: "rules-pending" });
  // ไม่มีช่วงฟรีเลย: ทุกเลเวลต้องใช้ตั๋ว
  const noFree = { ...OPEN, freeBelowLevel: null };
  assert.deepEqual(decideReset({ level: 1, record: spent, scope: "all", ticketsOwned: 0, rules: noFree }), { ok: false, reason: "needs-ticket" });
});

test("คำขอผิดรูป bad-request · ขอบเขตที่ยังไม่เปิด scope-not-allowed · ไม่แก้ค่าที่ส่งเข้ามา", () => {
  for (const scope of ["", "ALL", 1, null, {}]) {
    assert.deepEqual(decideReset({ level: 1, record: spent, scope, ticketsOwned: 0, rules: OPEN }), { ok: false, reason: "bad-request" });
  }
  const onlyAll = { ...OPEN, scopes: ["all"] as const };
  assert.deepEqual(decideReset({ level: 1, record: spent, scope: "stats", ticketsOwned: 0, rules: onlyAll }), { ok: false, reason: "scope-not-allowed" });
  const before = JSON.stringify(spent);
  decideReset({ level: 1, record: spent, scope: "all", ticketsOwned: 0, rules: OPEN });
  assert.equal(JSON.stringify(spent), before);
});
