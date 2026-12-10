// ตัวจำลองต้องทำตามกติกาเดียวกับของจริง ลูกทีมจึงใช้ทดสอบแทนได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOT_PRIORITY_MS } from "@upclass/shared";
import { createMemoryServices } from "../src/testing/memory-services.ts";

test("รหัสรางวัลเดิมไม่บวก EXP ซ้ำ", async () => {
  const { save } = createMemoryServices();
  const p = await save.loadOrCreatePlayer("k1", "A");
  await save.applyKillReward({ rewardId: "m1:" + p.playerId, playerId: p.playerId, expGained: 5, newLevel: 1, newExp: 5 });
  const again = await save.applyKillReward({ rewardId: "m1:" + p.playerId, playerId: p.playerId, expGained: 5, newLevel: 1, newExp: 10 });
  assert.equal(again.exp, 5);
  assert.equal((await save.loadOrCreatePlayer("k1", "A")).playerId, p.playerId);
});

test("สิทธิ์เก็บก่อน 10 วินาที ส่งซ้ำได้ของชิ้นเดียว", async () => {
  const { loot, save } = createMemoryServices();
  const [drop] = loot.spawnDrops({ monsterId: "m1", x: 0, y: 0, topDamagePlayerId: "owner", drops: [{ itemTypeId: "slime.gel", qty: 1 }], now: 0 });
  const early = await loot.pickup({ requestId: "r1", playerId: "other", playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1000 });
  assert.equal(early.reason, "not-yet-yours");
  const late = await loot.pickup({ requestId: "r2", playerId: "other", playerX: 0, playerY: 0, dropId: drop!.dropId, now: LOOT_PRIORITY_MS + 1 });
  assert.equal(late.ok, true);
  const resend = await loot.pickup({ requestId: "r2", playerId: "other", playerX: 0, playerY: 0, dropId: drop!.dropId, now: LOOT_PRIORITY_MS + 2 });
  assert.deepEqual(resend, late);
  assert.equal((await save.getInventory("other")).length, 1);
});
