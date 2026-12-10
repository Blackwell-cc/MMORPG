import { test } from "node:test";
import assert from "node:assert/strict";
import { C2S, S2C, LOOT_PRIORITY_MS, RECONNECT_WINDOW_SECONDS } from "../src/index.ts";

test("ค่าตามข้อตกลงในแผนขั้น 5", () => {
  assert.equal(LOOT_PRIORITY_MS, 10_000);
  assert.equal(RECONNECT_WINDOW_SECONDS, 30);
});

test("ชื่อข้อความไม่ซ้ำกัน", () => {
  const names = [...Object.values(C2S), ...Object.values(S2C)];
  assert.equal(new Set(names).size, names.length);
});
