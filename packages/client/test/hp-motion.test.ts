import { test } from "node:test";
import assert from "node:assert/strict";
import { HpMotion } from "../src/logic/hp-motion.ts";

test("HP responds immediately with a gold trail held for 130ms, then catches up", () => {
  const hp = new HpMotion();
  hp.set(100, 100, 0);
  hp.set(40, 100, 100);
  const early = hp.sample(160);
  assert.ok(early.fill > .4 && early.fill < 1 && early.flash > 0);
  assert.equal(early.trail, 1);
  assert.equal(hp.sample(270).fill, .4);
  assert.ok(hp.sample(430).trail > .4 && hp.sample(430).trail < 1);
  assert.deepEqual(hp.sample(680), { fill:.4, trail:.4, flash:0, moving:false });
});

test("repeat hits start at the visible edge, healing clears the trail, respawn and max change reset", () => {
  const hp = new HpMotion();
  hp.set(80, 100, 10);
  hp.set(50, 100, 50);
  const first = hp.sample(300);
  hp.set(50, 100, 290);
  hp.set(20, 100, 300);
  assert.ok(Math.abs(hp.sample(300).trail - first.trail) < 1e-9);
  assert.equal(hp.sample(300).fill, first.fill);
  hp.set(65, 100, 500);
  assert.equal(hp.sample(550).trail, hp.sample(550).fill);
  assert.equal(hp.sample(700).fill, .65);
  hp.set(0, 100, 800);
  hp.set(50, 100, 850);
  assert.equal(hp.sample(850).fill, .5);
  hp.set(120, 150, 900);
  assert.equal(hp.sample(900).fill, .8);
});
