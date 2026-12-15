// กติกาชื่อตัวละคร G1.2 (แชมป์ 16 ธันวาคม 2026) · ใช้ร่วมกันทั้งเซิร์ฟเวอร์และหน้าตั้งชื่อของทีมหน้าจอ
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePlayerName, PLAYER_NAME_MAX, playerNameKey, playerNameLength, playerNameProblem } from "../../src/rules/player-name.ts";

test("จัดรูป: ตัดช่องว่างหัวท้าย ช่องว่างข้างในเหลือ 1 ช่อง (รวมแท็บ ขึ้นบรรทัด ช่องว่างไม่ตัด) และ NFC", () => {
  assert.equal(normalizePlayerName("  Aster   Blade \t"), "Aster Blade");
  assert.equal(normalizePlayerName("นัก\n ล่า"), "นัก ล่า");
  assert.equal(normalizePlayerName("Café"), "Café");
});

test("ความยาวนับจุดรหัสหลังจัดรูป: สระและวรรณยุกต์ไทยนับตัวละ 1", () => {
  assert.equal(playerNameLength("ผู้กล้า"), 7);
  assert.equal(playerNameLength("  Aster  "), 5);
  assert.equal(playerNameLength("Café"), 4);
  assert.equal(PLAYER_NAME_MAX, 16);
});

test("ปัญหา: ว่าง · ยาวเกิน 16 · ตัวอักษรต้องห้าม · ผ่านได้ทั้งไทย อังกฤษ ตัวเลข ช่องว่าง - _ .", () => {
  assert.equal(playerNameProblem(""), "empty");
  assert.equal(playerNameProblem("   \t "), "empty");
  assert.equal(playerNameProblem("a".repeat(16)), undefined);
  assert.equal(playerNameProblem("a".repeat(17)), "too-long");
  assert.equal(playerNameProblem("ก".repeat(16)), undefined);
  assert.equal(playerNameProblem("ผู้กล้าแห่งทุ่งหญ้า"), "too-long", "ผู้กล้าแห่งทุ่งหญ้า = 19 จุดรหัส");
  for (const ok of ["Aster", "นักล่า", "ผู้กล้า", "Hero_01", "Mr. Slime", "ดาบ-เงิน", "Ünïcødé"]) assert.equal(playerNameProblem(ok), undefined, ok);
  for (const bad of ["<b>", "a@b", "😀hero", "a/b", "name​", "...", "-_-", "ab\u0000"]) assert.equal(playerNameProblem(bad), "bad-chars", JSON.stringify(bad));
  assert.equal(playerNameProblem("<" + "a".repeat(20)), "bad-chars", "ตัวอักษรต้องห้ามบอกก่อนยาวเกิน");
});

test("กุญแจชื่อซ้ำ: ไม่สนตัวพิมพ์และช่องว่าง", () => {
  assert.equal(playerNameKey(" ASTER  blade "), playerNameKey("aster blade"));
  assert.notEqual(playerNameKey("aster"), playerNameKey("aster2"));
  assert.equal(playerNameKey("ผู้กล้า"), "ผู้กล้า");
});
