// สิทธิ์เก็บของตามกติกาปาร์ตี้ (G11.3) บน LootService จริง · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DROP_LIFETIME_MS, LOOT_PRIORITY_MS, type DropSpec } from "@upclass/shared";
import { memorySaves } from "../persistence/temp-save.ts";

async function setup(t: TestContext) {
  const s = memorySaves(t);
  const a = (await s.save.loadOrCreatePlayer("party-a", "A")).playerId;
  const b = (await s.save.loadOrCreatePlayer("party-b", "B")).playerId;
  const z = (await s.save.loadOrCreatePlayer("party-z", "Z")).playerId;
  const drop = (spec: Partial<DropSpec>, top: string | null = a) =>
    s.loot.spawnDrops({ monsterId: "m1", x: 0, y: 0, topDamagePlayerId: top, drops: [{ itemTypeId: "slime.gel", qty: 1, ...spec }], now: 0 })[0]!;
  const pick = (playerId: string, dropId: string, now: number, requestId = `${playerId}-${dropId}-${now}`) =>
    s.loot.pickup({ requestId, playerId, playerX: 0, playerY: 0, dropId, now });
  return { s, a, b, z, drop, pick };
}

test("ใครเก็บก่อนได้ก่อน: สมาชิกใน sharedWith เก็บได้ทันที คนนอกต้องรอพ้นช่วงเก็บก่อน", async (t) => {
  const { a, b, z, drop, pick } = await setup(t);
  const d = drop({ ownerId: a, sharedWith: [a, b], partyId: "p1" });
  assert.equal(d.priorityOwnerId, a);
  assert.equal(d.priorityUntil, LOOT_PRIORITY_MS);
  assert.equal(d.priorityParty, "p1");
  assert.equal((await pick(z, d.dropId, 1)).reason, "not-yet-yours");
  assert.equal((await pick(b, d.dropId, 1)).ok, true);
});

test("ของใครของมัน / สุ่มผู้รับ / แบ่งเท่ากัน: เป็นของเจ้าของจนของหาย คนอื่นในปาร์ตี้ก็เก็บไม่ได้", async (t) => {
  const { a, b, drop, pick } = await setup(t);
  const d = drop({ ownerId: b, ownerForLife: true, personal: true, partyId: "p1" });
  assert.equal(d.priorityOwnerId, b);
  assert.equal(d.priorityUntil, d.expiresAt);
  assert.equal(d.expiresAt, DROP_LIFETIME_MS);
  assert.equal(d.personal, true);
  assert.equal((await pick(a, d.dropId, LOOT_PRIORITY_MS + 1)).reason, "not-yet-yours");
  assert.equal((await pick(a, d.dropId, DROP_LIFETIME_MS - 1)).reason, "not-yet-yours");
  assert.equal((await pick(b, d.dropId, DROP_LIFETIME_MS - 1)).ok, true);
});

test("ไม่ใส่สิทธิ์ปาร์ตี้: แบบเดิมทุกประการ (คนทำดาเมจมากสุด 10 วินาที)", async (t) => {
  const { a, z, drop, pick } = await setup(t);
  const d = drop({});
  assert.equal(d.priorityOwnerId, a);
  assert.equal(d.priorityUntil, LOOT_PRIORITY_MS);
  assert.equal(d.priorityParty, undefined);
  assert.equal(d.sharedWith, undefined);
  assert.equal(d.personal, undefined);
  assert.equal((await pick(z, d.dropId, LOOT_PRIORITY_MS)).ok, true);
  // ownerId: null = ใครก็เก็บได้ทันที แม้มีคนทำดาเมจ
  const free = drop({ ownerId: null });
  assert.equal(free.priorityOwnerId, null);
  assert.equal((await pick(z, free.dropId, 0)).ok, true);
});
