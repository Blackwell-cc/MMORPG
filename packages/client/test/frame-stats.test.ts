import { test } from "node:test";
import assert from "node:assert/strict";
import { FrameStats, percentile } from "../src/logic/frame-stats.ts";
import { debugFlags, startMuted } from "../src/logic/debug-flags.ts";

test("steady 60 FPS reads as 60 average with p95 at one frame", () => {
  const s = new FrameStats(10_000);
  for (let i = 0; i < 300; i++) s.push(1000 / 60);
  const r = s.summary();
  assert.equal(r.frames, 300);
  assert.ok(Math.abs(r.avgFps - 60) < 1e-6);
  assert.ok(Math.abs(r.p95Ms - 1000 / 60) < 1e-6);
});

test("a few slow frames show up in p95 and worst, not hidden by the average", () => {
  const s = new FrameStats(60_000);
  for (let i = 0; i < 90; i++) s.push(16);
  for (let i = 0; i < 10; i++) s.push(50);
  const r = s.summary();
  assert.equal(r.p95Ms, 50, "10% of frames at 50 ms → p95 is 50 ms");
  assert.equal(r.worstMs, 50);
  assert.ok(Math.abs(r.avgFps - 100_000 / (90 * 16 + 10 * 50)) < 1e-9);
});

test("only the last window counts, and bad samples are ignored", () => {
  const s = new FrameStats(1_000);
  for (let i = 0; i < 100; i++) s.push(100); // 10 วินาทีที่ 10 FPS
  for (let i = 0; i < 120; i++) s.push(1000 / 60); // แล้ว 2 วินาทีที่ 60 FPS
  s.push(0);
  s.push(Number.NaN);
  s.push(-5);
  const r = s.summary();
  assert.ok(r.spanMs <= 1_000 + 1000 / 60);
  assert.ok(Math.abs(r.avgFps - 60) < 1e-6, `avg ${r.avgFps}`);
  s.reset();
  assert.deepEqual(s.summary(), { frames: 0, spanMs: 0, avgFps: 0, p95Ms: 0, worstMs: 0 });
});

test("percentile uses nearest rank", () => {
  assert.equal(percentile([], 95), 0);
  assert.equal(percentile([5], 95), 5);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 50), 5);
});

test("debug flags come from the address bar", () => {
  assert.deepEqual(debugFlags(""), { showColliders: false, showFps: false });
  assert.deepEqual(debugFlags("?debug=collide&fps=1"), { showColliders: true, showFps: true });
  assert.deepEqual(debugFlags("?art=0&debug=x,Collide"), { showColliders: true, showFps: false });
  assert.deepEqual(debugFlags("?fps=0&debug=collider"), { showColliders: false, showFps: false });
});

test("?mute=1 starts the game muted (team test runs); no flag = sound on as normal", () => {
  assert.equal(startMuted(""), false);
  assert.equal(startMuted("?art=0&fps=1"), false);
  assert.equal(startMuted("?mute=0"), false);
  assert.equal(startMuted("?mute=1"), true);
  assert.equal(startMuted("?slot=b&mute=On"), true);
  assert.equal(startMuted("?mute=true"), true);
});
