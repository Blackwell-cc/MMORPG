import assert from "node:assert/strict";
import test from "node:test";
import { overheadMpFraction } from "../src/logic/overhead-mp.ts";

test("overhead MP bar: hidden before growth or when maxMp <= 0, clamped otherwise", () => {
  assert.equal(overheadMpFraction(undefined), undefined);
  assert.equal(overheadMpFraction({ mp: 10, maxMp: 0 }), undefined);
  assert.equal(overheadMpFraction({ mp: 10, maxMp: -5 }), undefined);
  assert.equal(overheadMpFraction({ mp: Number.NaN, maxMp: 50 }), undefined);
  assert.equal(overheadMpFraction({ mp: 25, maxMp: 50 }), 0.5);
  assert.equal(overheadMpFraction({ mp: 80, maxMp: 50 }), 1);
  assert.equal(overheadMpFraction({ mp: -4, maxMp: 50 }), 0);
  assert.equal(overheadMpFraction({ mp: 0, maxMp: 50 }), 0);
});
