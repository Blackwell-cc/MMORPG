// (G7.214) What one Soul Binder piece may change in a hunt table. Used by every test that compares a table with its approved odds.
import assert from "node:assert/strict";

export const isSoulGear = (id: string): boolean => id.startsWith("sb-gear-");

/**
 * `now` is the live odds, `approved` the odds before the Soul Binder piece came in (without it in the list).
 * Nothing but equipment may change, and every piece of equipment gives up the same share, never more than one sixth.
 * Returns the odds of the Soul Binder piece (0 = this monster has none, and then nothing may differ at all).
 */
export function checkSoulShare(now: ReadonlyMap<string, number>, approved: ReadonlyMap<string, number>, gear: (id: string) => boolean, what: string): number {
  const soul = [...now].filter(([id]) => isSoulGear(id));
  assert.ok(soul.length <= 1, what + ": more than one Soul Binder piece");
  assert.deepEqual([...now.keys()].filter((id) => !isSoulGear(id)).sort(), [...approved.keys()].sort(), what);
  const kept = new Set<number>();
  for (const [id, was] of approved) {
    const is = now.get(id)!;
    if (gear(id) && soul.length && was > 0) kept.add(+(is / was).toFixed(9));
    else assert.ok(Math.abs(is - was) < 1e-10, `${what} ${id}: ${is} != ${was}`);
  }
  assert.ok(kept.size <= 1, what + ": pieces of equipment gave up different shares");
  for (const share of kept) assert.ok(share <= 1 && share >= 5 / 6 - 1e-9, `${what}: ${share} of the equipment odds left`);
  return soul[0]?.[1] ?? 0;
}
