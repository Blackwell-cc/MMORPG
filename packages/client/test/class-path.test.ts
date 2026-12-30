// (แชมป์ G5.84 · 25 ธ.ค. 2026) หน้าเส้นทางอาชีพ: Warrior / Archer / Mage ตามลำดับเกม · สายถัดไปจากข้อมูลที่มี · ไม่มีข้อมูล = กำลังพัฒนา
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHOOSE_NOTE, IN_DEVELOPMENT, classBranches, classPaths, firstClassNote, type PathJob } from "../src/logic/class-path.ts";

const warrior: PathJob[] = [
  { id: "warrior", name: "นักรบ", english: "Warrior", tier: 1, text: "ดาบ" },
  { id: "berserker", name: "นักรบคลั่ง", english: "Berserker", tier: 2, from: "warrior" },
  { id: "fenrir", name: "ราชันเฟนริร์", english: "Fenrir King", tier: 3, from: "berserker" },
  { id: "lionKnight", name: "อัศวินราชสีห์", english: "Lion Knight", tier: 2, from: "warrior" },
];

test("G5.84 the three first classes come Warrior, Archer, Mage; a class without path data has no branches (shown as กำลังพัฒนา)", () => {
  const paths = classPaths({ warrior });
  assert.deepEqual(paths.map((p) => p.id), ["warrior", "archer", "mage", "assassin", "cleric"]);
  assert.equal(paths[0]!.name, "นักรบ");
  assert.equal(paths[0]!.text, "ดาบ");
  const mage = paths[2]!;
  assert.deepEqual([mage.name, mage.english, mage.text, mage.branches], ["Mage", "Mage", undefined, []], "ไม่แต่งชื่อไทยหรือคำอธิบาย");
  assert.equal(IN_DEVELOPMENT, "กำลังพัฒนา");
});

test("G5.84 next branches: every class 2 from class 1, each with its class 3 when there is one", () => {
  const b = classBranches(warrior);
  assert.deepEqual(b.map((x) => [x.second.id, x.third?.id]), [["berserker", "fenrir"], ["lionKnight", undefined]]);
  assert.deepEqual(classBranches([]), []);
});

test("G5.84 the choose button says why it cannot be pressed", () => {
  assert.match(CHOOSE_NOTE.trainer, /ครูนาเดีย/);
  assert.match(CHOOSE_NOTE.level, /Lv 10/);
});

test("G5.90 class 1 on the picture map: a Novice (or another first class) sees the change level, never อาชีพปัจจุบัน", () => {
  assert.equal(firstClassNote("novice", "warrior"), "เปลี่ยนได้ที่ Lv. 10");
  assert.equal(firstClassNote("warrior", "archer"), "เปลี่ยนได้ที่ Lv. 10");
  assert.equal(firstClassNote("archer", "archer"), "อาชีพปัจจุบัน");
  // เซฟเก่าและหน้าทดลองที่ไม่มีรหัสอาชีพแรก: ข้อความเดิมของผังสกิล
  assert.equal(firstClassNote(undefined, "warrior"), "อาชีพปัจจุบัน");
  assert.equal(firstClassNote("hunter-trainee", "warrior"), "อาชีพปัจจุบัน");
});
