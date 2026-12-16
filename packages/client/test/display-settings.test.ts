// (G15.16 · แชมป์) สวิตช์การแสดงผลในหน้าตั้งค่าแบบ A: อ่านค่า เก็บในเครื่อง คืนค่า และแจ้งผู้ฟัง
import { test } from "node:test";
import assert from "node:assert/strict";
import { DISPLAY_DEFAULTS, DISPLAY_KEYS, DISPLAY_STORAGE_KEY, DisplayStore, parseDisplaySettings } from "../src/logic/display-settings.ts";

class MemoryStorage {
  readonly data = new Map<string, string>();
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.data.set(k, v);
  }
}

test("display settings: everything on by default, bad or partial saves fall back per switch", () => {
  assert.deepEqual(DISPLAY_KEYS, ["playerNames", "damageNumbers", "targetName", "targetRing", "dodgeText"]);
  for (const k of DISPLAY_KEYS) assert.equal(DISPLAY_DEFAULTS[k], true);
  assert.deepEqual(parseDisplaySettings(null), DISPLAY_DEFAULTS);
  assert.deepEqual(parseDisplaySettings("{bad"), DISPLAY_DEFAULTS);
  assert.deepEqual(parseDisplaySettings("[1,2]"), DISPLAY_DEFAULTS);
  assert.deepEqual(parseDisplaySettings(JSON.stringify({ targetRing: false, dodgeText: "no", extra: 1 })), { ...DISPLAY_DEFAULTS, targetRing: false });
});

test("display store: all 8 on/off mixes of the 3 gameplay switches persist and reload independently", () => {
  for (let mask = 0; mask < 8; mask++) {
    const storage = new MemoryStorage();
    const a = new DisplayStore(storage);
    const want = { targetName: (mask & 1) > 0, targetRing: (mask & 2) > 0, dodgeText: (mask & 4) > 0 };
    a.set(want);
    const b = new DisplayStore(storage);
    assert.equal(b.on("targetName"), want.targetName, `mask ${mask}`);
    assert.equal(b.on("targetRing"), want.targetRing, `mask ${mask}`);
    assert.equal(b.on("dodgeText"), want.dodgeText, `mask ${mask}`);
    assert.equal(b.on("playerNames"), true);
    assert.equal(b.on("damageNumbers"), true);
  }
});

test("display store: listeners hear real changes only, reset turns everything back on and saves", () => {
  const storage = new MemoryStorage();
  const s = new DisplayStore(storage);
  const heard: boolean[] = [];
  const off = s.subscribe((v) => heard.push(v.dodgeText));
  s.set({ dodgeText: true });
  assert.deepEqual(heard, []);
  s.set({ dodgeText: false, playerNames: false });
  assert.deepEqual(heard, [false]);
  assert.equal(JSON.parse(storage.getItem(DISPLAY_STORAGE_KEY)!).playerNames, false);
  s.reset();
  assert.deepEqual(heard, [false, true]);
  assert.deepEqual(s.get(), DISPLAY_DEFAULTS);
  assert.deepEqual(JSON.parse(storage.getItem(DISPLAY_STORAGE_KEY)!), DISPLAY_DEFAULTS);
  off();
  s.set({ targetName: false });
  assert.equal(heard.length, 2);
  // เก็บไม่ได้ (โหมดส่วนตัว) ยังใช้ค่าในรอบนี้ได้
  const broken = new DisplayStore({ getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
  broken.set({ targetRing: false });
  assert.equal(broken.on("targetRing"), false);
});
