import { test } from "node:test";
import assert from "node:assert/strict";
import { ServerClock, telegraphProgress } from "../src/logic/server-clock.ts";

test("server clock: first sample sets the offset", () => {
  const c = new ServerClock();
  assert.equal(c.ready, false);
  c.observe(10_000, 1_000);
  assert.equal(c.ready, true);
  assert.equal(c.offsetMs, 9_000);
  assert.equal(c.now(1_500), 10_500);
});

test("server clock: keeps the least-delayed sample (largest offset)", () => {
  const c = new ServerClock({ decayMsPerSecond: 0 });
  // true offset 9000; packets arrive 80, 20, 60 ms late
  c.observe(10_000, 1_080);
  c.observe(10_050, 1_070);
  c.observe(10_100, 1_160);
  assert.equal(c.offsetMs, 9_000 - 20);
});

test("server clock: repeated serverTime values are ignored", () => {
  const c = new ServerClock({ decayMsPerSecond: 1000 });
  c.observe(10_000, 1_000);
  c.observe(10_000, 5_000); // same patch read again next frames
  assert.equal(c.offsetMs, 9_000);
});

test("server clock: slowly decays so a lucky sample does not stick forever", () => {
  const c = new ServerClock({ decayMsPerSecond: 10 });
  c.observe(10_000, 1_000); // offset 9000
  c.observe(20_000, 11_100); // 10 s later, sample 8900; decayed 8900
  assert.equal(c.offsetMs, 8_900);
});

test("server clock: a big backwards jump resets (server clock really changed)", () => {
  const c = new ServerClock();
  c.observe(100_000, 1_000);
  c.observe(50_000, 1_050);
  assert.equal(c.offsetMs, 50_000 - 1_050);
});

test("server clock: invalid values are ignored and reset clears", () => {
  const c = new ServerClock();
  c.observe(0, 10);
  c.observe(Number.NaN, 10);
  assert.equal(c.ready, false);
  c.observe(500, 100);
  c.reset();
  assert.equal(c.ready, false);
  assert.equal(c.now(42), 42);
});

test("telegraph progress fills from startedAt to resolvesAt", () => {
  assert.equal(telegraphProgress(900, 1_000, 2_000), 0);
  assert.equal(telegraphProgress(1_000, 1_000, 2_000), 0);
  assert.equal(telegraphProgress(1_250, 1_000, 2_000), 0.25);
  assert.equal(telegraphProgress(2_000, 1_000, 2_000), 1);
  assert.equal(telegraphProgress(9_000, 1_000, 2_000), 1);
  assert.equal(telegraphProgress(1_000, 1_000, 1_000), 1);
});
