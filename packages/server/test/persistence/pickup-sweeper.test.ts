// (G18.76 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวกวาดผลเก็บของ: ลบผลล้มที่เก่ากว่า 10 นาที ทีละชุด ไม่รอดิสก์
// (G18.116 31 ธ.ค. 2026) และผลสำเร็จของรหัสสุ่มที่เก่ากว่า 1 ชั่วโมง · รหัสถาวรอยู่ตลอด · เล่นจริงผ่านห้อง: integration/pickup-prune.test.ts
// ต้องพิสูจน์: ผลสำเร็จที่ยังไม่ครบ 1 ชั่วโมงไม่ถูกแตะ · ผลล้มใหม่อยู่ต่อ · ตารางอื่นไม่เปลี่ยน · ของที่เก็บแล้วยังเก็บซ้ำไม่ได้
// · ผลล้มที่ถูกลบแล้วส่งซ้ำ = ตัดสินใหม่ · กวาดตอนเริ่มและตามรอบ · stop() แล้วไม่กวาดอีก ปิดเซฟได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
import { DROP_LIFETIME_MS, DROP_LIFETIME_RARE_MS } from "@upclass/shared/constants.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { dropLifetimeMs } from "@upclass/shared/rules/drop-lifetime.ts";
import { createLootService } from "../../src/loot/loot-service.ts";
import { isRandomDropId } from "../../src/loot/rules.ts";
import { CLAIMED_PICKUP_KEEP_MS, FAILED_PICKUP_KEEP_MS, PICKUP_SWEEP_BATCH, PICKUP_SWEEP_CLAIMED_BATCH, startPickupSweeper, type PickupPruner } from "../../src/persistence/pickup-sweeper.ts";
import type { PickupLedger } from "../../src/persistence/types.ts";
import { dropHomes } from "../../src/persistence/visited-maps-seed.ts";
import { tempSaves } from "./temp-save.ts";

const FAR = 5000;
const RULES = { maxBagStacks: 30, maxStackQty: 99, stackable: true };

function pickupRows(file: string): { request_id: string; ok: number }[] {
  const raw = new DatabaseSync(file, { readOnly: true });
  try {
    return raw.prepare("SELECT request_id, ok FROM pickup_requests ORDER BY request_id").all() as { request_id: string; ok: number }[];
  } finally {
    raw.close();
  }
}

/** ทุกแถวของทุกตารางยกเว้น pickup_requests: ตัวกวาดต้องไม่แตะ */
function otherTables(file: string): Record<string, string> {
  const raw = new DatabaseSync(file, { readOnly: true });
  try {
    const names = (raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'pickup_requests' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
    return Object.fromEntries(names.map((n) => [n, JSON.stringify(raw.prepare(`SELECT * FROM "${n}" ORDER BY rowid`).all())]));
  } finally {
    raw.close();
  }
}

/** ย้อนเวลาที่บันทึกของบางคำขอ (จำลองแถวจากเมื่อก่อน) */
function backdate(file: string, at: number, requestIds: readonly string[]): void {
  const raw = new DatabaseSync(file);
  try {
    const set = raw.prepare("UPDATE pickup_requests SET created_at = ? WHERE request_id = ?");
    for (const id of requestIds) assert.equal(Number(set.run(at, id).changes), 1, id);
  } finally {
    raw.close();
  }
}

async function waitFor(check: () => boolean, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return check();
}

test("G18.76 sweeps failed pickups older than 10 minutes, in batches, without waiting for the disk; successful rows younger than an hour stay", async (t) => {
  const flushes: string[] = [];
  const saves = tempSaves(t);
  const s = saves.open({ sqlite: { onDiskFlush: (op) => flushes.push(op) } });
  const owner = await s.save.loadOrCreatePlayer("sweep-owner", "O");
  const other = await s.save.loadOrCreatePlayer("sweep-other", "X");
  const spawn = () =>
    s.loot.spawnDrops({ monsterId: "m1", x: 10, y: 10, topDamagePlayerId: owner.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] })[0]!;
  const oldDrop = spawn();
  const newDrop = spawn();
  const target = spawn();
  const at = (requestId: string, playerId: string, dropId: string, x = 10) =>
    s.loot.pickup({ requestId, playerId, playerX: x, playerY: x, dropId, now: 1 });
  assert.equal((await at("ok-old", owner.playerId, oldDrop.dropId)).ok, true);
  assert.equal((await at("ok-new", owner.playerId, newDrop.dropId)).ok, true);
  const oldFails = ["fail-old-1", "fail-old-2", "fail-old-3", "fail-old-4", "fail-old-5"];
  for (const id of oldFails) assert.equal((await at(id, other.playerId, target.dropId)).ok, false); // ยังไม่ใช่ของเรา
  assert.equal((await at("fail-old-far", owner.playerId, target.dropId, FAR)).ok, false); // ไกลเกิน
  for (const id of ["fail-new-1", "fail-new-2", "fail-edge"]) assert.equal((await at(id, other.playerId, target.dropId)).ok, false);
  const now = Date.now();
  backdate(saves.file, now - FAILED_PICKUP_KEEP_MS - 60_000, ["ok-old", ...oldFails, "fail-old-far"]);
  backdate(saves.file, now - FAILED_PICKUP_KEEP_MS + 60_000, ["fail-edge"]); // อีก 1 นาทีจึงครบ 10 นาที = ยังเก็บ

  const before = otherTables(saves.file);
  const bagBefore = await s.save.getInventory(owner.playerId);
  flushes.length = 0;
  const limits: number[] = [];
  const counting: PickupPruner = {
    prunePickups(after, limit, cutoff, claimedBefore, claimedLimit) {
      limits.push(limit);
      return s.save.prunePickups(after, limit, cutoff, claimedBefore, claimedLimit);
    },
  };
  const logs: string[] = [];
  const sweeper = startPickupSweeper(counting, { batch: 3, pauseMs: 0, now: () => now, log: (m) => logs.push(m) });
  await sweeper.idle();
  sweeper.stop();

  assert.equal(sweeper.deleted, 6);
  assert.deepEqual(
    pickupRows(saves.file).map((r) => [r.request_id, r.ok]),
    [["fail-edge", 0], ["fail-new-1", 0], ["fail-new-2", 0], ["ok-new", 1], ["ok-old", 1]],
    "เหลือผลสำเร็จที่ยังไม่ครบ 1 ชั่วโมง และผลล้มที่ยังไม่ครบ 10 นาที",
  );
  assert.deepEqual(flushes, [], "กวาดไม่รอดิสก์");
  assert.ok(limits.length >= 4 && limits.every((n) => n === 3), `ชุดละ 3 แถว 11 แถว = อย่างน้อย 4 ชุด: ${limits.join(",")}`);
  assert.deepEqual(otherTables(saves.file), before, "ตารางอื่นไม่เปลี่ยน");
  assert.deepEqual(await s.save.getInventory(owner.playerId), bagBefore);
  assert.equal(logs.length, 1);
  assert.match(logs[0]!, /\[pickup-sweeper\].* 6 แถว/);

  // ของที่เก็บไปเมื่อ 11 นาทีก่อน (ok-old) ยังกันไม่ให้เข้ากระเป๋าซ้ำถึงระดับฐานข้อมูล
  const again = await s.save.commitPickup({ requestId: "x-again", playerId: other.playerId, dropId: oldDrop.dropId, itemTypeId: ITEM.slimeJelly, qty: 1 }, RULES);
  assert.equal(again.ok === false && again.reason, "not-found");
  // ผลล้มที่ถูกลบแล้วส่งซ้ำ = ตัดสินใหม่ (ยังไม่ใช่ของเรา) และจดใหม่
  const resent = await at("fail-old-1", other.playerId, target.dropId);
  assert.equal(resent.ok === false && resent.reason, "not-yet-yours");
  assert.ok(pickupRows(saves.file).some((r) => r.request_id === "fail-old-1"));
});

test("G18.76 sweeps at start and then every period; after stop() it sweeps no more and the save closes cleanly", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await s.save.loadOrCreatePlayer("sweep-timer", "T");
  const [drop] = s.loot.spawnDrops({ monsterId: "m1", x: 10, y: 10, topDamagePlayerId: me.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  const fail = async (requestId: string) =>
    assert.equal((await s.loot.pickup({ requestId, playerId: me.playerId, playerX: FAR, playerY: FAR, dropId: drop!.dropId, now: 1 })).ok, false);
  const has = (requestId: string) => pickupRows(saves.file).some((r) => r.request_id === requestId);

  await fail("before-start");
  const clock = Date.now() + 2 * FAILED_PICKUP_KEEP_MS; // ทุกแถวที่จดตอนนี้เก่ากว่า 10 นาทีเมื่อเทียบกับนาฬิกานี้
  const sweeper = startPickupSweeper(s.save, { pauseMs: 0, everyMs: 40, now: () => clock, log: () => {} });
  await sweeper.idle();
  assert.equal(has("before-start"), false, "กวาดตอนเริ่มโดยไม่ต้องสั่ง");

  await fail("between-rounds");
  assert.equal(await waitFor(() => !has("between-rounds"), 3_000), true, "รอบถัดไปกวาดเอง");

  sweeper.stop();
  await fail("after-stop");
  await new Promise((resolve) => setTimeout(resolve, 200)); // นานกว่า 4 รอบ
  assert.equal(has("after-stop"), true, "stop() แล้วไม่กวาดอีก");
  const deleted = sweeper.deleted;
  sweeper.request();
  await sweeper.idle();
  assert.equal(sweeper.deleted, deleted, "ขอกวาดหลัง stop() = ไม่ทำอะไร");

  await s.save.close();
  assert.deepEqual(s.save.prunePickups(0, 10, clock, clock), { next: null, scanned: 0, deleted: 0 }, "ปิดเซฟแล้ว = ไม่ทำอะไร");
});

/** ผลล้มเก่าจำนวนมากในรายการเดียว (เตรียมข้อมูลเร็ว ๆ ด้วยการเชื่อมต่ออีกตัว) */
function insertOldFailures(file: string, playerId: string, n: number, at: number): void {
  const raw = new DatabaseSync(file, { enableForeignKeyConstraints: true });
  try {
    raw.exec("BEGIN");
    const ins = raw.prepare("INSERT INTO pickup_requests (player_id, request_id, drop_id, claimed_drop_id, ok, result_json, created_at) VALUES (?, ?, 'gone', NULL, 0, ?, ?)");
    for (let i = 0; i < n; i++) ins.run(playerId, `bulk-${i}`, JSON.stringify({ requestId: `bulk-${i}`, dropId: "gone", ok: false, reason: "too-far" }), at);
    raw.exec("COMMIT");
  } finally {
    raw.close();
  }
}

/** จับ console.error ระหว่าง fn (ตัวกวาดเขียนที่นี่เมื่อชุดหนึ่งล้ม) */
async function errorsDuring(fn: () => Promise<void>): Promise<unknown[][]> {
  const seen: unknown[][] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => void seen.push(args);
  try {
    await fn();
  } finally {
    console.error = original;
  }
  return seen;
}

test("G18.76 closing the server in the middle of a sweep neither throws nor writes afterwards (stop then close, and close without stop)", async (t) => {
  for (const order of ["stop-then-close", "close-only"] as const) {
    const saves = tempSaves(t);
    const s = saves.open();
    const me = await s.save.loadOrCreatePlayer(`sweep-close-${order}`, "C");
    insertOldFailures(saves.file, me.playerId, 300, 1);
    let calls = 0;
    const counting: PickupPruner = {
      prunePickups(after, limit, cutoff, claimedBefore, claimedLimit) {
        calls++;
        return s.save.prunePickups(after, limit, cutoff, claimedBefore, claimedLimit);
      },
    };
    const errors = await errorsDuring(async () => {
      const sweeper = startPickupSweeper(counting, { batch: 50, pauseMs: 40, log: () => {} });
      assert.equal(await waitFor(() => calls >= 1, 3_000), true);
      // ปิดแบบเซิร์ฟเวอร์ (index.ts: stop ก่อน save.close) หรือปิดเซฟเฉย ๆ ลืม stop
      if (order === "stop-then-close") sweeper.stop();
      await s.save.close();
      const atClose = pickupRows(saves.file).length;
      const callsAtClose = calls;
      assert.ok(atClose > 0 && atClose < 300, `${order}: ปิดกลางรอบ (เหลือ ${atClose} แถว)`);
      await new Promise((resolve) => setTimeout(resolve, 250)); // นานกว่า 6 ช่วงพัก
      await sweeper.idle();
      assert.equal(pickupRows(saves.file).length, atClose, `${order}: ปิดแล้วไม่ลบอะไรอีก`);
      if (order === "stop-then-close") assert.equal(calls, callsAtClose, "stop แล้วไม่มีชุดถัดไป");
      else assert.ok(calls <= callsAtClose + 1, "ลืม stop: ชุดถัดไปเจอเซฟที่ปิดแล้ว จบรอบเงียบ ๆ");
      sweeper.stop();
    });
    assert.deepEqual(errors, [], `${order}: ไม่มีข้อผิดพลาด`);
  }
});

test("G18.76 the first sweep at start doesn't delay listening: no batch runs during start, the server listens mid-sweep, the loop keeps turning", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await s.save.loadOrCreatePlayer("sweep-listen", "L");
  const TOTAL = 2_000;
  insertOldFailures(saves.file, me.playerId, TOTAL, 1);
  let calls = 0;
  let longestBatchMs = 0;
  const counting: PickupPruner = {
    prunePickups(after, limit, cutoff, claimedBefore, claimedLimit) {
      calls++;
      const t0 = performance.now();
      try {
        return s.save.prunePickups(after, limit, cutoff, claimedBefore, claimedLimit);
      } finally {
        longestBatchMs = Math.max(longestBatchMs, performance.now() - t0);
      }
    },
  };
  let lastTick = performance.now();
  let longestGapMs = 0;
  const ticker = setInterval(() => {
    const now = performance.now();
    longestGapMs = Math.max(longestGapMs, now - lastTick);
    lastTick = now;
  }, 5);
  t.after(() => clearInterval(ticker));

  // ค่าเริ่มเหมือนเซิร์ฟเวอร์จริง: ชุดละ 200 แถว พัก 100 ms (2,000 แถว = 10 ชุด ราว 1 วินาที)
  const sweeper = startPickupSweeper(counting, { log: () => {} });
  assert.equal(calls, 0, "เริ่มตัวกวาดแล้วยังไม่มีชุดไหนทำ (ชุดแรกรอรอบถัดไปของลูป)");
  const server = createServer();
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const deletedAtListen = sweeper.deleted;
  assert.ok(deletedAtListen < TOTAL, `เปิดรับการเชื่อมต่อได้ก่อนกวาดจบ (ลบไปแล้ว ${deletedAtListen}/${TOTAL})`);
  await sweeper.idle();
  sweeper.stop();
  assert.equal(sweeper.deleted, TOTAL);
  assert.ok(calls >= TOTAL / PICKUP_SWEEP_BATCH, `ชุดละไม่เกิน ${PICKUP_SWEEP_BATCH} แถว: ${calls} ชุด`);
  assert.ok(longestGapMs < 250, `ลูปไม่ค้างระหว่างกวาด: ช่วงห่างนานสุด ${longestGapMs.toFixed(1)} ms ชุดนานสุด ${longestBatchMs.toFixed(1)} ms`);
  t.diagnostic(`listen ตอนลบไป ${deletedAtListen}/${TOTAL} · ชุดนานสุด ${longestBatchMs.toFixed(2)} ms · ลูปห่างนานสุด ${longestGapMs.toFixed(1)} ms · ${calls} ชุด`);
});

// ---------- (G18.116) ผลสำเร็จ ----------

const HOUR = 60 * 60_000;
const YEAR = 365 * 24 * HOUR;
const sweepAt = async (save: PickupPruner, now: number) => {
  const sweeper = startPickupSweeper(save, { pauseMs: 0, now: () => now, log: () => {} });
  await sweeper.idle();
  sweeper.stop();
  return sweeper.deleted;
};
const count = (bag: { itemTypeId: string; qty: number }[], id: string) => bag.filter((s) => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0);

test("G18.116 ผลสำเร็จเก่ากว่า 1 ชั่วโมงถูกลบ ใหม่กว่านั้นและรหัสถาวรอยู่ต่อ · กระเป๋าและตารางอื่นไม่เปลี่ยน ไม่รอดิสก์", async (t) => {
  const flushes: string[] = [];
  const saves = tempSaves(t);
  const s = saves.open({ sqlite: { onDiskFlush: (op) => flushes.push(op) } });
  const me = await s.save.loadOrCreatePlayer("claim-owner", "O");
  const pick = async (requestId: string, persistentId?: string) => {
    const [d] = s.loot.spawnDrops({ monsterId: "m1", x: 0, y: 0, topDamagePlayerId: me.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1, ...(persistentId && { persistentId }) }] });
    assert.equal(isRandomDropId(d!.dropId), !persistentId, "ของที่ดรอปปกติได้รหัสสุ่ม รหัสถาวรไม่ใช่รูปแบบนั้น");
    assert.equal((await s.loot.pickup({ requestId, playerId: me.playerId, playerX: 0, playerY: 0, dropId: d!.dropId, now: 1 })).ok, true);
  };
  for (const id of ["old-1", "old-2", "edge", "new"]) await pick(id);
  await pick("jelly", `tutorial-jelly:${me.playerId}`);
  await pick("starter", `playtest-start:${me.playerId}:${ITEM.slimeJelly}`);
  const now = Date.now();
  backdate(saves.file, now - CLAIMED_PICKUP_KEEP_MS - 1, ["old-1", "old-2"]);
  backdate(saves.file, now - CLAIMED_PICKUP_KEEP_MS, ["edge"]); // ครบพอดี = ยังเก็บ
  backdate(saves.file, now - YEAR, ["jelly", "starter"]);
  const before = otherTables(saves.file);
  const bag = await s.save.getInventory(me.playerId);
  flushes.length = 0;

  assert.equal(await sweepAt(s.save, now), 2);
  assert.deepEqual(pickupRows(saves.file).map((r) => r.request_id), ["edge", "jelly", "new", "starter"]);
  assert.deepEqual(otherTables(saves.file), before, "ตารางอื่นไม่เปลี่ยน");
  assert.deepEqual(await s.save.getInventory(me.playerId), bag);
  assert.deepEqual(flushes, [], "กวาดไม่รอดิสก์");
  assert.equal(await sweepAt(s.save, now), 0, "กวาดซ้ำไม่ลบเพิ่ม");
});

test("G18.116 เก็บซ้ำหลังลบ: ส่งคำขอเดิม คำขอใหม่ หรือคนอื่นขอชิ้นเดิม ไม่ได้ของเพิ่ม ทั้งก่อนและหลังปิดเปิดเซิร์ฟเวอร์", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = await s.save.loadOrCreatePlayer("again-me", "A");
  const other = await s.save.loadOrCreatePlayer("again-other", "B");
  const [drop] = s.loot.spawnDrops({ monsterId: "m1", x: 0, y: 0, topDamagePlayerId: me.playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 3 }] });
  const ask = (requestId: string, playerId = me.playerId) => s.loot.pickup({ requestId, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  const first = await ask("first");
  assert.equal(first.ok, true);
  assert.deepEqual(await ask("first"), first, "ยังไม่ลบ: คำขอเดิมได้ผลเดิม");

  assert.equal(await sweepAt(s.save, Date.now() + 2 * HOUR), 1);
  const refused = async () => {
    for (const r of [await ask("first"), await ask("second"), await ask("theirs", other.playerId)]) assert.equal(r.ok === false && r.reason, "not-found");
    assert.equal(count(await s.save.getInventory(me.playerId), ITEM.slimeJelly), 3);
    assert.equal(count(await s.save.getInventory(other.playerId), ITEM.slimeJelly), 0);
  };
  await refused();
  await s.save.close();
  s = saves.open();
  await sweepAt(s.save, Date.now() + 4 * HOUR);
  await refused();
});

test("G18.116 บันทึกแล้วแต่ห้องได้ error ของกลับไปอยู่บนพื้น: ตลอดเวลาที่ของยังเก็บได้ ตัวกวาดไม่ลบหลักฐาน จึงไม่ได้ของสองครั้ง", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await s.save.loadOrCreatePlayer("lost-answer", "L");
  let lose = true;
  const ledger: PickupLedger = {
    findPickupResult: (p, r) => s.save.findPickupResult(p, r),
    recordPickupResult: (p, r) => s.save.recordPickupResult(p, r),
    async commitPickup(input, rules) {
      const r = await s.save.commitPickup(input, rules);
      if (lose) throw new Error("บันทึกแล้วแต่คำตอบหาย");
      return r;
    },
  };
  const loot = createLootService(ledger);
  const rare = Object.keys(ITEM_TYPES).find((id) => dropLifetimeMs(id) === DROP_LIFETIME_RARE_MS)!;
  const spawned = Date.now();
  const [drop] = loot.spawnDrops({ monsterId: "m1", x: 0, y: 0, topDamagePlayerId: me.playerId, now: spawned, drops: [{ itemTypeId: rare, qty: 1 }] });
  const ask = (requestId: string, now: number) => loot.pickup({ requestId, playerId: me.playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now });
  await assert.rejects(ask("lost", spawned));
  assert.equal(loot.listDrops().length, 1, "ของยังอยู่บนพื้น");
  lose = false;
  const last = drop!.expiresAt - 1;
  assert.equal(await sweepAt(s.save, last), 0, "วินาทีสุดท้ายที่ของยังเก็บได้ หลักฐานยังอยู่");
  const again = await ask("retry", last);
  assert.equal(again.ok === false && again.reason, "not-found");
  assert.equal(count(await s.save.getInventory(me.playerId), rare), 1);
});

test("G18.116 เวลาที่เก็บผลสำเร็จนานกว่าทุกช่วงที่แถวยังมีประโยชน์อย่างน้อย 10 เท่า (ใครยืดอายุของบนพื้นต้องมาแก้ตรงนี้)", () => {
  const longest = Math.max(DROP_LIFETIME_MS, ...Object.keys(ITEM_TYPES).map((id) => dropLifetimeMs(id, "legendary")));
  const useful = longest + 60_000 /* ORPHAN_MS ของ loot-service */ + RECONNECT_WINDOW_SECONDS * 1000;
  assert.ok(CLAIMED_PICKUP_KEEP_MS >= 10 * useful, `${CLAIMED_PICKUP_KEEP_MS} กับ ${useful}`);
});

test("G18.116 สิทธิ์เยลลี่บทสอนที่รับไปแล้วหนึ่งปี: กวาดแล้วเปิดเซิร์ฟเวอร์ใหม่ ไม่ได้เยลลี่อีก", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const p = (await s.save.loadOrCreatePlayer("jelly", "J")).playerId;
  await s.tutorial.apply(p, { kind: "confirm", step: "join-guild" }, "town-01");
  for (let i = 0; i < 3; i++) await s.tutorial.killLoot(p, "k" + i, 0);
  const drop = (await s.tutorial.pendingLoot(p))!;
  s.loot.spawnDrops({ monsterId: "test", x: 0, y: 0, topDamagePlayerId: p, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: drop.qty, persistentId: drop.dropId, exclusive: true }] });
  assert.equal((await s.loot.pickup({ playerId: p, requestId: "claim", dropId: drop.dropId, playerX: 0, playerY: 0, now: 1 })).ok, true);
  backdate(saves.file, Date.now() - YEAR, ["claim"]);
  await sweepAt(s.save, Date.now());
  await s.save.close();
  s = saves.open();
  await sweepAt(s.save, Date.now());
  assert.equal(await s.tutorial.pendingLoot(p), undefined);
  assert.equal(await s.save.tutorialJellyClaimed(p), true);
  assert.equal(count(await s.save.getInventory(p), ITEM.slimeJelly), drop.qty);
});

test("G18.116 เซฟเก่าที่ยังไม่มีตารางแมพที่เคยไป (เช่นกู้ชุดสำรองเก่า): เติมแมพจากของที่เคยเก็บก่อน แล้วกวาดได้โดยแมพไม่หาย", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const me = await s.save.loadOrCreatePlayer("maps", "M");
  const [itemTypeId, home] = [...dropHomes()].find(([, map]) => map !== "meadow-01")!;
  assert.equal((await s.save.commitPickup({ requestId: "far-item", playerId: me.playerId, dropId: crypto.randomUUID(), itemTypeId, qty: 1 }, RULES)).ok, true);
  await s.save.close();
  const raw = new DatabaseSync(saves.file);
  raw.exec("DROP TABLE player_maps");
  raw.close();
  backdate(saves.file, Date.now() - YEAR, ["far-item"]);
  const maps = () => {
    const db = new DatabaseSync(saves.file, { readOnly: true });
    try {
      return (db.prepare("SELECT map_id FROM player_maps WHERE player_id = ?").all(me.playerId) as { map_id: string }[]).map((r) => r.map_id);
    } finally {
      db.close();
    }
  };
  s = saves.open();
  assert.equal(await sweepAt(s.save, Date.now()), 1);
  assert.ok(maps().includes(home));
  await s.save.close();
  saves.open();
  assert.ok(maps().includes(home), "เปิดอีกครั้งหลังแถวถูกลบแล้ว แมพยังอยู่");
});

test("G18.116 ผลสำเร็จลบไม่เกินเพดานต่อชุดโดยไม่ข้ามแถวไหน ผลล้มยังลบได้เต็มชุด (คนโกงขอรัวหลายคนยังกวาดทัน)", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await s.save.loadOrCreatePlayer("pace", "P");
  const claim = (i: number) => s.save.commitPickup({ requestId: "c" + i, playerId: me.playerId, dropId: crypto.randomUUID(), itemTypeId: ITEM.slimeJelly, qty: 1 }, RULES);
  const fail = (i: number) => s.save.recordPickupResult(me.playerId, { requestId: "f" + i, dropId: "gone", ok: false, reason: "not-found" });
  for (let i = 0; i < 130; i++) await claim(i);
  for (let i = 0; i < 260; i++) await fail(i);
  const batches: number[] = [];
  const counting: PickupPruner = {
    prunePickups(...args) {
      const r = s.save.prunePickups(...args);
      batches.push(r.deleted);
      return r;
    },
  };
  assert.equal(await sweepAt(counting, Date.now() + 2 * HOUR), 390);
  assert.deepEqual(pickupRows(saves.file), []);
  // 50 + 50 + (30 สำเร็จ + 170 ล้ม = เต็มชุด 200) + 90 ล้มที่เหลือ
  assert.deepEqual(batches, [PICKUP_SWEEP_CLAIMED_BATCH, PICKUP_SWEEP_CLAIMED_BATCH, PICKUP_SWEEP_BATCH, 90]);

  // เพดานครบพอดีที่แถวสุดท้าย และแถวที่ข้ามไม่ได้: ยังจบรอบและไม่เหลือแถว
  for (let i = 0; i < 100; i++) await claim(1000 + i);
  assert.equal(await sweepAt(s.save, Date.now() + 2 * HOUR), 100);
  assert.deepEqual(pickupRows(saves.file), []);
});

test("G18.116 ถอยรุ่นได้: กวาดแล้วโครงฐานข้อมูลและเลขรุ่นเหมือนเดิมทุกตัวอักษร ไม่มีแถวกำพร้า", async (t) => {
  const saves = tempSaves(t);
  const s = saves.open();
  const me = await s.save.loadOrCreatePlayer("schema", "S");
  for (let i = 0; i < 120; i++) await s.save.commitPickup({ requestId: "r" + i, playerId: me.playerId, dropId: crypto.randomUUID(), itemTypeId: ITEM.slimeJelly, qty: 1 }, RULES);
  const shape = () => {
    const db = new DatabaseSync(saves.file, { readOnly: true });
    try {
      assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
      assert.deepEqual({ ...db.prepare("PRAGMA integrity_check").get() }, { integrity_check: "ok" });
      return JSON.stringify([db.prepare("PRAGMA user_version").get(), db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY name").all()]);
    } finally {
      db.close();
    }
  };
  const before = shape();
  assert.equal(await sweepAt(s.save, Date.now() + 2 * HOUR), 120);
  assert.equal(shape(), before);
});
