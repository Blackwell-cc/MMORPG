// โหมดจำลอง (?fake=1) ใช้ยาและซื้อยาได้ด้วยช่องเดียวกับเซิร์ฟเวอร์ ให้ทีม ค ทำปุ่มใช้และหน้าซื้อได้ก่อน · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 ขั้น 3)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { BuyResult, GrowthSnapshot, InteractionEvent, InventorySnapshot, ItemStack, UseItemResult } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { POTION, POTION_SHOP_NPC_ID, POTIONS } from "@upclass/shared/data/potions.ts";
import { shopStockOf } from "@upclass/shared/data/shop.ts";
import { FakeLink } from "../src/fake/fake-link.ts";

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}
const qtyOf = (stacks: ItemStack[], type: string) => stacks.filter((s) => s.itemTypeId === type).reduce((n, s) => n + s.qty, 0);

function boot(t: import("node:test").TestContext) {
  const link = new FakeLink({ name: "ทดสอบ", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const seen = { uses: [] as UseItemResult[], buys: [] as BuyResult[], inventories: [] as InventorySnapshot[], growths: [] as GrowthSnapshot[], shops: [] as InteractionEvent[] };
  link.on("useItemResult", (r) => seen.uses.push(r));
  link.on("buyResult", (r) => seen.buys.push(r));
  link.on("inventory", (r) => seen.inventories.push(r));
  link.on("growth", (r) => seen.growths.push(r));
  link.on("interaction", (r) => seen.shops.push(r));
  link.start();
  return { link, seen };
}

test("โหมดจำลอง: เริ่มด้วยเงิน 200 ยา HP 3 ยา MP 2 · ใช้ยา MP ฟื้นและส่ง growth · ส่งซ้ำ repeated ไม่หักซ้ำ · HP เต็ม already-full · คูลดาวน์", async (t) => {
  const { link, seen } = boot(t);
  await until(() => seen.inventories.length >= 1 && seen.growths.length >= 1, "กระเป๋าและ growth ตอนเชื่อมต่อ");
  const start = seen.inventories.at(-1)!.stacks;
  assert.deepEqual(start[0], { stackId: "wallet", itemTypeId: ITEM.coin, qty: 200 }, "เงินบรรทัดแรก");
  assert.deepEqual([qtyOf(start, POTION.hpM), qtyOf(start, POTION.mpM)], [3, 2]);
  const mpStack = start.find((s) => s.itemTypeId === POTION.mpM)!.stackId;
  const hpStack = start.find((s) => s.itemTypeId === POTION.hpM)!.stackId;
  const mp0 = seen.growths.at(-1)!.mp;
  assert.ok(mp0 < seen.growths.at(-1)!.maxMp, "มานาเริ่มครึ่งเดียว ใช้ยา MP ทดสอบได้ทันที");

  const g = seen.growths.length;
  assert.equal(link.sendUseItem!({ requestId: "f-1", stackId: mpStack }), true);
  await until(() => seen.uses.length === 1 && seen.growths.length === g + 1, "ผลใช้ยาและ growth");
  const r = seen.uses[0]!;
  assert.deepEqual([r.ok, r.restores, r.restored, r.mp, r.cooldownMs, r.repeated], [true, "mp", POTIONS[POTION.mpM]!.amount, mp0 + POTIONS[POTION.mpM]!.amount, POTIONS[POTION.mpM]!.cooldownMs, undefined]);
  assert.equal(qtyOf(r.inventory.stacks, POTION.mpM), 1);
  assert.equal(seen.growths.at(-1)!.mp, r.mp);

  link.sendUseItem!({ requestId: "f-1", stackId: mpStack });
  await until(() => seen.uses.length === 2, "ผลส่งซ้ำ");
  assert.deepEqual([seen.uses[1]!.ok, seen.uses[1]!.repeated, qtyOf(seen.uses[1]!.inventory.stacks, POTION.mpM)], [true, true, 1], "ไม่หักซ้ำ");

  link.sendUseItem!({ requestId: "f-2", stackId: mpStack });
  link.sendUseItem!({ requestId: "f-3", stackId: hpStack });
  link.sendUseItem!({ requestId: "f-4", stackId: "wallet" });
  link.sendUseItem!({ requestId: "f-5", stackId: "nope" });
  await until(() => seen.uses.length === 6, "ผลอีก 4 คำขอ");
  assert.deepEqual(seen.uses.slice(2).map((u) => [u.ok, u.reason]), [
    [false, "cooldown"],
    [false, "already-full"],
    [false, "not-usable"],
    [false, "stack-not-found"],
  ]);
  assert.equal(qtyOf(seen.uses.at(-1)!.inventory.stacks, POTION.hpM), 3, "ไม่สำเร็จไม่หัก");
});

test("โหมดจำลอง: เปิดร้านเห็นสินค้ายา · ซื้อหักเงินได้ของ · ส่งซ้ำผลเดิมไม่หักซ้ำ · เงินไม่พอ · ไม่มีสินค้า · ไม่ใช่ร้าน", async (t) => {
  const { link, seen } = boot(t);
  await until(() => seen.inventories.length >= 1, "กระเป๋าตอนเชื่อมต่อ");
  link.debugOpenShop!();
  await until(() => seen.shops.length === 1, "เปิดร้าน");
  assert.deepEqual(seen.shops[0]!.shop!.stock, shopStockOf(POTION_SHOP_NPC_ID));
  assert.equal(seen.shops[0]!.targetId, POTION_SHOP_NPC_ID);

  const inv = seen.inventories.length;
  const lines = [{ itemTypeId: POTION.hpL, qty: 2 }];
  link.sendBuy!({ requestId: "fb-1", npcId: POTION_SHOP_NPC_ID, lines });
  await until(() => seen.buys.length === 1 && seen.inventories.length === inv + 1, "ผลซื้อและกระเป๋าใหม่");
  const cost = 2 * POTIONS[POTION.hpL]!.buyPrice;
  const b = seen.buys[0]!;
  assert.deepEqual([b.ok, b.coinsSpent, b.bought], [true, cost, [{ itemTypeId: POTION.hpL, qty: 2, price: POTIONS[POTION.hpL]!.buyPrice }]]);
  assert.deepEqual([qtyOf(b.inventory.stacks, ITEM.coin), qtyOf(b.inventory.stacks, POTION.hpL)], [200 - cost, 2]);

  link.sendBuy!({ requestId: "fb-1", npcId: POTION_SHOP_NPC_ID, lines });
  link.sendBuy!({ requestId: "fb-2", npcId: POTION_SHOP_NPC_ID, lines: [{ itemTypeId: POTION.mpL, qty: 99 }] });
  link.sendBuy!({ requestId: "fb-3", npcId: POTION_SHOP_NPC_ID, lines: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  link.sendBuy!({ requestId: "fb-4", npcId: "guild-clerk", lines });
  await until(() => seen.buys.length === 5, "ผลอีก 4 คำขอ");
  assert.deepEqual([seen.buys[1]!.ok, seen.buys[1]!.coinsSpent, qtyOf(seen.buys[1]!.inventory.stacks, ITEM.coin)], [true, cost, 200 - cost], "ส่งซ้ำไม่หักซ้ำ");
  assert.deepEqual(seen.buys.slice(2).map((x) => [x.ok, x.reason, x.failedItemTypeId]), [
    [false, "not-enough-coins", undefined],
    [false, "not-in-stock", ITEM.slimeJelly],
    [false, "not-shop", undefined],
  ]);
  assert.equal(seen.inventories.length, inv + 1, "ส่งซ้ำและไม่สำเร็จไม่ส่งกระเป๋าแยก");
});
