// กติกาชื่อตัวละคร G1.2 (แชมป์ 16 ธันวาคม 2026) · ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าตั้งชื่อของทีมหน้าจอ
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizePlayerName,
  PLAYER_NAME_MAX,
  PLAYER_NAME_MAX_CODE_POINTS,
  playerNameCodePoints,
  playerNameKey,
  playerNameLength,
  playerNameProblem,
} from "../../src/rules/player-name.ts";

test("จัดรูป: ตัดช่องว่างหัวท้าย ช่องว่างข้างในเหลือ 1 ช่อง (รวมแท็บ ขึ้นบรรทัด ช่องว่างไม่ตัด) และ NFC", () => {
  assert.equal(normalizePlayerName("  Aster   Blade \t"), "Aster Blade");
  assert.equal(normalizePlayerName("นัก\n ล่า"), "นัก ล่า");
  assert.equal(normalizePlayerName("Café"), "Café");
});

test("ความยาวนับตัวที่เห็น: สระบน สระล่าง วรรณยุกต์ไทยไม่นับ · จุดรหัสนับทุกตัว", () => {
  assert.equal(playerNameLength("ผู้กล้า"), 4);
  assert.equal(playerNameCodePoints("ผู้กล้า"), 7);
  assert.equal(playerNameLength("น้ำใจ"), 4, "สระอำ (U+0E33) นับ ไม้โท (U+0E49) ไม่นับ");
  assert.equal(playerNameLength("กั กิ กี กึ กื กุ กู กฺ ก็ ก่ ก้ ก๊ ก๋ ก์ กํ ก๎"), 16 + 15, "ทุกเครื่องหมายในช่วงที่ตัดสินไม่นับ");
  assert.equal(playerNameLength("  Aster  "), 5);
  assert.equal(playerNameLength("Cafe\u0301"), 4, "NFC แล้วเหลือ 4 ตัว");
  assert.deepEqual([PLAYER_NAME_MAX, PLAYER_NAME_MAX_CODE_POINTS], [16, 32]);
});

test("ชื่อไทยเครื่องหมายเยอะแต่เห็นไม่เกิน 16 ตัว = ผ่าน · เกิน 32 จุดรหัส = too-long แม้เห็นไม่ถึง 16", () => {
  const long = "ผู้ยิ่งใหญ่แห่งทุ่งหญ้า";
  assert.deepEqual([playerNameLength(long), playerNameCodePoints(long)], [14, 23]);
  assert.equal(playerNameProblem(long), undefined);
  const fits = "กี่".repeat(10) + "ก";
  assert.deepEqual([playerNameLength(fits), playerNameCodePoints(fits)], [11, 31]);
  assert.equal(playerNameProblem(fits), undefined);
  const cap = "กี่".repeat(10) + "กี";
  assert.deepEqual([playerNameLength(cap), playerNameCodePoints(cap)], [11, 32]);
  assert.equal(playerNameProblem(cap), undefined, "32 จุดรหัสพอดี ผ่าน");
  const over = "กี่".repeat(11);
  assert.deepEqual([playerNameLength(over), playerNameCodePoints(over)], [11, 33]);
  assert.equal(playerNameProblem(over), "too-long");
  assert.equal(playerNameProblem("ก".repeat(16) + "่"), undefined, "16 ตัว + วรรณยุกต์ = ยังเห็น 16");
  assert.equal(playerNameProblem("ก".repeat(17)), "too-long");
});

test("ปัญหา: ว่าง · ยาวเกิน 16 · ตัวอักษรต้องห้าม · ผ่านได้ทั้งไทย อังกฤษ ตัวเลข ช่องว่าง - _ .", () => {
  assert.equal(playerNameProblem(""), "empty");
  assert.equal(playerNameProblem("   \t "), "empty");
  assert.equal(playerNameProblem("a".repeat(16)), undefined);
  assert.equal(playerNameProblem("a".repeat(17)), "too-long");
  assert.equal(playerNameProblem("ก".repeat(16)), undefined);
  for (const ok of ["Aster", "นักล่า", "ผู้กล้า", "Hero_01", "Mr. Slime", "ดาบ-เงิน", "Ünïcødé"]) assert.equal(playerNameProblem(ok), undefined, ok);
  for (const bad of ["<b>", "a@b", "😀hero", "a/b", "name​", "...", "-_-", "ab\u0000"]) assert.equal(playerNameProblem(bad), "bad-chars", JSON.stringify(bad));
  assert.equal(playerNameProblem("<" + "a".repeat(20)), "bad-chars", "ตัวอักษรต้องห้ามบอกก่อนยาวเกิน");
});

test("กุญแจชื่อซ้ำ: ไม่สนตัวพิมพ์และช่องว่าง", () => {
  assert.equal(playerNameKey(" ASTER  blade "), playerNameKey("aster blade"));
  assert.notEqual(playerNameKey("aster"), playerNameKey("aster2"));
  assert.equal(playerNameKey("ผู้กล้า"), "ผู้กล้า");
});
