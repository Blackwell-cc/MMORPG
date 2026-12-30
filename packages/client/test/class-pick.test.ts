// (G18.29 · แชมป์ ทีม H 19 ธ.ค. 2026) เลือก Warrior Mage Archer (ทดลอง) บนเบต้าออนไลน์: ลิงก์ระหว่างหน้าเกมกับหน้าเลือก
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_PARAMS, PICKER_PATH, classGameHref, hasClassChoice, needsClassPick, pickerHref, pickerUsesSharedServer } from "../src/logic/class-pick.ts";
import { fetchBetaInfo } from "../src/logic/invite-code.ts";
import { playerSlot } from "../src/logic/player-slot.ts";

test("G1 custom-port picker uses the existing account server and keeps its port on create", () => {
  assert.equal(pickerUsesSharedServer("?port=2821", false), true);
  assert.equal(classGameHref("?port=2821", "warrior", true), "/?port=2821&play=warrior&slot=picker-extra");
  assert.equal(pickerUsesSharedServer("", false), false);
  for (const value of ["0", "-1", "65536", "abc", "2821.5", ""]) {
    assert.equal(pickerUsesSharedServer("?port=" + value, false), false, value);
  }
  assert.equal(pickerUsesSharedServer("", true), true);
  assert.equal(pickerUsesSharedServer("", false, true), true);
});

test("หน้าเกมพาไปหน้าเลือกเฉพาะเมื่อเซิร์ฟเวอร์เปิดคลาสทดลองและลิงก์ยังไม่ระบุอาชีพ", () => {
  assert.equal(needsClassPick("", { trialClasses: true }), true);
  assert.equal(needsClassPick("?slot=2", { trialClasses: true }), true);
  for (const s of ["?play=warrior", "?mage=1", "?archer=1", "?slot=2&archer=1"]) assert.equal(needsClassPick(s, { trialClasses: true }), false, s);
  // ปิดสวิตช์ · เซิร์ฟเวอร์รุ่นก่อน (ไม่มีช่อง) · ถามไม่ได้ = เบต้าเดิม (Warrior ไม่ผ่านหน้าเลือก)
  assert.equal(needsClassPick("", { trialClasses: false }), false);
  assert.equal(needsClassPick("", {}), false);
  assert.equal(needsClassPick("", undefined), false);
  assert.deepEqual([...CLASS_PARAMS], ["play", "mage", "archer", "assassin", "cleric"]);
  assert.equal(hasClassChoice("?mage=0"), true, "มีชื่อค่าก็นับว่าเลือกแล้ว (กันวนกลับหน้าเลือก)");
});

test("ที่อยู่หน้าเลือกส่งค่าอื่นต่อ ตัดอาชีพเดิมออก", () => {
  assert.equal(pickerHref(""), PICKER_PATH);
  assert.equal(pickerHref("?slot=2&name=Bo"), `${PICKER_PATH}?slot=2&name=Bo`);
  assert.equal(pickerHref("?archer=1&slot=2"), `${PICKER_PATH}?slot=2`);
});

test("หน้าเลือกส่งกลับหน้าเกมพร้อมอาชีพ บนเซิร์ฟเวอร์เดียวกัน (ไม่มีพอร์ต) · ช่องสำรองแยกตามอาชีพ", () => {
  assert.equal(classGameHref("", "warrior"), "/?play=warrior");
  assert.equal(classGameHref("", "mage"), "/?mage=1");
  assert.equal(classGameHref("?port=2688&mage=1", "assassin"), "/?port=2688&assassin=1");
  assert.equal(classGameHref("?port=2696&mage=1", "cleric"), "/?port=2696&cleric=1");
  assert.equal(playerSlot("cleric=1"), "cleric.main.default");
  assert.equal(playerSlot("assassin=1"), "assassin.main.default");
  assert.equal(classGameHref("", "archer"), "/?archer=1");
  assert.equal(classGameHref("?mage=1&slot=2", "archer"), "/?slot=2&archer=1");
  assert.equal(classGameHref("", "archer", true), "/?archer=1&slot=picker-extra");
  // ปิดสวิตช์: กลับหน้าเกมแบบเดิม ไม่ใส่อาชีพ
  assert.equal(classGameHref(""), "/");
  assert.equal(classGameHref("?slot=2&archer=1"), "/?slot=2");
  // ช่องตัวละคร: Warrior ใช้ช่องเดิม · Mage/Archer มีช่องของตัวเอง · ช่องสำรองไม่ปนกัน
  const slot = (job: "warrior" | "mage" | "archer", extra = false) => playerSlot(classGameHref("", job, extra).slice(1));
  assert.deepEqual([slot("warrior"), slot("mage"), slot("archer")], ["", "mage.main.default", "archer.main.default"]);
  assert.deepEqual([slot("warrior", true), slot("mage", true), slot("archer", true)], ["picker-extra", "mage.picker-extra", "archer.picker-extra"]);
});

test("fetchBetaInfo อ่าน trialClasses เฉพาะ true · ไม่มีหรือ false = ไม่ใส่ (รูปแบบเดิม)", async () => {
  const reply = (body: unknown) => async () => ({ ok: true, status: 200, json: async () => body });
  assert.deepEqual(await fetchBetaInfo("http://x", reply({ beta: true, inviteRequired: true, version: "v", trialClasses: true })),
    { beta: true, inviteRequired: true, version: "v", trialClasses: true });
  assert.deepEqual(await fetchBetaInfo("http://x", reply({ beta: true, inviteRequired: true, version: "v", trialClasses: false })),
    { beta: true, inviteRequired: true, version: "v" });
  assert.deepEqual(await fetchBetaInfo("http://x", reply({ beta: true, inviteRequired: false, version: "v", trialClasses: "yes" })),
    { beta: true, inviteRequired: false, version: "v" });
});
