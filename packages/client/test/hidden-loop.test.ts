// (G12.47) The game keeps running behind another tab: a worker clock steps it, drawing only now and then.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HIDDEN_DRAW_MS, HIDDEN_STEP_MAX_MS, HIDDEN_TICK_MS, HiddenLoop, hiddenStep, loadingHidden } from "../src/logic/hidden-loop.ts";

function setup() {
  let turn = () => {}, tick: (() => void) | undefined, now = 1000;
  const doc = { hidden: false, addEventListener: (_: string, f: () => void) => (turn = f), removeEventListener: () => (turn = () => {}) };
  const steps: { delta: number; draw: boolean }[] = [];
  const ticks = { start: (every: number, f: () => void) => (assert.equal(every, HIDDEN_TICK_MS), (tick = f)), stop: () => (tick = undefined) };
  const loop = new HiddenLoop((_, delta, draw) => steps.push({ delta, draw }), ticks as never, doc as never, () => now);
  return {
    loop, steps, running: () => !!tick,
    hide: (on: boolean) => { doc.hidden = on; turn(); },
    after: (ms: number) => { now += ms; tick?.(); },
  };
}

test("steps only while hidden", () => {
  const g = setup();
  assert.equal(g.running(), false);
  g.hide(true);
  g.after(HIDDEN_TICK_MS);
  assert.equal(g.steps.length, 1);
  g.hide(false);
  assert.equal(g.running(), false);
  g.hide(true);
  g.loop.destroy();
  assert.equal(g.running(), false);
});

test("a long stall is one short step, never a catch-up", () => {
  const g = setup();
  g.hide(true);
  g.after(HIDDEN_TICK_MS);
  g.after(60_000);
  g.after(HIDDEN_TICK_MS);
  assert.deepEqual(g.steps.map((s) => s.delta), [HIDDEN_TICK_MS, HIDDEN_STEP_MAX_MS, HIDDEN_TICK_MS]);
});

test("draws now and then, so a new map still loads its pictures", () => {
  const g = setup();
  g.hide(true);
  for (let t = 0; t < 5000; t += HIDDEN_TICK_MS) g.after(HIDDEN_TICK_MS);
  assert.equal(g.steps.filter((s) => s.draw).length, 5000 / HIDDEN_DRAW_MS);
  loadingHidden(true); // a loading screen prepares its pictures one drawn frame at a time
  for (let i = 0; i < 10; i++) g.after(HIDDEN_TICK_MS);
  loadingHidden(false);
  assert.ok(g.steps.slice(-10).every((s) => s.draw));
});

test("one hidden step runs the scene in the engine's order and skips the screen", () => {
  const order: string[] = [];
  const game = {
    events: { emit: (name: string) => order.push(name) },
    scene: { isProcessing: true, update: () => order.push("scene") },
  };
  hiddenStep(game, 1, 50, false);
  assert.deepEqual(order, ["prestep", "step", "scene", "poststep"]);
  assert.equal(game.scene.isProcessing, false);
  hiddenStep(game, 2, 50, true);
  assert.equal(order.at(-1), "postrender");
});
