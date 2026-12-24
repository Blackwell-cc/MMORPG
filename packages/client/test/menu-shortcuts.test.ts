import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { MENU_KEYS, menuShortcut, menuKeyHint } from "../src/logic/menu-shortcuts.ts";
import { SKILL_KEYS } from "../src/logic/warrior-skills.ts";

const base = {
  code: "KeyI", defaultPrevented: false, repeat: false, isComposing: false,
  ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
};

test("HUD and physical keys use the same map, including Thai layout", () => {
  assert.deepEqual(MENU_KEYS, { bag: "I", skills: "K", quest: "J", map: "M", party: "P", character: "C", auto: "Z" });
  for (const [action,key] of Object.entries(MENU_KEYS)) {
    assert.equal(menuKeyHint(action), key);
    assert.equal(menuShortcut({...base, code:"Key"+key}), action);
  }
  assert.equal(menuKeyHint("locked"), undefined);
  assert.equal(menuShortcut({...base,code:"KeyQ"}), undefined);
});

// (G15.30) C opens the character page: the physical key, so a Thai layout (C key types แ) still works
test("C is the character page and no other game key uses it", () => {
  assert.equal(menuShortcut({...base, code:"KeyC"}), "character");
  assert.equal(menuKeyHint("character"), "C");
  for (const [key] of SKILL_KEYS) assert.notEqual(key, "C", "Warrior skill key");
  const keys = Object.values(MENU_KEYS);
  assert.equal(new Set(keys).size, keys.length, "menu keys are unique");
  for (const flag of ["repeat","ctrlKey","metaKey","altKey","shiftKey","isComposing","defaultPrevented"]) {
    assert.equal(menuShortcut({...base, code:"KeyC", [flag]:true}), undefined, flag);
  }
});

test("leave held keys, IME composition and browser commands alone", () => {
  for (const flag of ["defaultPrevented","repeat","isComposing","ctrlKey","metaKey","altKey","shiftKey"]) {
    assert.equal(menuShortcut({...base, [flag]:true}), undefined, flag);
  }
});

const read = (f: string) => fs.readFileSync(path.resolve(import.meta.dirname, "..", f), "utf8").replace(/\r\n/g, "\n");

// (G2.15 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) Z เปิด/ปิด AUTO เหมือนกดปุ่ม AUTO · ไม่ทำงานตอนพิมพ์แชต
test("G2.15 Z is the AUTO button: physical key, no other game key, not while typing, labelled on the button", () => {
  assert.equal(menuShortcut({...base, code:"KeyZ"}), "auto");
  for (const [key] of SKILL_KEYS) assert.notEqual(key, "Z", "Warrior skill key");
  for (const flag of ["repeat","ctrlKey","metaKey","altKey","shiftKey","isComposing"]) {
    assert.equal(menuShortcut({...base, code:"KeyZ", [flag]:true}), undefined, flag);
  }
  const scene = read("src/scenes/FieldScene.ts");
  // ช่องพิมพ์ (แชต) ตรวจก่อน แล้วค่อยส่งให้ AUTO · ไม่ส่งต่อให้ HUD เปิดหน้าต่าง
  assert.match(scene, /target\.closest\("input,textarea,select,\[contenteditable\],\[role=textbox\]"\)\) return;\n    e\.preventDefault\(\);\n[^\n]*\n    if \(action === "auto"\) return void this\.auto\.press\(\);/);
  assert.match(read("src/scenes/auto-control.ts"), /press\(\) \{ this\.toggle\(false\); \}/);
  const hud = read("src/art/hud/art-hud.ts");
  assert.match(hud, /auto\.addEventListener\("click", \(\) => this\.autoHandler\?\.\(false\)\);/, "the button and Z take the same path");
  assert.match(hud, /P\.box\(a\.x - 2, a\.y - 5, zw, 24, 6, CREAM, INK\);\n    P\.num\(MENU_KEYS\.auto, a\.x - 2 \+ zw \/ 2, a\.y \+ 7, 18, INK\);/);
  assert.match(hud, /aria-keyshortcuts", MENU_KEYS\.auto/);
});
