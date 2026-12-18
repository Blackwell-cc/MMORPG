import assert from "node:assert/strict";
import { test } from "node:test";
import { MENU_KEYS, menuShortcut, menuKeyHint } from "../src/logic/menu-shortcuts.ts";

const base = {
  code: "KeyI", defaultPrevented: false, repeat: false, isComposing: false,
  ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
};

test("HUD and physical keys use the same map, including Thai layout", () => {
  assert.deepEqual(MENU_KEYS, { bag: "I", skills: "K", quest: "J", map: "M", party: "P" });
  for (const [action,key] of Object.entries(MENU_KEYS)) {
    assert.equal(menuKeyHint(action), key);
    assert.equal(menuShortcut({...base, code:"Key"+key}), action);
  }
  assert.equal(menuKeyHint("locked"), undefined);
  assert.equal(menuShortcut({...base,code:"KeyQ"}), undefined);
});

test("leave held keys, IME composition and browser commands alone", () => {
  for (const flag of ["defaultPrevented","repeat","isComposing","ctrlKey","metaKey","altKey","shiftKey"]) {
    assert.equal(menuShortcut({...base, [flag]:true}), undefined, flag);
  }
});
