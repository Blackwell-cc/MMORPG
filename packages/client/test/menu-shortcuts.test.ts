import assert from "node:assert/strict";
import { test } from "node:test";
import { MENU_KEYS, menuShortcut, menuKeyHint } from "../src/logic/menu-shortcuts.ts";
import { SKILL_KEYS } from "../src/logic/warrior-skills.ts";

const base = {
  code: "KeyI", defaultPrevented: false, repeat: false, isComposing: false,
  ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
};

test("HUD and physical keys use the same map, including Thai layout", () => {
  assert.deepEqual(MENU_KEYS, { bag: "I", skills: "K", quest: "J", map: "M", party: "P", character: "C" });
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
