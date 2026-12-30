// (G18.92 แชมป์ 25 ธ.ค.) ป้ายชื่อผู้เล่นเก็บความกว้างข้อความไว้เหมือนป้ายมอน (ไม่ measureText ทุกคนทุกเฟรม)
// กุญแจครบ: ฟอนต์ (น้ำหนัก ขนาด ตระกูล) สี ข้อความที่วาด (เลเวล ชื่อ) · ฟอนต์เว็บโหลดเสร็จ = วัดใหม่ · ภาพป้ายเหมือนเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TextWidths } from "../src/art/world/text-widths.ts";

const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const body = (name: string): string => new RegExp(`\\n  (?:private )?${name}\\([\\s\\S]*?\\n  \\}\\n`).exec(world)?.[0] ?? "";

/** ctx ปลอม: ความกว้างขึ้นกับฟอนต์และข้อความ · loaded = ฟอนต์เว็บมาแล้ว (ก่อนมาใช้ฟอนต์สำรองที่กว้างต่างกัน) */
function fakeCtx() {
  const state = { font: "10px sans-serif", loaded: false, calls: 0 };
  const ctx = {
    get font() { return state.font; },
    set font(v: string) { state.font = v; },
    measureText(text: string) {
      state.calls++;
      const size = Number(/([\d.]+)px/.exec(state.font)?.[1] ?? 10);
      const weight = state.font.startsWith("600") ? 1.1 : 1;
      return { width: [...text].length * size * weight * (state.loaded ? 0.55 : 0.6) } as TextMetrics;
    },
  };
  return { ctx, state };
}

/** document.fonts ปลอม: ส่งเหตุการณ์ loadingdone ได้ */
function fakeFonts() {
  const listeners = new Map<string, Set<() => void>>();
  return {
    addEventListener(type: string, fn: () => void) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type)!.add(fn); },
    removeEventListener(type: string, fn: () => void) { listeners.get(type)?.delete(fn); },
    fire(type: string) { for (const fn of listeners.get(type) ?? []) fn(); },
    count(type: string) { return listeners.get(type)?.size ?? 0; },
  };
}

const FONT = (size: number) => `600 ${size}px "Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif`;
const plate = (level: number, name: string) => `Lv. ${level}  ${name}`;

test("ความกว้างเท่ากับวัดตรงทุกเฟรม แต่วัดจริงครั้งเดียวต่อแบบ (30 คน 120 เฟรม)", () => {
  const { ctx, state } = fakeCtx();
  const widths = new TextWidths();
  const names = Array.from({ length: 30 }, (_, i) => (i % 3 ? `Player${i}` : `นักรบ${i}`));
  for (let f = 0; f < 120; f++) {
    for (const [i, name] of names.entries()) {
      const level = 5 + (f >= 60 && i === 7 ? 1 : 0);
      const cached = widths.width(ctx, FONT(18 / 1.23), plate(level, name), "#fffaf0");
      const before = state.calls;
      ctx.font = FONT(18 / 1.23);
      const direct = ctx.measureText(plate(level, name)).width;
      state.calls = before;
      assert.equal(cached, direct, `เฟรม ${f} คน ${i}`);
    }
  }
  // 30 ชื่อ + เลเวลใหม่ของคนที่ 8 = 31 ครั้ง (เดิม 3600 ครั้ง)
  assert.equal(state.calls, 31);
  assert.equal(widths.measured, 31);
});

test("กุญแจครบ: ชื่อ เลเวล สี ข้อความปาร์ตี้/กิลด์ และฟอนต์ เปลี่ยนอย่างใดก็วัดใหม่", () => {
  const { ctx } = fakeCtx();
  const widths = new TextWidths();
  const base = widths.width(ctx, FONT(14), plate(9, "Aster"), "#fffaf0");
  const variants: Array<[string, () => number]> = [
    ["เลเวล", () => widths.width(ctx, FONT(14), plate(10, "Aster"), "#fffaf0")],
    ["ชื่อ", () => widths.width(ctx, FONT(14), plate(9, "Asterix"), "#fffaf0")],
    ["ข้อความกิลด์", () => widths.width(ctx, FONT(14), `${plate(9, "Aster")}  [Guild]`, "#fffaf0")],
    ["สี", () => widths.width(ctx, FONT(14), plate(9, "Aster"), "#d1fbff")],
    ["ขนาดฟอนต์", () => widths.width(ctx, FONT(15), plate(9, "Aster"), "#fffaf0")],
    ["น้ำหนักฟอนต์", () => widths.width(ctx, FONT(14).replace("600", "500"), plate(9, "Aster"), "#fffaf0")],
    ["ตระกูลฟอนต์", () => widths.width(ctx, FONT(14).replace('"Prompt", ', ""), plate(9, "Aster"), "#fffaf0")],
  ];
  for (const [what, run] of variants) {
    const n = widths.measured;
    run();
    assert.equal(widths.measured, n + 1, `${what} ต้องวัดใหม่`);
  }
  assert.notEqual(widths.width(ctx, FONT(14), plate(10, "Aster"), "#fffaf0"), base, "Lv. 10 กว้างกว่า Lv. 9");
  // ซ้ำแบบเดิม = ไม่วัด
  const n = widths.measured;
  widths.width(ctx, FONT(14), plate(9, "Aster"), "#fffaf0");
  assert.equal(widths.measured, n);
});

test("ฟอนต์เว็บโหลดเสร็จ: ล้างแล้ววัดใหม่ด้วยฟอนต์จริง · เลิกฟังแล้วไม่ล้าง", () => {
  const { ctx, state } = fakeCtx();
  const fonts = fakeFonts();
  const widths = new TextWidths();
  const off = widths.watch(fonts);
  assert.equal(fonts.count("loadingdone"), 1);
  const early = widths.width(ctx, FONT(14), plate(5, "นักรบ"));
  state.loaded = true;
  // ยังไม่มีเหตุการณ์: ค่าเดิม (ฟอนต์สำรอง)
  assert.equal(widths.width(ctx, FONT(14), plate(5, "นักรบ")), early);
  fonts.fire("loadingdone");
  assert.equal(widths.size, 0);
  const late = widths.width(ctx, FONT(14), plate(5, "นักรบ"));
  ctx.font = FONT(14);
  assert.equal(late, ctx.measureText(plate(5, "นักรบ")).width, "หลังโหลด = วัดด้วยฟอนต์จริง");
  assert.notEqual(late, early);
  off();
  assert.equal(fonts.count("loadingdone"), 0);
  fonts.fire("loadingdone");
  assert.equal(widths.size, 1, "เลิกฟังแล้ว");
  assert.doesNotThrow(() => new TextWidths().watch(undefined)());
});

test("ตอนวัดตั้ง ctx.font เป็นฟอนต์ที่วัด · ที่เก็บไม่โตเกินขีด", () => {
  const { ctx, state } = fakeCtx();
  const widths = new TextWidths(4);
  widths.width(ctx, FONT(12), "a");
  assert.equal(state.font, FONT(12));
  for (let i = 0; i < 10; i++) widths.width(ctx, FONT(12), "x" + i);
  assert.ok(widths.size <= 4);
});

test("ต่อสายใน world.ts: ป้ายผู้เล่นใช้ที่เก็บเดียวกับป้ายมอน ฟังฟอนต์โหลด ภาพป้ายเหมือนเดิม", () => {
  const plates = body("drawNameplates");
  assert.ok(plates, "หา drawNameplates ไม่เจอ");
  assert.doesNotMatch(plates, /measureText/, "ไม่วัดตรงทุกเฟรมแล้ว");
  // (G11.85) กว้างเท่าบรรทัดที่กว้างกว่าระหว่างชื่อกับกิลด์ คิดที่เดียว (plateWidth)
  assert.match(plates, /width: this\.plateWidth\(ctx, p\) \* s,/);
  assert.match(body("plateWidth"), /this\.labelWidth\(ctx, nameplateText\(p\), 18 \* k, PLATE_TEXT_COLOUR\)\) \+ 10 \* k\)/);
  // ctx.font ยังตั้งก่อนจัดป้าย: สถานะ canvas หลังป้ายเหมือนเดิมแม้ไม่ได้วัด
  assert.match(plates, /ctx\.font = `600 \$\{18 \* k\}px \$\{NAME_FONT\}`;\s*\n\s*plates = list\.map/);
  // ฟอนต์ในกุญแจ = ฟอนต์ที่วาด (v34Text ใช้ 600 ขนาด ตระกูล NAME_FONT) · สีเดียวกับที่วาด
  assert.match(body("labelWidth"), /this\.labelWidths\.width\(ctx, plateFont\(size\), text, colour\)/);
  assert.match(world, /function plateFont\(size: number, weight: number = 600\): string \{\s*\n\s*return `\$\{weight\} \$\{size\}px \$\{NAME_FONT\}`;/);
  assert.match(world, /function v34Text\([^)]*\): void \{\s*\n\s*ctx\.font = plateFont\(size, weight\);/);
  assert.match(body("drawNameplate"), /v34Text\(ctx, nameplateText\(p\), x, y - 160 \* k, 18 \* k, 5 \* k, PLATE_TEXT_COLOUR\);/);
  assert.match(world, /const PLATE_TEXT_COLOUR = "#fffaf0";/, "สีเดิมของ v34Text");
  assert.match(world, /color = "#fffaf0", weight\?: number\): void/);
  // ป้ายผู้เล่นในการจัดป้ายมอนและการหลบของตัวเลข และที่วางข้อความแชตบนหัว (G11.41) ใช้กุญแจเดียวกัน (ไม่วัดซ้ำเป็นอีกแบบ)
  assert.equal((world.match(/this\.plateWidth\((?:this\.)?ctx, p\)/g) ?? []).length, 4);
  assert.equal((world.match(/labelWidth\([^)]*nameplateText\(p\)/g) ?? []).length, 1, "วัดชื่อที่ plateWidth ที่เดียว");
  assert.doesNotMatch(world, /labelWidth\([^)]*nameplateText\(p\), 18 \* k\)/);
  // ฟังฟอนต์โหลดตอนสร้างโลก เลิกฟังตอนทิ้ง
  assert.match(world, /this\.offFonts = this\.labelWidths\.watch\(document\.fonts\);/);
  assert.match(body("destroy"), /this\.offFonts\(\);/);
  assert.match(world, /private readonly labelWidths = new TextWidths\(\);/);
});
