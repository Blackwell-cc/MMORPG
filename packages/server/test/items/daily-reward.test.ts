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
import { ITEM } from "@upclass/shared/data/items.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

test("G15.62 actual save ledger grants once per account, keeps welcome gift independent and reloads daily progress", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: justBeforeMidnight });
  const db = tempSaves(t);
  let { save } = db.open();
  const a = (await save.loadOrCreatePlayer("account.daily-test.main", "A")).playerId;
  const b = (await save.loadOrCreatePlayer("account.daily-test.extra", "B")).playerId;
  const qty = async (id: string, type: string) => (await save.getInventory(id)).filter(i => i.itemTypeId === type).reduce((sum, i) => sum + i.qty, 0);
  save.boosts.join(a, "session-a");
  save.boosts.join(b, "session-b");
  const initial = await qty(a, ITEM.hpPotionS);
  assert.equal(save.boosts.act(a, "wrong-session", { action: "dailyClaim" }), undefined);
  assert.equal(save.boosts.act(a, "session-a", { action: "dailyStatus" })?.daily?.claimDay, 1);
  assert.equal(await qty(a, ITEM.hpPotionS), initial);
  const claimed = save.boosts.act(a, "session-a", { action: "dailyClaim" });
  assert.equal(claimed?.daily?.claimed, 1);
  assert.equal(claimed?.daily?.claimDay, null);
  assert.equal(await qty(a, ITEM.hpPotionS), initial + 10);
  const beforeB = await qty(b, ITEM.hpPotionS);
  assert.equal(save.boosts.act(b, "session-b", { action: "dailyClaim" })?.daily?.claimDay, null);
  assert.equal(await qty(b, ITEM.hpPotionS), beforeB);
  assert.equal(save.boosts.act(b, "session-b", { action: "claim" })?.claimed, true);
  assert.equal(await qty(b, boostId("base", true)), 1);
  await save.close();

  t.mock.timers.tick(1);
  save = db.open().save;
  assert.equal(save.boosts.join(b, "new-session").daily?.claimDay, 2);
  const mpBefore = await qty(b, ITEM.mpPotionS);
  assert.equal(save.boosts.act(b, "new-session", { action: "dailyClaim" })?.daily?.claimed, 2);
  assert.equal(await qty(b, ITEM.mpPotionS), mpBefore + 10);
});

test("G15.62 actual save refuses a claim when the bag has no slot, without advancing the account", async (t) => {
  const { save } = memorySaves(t, { loot: { maxBagStacks: 1 } });
  const id = (await save.loadOrCreatePlayer("daily-full", "Full")).playerId;
  save.boosts.join(id, "s");
  const starter = await save.getInventory(id);
  if (!starter.length) {
    const { bagRulesOf } = await import("../../src/shop/shop-service.ts");
    await save.commitBuy({ requestId: "daily-fill", playerId: id, npcId: "qa", itemTypeId: ITEM.slimeJelly, qty: 1, unitPrice: 0, bagRules: bagRulesOf()(ITEM.slimeJelly) });
  }
  const before = await save.getInventory(id);
  const blocked = save.boosts.act(id, "s", { action: "dailyClaim" });
  assert.equal(blocked?.daily?.claimDay, 1);
  assert.match(blocked?.notice ?? "", /กระเป๋าเต็ม/);
  assert.deepEqual(await save.getInventory(id), before);
});
