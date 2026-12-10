import test from 'node:test';
import assert from 'node:assert/strict';
import { progress } from './effects.mjs';
test('late arrival uses elapsed server time, including exact boundaries', () => {
  const action = { startedAt: 400, resolvesAt: 2000 };
  assert.deepEqual(
    [399, 400, 1600, 2000, 2300].map((t) => progress(t, action)),
    [null, 0, 0.75, null, null],
  );
});
test('zero length and reversed intervals never leave a warning', () => {
  for (const end of [0, 1]) assert.equal(progress(1, { startedAt: 1, resolvesAt: end }), null);
});
