import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error plain tool module without types
import { stillSafeToClose } from "../../../../tools/beta-close-check.mjs";

const asker = (...answers: unknown[]) => {
  const ask = async () => { ask.calls++; return answers.shift() ?? null; };
  ask.calls = 0;
  return ask;
};

test("G17.56: a slow answer after the backup is asked once more, not reported as a player", async () => {
  const ask = asker(null, { version: "a1", players: 0 });
  const r = await stillSafeToClose(ask, { version: "a1" });
  assert.equal(r.problem, "");
  assert.equal(r.live.players, 0);
  assert.equal(ask.calls, 2);
});

test("G17.56: no answer, another version and players each stop the update with their own reason", async () => {
  const silent = asker();
  assert.match((await stillSafeToClose(silent, { version: "a1" })).problem, /ไม่ตอบ/);
  assert.equal(silent.calls, 2);
  assert.match((await stillSafeToClose(asker({ version: "b2", players: 0 }), { version: "a1", playersOk: true })).problem, /b2/);
  assert.match((await stillSafeToClose(asker({ version: "a1", players: 3 }), { version: "a1" })).problem, /มีผู้เล่น.*3/);
  assert.match((await stillSafeToClose(asker({ version: "a1" }), { version: "a1" })).problem, /มีผู้เล่น/);
  const announced = await stillSafeToClose(asker({ version: "a1", players: 3 }), { version: "a1", playersOk: true });
  assert.equal(announced.problem, "");
});
