import assert from "node:assert/strict";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { DAILY_REWARDS, dailyRewardState, thaiRewardDay } from "@upclass/shared/daily-reward.ts";
import { BOOST_KINDS, boostId } from "@upclass/shared/boosts.ts";
import { DailyRewardFull, DailyRewardLedger } from "../../src/persistence/daily-reward-ledger.ts";

const dayMs = 86_400_000;
const justBeforeMidnight = Date.parse("2026-12-29T16:59:59.999Z");
const justAfterMidnight = justBeforeMidnight + 1;

test("G15.62 Bangkok midnight and missed days preserve the login-reward sequence", () => {
  assert.equal(thaiRewardDay(justAfterMidnight), thaiRewardDay(justBeforeMidnight) + 1);
  assert.equal(dailyRewardState(undefined, justBeforeMidnight).nextResetAt, justAfterMidnight);
  const record = { claimedCount: 3, lastClaimDay: thaiRewardDay(justBeforeMidnight) };
  assert.equal(dailyRewardState(record, justBeforeMidnight).claimDay, null);
  assert.equal(dailyRewardState(record, justAfterMidnight + dayMs * 10).claimDay, 4);
  assert.equal(dailyRewardState(record, justBeforeMidnight - dayMs).claimDay, null);
});

test("G15.62 one receipt per account per Thai day, cycle rollover and persisted progress", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE bag(player_id TEXT, item_type_id TEXT, qty INTEGER)");
  const atomic = <T>(fn: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try { const value = fn(); db.exec("COMMIT"); return value; }
    catch (err) { db.exec("ROLLBACK"); throw err; }
  };
  let now = justBeforeMidnight;
  const accountOf = (id: string) => id === "other" ? "other-account" : "same-account";
  const grant = (id: string, items: (typeof DAILY_REWARDS)[number]) => {
    const insert = db.prepare("INSERT INTO bag VALUES (?, ?, ?)");
    for (const item of items) insert.run(id, item.itemTypeId, item.qty);
  };
  const create = () => new DailyRewardLedger(db, atomic, accountOf, grant, () => now);
  let ledger = create();

  assert.equal(ledger.claim("first").status, "claimed");
  assert.equal(ledger.claim("second").status, "already-claimed");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bag").get()?.n, 1);

  now = justAfterMidnight;
  ledger = create();
  assert.equal(ledger.state("second").claimDay, 2);
  assert.equal(ledger.claim("second").status, "claimed");
  assert.equal(ledger.claim("other").status, "claimed");

  for (let day = 3; day <= 7; day++) {
    now += dayMs * 2;
    assert.equal(ledger.state("first").claimDay, day);
    assert.equal(ledger.claim("first").status, "claimed");
  }
  assert.equal(ledger.state("second").claimed, 7);
  assert.equal(ledger.claim("second").status, "already-claimed");
  const bundleIds = BOOST_KINDS.map(kind => boostId(kind, true));
  assert.deepEqual(DAILY_REWARDS[6]!.map(item => item.itemTypeId), bundleIds);
  for (const id of bundleIds) {
    assert.equal(db.prepare("SELECT SUM(qty) AS n FROM bag WHERE item_type_id=?").get(id)?.n, 2);
  }
  now += dayMs;
  ledger = create();
  assert.equal(ledger.state("first").claimed, 0);
  assert.equal(ledger.state("first").claimDay, 1);
  assert.equal(ledger.claim("second").status, "claimed");
});

test("G15.62 bag-full rolls back partial bundle and the daily receipt", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE bag(item_type_id TEXT, qty INTEGER)");
  const atomic = <T>(fn: () => T): T => {
    db.exec("BEGIN IMMEDIATE");
    try { const value = fn(); db.exec("COMMIT"); return value; }
    catch (err) { db.exec("ROLLBACK"); throw err; }
  };
  let now = justAfterMidnight;
  let failBundle = false;
  const insert = db.prepare("INSERT INTO bag VALUES (?, ?)");
  const ledger = new DailyRewardLedger(db, atomic, () => "account", (_id, items) => {
    for (const item of items) {
      insert.run(item.itemTypeId, item.qty);
      if (failBundle) throw new DailyRewardFull();
    }
  }, () => now);
  for (let i = 1; i <= 6; i++) {
    assert.equal(ledger.claim("player").status, "claimed");
    now += dayMs;
  }
  failBundle = true;
  assert.equal(ledger.claim("player").status, "bag-full");
  assert.equal(ledger.state("player").claimDay, 7);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bag").get()?.n, 6);
  failBundle = false;
  assert.equal(ledger.claim("player").status, "claimed");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM bag").get()?.n, 10);
});
