// (แชมป์ 1.2.8 · 14 ธันวาคม 2026) ปุ่มลัดไม่หายเมื่อกดแล้วปล่อยภายในเฟรมยาว
// ใช้คลาส Key ตัวจริงของ Phaser 4.2.1 (โหลดจากไฟล์ใน src ของแพ็กเกจ) เพื่อจำลองคิวปุ่มของเฟรมยาว: กดลงแล้วปล่อยก่อนฉากได้อ่าน
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { KEY_DOWN_EVENT, KeyTaps, type TapKey } from "../src/logic/key-taps.ts";

const require = createRequire(import.meta.url);
const phaserRoot = path.dirname(require.resolve("phaser/package.json"));
const fromPhaser = (file: string) => require(path.join(phaserRoot, file));

type PhaserKey = TapKey & { onDown(e: object): void; onUp(e: object): void; isDown: boolean };
const Key = fromPhaser("src/input/keyboard/keys/Key.js") as new (plugin: object, keyCode: number) => PhaserKey;
const JustDown = fromPhaser("src/input/keyboard/keys/JustDown.js") as (key: PhaserKey) => boolean;
const Events = fromPhaser("src/input/keyboard/events") as { DOWN: string };

let stamp = 0;
const ev = () => ({ timeStamp: ++stamp, altKey: false, ctrlKey: false, shiftKey: false, metaKey: false, location: 0 });
/** แตะ: กดลงแล้วปล่อยในเฟรมเดียวกัน (Phaser ประมวลผลทั้งสองเหตุการณ์ก่อนฉากเรียก update) */
const tap = (k: PhaserKey) => {
  k.onDown(ev());
  k.onUp(ev());
};

test("ชื่อเหตุการณ์กดลงตรงกับ Phaser.Input.Keyboard.Events.DOWN", () => {
  assert.equal(KEY_DOWN_EVENT, Events.DOWN);
});

test("กดแล้วปล่อยในเฟรมเดียว: JustDown ไม่เห็น (บั๊ก 1.2-c1) แต่ KeyTaps เห็นครั้งเดียว", () => {
  const three = new Key({}, 51);
  const taps = new KeyTaps<string>();
  taps.watch("3", three);
  tap(three);
  assert.equal(JustDown(three), false, "Key.onUp ล้าง _justDown: นี่คือเหตุที่ปุ่มหาย");
  taps.beginFrame();
  assert.equal(taps.take("3"), true);
  assert.equal(taps.take("3"), false, "หยิบได้ครั้งเดียวต่อการกด");
});

test("กดในเฟรมปกติ (ปล่อยเฟรมถัดไป) ยังนับครั้งเดียว", () => {
  const q = new Key({}, 81);
  const taps = new KeyTaps<string>();
  taps.watch("Q", q);
  q.onDown(ev());
  taps.beginFrame();
  assert.deepEqual(taps.takeAll(new Set(["Q"])), ["Q"]);
  q.onUp(ev());
  taps.beginFrame();
  assert.deepEqual(taps.takeAll(new Set(["Q"])), [], "ปล่อยปุ่มไม่นับเป็นการกด");
});

test("กดค้าง (ปุ่มซ้ำของระบบ) นับครั้งเดียวจนกว่าจะปล่อย", () => {
  const shift = new Key({}, 16);
  const taps = new KeyTaps<string>();
  taps.watch("SHIFT", shift);
  shift.onDown(ev());
  shift.onDown(ev());
  shift.onDown(ev());
  taps.beginFrame();
  assert.equal(taps.take("SHIFT"), true);
  assert.equal(taps.take("SHIFT"), false);
  shift.onUp(ev());
  shift.onDown(ev());
  taps.beginFrame();
  assert.equal(taps.take("SHIFT"), true, "ปล่อยแล้วกดใหม่ = ครั้งใหม่");
});

test("แตะหลายปุ่มในเฟรมยาวเฟรมเดียว: แถบลัดได้ครบตามลำดับที่กด · ปุ่มอื่นยังหยิบแยกได้", () => {
  const keys = { "3": new Key({}, 51), "4": new Key({}, 52), Q: new Key({}, 81), ESC: new Key({}, 27) };
  const taps = new KeyTaps<string>();
  for (const [name, k] of Object.entries(keys)) taps.watch(name, k);
  tap(keys["4"]);
  tap(keys.ESC);
  tap(keys.Q);
  tap(keys["3"]);
  tap(keys["3"]);
  taps.beginFrame();
  assert.deepEqual(taps.takeAll(new Set(["1", "2", "3", "4", "5", "6", "7", "8", "Q"])), ["4", "Q", "3", "3"]);
  assert.equal(taps.take("ESC"), true);
  assert.equal(taps.take("ESC"), false);
});

test("การกดที่เข้ามาหลังเริ่มเฟรมรอเฟรมถัดไป · ที่ไม่มีใครหยิบทิ้งตอนเริ่มเฟรมใหม่ (ไม่ทำงานทีหลัง)", () => {
  const f = new Key({}, 70);
  const taps = new KeyTaps<string>();
  taps.watch("F", f);
  taps.beginFrame();
  tap(f);
  assert.equal(taps.take("F"), false, "ยังไม่ถึงเฟรมของมัน");
  taps.beginFrame();
  // เฟรมนี้ไม่มีใครอ่าน F (เช่น อยู่ในเมือง) → เฟรมถัดไปต้องไม่เห็น
  taps.beginFrame();
  assert.equal(taps.take("F"), false);
});

test("clear ล้างการกดที่รออยู่ (ฉากเริ่มใหม่)", () => {
  const m = new Key({}, 77);
  const taps = new KeyTaps<string>();
  taps.watch("M", m);
  tap(m);
  taps.clear();
  taps.beginFrame();
  assert.equal(taps.take("M"), false);
});
