// (แชมป์ G15.5) ค่าเสียงแบบ B: อ่านค่าในเครื่องอย่างปลอดภัย แยกกลุ่ม สวิตช์แยกจากระดับ ?mute=1 เงียบเสมอ
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  groupVolume,
  parseSoundSettings,
  SOUND_DEFAULTS,
  SOUND_KEY,
  soundGroup,
  SoundStore,
} from "../src/logic/sound-settings.ts";

function memory(initial?: string): { getItem(k: string): string | null; setItem(k: string, v: string): void; data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(SOUND_KEY, initial);
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

test("parseSoundSettings: ไม่มีค่า/ค่าเสีย ใช้ค่าเริ่มต้น · บีบ 0–100 ทีละช่อง · ปัดเป็นจำนวนเต็ม", () => {
  assert.deepEqual(parseSoundSettings(null), SOUND_DEFAULTS);
  assert.deepEqual(parseSoundSettings("{not json"), SOUND_DEFAULTS);
  assert.deepEqual(parseSoundSettings("[1,2]"), SOUND_DEFAULTS);
  const v = parseSoundSettings(JSON.stringify({ on: false, master: 140, combat: -5, steps: "35.6", pickup: "abc" }));
  assert.deepEqual(v, { on: false, master: 100, combat: 0, steps: 36, pickup: SOUND_DEFAULTS.pickup });
  assert.equal(parseSoundSettings(JSON.stringify({ on: "yes" })).on, SOUND_DEFAULTS.on);
});

test("soundGroup: ฝีเท้า · เก็บของ/ของตก/เลเวลอัป · ที่เหลือ (รวมโจมตีของมอนและท่าใหม่) เป็นต่อสู้และสกิล", () => {
  assert.equal(soundGroup("step"), "steps");
  for (const k of ["collect", "softDrop", "levelUp", "buy", "sell", "potion", "quest", "deny", "warp", "talk", "questAccept", "click", "uiOpen", "uiClose", "uiTab", "equip"]) assert.equal(soundGroup(k), "pickup", k);
  assert.equal(soundGroup("dash"), "combat");
  for (const k of ["basic", "sweep", "basicHit", "sweepHit", "charge", "slamWind", "slamLand", "warriorHurt", "death", "someNewSkill"]) {
    assert.equal(soundGroup(k), "combat", k);
  }
});

test("groupVolume: เสียงรวม × กลุ่ม · ปิดสวิตช์ = 0 แต่ค่าระดับยังอยู่", () => {
  const s = { on: true, master: 50, combat: 80, steps: 0, pickup: 100 };
  assert.equal(groupVolume(s, "combat"), 0.4);
  assert.equal(groupVolume(s, "steps"), 0);
  assert.equal(groupVolume({ ...s, on: false }, "pickup"), 0);
});

test("SoundStore: ปรับแล้วบันทึกในเครื่องและแจ้งผู้ฟัง · ปิดแล้วเปิดได้ระดับเดิม · คืนค่าเริ่มต้น", () => {
  const mem = memory();
  const store = new SoundStore(mem);
  const seen: number[] = [];
  const off = store.subscribe((v) => seen.push(v.steps));
  store.set({ steps: 35 });
  assert.equal(JSON.parse(mem.data.get(SOUND_KEY)!).steps, 35);
  assert.equal(store.lastGroup, "steps");
  store.set({ on: false });
  assert.equal(store.audible, false);
  store.set({ on: true });
  assert.equal(store.get().steps, 35, "เปิดใหม่ได้ระดับเดิม");
  store.set({ steps: 35 });
  assert.deepEqual(seen, [35, 35, 35], "ค่าเดิมไม่แจ้งซ้ำ");
  store.reset();
  assert.deepEqual(store.get(), SOUND_DEFAULTS);
  off();
  // โหลดหน้าใหม่ = อ่านจากเครื่องนี้
  store.set({ master: 0 });
  assert.equal(new SoundStore(mem).get().master, 0);
});

test("SoundStore: ลองฟังเล่นกลุ่มที่ปรับล่าสุด · ปิดสวิตช์หรือ ?mute=1 ไม่เล่น", () => {
  const played: string[] = [];
  const store = new SoundStore(memory());
  assert.equal(store.preview(), false, "ยังไม่มีฉากเกมลงทะเบียน");
  const off = store.setPlayer((g) => played.push(g));
  store.set({ pickup: 60 });
  assert.equal(store.preview(), true);
  store.set({ on: false });
  assert.equal(store.preview(), false);
  off();
  store.set({ on: true });
  assert.equal(store.preview(), false, "ฉากปิดแล้ว");
  assert.deepEqual(played, ["pickup"]);

  const muted = new SoundStore(memory(JSON.stringify({ on: true, master: 100 })), true);
  muted.setPlayer((g) => played.push(g));
  assert.equal(muted.audible, false);
  assert.equal(muted.preview(), false);
  assert.equal(muted.get().on, true, "?mute=1 ไม่แตะค่าที่บันทึก");
});

test("SoundStore: ที่เก็บในเครื่องใช้ไม่ได้ (โหมดส่วนตัว) ยังปรับได้ในรอบนี้", () => {
  const broken = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    },
  };
  const store = new SoundStore(broken);
  assert.deepEqual(store.get(), SOUND_DEFAULTS);
  store.set({ combat: 10 });
  assert.equal(store.get().combat, 10);
});
