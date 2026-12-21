import { test } from "node:test";
import assert from "node:assert/strict";
import { arrivalPercent } from "../src/logic/loading.ts";

test("art preload and network milestones wait for their actual signals", () => {
  assert.equal(arrivalPercent(0, false), 0);
  assert.ok(arrivalPercent(.8, false) > arrivalPercent(.4, false));
  assert.ok(arrivalPercent(1, false) < arrivalPercent(1, true));
  assert.ok(arrivalPercent(1, true) < arrivalPercent(1, true, 0));
});

test("100% is reserved for the final painted frame", () => {
  let last = 0;
  for (let i = 0; i <= 100; i++) {
    const p = arrivalPercent(1, true, i / 100);
    assert.ok(Number.isInteger(p) && p >= last && p < 100);
    last = p;
  }
  assert.equal(last, 99);
});
