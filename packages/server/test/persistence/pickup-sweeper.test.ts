// (G18.76 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวกวาดผลเก็บของที่ล้ม: ลบเฉพาะ ok = 0 ที่เก่ากว่า 10 นาที ทีละชุด ไม่รอดิสก์
// ต้องพิสูจน์: ผลสำเร็จไม่ถูกแตะ (เก่าหรือใหม่) · ผลล้มใหม่อยู่ต่อ · ตารางอื่นไม่เปลี่ยน · ของที่เก็บแล้วยังเก็บซ้ำไม่ได้
// · ผลล้มที่ถูกลบแล้วส่งซ้ำ = ตัดสินใหม่ · กวาดตอนเริ่มและตามรอบ · stop() แล้วไม่กวาดอีก ปิดเซฟได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { FAILED_PICKUP_KEEP_MS, startPickupSweeper, type FailedPickupPruner } from "../../src/persistence/pickup-sweeper.ts";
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

test("G18.76 sweeps only failed pickups older than 10 minutes, in batches, without waiting for the disk; successful rows stay, old or new", async (t) => {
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
  const counting: FailedPickupPruner = {
    pruneFailedPickups(after, limit, cutoff) {
      limits.push(limit);
      return s.save.pruneFailedPickups(after, limit, cutoff);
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
    "เหลือผลสำเร็จทั้งเก่าและใหม่ และผลล้มที่ยังไม่ครบ 10 นาที",
  );
  assert.deepEqual(flushes, [], "กวาดไม่รอดิสก์");
  assert.ok(limits.length >= 4 && limits.every((n) => n === 3), `ชุดละ 3 แถว 11 แถว = อย่างน้อย 4 ชุด: ${limits.join(",")}`);
  assert.deepEqual(otherTables(saves.file), before, "ตารางอื่นไม่เปลี่ยน");
  assert.deepEqual(await s.save.getInventory(owner.playerId), bagBefore);
  assert.equal(logs.length, 1);
  assert.match(logs[0]!, /\[pickup-sweeper\].* 6 แถว/);

  // ของที่เก็บไปแล้วเมื่อนานมาแล้ว (ok-old) ยังกันไม่ให้เข้ากระเป๋าซ้ำ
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
  assert.deepEqual(s.save.pruneFailedPickups(0, 10, clock), { next: null, scanned: 0, deleted: 0 }, "ปิดเซฟแล้ว = ไม่ทำอะไร");
});
