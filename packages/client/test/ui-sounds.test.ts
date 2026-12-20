import { test } from "node:test";
import assert from "node:assert/strict";
import { pressSound, quietDialog, type PressNode } from "../src/ui/ui-sounds.ts";

const n = (tag: string, className = "", role: string | null = null, extra: Partial<PressNode> = {}): PressNode => ({ tag, role, className, ...extra });

test("(G16.48) ปุ่มทั่วไปได้ click · แท็บ หมวด ช่องไอเทมได้ uiTab", () => {
  assert.equal(pressSound([n("span"), n("button", "d2-btn d2-abs d2-skin"), n("section", "d2-panel", "dialog")]), "click");
  assert.equal(pressSound([n("button", "set-tab chosen", "tab")]), "uiTab");
  assert.equal(pressSound([n("button", "chat-a-tab on")]), "uiTab");
  assert.equal(pressSound([n("button", "d2-btn d2-abs v88-cat d2-skin")]), "uiTab");
  assert.equal(pressSound([n("img"), n("div", "v88-slot"), n("div", "v88-slots d2-abs")]), "uiTab");
  assert.equal(pressSound([n("button", "snd-switch", "switch")]), "click");
});

test("(G16.48) แถบสกิลเงียบ · ปุ่มที่กดไม่ได้เงียบ · คลิกพื้นหลังเงียบ", () => {
  assert.equal(pressSound([n("button", "ahud-hit"), n("div", "ahud-anchor ahud-hotbar"), n("div", "ahud")]), undefined);
  assert.equal(pressSound([n("button", "d2-btn", null, { disabled: true })]), undefined);
  assert.equal(pressSound([n("div", "v88-slots"), n("section", "d2-panel", "dialog")]), undefined);
  assert.equal(pressSound([n("button", "x", null, { quiet: true })]), undefined);
  assert.equal(pressSound([n("canvas")]), undefined);
});

test("(G16.48) หน้าต่างที่ไม่มีเสียงเปิดปิด", () => {
  assert.equal(quietDialog("tdlg v71-skin"), true);
  assert.equal(quietDialog("tboard-frame v71-skin"), true);
  assert.equal(quietDialog("tboard-frame hwin-frame v71-skin"), false);
  assert.equal(quietDialog("v88-pop"), true);
  assert.equal(quietDialog("nm-root"), true, "หน้าตั้งชื่อ");
  assert.equal(quietDialog("bg-root"), true, "หน้ารหัสเชิญ");
  assert.equal(quietDialog("d2-panel v88-bag"), false);
  assert.equal(quietDialog("wmap", true), true);
});
