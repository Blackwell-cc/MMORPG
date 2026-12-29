// (G8.18) ค่าวาร์ป: หักเฉพาะเมื่อเหรียญพอ ในคำสั่งเดียว · ไม่ติดลบ · ค่าไม่ถูกต้องไม่หัก
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { tempSaves } from "./temp-save.ts";

test("chargeCoins หักเมื่อพอ ไม่พอไม่หัก ค่าผิดไม่หัก และขนานกันไม่ติดลบ", async (t) => {
  const saves = tempSaves(t);
  const services = saves.open();
  const { playerId } = await services.save.loadOrCreatePlayer("warp-key", "Warper");
  const coins = () => { const d = new DatabaseSync(saves.file, { readOnly: true }); try { return Number((d.prepare("SELECT coins FROM players WHERE player_id=?").get(playerId) as { coins: number }).coins); } finally { d.close(); } };
  await services.save.close();
  const seed = new DatabaseSync(saves.file);
  seed.prepare("UPDATE players SET coins = 250 WHERE player_id=?").run(playerId);
  seed.close();
  const again = saves.open();
  const save = again.save as unknown as { chargeCoins(p: string, n: number): Promise<boolean> };
  assert.equal(await save.chargeCoins(playerId, 100), true);
  assert.equal(coins(), 150);
  assert.equal(await save.chargeCoins(playerId, 0), false);
  assert.equal(await save.chargeCoins(playerId, -5), false);
  assert.equal(await save.chargeCoins(playerId, 1.5), false);
  assert.equal(coins(), 150);
  const results = await Promise.all([1, 2, 3].map(() => save.chargeCoins(playerId, 100)));
  assert.equal(results.filter(Boolean).length, 1, "150 เหรียญหัก 100 ได้ครั้งเดียว");
  assert.equal(coins(), 50);
  assert.equal(await save.chargeCoins("no-such-player", 100), false);
});

test("G9.115 refundCoins คืนครั้งเดียวต่อรหัส แม้ขนานกันหรือเปิดเซิร์ฟเวอร์ใหม่ · ค่าผิดไม่คืน", async (t) => {
  const saves = tempSaves(t);
  const first = saves.open();
  const { playerId } = await first.save.loadOrCreatePlayer("refund-key", "Warper");
  const coins = async (s: typeof first) => (await s.save.getInventory(playerId)).find((i) => i.itemTypeId === "currency.coin")?.qty ?? 0;
  const start = await coins(first);
  assert.deepEqual((await Promise.all([1, 2, 3].map(() => first.save.refundCoins!(playerId, "warp-refund:t1", 100)))).filter(Boolean).length, 1);
  assert.equal(await coins(first), start + 100);
  await first.save.close();
  const again = saves.open();
  assert.equal(await again.save.refundCoins!(playerId, "warp-refund:t1", 100), false);
  for (const bad of [0, -100, 1.5]) assert.equal(await again.save.refundCoins!(playerId, "warp-refund:t2", bad), false);
  assert.equal(await coins(again), start + 100);
  assert.equal(await again.save.refundCoins!(playerId, "warp-refund:t3", 100), true);
  assert.equal(await coins(again), start + 200);
});
