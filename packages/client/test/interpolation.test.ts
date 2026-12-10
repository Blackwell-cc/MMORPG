import { test } from "node:test";
import assert from "node:assert/strict";
import { SnapshotBuffer } from "../src/logic/interpolation.ts";

test("interpolates between the two samples around the render time", () => {
  const b = new SnapshotBuffer({ nominalIntervalMs: 50 });
  b.reset(1_000, 0, 0);
  b.push(1_050, 10, 0);
  b.push(1_100, 20, 10);
  assert.deepEqual(b.sample(1_025), { x: 5, y: 0 });
  assert.deepEqual(b.sample(1_075), { x: 15, y: 5 });
});

test("before the first sample uses the first, after the last holds the last", () => {
  const b = new SnapshotBuffer();
  assert.equal(b.sample(0), undefined);
  b.reset(1_000, 3, 4);
  b.push(1_050, 7, 8);
  assert.deepEqual(b.sample(500), { x: 3, y: 4 });
  assert.deepEqual(b.sample(5_000), { x: 7, y: 8 });
});

test("starting to move after standing still does not smear over the idle time", () => {
  const b = new SnapshotBuffer({ nominalIntervalMs: 50 });
  b.reset(0, 100, 100);
  // stood still 2 s, then moved
  b.push(2_000, 110, 100);
  // halfway through the idle gap the entity must still be at the old spot
  assert.deepEqual(b.sample(1_000), { x: 100, y: 100 });
  assert.deepEqual(b.sample(1_975), { x: 105, y: 100 });
});

test("old samples are trimmed", () => {
  const b = new SnapshotBuffer({ nominalIntervalMs: 50, keepMs: 200 });
  b.reset(0, 0, 0);
  for (let t = 50; t <= 1_000; t += 50) b.push(t, t, 0);
  assert.ok(b.length <= 7, `kept ${b.length} samples`);
  assert.deepEqual(b.sample(975), { x: 975, y: 0 });
});
