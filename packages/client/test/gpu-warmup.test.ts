import { test } from "node:test";
import assert from "node:assert/strict";
import { gpuWarmStat, warmGpuShaders } from "../src/art/gpu-warmup.ts";

test("GPU warm-up without a page skips quietly, never throws, and runs only once", () => {
  assert.equal(typeof document, "undefined");
  assert.doesNotThrow(() => warmGpuShaders());
  assert.equal(gpuWarmStat.skipped, "no-dom");
  assert.equal(gpuWarmStat.gradientMs, -1);
  assert.equal(gpuWarmStat.gradientReadyMs, -1);
  assert.equal(gpuWarmStat.transferShown, false);
  gpuWarmStat.skipped = "";
  warmGpuShaders();
  assert.equal(gpuWarmStat.skipped, "", "second call does nothing");
});
