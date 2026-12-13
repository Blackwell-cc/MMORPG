// ฐานข้อมูลรุ่น 6: ซื้อจากร้าน และใช้ของ (ยา) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 ขั้น 3)
// ซื้อ: ทั้งตะกร้าหรือไม่ซื้อเลย หักเงินครั้งเดียว ส่งซ้ำ/ปิดเปิดได้ผลเดิม · ใช้ของ: หัก 1 ชิ้นครั้งเดียว ส่งซ้ำ/ปิดเปิด = repeated
// อัปเดตไฟล์รุ่น 5 ไม่เสียข้อมูล · ตัวในหน่วยความจำ (createMemoryServices) ใช้กติกาเดียวกัน
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ItemStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { POTION, POTIONS } from "@upclass/shared/data/potions.ts";
import { BUY_CART_MAX_LINES } from "@upclass/shared/data/shop.ts";
import { SCHEMA_VERSION } from "../../src/persistence/index.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { WALLET_STACK_ID } from "../../src/persistence/sqlite-backend.ts";
import type { BagRules, ItemLedger, SaveBackend } from "../../src/persistence/types.ts";
import { createShopService } from "../../src/shop/shop-service.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { memorySaves, tempSaves } from "./temp-save.ts";

const HP_M = POTION.hpM;
const HP_L = POTION.hpL;
const MP_M = POTION.mpM;
const JELLY = ITEM.slimeJelly;
const SHOP = "town-buyer";
const RULES: BagRules = { maxBagStacks: 200, maxStackQty: 99, stackable: true };
const bagRules = () => RULES;
const line = (itemTypeId: string, qty: number) => ({ itemTypeId, qty, price: POTIONS[itemTypeId]!.buyPrice });

let seq = 0;
async function give(save: SaveBackend, playerId: string, itemTypeId: string, qty: number, rules: BagRules = RULES): Promise<string> {
  const r = await save.commitPickup({ requestId: `give-${++seq}`, playerId, dropId: `drop-${seq}`, itemTypeId, qty }, rules);
  assert.equal(r.ok, true);
  return r.stack!.stackId;
}
const coinsOf = (bag: ItemStack[]) => bag.find((s) => s.stackId === WALLET_STACK_ID)?.qty ?? 0;
const stacksOf = (bag: ItemStack[], type: string) => bag.filter((s) => s.itemTypeId === type).map((s) => s.qty);

test("รุ่น 6: ตาราง use_requests และ buy_requests · อัปเดตไฟล์รุ่น 5 ข้อมูลเดิมครบ", async (t) => {
  assert.equal(SCHEMA_VERSION, 6);
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v5 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v5, 5);
  v5.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, job_level, str_added) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run("vet", "vet-key", "Vet", 7, 33, 1, 1, 55, 3, 4);
  v5.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run("j1", "vet", JELLY, 12, 1);
  v5.close();

  const s = saves.open();
  const raw = new DatabaseSync(saves.file);
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 6);
    for (const table of ["use_requests", "buy_requests"]) {
      assert.equal((raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n, 0, table);
    }
  } finally {
    raw.close();
  }
  const bag = await s.save.getInventory("vet");
  assert.deepEqual(bag, [{ stackId: WALLET_STACK_ID, itemTypeId: ITEM.coin, qty: 55 }, { stackId: "j1", itemTypeId: JELLY, qty: 12 }]);
  const growth = await s.growth.loadGrowth("vet");
  assert.deepEqual([growth.jobLevel, growth.record.statsAdded.str], [3, 4]);
  const player = await s.save.loadOrCreatePlayer("vet-key", "Vet");
  assert.deepEqual([player.level, player.exp], [7, 33]);
});

test("ซื้อ: หักเงินครั้งเดียว ของเข้ากองตามกติกาเก็บของ (รวมได้ = รวม · ไม่พอ = กองใหม่ · เกิน 99 แยกกอง) · ส่งซ้ำได้ผลเดิม · ปิดเปิดแล้วยังได้ผลเดิม", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("buyer", "B");
  await give(s.save, playerId, ITEM.coin, 3000);
  await give(s.save, playerId, HP_M, 90);
  const lines = [line(HP_M, 20), line(MP_M, 2)];
  const cost = 20 * POTIONS[HP_M]!.buyPrice + 2 * POTIONS[MP_M]!.buyPrice;
  const r = await s.save.commitBuy({ requestId: "b-1", playerId, npcId: SHOP, lines, bagRules });
  assert.deepEqual(r, { requestId: "b-1", npcId: SHOP, bought: lines, coinsSpent: cost });
  let bag = await s.save.getInventory(playerId);
  assert.equal(coinsOf(bag), 3000 - cost);
  assert.deepEqual(stacksOf(bag, HP_M), [90, 20], "20 ขวดรวมกับกอง 90 ไม่ได้ (เกิน 99) จึงเปิดกองใหม่ ตามกติกาเก็บของและซื้อคืน");
  assert.deepEqual(stacksOf(bag, MP_M), [2]);
  const more = await s.save.commitBuy({ requestId: "b-2", playerId, npcId: SHOP, lines: [line(HP_M, 79), line(MP_M, 150)], bagRules });
  assert.ok("bought" in more);
  const cost2 = 79 * POTIONS[HP_M]!.buyPrice + 150 * POTIONS[MP_M]!.buyPrice;
  bag = await s.save.getInventory(playerId);
  assert.deepEqual(stacksOf(bag, HP_M), [90, 99], "79 รวมเข้ากองล่าสุดที่รับได้");
  assert.deepEqual(stacksOf(bag, MP_M), [53, 99], "150 ขวด = ก้อน 99 (กองเดิม 2 รับไม่ได้ เปิดกองใหม่) + ก้อน 51 (รวมเข้ากองเดิม 2 ได้)");
  assert.equal(coinsOf(bag), 3000 - cost - cost2);

  // ส่งซ้ำ (แม้เนื้อหาต่าง) ได้ผลเดิม ไม่หักเงิน ไม่ได้ของ
  assert.deepEqual(await s.save.commitBuy({ requestId: "b-1", playerId, npcId: SHOP, lines: [line(HP_L, 1)], bagRules }), r);
  assert.deepEqual(await s.save.getInventory(playerId), bag);
  assert.deepEqual(await s.save.findBuy(playerId, "b-1"), r);
  assert.equal(await s.save.findBuy(playerId, "nope"), undefined);
  assert.equal(await s.save.findBuy("other", "b-1"), undefined, "คำขอเป็นของผู้เล่นคนนั้น");

  await s.save.close();
  s = saves.open();
  assert.deepEqual(await s.save.findBuy(playerId, "b-1"), r, "ปิดเปิดแล้วยังจำ");
  assert.deepEqual(await s.save.commitBuy({ requestId: "b-1", playerId, npcId: SHOP, lines, bagRules }), r);
  bag = await s.save.getInventory(playerId);
  assert.equal(coinsOf(bag), 3000 - cost - cost2, "ไม่หักซ้ำหลังปิดเปิด");
  assert.deepEqual(stacksOf(bag, HP_M), [90, 99]);
});

test("ซื้อไม่สำเร็จไม่เปลี่ยนอะไรและไม่จด: เงินไม่พอ · กระเป๋าเต็มกลางตะกร้าย้อนกลับทั้งหมด · ส่ง requestId เดิมหลังแก้เหตุแล้วซื้อได้", async (t) => {
  const s = memorySaves(t);
  const { playerId } = await s.save.loadOrCreatePlayer("poor", "P");
  await give(s.save, playerId, ITEM.coin, 30);
  const before = await s.save.getInventory(playerId);
  assert.deepEqual(await s.save.commitBuy({ requestId: "p-1", playerId, npcId: SHOP, lines: [line(HP_M, 4)], bagRules }), { reason: "not-enough-coins" });
  assert.deepEqual(await s.save.getInventory(playerId), before);
  assert.equal(await s.save.findBuy(playerId, "p-1"), undefined);

  // กระเป๋า 2 ช่อง มีเยลลี่ 1 ช่อง: HP 1 ขวดลงได้ แต่ MP ไม่มีที่ → ย้อนกลับทั้งตะกร้า (HP ก็ไม่ได้ เงินไม่หัก)
  await give(s.save, playerId, JELLY, 1);
  const tight = () => ({ maxBagStacks: 2, maxStackQty: 99, stackable: true });
  const full = await s.save.getInventory(playerId);
  assert.deepEqual(
    await s.save.commitBuy({ requestId: "p-2", playerId, npcId: SHOP, lines: [line(HP_M, 1), line(MP_M, 1)], bagRules: tight }),
    { reason: "bag-full", itemTypeId: MP_M },
  );
  assert.deepEqual(await s.save.getInventory(playerId), full);
  assert.equal(await s.save.findBuy(playerId, "p-2"), undefined);

  // แก้เหตุแล้ว (ตะกร้าเล็กลง) ส่ง requestId เดิม: ซื้อได้
  const ok = await s.save.commitBuy({ requestId: "p-1", playerId, npcId: SHOP, lines: [line(HP_M, 3)], bagRules });
  assert.ok("bought" in ok);
  assert.equal(coinsOf(await s.save.getInventory(playerId)), 0);
  await assert.rejects(s.save.commitBuy({ requestId: "p-3", playerId: "ghost", npcId: SHOP, lines: [line(HP_M, 1)], bagRules }), /ไม่พบผู้เล่น/);
  await assert.rejects(s.save.commitBuy({ requestId: "p-4", playerId, npcId: SHOP, lines: [], bagRules }), /อย่างน้อย 1/);
});

test("บริการร้าน: ตรวจรูปตะกร้าซื้อ สินค้าของร้าน ราคาของเซิร์ฟเวอร์ · คำขอเดิมพร้อมกันเป็นงานเดียว", async (t) => {
  const s = memorySaves(t);
  const shop = createShopService(s.save);
  const { playerId } = await s.save.loadOrCreatePlayer("cart", "C");
  await give(s.save, playerId, ITEM.coin, 500);
  const buy = (requestId: string, lines: unknown, npcId = SHOP) => shop.buy({ requestId, playerId, npcId, lines });
  assert.deepEqual(await buy("v-1", "nope"), { reason: "bad-cart" });
  assert.deepEqual(await buy("v-2", []), { reason: "empty-cart" });
  const many = Array.from({ length: BUY_CART_MAX_LINES + 1 }, (_, i) => ({ itemTypeId: `x-${i}`, qty: 1 }));
  assert.deepEqual(await buy("v-3", many), { reason: "too-many-lines" });
  assert.deepEqual(await buy("v-4", [{ itemTypeId: HP_M, qty: 0 }]), { reason: "bad-qty", itemTypeId: HP_M });
  assert.deepEqual(await buy("v-5", [{ itemTypeId: HP_M, qty: 1.5 }]), { reason: "bad-qty", itemTypeId: HP_M });
  assert.deepEqual(await buy("v-6", [{ itemTypeId: HP_M, qty: 1 }, { itemTypeId: HP_M, qty: 2 }]), { reason: "duplicate-item", itemTypeId: HP_M });
  assert.deepEqual(await buy("v-7", [{ itemTypeId: JELLY, qty: 1 }]), { reason: "not-in-stock", itemTypeId: JELLY });
  assert.deepEqual(await buy("v-8", [{ itemTypeId: HP_M, qty: 1 }], "guild-clerk"), { reason: "not-in-stock", itemTypeId: HP_M });
  assert.deepEqual(await buy("v-9", [{ itemTypeId: "", qty: 1 }]), { reason: "bad-cart" });
  assert.equal(coinsOf(await s.save.getInventory(playerId)), 500, "ไม่ผ่านไม่หักเงิน");

  // ราคาเครื่องผู้เล่นส่งมาถูกทิ้ง ใช้ราคาในตาราง
  const jobs = Array.from({ length: 4 }, () => buy("same", [{ itemTypeId: HP_L, qty: 2, price: 0 }]));
  const results = await Promise.all(jobs);
  for (const r of results) assert.deepEqual(r, results[0]);
  assert.deepEqual(results[0], { requestId: "same", npcId: SHOP, bought: [line(HP_L, 2)], coinsSpent: 2 * POTIONS[HP_L]!.buyPrice });
  assert.equal(coinsOf(await s.save.getInventory(playerId)), 500 - 2 * POTIONS[HP_L]!.buyPrice, "หักครั้งเดียว");
  assert.deepEqual(await shop.findBuy(playerId, "same"), results[0]);
  await assert.rejects(buy("", [{ itemTypeId: HP_M, qty: 1 }]), /requestId/);
});

/** SQLite และตัวในหน่วยความจำต้องใช้ของด้วยกติกาเดียวกัน */
const USERS: Array<[string, (t: import("node:test").TestContext) => Promise<{ items: ItemLedger; playerId: string; give: (type: string, qty: number) => Promise<string>; bag: () => Promise<ItemStack[]> }>]> = [
  [
    "SQLite",
    async (t) => {
      const s = memorySaves(t);
      const { playerId } = await s.save.loadOrCreatePlayer("user", "U");
      return { items: s.items, playerId, give: (type, qty) => give(s.save, playerId, type, qty), bag: () => s.save.getInventory(playerId) };
    },
  ],
  [
    "หน่วยความจำ",
    async () => {
      const s = createMemoryServices();
      const { playerId } = await s.save.loadOrCreatePlayer("user", "U");
      const gift = async (itemTypeId: string, qty: number) => {
        const [drop] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty }] });
        const r = await s.loot.pickup({ requestId: `mem-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
        return r.stack!.stackId;
      };
      return { items: s.items!, playerId, give: gift, bag: () => s.save.getInventory(playerId) };
    },
  ],
];

for (const [kind, make] of USERS) {
  test(`${kind}: ใช้ของหัก 1 ชิ้นครั้งเดียว · ชิ้นสุดท้ายกองหาย · ส่งซ้ำ repeated ไม่หักซ้ำ · กองผิด/ชนิดผิด/ของคนอื่น = stack-not-found`, async (t) => {
    const { items, playerId, give: gift, bag } = await make(t);
    const hp = await gift(HP_M, 2);
    const jelly = await gift(JELLY, 5);
    const first = await items.commitUse({ requestId: "u-1", playerId, stackId: hp, itemTypeId: HP_M });
    assert.deepEqual(first, { record: { requestId: "u-1", stackId: hp, itemTypeId: HP_M, qtyLeft: 1 }, repeated: false });
    assert.deepEqual(await items.commitUse({ requestId: "u-1", playerId, stackId: hp, itemTypeId: HP_M }), { record: first.record, repeated: true });
    assert.deepEqual(stacksOf(await bag(), HP_M), [1], "หักครั้งเดียว");
    assert.deepEqual(await items.findUse(playerId, "u-1"), first.record);
    assert.equal(await items.findUse(playerId, "u-x"), undefined);
    assert.equal(await items.findUse("other", "u-1"), undefined);

    assert.deepEqual(await items.commitUse({ requestId: "u-2", playerId, stackId: jelly, itemTypeId: HP_M }), { reason: "stack-not-found" }, "ชนิดไม่ตรง");
    assert.deepEqual(await items.commitUse({ requestId: "u-3", playerId, stackId: "nope", itemTypeId: HP_M }), { reason: "stack-not-found" });
    const last = await items.commitUse({ requestId: "u-4", playerId, stackId: hp, itemTypeId: HP_M });
    assert.ok(!("reason" in last));
    assert.equal(last.record.qtyLeft, 0);
    assert.deepEqual(stacksOf(await bag(), HP_M), [], "ชิ้นสุดท้าย กองหาย");
    assert.deepEqual(await items.commitUse({ requestId: "u-5", playerId, stackId: hp, itemTypeId: HP_M }), { reason: "stack-not-found" });
    assert.equal(await items.findUse(playerId, "u-3"), undefined, "ไม่สำเร็จไม่จด");
    assert.deepEqual(stacksOf(await bag(), JELLY), [5], "ของอื่นไม่เปลี่ยน");
    await assert.rejects(items.commitUse({ requestId: "u-6", playerId: "ghost", stackId: hp, itemTypeId: HP_M }), /ไม่พบผู้เล่น/);
  });
}

test("ใช้ของ: ของผู้เล่นอื่นใช้ไม่ได้ · ปิดเปิดเซิร์ฟเวอร์แล้ว requestId เดิม = repeated ไม่หักซ้ำ", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const a = await s.save.loadOrCreatePlayer("user-a", "A");
  const b = await s.save.loadOrCreatePlayer("user-b", "B");
  const hp = await give(s.save, a.playerId, HP_M, 3);
  assert.deepEqual(await s.items.commitUse({ requestId: "x", playerId: b.playerId, stackId: hp, itemTypeId: HP_M }), { reason: "stack-not-found" });
  const used = await s.items.commitUse({ requestId: "r-1", playerId: a.playerId, stackId: hp, itemTypeId: HP_M });
  assert.ok(!("reason" in used) && !used.repeated);
  await s.save.close();
  s = saves.open();
  assert.deepEqual(await s.items.findUse(a.playerId, "r-1"), used.record);
  assert.deepEqual(await s.items.commitUse({ requestId: "r-1", playerId: a.playerId, stackId: hp, itemTypeId: HP_M }), { record: used.record, repeated: true });
  assert.deepEqual(stacksOf(await s.save.getInventory(a.playerId), HP_M), [2]);
});
