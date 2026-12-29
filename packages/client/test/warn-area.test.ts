import assert from "node:assert/strict";
import { test } from "node:test";
import type { AreaShape } from "@upclass/shared";
import { paintAreaWarning } from "../src/art/world/warn-area.ts";
import { toDemo } from "../src/art/world/units.ts";

function record() {
  const calls: [string, ...number[]][] = [];
  const state: Record<string, unknown> = {};
  const ctx = new Proxy(state, {
    get: (t, k: string) => (k in t ? t[k] : (...a: unknown[]) => void calls.push([k, ...(a.flat() as number[])])),
    set: (t, k: string, v) => ((t[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, has: (n: string) => calls.filter(([k]) => k === n) };
}

test("(G6.113) a straight attack shows its whole lane from the monster along the locked angle", () => {
  const lane: AreaShape = { shape: "rect", x: 300, y: 200, angle: 1.2, length: 540, width: 96 };
  for (const strong of [false, true]) {
    const r = record();
    paintAreaWarning(r.ctx, lane, { hostile: true, progress: 0.5, strong });
    assert.deepEqual(r.has("translate")[0], ["translate", toDemo(300), toDemo(200)]);
    assert.deepEqual(r.has("rotate")[0], ["rotate", 1.2]);
    assert.deepEqual(r.has("rect")[0], ["rect", 0, -toDemo(96) / 2, toDemo(540), toDemo(96)]);
    assert.equal(r.has("stroke").length, 1);
    assert.equal(r.has("fillRect").length, strong ? 2 : 0, "only the boss lane is filled");
    if (strong) assert.equal(r.has("fillRect")[1]![3], toDemo(540) / 2, "fills with the time left");
  }
});

test("(G6.113) cone warnings keep their old outline", () => {
  const r = record();
  paintAreaWarning(r.ctx, { shape: "cone", x: 10, y: 20, radius: 100, angle: 0.4, spread: 1.6 }, { hostile: true, progress: 0 });
  assert.deepEqual(r.has("arc")[0], ["arc", 0, 0, toDemo(100), -0.8, 0.8]);
  assert.equal(r.has("closePath").length, 1);
});
