// (G14.17 แชมป์ 2 ม.ค. 2027) กำลังพิมพ์ในช่อง: ตัวเลขและตัวอักษรไม่ถึงเกม · ปุ่มปิดหน้าต่างและปล่อยปุ่มยังถึง
import { test } from "node:test";
import assert from "node:assert/strict";
import { guardTyping, textField, typingKey } from "../src/logic/typing-guard.ts";

test("รู้จักช่องพิมพ์ทุกแบบ และไม่ยุ่งกับปุ่ม ช่องติ๊ก แถบเลื่อน", () => {
  for (const t of [{ tagName: "INPUT", type: "text" }, { tagName: "INPUT", type: "search" }, { tagName: "INPUT", type: "number" }, { tagName: "INPUT" }, { tagName: "TEXTAREA" }, { tagName: "DIV", isContentEditable: true }]) assert.ok(textField(t), JSON.stringify(t));
  for (const t of [null, undefined, {}, { tagName: "BODY" }, { tagName: "CANVAS" }, { tagName: "BUTTON" }, { tagName: "INPUT", type: "checkbox" }, { tagName: "INPUT", type: "range" }]) assert.ok(!textField(t), JSON.stringify(t));
});

test("เฉพาะปุ่มที่พิมพ์หรือลบตัวอักษร รวมไทยและเลขไทย", () => {
  for (const k of ["5", "0", "w", "E", "ก", "๕", " ", "Backspace", "Delete"]) assert.ok(typingKey(k), k);
  for (const k of ["Escape", "Enter", "Tab", "ArrowUp", "F9", "Shift"]) assert.ok(!typingKey(k), k);
});

test("หยุดที่ document ก่อนถึง window และถอดออกได้", () => {
  let on: ((e: unknown) => void) | undefined;
  const doc = { addEventListener: (_: string, f: never) => (on = f), removeEventListener: (_: string, f: never) => { if (on === f) on = undefined; } };
  const off = guardTyping(doc as never);
  const press = (key: string, target: unknown) => { let stopped = false; on!({ key, target, stopPropagation: () => (stopped = true) }); return stopped; };
  const field = { tagName: "INPUT", type: "text" };
  assert.ok(press("5", field));
  assert.ok(!press("Escape", field));
  assert.ok(!press("5", { tagName: "CANVAS" }), "ไม่ได้พิมพ์อยู่: เลขใช้สกิลตามปกติ");
  off();
  assert.equal(on, undefined);
});
