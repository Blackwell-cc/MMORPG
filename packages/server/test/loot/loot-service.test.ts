// ของบนพื้นและการเก็บของ (LootService บนระบบบันทึกจริง) เจ้าของไฟล์: ลูกทีม ข
// เกณฑ์ข้อ 4 (เก็บได้ชิ้นเดียวพอดี ส่งซ้ำไม่ได้ซ้ำ สิทธิ์ก่อน 10 วินาที) และข้อ 8 ฝั่งข้อมูล (สองคนแย่งชิ้นเดียว)
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { DROP_LIFETIME_MS, LOOT_PRIORITY_MS, PICKUP_RANGE, type DropSpec, type PickupResult } from "@upclass/shared";
import type { DurableOptions, DurableServices, PickupLedger } from "../../src/persistence/index.ts";
import { DROP_SPACING, MAX_REQUEST_ID_LENGTH, createLootService } from "../../src/loot/index.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const GEL: DropSpec = { itemTypeId: "slime.gel", qty: 1 };

async function setup(t: TestContext, options?: DurableOptions) {
  const services = memorySaves(t, options);
  const owner = (await services.save.loadOrCreatePlayer("owner-key", "Owner")).playerId;
  const other = (await services.save.loadOrCreatePlayer("other-key", "Other")).playerId;
  return { ...services, owner, other };
}

function dropOne(services: DurableServices, topDamagePlayerId: string | null, spec: DropSpec = GEL, now = 0) {
  const [drop] = services.loot.spawnDrops({ monsterId: "m1", x: 0, y: 0, topDamagePlayerId, drops: [spec], now });
  return drop!;
}

test("สิทธิ์เก็บก่อน 10 วินาที ส่งซ้ำได้ของชิ้นเดียว (สถานการณ์เดียวกับตัวจำลอง)", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, s.owner);
  const early = await s.loot.pickup({ requestId: "r1", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: 1000 });
  assert.equal(early.reason, "not-yet-yours");
  const late = await s.loot.pickup({ requestId: "r2", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: LOOT_PRIORITY_MS + 1 });
  assert.equal(late.ok, true);
  const resend = await s.loot.pickup({ requestId: "r2", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: LOOT_PRIORITY_MS + 2 });
  assert.deepEqual(resend, late);
  assert.equal((await s.save.getInventory(s.other)).length, 1);
});

test("สิทธิ์ก่อนหมดตรงเวลา priorityUntil พอดี และเจ้าของสิทธิ์เก็บได้ทันที", async (t) => {
  const s = await setup(t);
  const a = dropOne(s, s.owner, GEL, 500);
  assert.equal(a.priorityUntil, 500 + LOOT_PRIORITY_MS);
  const justBefore = await s.loot.pickup({ requestId: "r1", playerId: s.other, playerX: 0, playerY: 0, dropId: a.dropId, now: a.priorityUntil - 1 });
  assert.equal(justBefore.reason, "not-yet-yours");
  const onTime = await s.loot.pickup({ requestId: "r2", playerId: s.other, playerX: 0, playerY: 0, dropId: a.dropId, now: a.priorityUntil });
  assert.equal(onTime.ok, true);

  const b = dropOne(s, s.owner, GEL, 1000);
  const ownerNow = await s.loot.pickup({ requestId: "r3", playerId: s.owner, playerX: 0, playerY: 0, dropId: b.dropId, now: 1000 });
  assert.equal(ownerNow.ok, true);
});

test("ไม่มีคนทำดาเมจ: ใครก็เก็บได้ทันที", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, null, GEL, 700);
  assert.equal(drop.priorityOwnerId, null);
  assert.equal(drop.priorityUntil, 700);
  const got = await s.loot.pickup({ requestId: "r1", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: 700 });
  assert.equal(got.ok, true);
});

test("ระยะเก็บ: ห่างเท่า PICKUP_RANGE พอดีเก็บได้ เกินไปหนึ่งพิกเซลเก็บไม่ได้", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, null);
  const far = await s.loot.pickup({ requestId: "r1", playerId: s.owner, playerX: PICKUP_RANGE + 1, playerY: 0, dropId: drop.dropId, now: 1 });
  assert.equal(far.reason, "too-far");
  const broken = await s.loot.pickup({ requestId: "r2", playerId: s.owner, playerX: Number.NaN, playerY: 0, dropId: drop.dropId, now: 1 });
  assert.equal(broken.reason, "too-far");
  const edge = await s.loot.pickup({ requestId: "r3", playerId: s.owner, playerX: 0, playerY: PICKUP_RANGE, dropId: drop.dropId, now: 1 });
  assert.equal(edge.ok, true);
});

test("สองคนขอของชิ้นเดียวพร้อมกัน: สำเร็จคนเดียว ของเข้ากระเป๋าชิ้นเดียว (เกณฑ์ข้อ 4 และ 8)", async (t) => {
  const s = await setup(t);
  for (let round = 0; round < 20; round++) {
    const drop = dropOne(s, null, GEL, round);
    const results = await Promise.all([
      s.loot.pickup({ requestId: `a${round}`, playerId: s.owner, playerX: 0, playerY: 0, dropId: drop.dropId, now: round }),
      s.loot.pickup({ requestId: `b${round}`, playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: round }),
    ]);
    assert.equal(results.filter((r) => r.ok).length, 1, `รอบ ${round}`);
    assert.equal(results.find((r) => !r.ok)?.reason, "not-found");
  }
  const total = [...(await s.save.getInventory(s.owner)), ...(await s.save.getInventory(s.other))]
    .reduce((sum, stack) => sum + stack.qty, 0);
  assert.equal(total, 20);
  assert.deepEqual(s.loot.listDrops(), []);
});

test("ส่งคำขอเดิมรัว ๆ พร้อมกัน: ได้ผลเดียวกันทุกครั้ง ของชิ้นเดียว", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, s.owner);
  const input = { requestId: "spam", playerId: s.owner, playerX: 0, playerY: 0, dropId: drop.dropId, now: 1 };
  const results = await Promise.all(Array.from({ length: 5 }, () => s.loot.pickup(input)));
  for (const r of results) assert.deepEqual(r, results[0]);
  assert.equal(results[0]!.ok, true);
  assert.deepEqual(await s.save.getInventory(s.owner), [results[0]!.stack]);
});

test("ส่งคำขอที่เคยไม่สำเร็จซ้ำ: ได้ผลเดิมแม้ตอนนี้จะเก็บได้แล้ว คำขอใหม่จึงเก็บได้", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, s.owner);
  const first = await s.loot.pickup({ requestId: "r1", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: 1000 });
  assert.equal(first.reason, "not-yet-yours");
  const resend = await s.loot.pickup({ requestId: "r1", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: 20_000 });
  assert.deepEqual(resend, first);
  assert.equal(s.loot.listDrops().length, 1);
  const fresh = await s.loot.pickup({ requestId: "r2", playerId: s.other, playerX: 0, playerY: 0, dropId: drop.dropId, now: 20_000 });
  assert.equal(fresh.ok, true);
});

test("รหัสคำขอนับแยกต่อผู้เล่น: ใช้รหัสซ้ำกับคนอื่นไม่ได้ผลหรือของของคนอื่น", async (t) => {
  const s = await setup(t);
  const a = dropOne(s, null);
  const b = dropOne(s, null);
  const mine = await s.loot.pickup({ requestId: "same", playerId: s.owner, playerX: 0, playerY: 0, dropId: a.dropId, now: 1 });
  const theirs = await s.loot.pickup({ requestId: "same", playerId: s.other, playerX: 0, playerY: 0, dropId: b.dropId, now: 1 });
  assert.equal(mine.ok, true);
  assert.equal(theirs.ok, true);
  assert.notEqual(theirs.stack!.stackId, mine.stack!.stackId);
  assert.equal(theirs.dropId, b.dropId);
});

test("ของหายเมื่อหมดเวลา และของที่หมดเวลาแต่ยังไม่ถูกกวาดก็เก็บไม่ได้", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, null, GEL, 0);
  assert.equal(drop.expiresAt, DROP_LIFETIME_MS);
  assert.deepEqual(s.loot.expire(DROP_LIFETIME_MS - 1), []);
  const late = await s.loot.pickup({ requestId: "r1", playerId: s.owner, playerX: 0, playerY: 0, dropId: drop.dropId, now: DROP_LIFETIME_MS });
  assert.equal(late.reason, "not-found");
  // ยังต้องคืนรหัสจาก expire() ให้ห้องเอาของออกจากจอ
  assert.deepEqual(s.loot.expire(DROP_LIFETIME_MS), [drop.dropId]);
  assert.deepEqual(s.loot.listDrops(), []);
  const gone = await s.loot.pickup({ requestId: "r2", playerId: s.owner, playerX: 0, playerY: 0, dropId: drop.dropId, now: 1 });
  assert.equal(gone.reason, "not-found");
});

test("ของชนิดเดียวกันรวมเข้ากองเดิม ชนิดต่างกันแยกกอง", async (t) => {
  const s = await setup(t);
  const drops = s.loot.spawnDrops({
    monsterId: "m1", x: 0, y: 0, topDamagePlayerId: s.owner, now: 0,
    drops: [{ itemTypeId: "slime.gel", qty: 2 }, { itemTypeId: "slime.core", qty: 1 }, { itemTypeId: "slime.gel", qty: 3 }],
  });
  assert.deepEqual(drops.map((d) => d.x), [0, DROP_SPACING, DROP_SPACING * 2]);
  const results = [];
  for (const [i, d] of drops.entries()) {
    results.push(await s.loot.pickup({ requestId: `r${i}`, playerId: s.owner, playerX: d.x, playerY: 0, dropId: d.dropId, now: 1 }));
  }
  assert.equal(results[2]!.stack!.stackId, results[0]!.stack!.stackId);
  assert.equal(results[2]!.stack!.qty, 5);
  assert.deepEqual(await s.save.getInventory(s.owner), [
    { stackId: results[0]!.stack!.stackId, itemTypeId: "slime.gel", qty: 5 },
    results[1]!.stack,
  ]);
});

test("กองเต็มเพดานแล้วเปิดกองใหม่ และตั้งให้ไม่รวมกองได้แบบตัวจำลอง", async (t) => {
  const capped = await setup(t, { loot: { maxStackQty: 3 } });
  for (const [i, qty] of [2, 1, 2].entries()) {
    const d = dropOne(capped, null, { itemTypeId: "slime.gel", qty });
    await capped.loot.pickup({ requestId: `r${i}`, playerId: capped.owner, playerX: 0, playerY: 0, dropId: d.dropId, now: 1 });
  }
  assert.deepEqual((await capped.save.getInventory(capped.owner)).map((st) => st.qty), [3, 2]);

  const separate = await setup(t, { loot: { isStackable: () => false } });
  for (const i of [0, 1]) {
    const d = dropOne(separate, null);
    await separate.loot.pickup({ requestId: `r${i}`, playerId: separate.owner, playerX: 0, playerY: 0, dropId: d.dropId, now: 1 });
  }
  assert.equal((await separate.save.getInventory(separate.owner)).length, 2);
});

test("กระเป๋าเต็ม: ตอบ bag-full ของยังอยู่บนพื้น ส่งซ้ำได้ผลเดิม", async (t) => {
  const s = await setup(t, { loot: { maxBagStacks: 1, isStackable: () => false } });
  const first = dropOne(s, null);
  assert.equal((await s.loot.pickup({ requestId: "r1", playerId: s.owner, playerX: 0, playerY: 0, dropId: first.dropId, now: 1 })).ok, true);
  const second = dropOne(s, null);
  const full = await s.loot.pickup({ requestId: "r2", playerId: s.owner, playerX: 0, playerY: 0, dropId: second.dropId, now: 1 });
  assert.equal(full.reason, "bag-full");
  assert.deepEqual(s.loot.listDrops().map((d) => d.dropId), [second.dropId]);
  assert.deepEqual(await s.loot.pickup({ requestId: "r2", playerId: s.owner, playerX: 0, playerY: 0, dropId: second.dropId, now: 2 }), full);
  // คนอื่นที่กระเป๋าว่างเก็บชิ้นนั้นต่อได้
  const otherGets = await s.loot.pickup({ requestId: "r3", playerId: s.other, playerX: 0, playerY: 0, dropId: second.dropId, now: 2 });
  assert.equal(otherGets.ok, true);
  assert.equal((await s.save.getInventory(s.owner)).length, 1);
});

test("ผู้เล่นที่ไม่มีในฐานข้อมูลเก็บของไม่ได้ ของต้องกลับไปอยู่บนพื้น ไม่หาย", async (t) => {
  const s = await setup(t);
  const drop = dropOne(s, null);
  await assert.rejects(
    s.loot.pickup({ requestId: "r1", playerId: "session-id-not-player-id", playerX: 0, playerY: 0, dropId: drop.dropId, now: 1 }),
    /ไม่พบผู้เล่น/,
  );
  assert.deepEqual(s.loot.listDrops().map((d) => d.dropId), [drop.dropId]);
  const got = await s.loot.pickup({ requestId: "r1", playerId: s.owner, playerX: 0, playerY: 0, dropId: drop.dropId, now: 2 });
  assert.equal(got.ok, true);
});

test("เก็บของเป็นรายการเดียว: บันทึกคำขอพังกลางทาง ของไม่เข้ากระเป๋าและกลับไปอยู่บนพื้น", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const player = (await s.save.loadOrCreatePlayer("k", "A")).playerId;
  const raw = new DatabaseSync(saves.file);
  // ให้การจดคำขอพังหลังจากเพิ่มของเข้ากระเป๋าไปแล้วในรายการเดียวกัน
  raw.exec("CREATE TRIGGER fail_pickup BEFORE INSERT ON pickup_requests BEGIN SELECT RAISE(ABORT, 'disk hiccup'); END");
  const drop = dropOne(s, null);
  await assert.rejects(
    s.loot.pickup({ requestId: "r1", playerId: player, playerX: 0, playerY: 0, dropId: drop.dropId, now: 1 }),
    /disk hiccup/,
  );
  assert.deepEqual(await s.save.getInventory(player), []);
  assert.deepEqual(s.loot.listDrops().map((d) => d.dropId), [drop.dropId]);

  raw.exec("DROP TRIGGER fail_pickup");
  raw.close();
  const retry = await s.loot.pickup({ requestId: "r1", playerId: player, playerX: 0, playerY: 0, dropId: drop.dropId, now: 2 });
  assert.equal(retry.ok, true);
  assert.deepEqual(await s.save.getInventory(player), [retry.stack]);
});

test("ชั้นฐานข้อมูลกันเก็บซ้ำเอง: ของ 1 ชิ้นจดเข้ากระเป๋าได้ครั้งเดียวแม้ชั้นบนพลาด", async (t) => {
  const s = await setup(t);
  const rules = { maxBagStacks: 10, maxStackQty: 99, stackable: true };
  const commit = (requestId: string, playerId: string) =>
    s.save.commitPickup({ requestId, playerId, dropId: "drop-x", itemTypeId: "slime.gel", qty: 1 }, rules);
  assert.equal((await commit("r1", s.owner)).ok, true);
  assert.equal((await commit("r2", s.other)).reason, "not-found");
  assert.equal((await commit("r3", s.owner)).reason, "not-found");
  assert.deepEqual(await commit("r1", s.owner), await s.save.findPickupResult(s.owner, "r1"));
  assert.equal((await s.save.getInventory(s.owner))[0]!.qty, 1);
  assert.deepEqual(await s.save.getInventory(s.other), []);
});

/** ฐานข้อมูลปลอมที่ช้า (แบบ PostgreSQL ข้ามเครือข่าย) และไม่กันซ้ำเลย ใช้พิสูจน์ว่าชั้นจองของในระบบของกันได้เอง */
function slowNaiveLedger() {
  const results = new Map<string, PickupResult>();
  const commits: string[] = [];
  const tick = () => new Promise((done) => setTimeout(done, 5));
  const ledger: PickupLedger = {
    async findPickupResult(playerId, requestId) {
      await tick();
      return results.get(`${playerId}/${requestId}`);
    },
    async recordPickupResult(playerId, result) {
      await tick();
      results.set(`${playerId}/${result.requestId}`, result);
      return result;
    },
    async commitPickup({ requestId, playerId, dropId, itemTypeId, qty }) {
      await tick();
      commits.push(dropId);
      const result: PickupResult = { requestId, dropId, ok: true, stack: { stackId: `s${commits.length}`, itemTypeId, qty } };
      results.set(`${playerId}/${requestId}`, result);
      return result;
    },
  };
  return { ledger, commits };
}

test("ฐานข้อมูลช้าและไม่กันซ้ำ: ระบบของยังให้ชนะได้คนเดียว และคำขอเดิมพร้อมกันบันทึกครั้งเดียว", async () => {
  const { ledger, commits } = slowNaiveLedger();
  const loot = createLootService(ledger);
  const [drop] = loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: null, drops: [GEL], now: 0 });
  const tries = ["p1", "p2", "p3", "p4"].map((playerId) =>
    loot.pickup({ requestId: "r", playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 }),
  );
  const results = await Promise.all(tries);
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.deepEqual(commits, [drop!.dropId]);

  const [next] = loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: null, drops: [GEL], now: 0 });
  const same = { requestId: "again", playerId: "p1", playerX: 0, playerY: 0, dropId: next!.dropId, now: 1 };
  const repeated = await Promise.all([loot.pickup(same), loot.pickup(same), loot.pickup(same)]);
  for (const r of repeated) assert.deepEqual(r, repeated[0]);
  assert.equal(repeated[0]!.ok, true);
  assert.deepEqual(commits, [drop!.dropId, next!.dropId]);
});

test("ข้อมูลผิดรูปแบบถูกปฏิเสธ และของที่คืนออกไปแก้แล้วไม่กระทบของจริง", async (t) => {
  const s = await setup(t);
  const spawn = (drops: DropSpec[]) => s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: null, drops, now: 0 });
  assert.throws(() => spawn([{ itemTypeId: "slime.gel", qty: 0 }]), TypeError);
  assert.throws(() => spawn([{ itemTypeId: "", qty: 1 }]), TypeError);
  assert.throws(() => spawn([{ itemTypeId: "slime.gel", qty: 1.5 }]), TypeError);
  assert.deepEqual(s.loot.listDrops(), []);

  const [drop] = spawn([GEL]);
  drop!.x = 9999;
  s.loot.listDrops()[0]!.priorityOwnerId = "hacker";
  assert.deepEqual(s.loot.listDrops()[0], { ...drop!, x: 0 });

  const base = { playerId: s.owner, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 };
  await assert.rejects(s.loot.pickup({ ...base, requestId: "" }), TypeError);
  await assert.rejects(s.loot.pickup({ ...base, requestId: "x".repeat(MAX_REQUEST_ID_LENGTH + 1) }), TypeError);
  await assert.rejects(s.loot.pickup({ ...base, requestId: "ok", playerId: "" }), TypeError);
  assert.equal(s.loot.listDrops().length, 1);
});
