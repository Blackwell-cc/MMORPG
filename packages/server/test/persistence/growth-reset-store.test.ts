// (G4.8 แชมป์ 17 ธ.ค. 2026) รีเซ็ตแต้มในฐานข้อมูล: รายการเดียว · requestId เดิมได้ผลเดิม ไม่ล้างแต้มที่ลงใหม่ ไม่ใช้ตั๋วซ้ำ
// ไม่ผ่าน = ไม่เปลี่ยนอะไร ไม่จด · ปิดเปิดเซิร์ฟเวอร์แล้วยังกันซ้ำ · ตัวในหน่วยความจำทำตัวเหมือนกัน (ไม่มีกระเป๋า = ไม่มีตั๋ว)
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import type { GrowthResetRules } from "@upclass/shared/data/growth-reset.ts";
import { decideAllocate, decideLearn, decideReset, freshGrowth, zeroStats } from "@upclass/shared/rules/growth.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import type { GrowthLedger } from "../../src/persistence/types.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { memorySaves, tempSaves } from "./temp-save.ts";

const TICKET = "test.reset-ticket";
const RULES: GrowthResetRules = { enabled: true, freeBelowLevel: 30, ticketItemId: TICKET, scopes: ["stats", "skills", "all"] };
const RICH_JOB = GROWTH.job.maxLevel;
const SKILL1 = "warrior.skill1";

const reset = (ledger: GrowthLedger, playerId: string, requestId: string, level: number, scope: unknown, rules = RULES) =>
  ledger.commitReset({
    playerId,
    requestId,
    decide: ({ record, countItem }) => decideReset({ level, record, scope, ticketsOwned: rules.ticketItemId ? countItem(rules.ticketItemId) : 0, rules }),
  });

async function spend(ledger: GrowthLedger, playerId: string, tag: string) {
  const a = await ledger.commitStats({ playerId, requestId: `${tag}-s`, decide: (c) => decideAllocate(10, c.statsAdded, { str: 3, vit: 1 }) });
  assert.ok(!a.repeated && a.decision.ok);
  const target = { [SKILL1]: 3 };
  const l = await ledger.commitSkills({ playerId, requestId: `${tag}-k`, decide: (c) => decideLearn(RICH_JOB, c.skillsLearned, target) });
  assert.ok(!l.repeated && l.decision.ok, JSON.stringify(!l.repeated && l.decision));
}

const LEDGERS: Array<[string, (t: import("node:test").TestContext) => Promise<{ ledger: GrowthLedger; playerId: string }>]> = [
  [
    "SQLite",
    async (t) => {
      const s = memorySaves(t);
      const p = await s.save.loadOrCreatePlayer("reset-key", "R");
      return { ledger: s.growth, playerId: p.playerId };
    },
  ],
  ["หน่วยความจำ", async () => ({ ledger: createMemoryGrowthLedger(), playerId: "mem-reset" })],
];

for (const [kind, make] of LEDGERS) {
  test(`${kind}: รีเซ็ตฟรีทั้งหมด · requestId เดิมหลังลงแต้มใหม่ = ผลเดิม repeated ไม่ล้างแต้มใหม่`, async (t) => {
    const { ledger, playerId } = await make(t);
    await spend(ledger, playerId, "a");
    const first = await reset(ledger, playerId, "r-1", 5, "all");
    assert.ok(!first.repeated && first.decision.ok);
    assert.deepEqual(first.decision.refunded, { stats: 4, skills: first.decision.refunded.skills });
    assert.ok(first.decision.refunded.skills > 0);
    assert.deepEqual(first.record, freshGrowth());
    assert.deepEqual((await ledger.loadGrowth(playerId)).record, freshGrowth());

    await spend(ledger, playerId, "b");
    const after = (await ledger.loadGrowth(playerId)).record;
    let decided = 0;
    const again = await ledger.commitReset({
      playerId,
      requestId: "r-1",
      decide: () => {
        decided++;
        throw new Error("ไม่ควรตัดสินใหม่");
      },
    });
    assert.equal(decided, 0);
    assert.ok(again.repeated);
    assert.deepEqual(again.result, { scope: "all", cost: "free", ticketItemId: null, refunded: first.decision.refunded });
    assert.deepEqual(again.record, after, "แต้มที่ลงใหม่หลังรีเซ็ตยังอยู่");
  });

  test(`${kind}: ไม่ผ่านไม่จด (ส่งรหัสเดิมซ้ำตัดสินใหม่ได้) · ขอบเขต stats/skills แยกกัน`, async (t) => {
    const { ledger, playerId } = await make(t);
    const none = await reset(ledger, playerId, "r-x", 5, "all");
    assert.ok(!none.repeated && !none.decision.ok && none.decision.reason === "nothing-to-reset");
    await spend(ledger, playerId, "c");
    const learned = (await ledger.loadGrowth(playerId)).record.skillsLearned;
    assert.ok((learned[SKILL1] ?? 0) > 0);
    const stats = await reset(ledger, playerId, "r-x", 5, "stats");
    assert.ok(!stats.repeated && stats.decision.ok, "รหัสที่เคยไม่ผ่านใช้ใหม่ได้");
    assert.deepEqual(stats.record.statsAdded, zeroStats());
    assert.deepEqual(stats.record.skillsLearned, learned);
    const skills = await reset(ledger, playerId, "r-y", 5, "skills");
    assert.ok(!skills.repeated && skills.decision.ok);
    assert.deepEqual(skills.record, freshGrowth());
  });

  test(`${kind}: ปิดอยู่ (ค่าจริง) = disabled ไม่เปลี่ยนอะไร`, async (t) => {
    const { ledger, playerId } = await make(t);
    await spend(ledger, playerId, "d");
    const before = (await ledger.loadGrowth(playerId)).record;
    const off = await ledger.commitReset({ playerId, requestId: "r-off", decide: ({ record }) => decideReset({ level: 1, record, scope: "all", ticketsOwned: 9 }) });
    assert.ok(!off.repeated && !off.decision.ok && off.decision.reason === "disabled");
    assert.deepEqual((await ledger.loadGrowth(playerId)).record, before);
  });
}

test("หน่วยความจำ: ไม่มีกระเป๋า พ้นช่วงฟรีได้ needs-ticket", async () => {
  const ledger = createMemoryGrowthLedger();
  await spend(ledger, "m", "e");
  const r = await reset(ledger, "m", "r-t", 40, "all");
  assert.ok(!r.repeated && !r.decision.ok && r.decision.reason === "needs-ticket");
});

test("SQLite: ใช้ตั๋ว 1 ใบต่อการรีเซ็ต (กองเล็กก่อน) · ส่งซ้ำไม่ใช้ตั๋วอีก · ไม่มีตั๋ว needs-ticket ไม่เปลี่ยนอะไร · ปิดเปิดแล้วยังกันซ้ำ", async (t) => {
  const saves = tempSaves(t);
  const s1 = saves.open();
  const { playerId } = await s1.save.loadOrCreatePlayer("reset-ticket", "T");
  const raw = new DatabaseSync(saves.file, { timeout: 5000 });
  try {
    raw.exec(`
      INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('tk-a', '${playerId}', '${TICKET}', 1, 1);
      INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('tk-b', '${playerId}', '${TICKET}', 2, 2);
    `);
  } finally {
    raw.close();
  }
  const tickets = async (s: typeof s1) => (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId === TICKET).reduce((n, x) => n + x.qty, 0);
  assert.equal(await tickets(s1), 3);

  await spend(s1.growth, playerId, "f");
  const r1 = await reset(s1.growth, playerId, "t-1", 30, "all");
  assert.ok(!r1.repeated && r1.decision.ok);
  assert.deepEqual(r1.decision.cost, { kind: "ticket", itemTypeId: TICKET });
  assert.equal(await tickets(s1), 2);
  assert.ok(!(await s1.save.getInventory(playerId)).some((x) => x.stackId === "tk-a"), "กองที่เหลือ 1 ใบถูกใช้ก่อนและหายไป");

  // ส่งซ้ำพร้อมกันหลายครั้ง: ใช้ตั๋วไม่เพิ่ม
  const again = await Promise.all([1, 2, 3].map(() => reset(s1.growth, playerId, "t-1", 30, "all")));
  for (const a of again) assert.ok(a.repeated && a.result.cost === "ticket" && a.result.ticketItemId === TICKET);
  assert.equal(await tickets(s1), 2);

  await spend(s1.growth, playerId, "g");
  const r2 = await reset(s1.growth, playerId, "t-2", 30, "stats");
  assert.ok(!r2.repeated && r2.decision.ok);
  const r3 = await reset(s1.growth, playerId, "t-3", 30, "skills");
  assert.ok(!r3.repeated && r3.decision.ok);
  assert.equal(await tickets(s1), 0);

  await spend(s1.growth, playerId, "h");
  const before = (await s1.growth.loadGrowth(playerId)).record;
  const broke = await reset(s1.growth, playerId, "t-4", 30, "all");
  assert.ok(!broke.repeated && !broke.decision.ok && broke.decision.reason === "needs-ticket");
  assert.deepEqual((await s1.growth.loadGrowth(playerId)).record, before);
  await s1.save.close();

  const s2 = saves.open();
  const replay = await reset(s2.growth, playerId, "t-1", 30, "all");
  assert.ok(replay.repeated);
  assert.deepEqual(replay.record, before, "เปิดใหม่ ส่งรหัสเดิม = ผลเดิม ไม่ล้างแต้มที่ลงทีหลัง");
  assert.equal(await tickets(s2), 0);
});
