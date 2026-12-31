// (G4.8 + G5.81 แชมป์ ทีม H 25 ธ.ค. 2026) รีเซ็ตแต้มสกิลในไฟล์บันทึกจริง ไม่เพิ่มรุ่นฐานข้อมูล
// - ใช้ตั๋วคืนวิชา 1 ใบในรายการเดียวกับการล้างแต้ม · requestId เดิม (ส่งซ้ำ ปิดเปิดเซิร์ฟเวอร์) ไม่หักใบที่สอง
// - ไม่มีตั๋ว / ไม่มีแต้มให้คืน: ไม่เขียนอะไร และไม่จดคำขอ (ลองใหม่ได้) · รีเซ็ตฟรีไม่แตะกระเป๋า
// - เปลี่ยนอาชีพล้างแต้มที่ลงตอนเป็น Novice (รวมแต้ม Warrior ของเซฟเก่า) · อาชีพใหม่เริ่ม Job 1 ไม่มีแต้มค้าง
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { SKILL_RESET } from "@upclass/shared/data/novice-skills.ts";
import { sumLearned } from "@upclass/shared/rules/growth.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import type { GrowthLedger, SkillResetDecision } from "../../src/persistence/types.ts";
import { tempSaves } from "./temp-save.ts";

const TICKET = ITEM.skillResetTicket;
const refundAll = (ticket: boolean) => (cur: { skillsLearned: Record<string, number> }): SkillResetDecision => {
  const refunded = sumLearned(cur.skillsLearned);
  if (refunded <= 0) return { ok: false, reason: "nothing-to-reset" };
  return ticket ? { ok: true, refunded, tickets: SKILL_RESET.tickets } : { ok: true, refunded };
};

test("G4.8 the reset ticket item is the one the rules use", () => {
  assert.deepEqual(SKILL_RESET.tickets, [ITEM.skillResetTicketBound, TICKET]);
  assert.equal(SKILL_RESET.freeUntilLevel, 30);
});

test("G4.8 SQLite: one ticket per reset, resend and restart never take a second, missing ticket changes nothing", async (t) => {
  const fixture = tempSaves(t);
  let s = fixture.open();
  const { playerId } = await s.save.loadOrCreatePlayer("reset-key", "คืนวิชา");
  const db = new DatabaseSync(fixture.file);
  const learn = (skills: Record<string, number>) => {
    for (const [id, n] of Object.entries(skills))
      db.prepare("INSERT OR REPLACE INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?, ?, ?, 1)").run(playerId, id, n);
  };
  const tickets = () => Number((db.prepare("SELECT COALESCE(SUM(qty), 0) AS n FROM item_stacks WHERE player_id = ? AND item_type_id = ?").get(playerId, TICKET) as { n: number }).n);
  const ranks = () => db.prepare("SELECT skill_id, learned FROM skill_ranks WHERE player_id = ? ORDER BY skill_id").all(playerId).map((r) => [r.skill_id, r.learned]);
  db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('ticket-stack', ?, ?, 2, 1)").run(playerId, TICKET);
  learn({ "warrior.thrust": 2, "warrior.cleave": 1 });
  const ledger = (): GrowthLedger => s.growth;

  const first = await ledger().resetSkills!({ playerId, requestId: "reset-1", decide: refundAll(true) });
  assert.equal(first.repeated, false);
  assert.ok(!first.repeated && first.decision.ok && first.decision.refunded === 3, JSON.stringify(first));
  assert.equal(first.ticketUsed, true);
  assert.deepEqual(first.record.skillsLearned, {});
  assert.deepEqual(ranks(), []);
  assert.equal(tickets(), 1);

  // Resent after a lost answer: same result, the decision is not run again, no second ticket.
  let decided = 0;
  const again = await ledger().resetSkills!({ playerId, requestId: "reset-1", decide: (cur) => (decided++, refundAll(true)(cur)) });
  assert.deepEqual([again.repeated, again.ticketUsed, again.repeated && again.refunded, decided], [true, true, 3, 0]);
  assert.equal(tickets(), 1);

  // Server restart, then the reconnecting client sends it once more.
  await s.save.close();
  s = fixture.open();
  learn({ "warrior.thrust": 1 });
  const reopened = await ledger().resetSkills!({ playerId, requestId: "reset-1", decide: refundAll(true) });
  assert.equal(reopened.repeated, true);
  assert.equal(tickets(), 1, "restart + resend still took only one ticket");
  assert.deepEqual(ranks(), [["warrior.thrust", 1]], "a replayed request does not clear points learned afterwards");

  // The last ticket goes, then the bag is empty: no-ticket, points stay, nothing recorded.
  const last = await ledger().resetSkills!({ playerId, requestId: "reset-2", decide: refundAll(true) });
  assert.ok(!last.repeated && last.decision.ok && last.ticketUsed);
  assert.equal(tickets(), 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM item_stacks WHERE stack_id = 'ticket-stack'").get()!.n, 0, "the empty stack row is removed");
  learn({ "warrior.cleave": 2 });
  const empty = await ledger().resetSkills!({ playerId, requestId: "reset-3", decide: refundAll(true) });
  assert.deepEqual(!empty.repeated && empty.decision, { ok: false, reason: "no-ticket" });
  assert.equal(empty.ticketUsed, false);
  assert.deepEqual(ranks(), [["warrior.cleave", 2]]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM skill_reset_requests WHERE request_id = 'reset-3'").get()!.n, 0, "a refused reset can be retried");

  // Free reset never touches the bag.
  db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('ticket-2', ?, ?, 1, 1)").run(playerId, TICKET);
  const free = await ledger().resetSkills!({ playerId, requestId: "reset-3", decide: refundAll(false) });
  assert.ok(!free.repeated && free.decision.ok && !free.ticketUsed);
  assert.equal(tickets(), 1);
  const nothing = await ledger().resetSkills!({ playerId, requestId: "reset-4", decide: refundAll(false) });
  assert.deepEqual(!nothing.repeated && nothing.decision, { ok: false, reason: "nothing-to-reset" });
  db.close();
});

test("G5.81 SQLite: the job change clears every point spent as a Novice (old Warrior points too)", async (t) => {
  const fixture = tempSaves(t);
  const save = fixture.open().save;
  const { playerId } = await save.loadOrCreatePlayer("novice-tree", "มือใหม่");
  await save.applyKillReward({ rewardId: "to10", playerId, expGained: 4240, newLevel: 10, newExp: 0, newJobLevel: 10, newJobExp: 0, rewardJobId: "hunter-trainee" });
  const db = new DatabaseSync(fixture.file);
  for (const [id, n] of [["novice.push", 2], ["novice.vigor", 1], ["warrior.thrust", 3]] as const)
    db.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?, ?, ?, 1)").run(playerId, id, n);
  const out = await save.changeFirstClass!({ playerId, jobId: "warrior", level: 10 });
  assert.equal(out.ok, true);
  assert.equal(out.growth.jobLevel, 1);
  assert.deepEqual(out.growth.record.skillsLearned, {});
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM skill_ranks WHERE player_id = ?").get(playerId)!.n, 0);
  const repeat = await save.changeFirstClass!({ playerId, jobId: "warrior", level: 10 });
  assert.equal(repeat.repeated, true);
  db.close();
});

test("G4.8 memory ledger: free reset once per requestId; ticket resets answer no-ticket (no bag here)", async () => {
  const ledger = createMemoryGrowthLedger();
  await ledger.commitSkills({ playerId: "m", requestId: "l", decide: () => ({ ok: true, skillsLearned: { "novice.push": 2 }, ranks: { "novice.push": 2 }, spent: 2 }) });
  const paid = await ledger.resetSkills!({ playerId: "m", requestId: "r-0", decide: refundAll(true) });
  assert.deepEqual(!paid.repeated && paid.decision, { ok: false, reason: "no-ticket" });
  assert.deepEqual(paid.record.skillsLearned, { "novice.push": 2 });
  const free = await ledger.resetSkills!({ playerId: "m", requestId: "r-1", decide: refundAll(false) });
  assert.ok(!free.repeated && free.decision.ok && free.decision.refunded === 2);
  assert.deepEqual(free.record.skillsLearned, {});
  const again = await ledger.resetSkills!({ playerId: "m", requestId: "r-1", decide: refundAll(false) });
  assert.deepEqual([again.repeated, again.repeated && again.refunded], [true, 2]);
});
