// (G4.42 เจ้าของสั่ง 30 ธ.ค. 2026) เปลี่ยนอาชีพครั้งแรก = แต้มสเตตัสที่ลงไว้คืนทั้งหมด ในรายการเดียวกับการเปลี่ยนอาชีพ
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { FIRST_CLASSES } from "@upclass/shared/data/novice.ts";
import { allocateNovice, novicePointsEarned, novicePointsLeft, noviceStats } from "@upclass/shared/rules/novice.ts";
import { bagCapacity, bagWeight } from "@upclass/shared/rules/bag-weight.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import type { GrowthLedger } from "../../src/persistence/types.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { tempSaves } from "./temp-save.ts";

afterEach(() => setNoviceMode(false));
const ZERO = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
const BUILD = { str: 10, vit: 8, dex: 2 };

async function novice10(s: DurableServices, key: string) {
  const { playerId } = await s.save.loadOrCreatePlayer(key, "Ten");
  await s.save.applyKillReward({ rewardId: "to10-" + key, playerId, expGained: 4240, newLevel: 10, newExp: 0, newJobLevel: 5, newJobExp: 0, rewardJobId: "hunter-trainee" });
  return playerId;
}
const spend = async (ledger: GrowthLedger, playerId: string, requestId = "novice-build") => {
  const out = await ledger.commitStats({ playerId, requestId, decide: (r) => allocateNovice(10, "novice", r.statsAdded, BUILD) });
  assert.ok(!out.repeated && out.decision.ok);
  return out.decision.spent;
};

for (const jobId of FIRST_CLASSES) test(`${jobId}: คืนครบทั้งเซฟจริงและในหน่วยความจำ ส่งซ้ำไม่คืนซ้ำ ค่าฐานและโบนัสอาชีพยังอยู่`, async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open();
  for (const [ledger, playerId] of [[s.save, await novice10(s, "refund-" + jobId)], [createMemoryGrowthLedger(), "memory"]] as [GrowthLedger, string][]) {
    const spent = await spend(ledger, playerId);
    const out = await ledger.changeFirstClass!({ playerId, jobId, level: 10 });
    assert.equal(out.ok, true);
    assert.equal(out.statsRefunded, spent);
    assert.deepEqual(out.growth.record.statsAdded, ZERO);
    assert.equal(novicePointsLeft(10, out.growth.record.statsAdded), novicePointsEarned(10));
    assert.equal(Object.values(noviceStats(out.growth.record.statsAdded, jobId)).reduce((a, b) => a + b), 38);
    // ลงแต้มใหม่แล้วส่งคำขอเปลี่ยนอาชีพซ้ำ และส่งคำขอลงแต้มเก่าซ้ำ: ไม่คืน ไม่บวกซ้ำ
    await ledger.commitStats({ playerId, requestId: "class-build", decide: (r) => allocateNovice(10, jobId, r.statsAdded, { int: 6 }) });
    const again = await ledger.changeFirstClass!({ playerId, jobId, level: 10 });
    assert.equal(again.repeated, true);
    assert.equal(again.statsRefunded, undefined);
    assert.equal((await ledger.commitStats({ playerId, requestId: "novice-build", decide: () => assert.fail("คำขอเก่าต้องไม่ตัดสินใหม่") })).repeated, true);
    assert.deepEqual((await ledger.loadGrowth(playerId)).record.statsAdded, { ...ZERO, int: 6 });
  }
});

test("ยังไม่เคยลงแต้ม: คืน 0 เปลี่ยนอาชีพได้ปกติ", async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open(), playerId = await novice10(s, "refund-none");
  const out = await s.save.changeFirstClass!({ playerId, jobId: "cleric", level: 10 });
  assert.equal(out.ok, true);
  assert.equal(out.statsRefunded, 0);
});

test("STR ลดแล้วกระเป๋าเกินน้ำหนัก: ของอยู่ครบ · กระเป๋าไม่มีช่องจึงเปลี่ยนไม่ได้ = แต้มไม่ถูกคืน", async (t) => {
  setNoviceMode(true);
  const s = tempSaves(t).open(), playerId = await novice10(s, "refund-bag");
  await spend(s.save, playerId);
  const buy = (requestId: string, itemTypeId: string, qty: number, cap: number) => s.save.commitBuy({ requestId, playerId, npcId: "qa", itemTypeId, qty, unitPrice: 0,
    bagRules: { maxBagStacks: BAG_MAX_STACKS, maxStackQty: cap, stackable: cap > 1, maxWeight: Infinity } });
  await buy("heavy", ITEM.slimeJelly, bagCapacity(15), 99999);
  const free = async () => BAG_MAX_STACKS - (await s.save.getInventory(playerId)).length;
  const fill = await free();
  for (let i = 0; i < fill; i++) await buy("cap-" + i, ITEM.leatherCap, 1, 1);
  const no = await s.save.changeFirstClass!({ playerId, jobId: "mage", level: 10 });
  assert.equal(no.reason, "bag-full");
  assert.equal((await s.save.loadGrowth(playerId)).record.statsAdded.str, 10);
  const caps = (await s.save.getInventory(playerId)).filter((x) => x.itemTypeId === ITEM.leatherCap);
  for (const [i, x] of caps.slice(0, 6).entries()) await s.save.commitDeposit({ requestId: "dep-" + i, playerId, stackId: x.stackId, qty: 1, maxSlots: 50, stackCap: () => 1 });
  const before = new Map((await s.save.getInventory(playerId)).map((x) => [x.stackId, x.qty]));
  const out = await s.save.changeFirstClass!({ playerId, jobId: "mage", level: 10 });
  assert.equal(out.ok, true, JSON.stringify(out));
  const bag = await s.save.getInventory(playerId);
  for (const [id, qty] of before) assert.equal(bag.find((x) => x.stackId === id)?.qty, qty, "ของเดิมทุกกองอยู่ครบ");
  assert.ok(bagWeight(bag) > bagCapacity(noviceStats(out.growth.record.statsAdded, "mage").str), "เกินน้ำหนักจริง");
});
