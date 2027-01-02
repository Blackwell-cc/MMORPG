// (G15.86 owner, 2 Jan 2027) Order of the line above the menu buttons: players in the whole game, frame rate, delay. No monster count.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TH } from "../src/logic/text-th.ts";

test("players first, then frame rate, then delay", () => {
  assert.equal(TH.perf(24, 165.6, 30.7), "ผู้เล่นออนไลน์ 24 · เฟรมเรต 166 · หน่วง 31 ms");
  assert.equal(TH.perf(24, 165.6, 30.7, 114), "ผู้เล่นออนไลน์ 24 · เล่นใน 24 ชม. 114 · เฟรมเรต 166 · หน่วง 31 ms");
});
