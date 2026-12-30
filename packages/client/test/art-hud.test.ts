import { test } from "node:test";
import assert from "node:assert/strict";
import {
  HUD_PERCENT,
  MINI_PORT,
  MINI_ZOOM,
  bagCardRows,
  coinsInBag,
  cooldownFace,
  cooldownKey,
  expText,
  facingFrom,
  formatCount,
  hudRail,
  hpText,
  mpText,
  hudScale,
  miniPoint,
  miniProjection,
  miniSourceRect,
  parseHudPercent,
  ratio,
  screenFactor,
  stepZoom,
} from "../src/art/hud/hud-math.ts";
import { TH } from "../src/logic/text-th.ts";

const COIN = "currency.coin";

test("HUD size: 85% by default, ?hud= and saved values clamp to 50–110 (G15.16) and keep in-range values", () => {
  assert.deepEqual(HUD_PERCENT, { default: 85, min: 50, max: 110, step: 5 });
  assert.equal(parseHudPercent(null), 85);
  assert.equal(parseHudPercent(""), 85);
  assert.equal(parseHudPercent("abc"), 85);
  assert.equal(parseHudPercent("100"), 100);
  assert.equal(parseHudPercent("50"), 50);
  assert.equal(parseHudPercent("45"), 50);
  assert.equal(parseHudPercent("0"), 50);
  assert.equal(parseHudPercent("400"), 110);
  // ค่าที่ผู้เล่นเคยจำไว้ในช่วงเดิม 75–110 ใช้ต่อได้ตามเดิม
  for (const old of [75, 80, 85, 90, 95, 100, 105, 110]) assert.equal(parseHudPercent(String(old)), old);
  // 13 ระดับทีละ 5
  const levels: number[] = [];
  for (let p = HUD_PERCENT.min; p <= HUD_PERCENT.max; p += HUD_PERCENT.step) levels.push(p);
  assert.equal(levels.length, 13);
  assert.equal((HUD_PERCENT.default - HUD_PERCENT.min) % HUD_PERCENT.step, 0);
});

test("HUD rail: knob position (value − 50) / 60 like the V95 manifest", () => {
  assert.equal(hudRail(50), 0);
  assert.equal(hudRail(110), 1);
  assert.ok(Math.abs(hudRail(85) - 35 / 60) < 1e-12);
  assert.ok(Math.abs(hudRail(80) - 0.5) < 1e-12);
});

test("HUD 50%: panel scale is half of 100% on 1366–1920 screens, mini map and notices scale against 85%", () => {
  const s = hudScale(1920, 1080, 50);
  assert.equal(s.canvas, 0.5);
  assert.ok(Math.abs(s.css - 50 / 85) < 1e-12);
  assert.equal(hudScale(1366, 768, 50).canvas, 0.5);
});

test("screen factor: same size from 1366×768 to 1920×1080, grows on big screens, shrinks only on small windows", () => {
  assert.equal(screenFactor(1920, 1080), 1);
  assert.equal(screenFactor(1366, 768), 1);
  assert.equal(screenFactor(1600, 900), 1);
  assert.ok(Math.abs(screenFactor(2560, 1440) - 1440 / 1080) < 1e-9);
  assert.ok(Math.abs(screenFactor(1200, 700) - 1200 / 1366) < 1e-9);
  assert.equal(screenFactor(500, 300), 0.75);
  assert.equal(screenFactor(0, 0), 1);
  const s = hudScale(1920, 1080);
  assert.equal(s.canvas, 0.85);
  assert.equal(s.css, 1);
  assert.equal(s.margin, 24);
  assert.deepEqual(hudScale(1366, 768), s);
});

test("cooldown face: seconds rounded up, tenths under a second, basic attack shows shade only", () => {
  assert.deepEqual(cooldownFace(0, 1280), { active: false, fraction: 0, label: "" });
  assert.deepEqual(cooldownFace(500, 0), { active: false, fraction: 0, label: "" });
  const skill = cooldownFace(1280, 1280);
  assert.equal(skill.active, true);
  assert.equal(skill.fraction, 1);
  assert.equal(skill.label, "2");
  assert.equal(cooldownFace(1001, 1280).label, "2");
  assert.equal(cooldownFace(1000, 1280).label, "1");
  assert.equal(cooldownFace(950, 1280).label, "1");
  assert.equal(cooldownFace(850, 1280).label, "0.9");
  assert.equal(cooldownFace(30, 1280).label, "0.1");
  const basic = cooldownFace(200, 410);
  assert.equal(basic.active, true);
  assert.equal(basic.label, "");
  assert.ok(Math.abs(basic.fraction - 200 / 410) < 1e-9);
  // ค่าเกินคูลดาวน์รวมไม่ทำให้เงาเกินเต็มวง
  assert.equal(cooldownFace(5000, 1280).fraction, 1);
});

test("cooldown key only changes when the picture changes", () => {
  assert.equal(cooldownKey(cooldownFace(0, 1280)), "");
  assert.equal(cooldownKey(cooldownFace(1200, 1280)), cooldownKey(cooldownFace(1199, 1280)));
  assert.notEqual(cooldownKey(cooldownFace(1200, 1280)), cooldownKey(cooldownFace(900, 1280)));
});

test("numbers on the status panel", () => {
  assert.equal(formatCount(0), "0");
  assert.equal(formatCount(1248), "1,248");
  assert.equal(formatCount(1234567.9), "1,234,567");
  assert.equal(formatCount(-5), "0");
  assert.equal(hpText(245.6, 300), "246 / 300");
  assert.equal(hpText(-3, 300), "0 / 300");
  assert.equal(ratio(150, 300), 0.5);
  assert.equal(ratio(500, 300), 1);
  assert.equal(ratio(5, 0), 0);
  assert.equal(expText(624, 1000), "62.4%");
  assert.equal(expText(999, 1000), "99.9%");
  assert.equal(expText(0, 1000), "0.0%");
  assert.equal(expText(10, 0), "MAX");
});

test("wallet from the bag: coin stacks add up, unknown item types stay unknown", () => {
  assert.equal(coinsInBag([], COIN), undefined);
  assert.equal(coinsInBag([{ stackId: "a", name: "เหรียญ", qty: 5 }], COIN), undefined);
  const lines = [
    { stackId: "a", name: "เหรียญ", qty: 5, itemTypeId: COIN },
    { stackId: "b", name: "เหรียญ", qty: 7, itemTypeId: COIN },
    { stackId: "c", name: "เยลลี่สไลม์", qty: 3, itemTypeId: "mat.slime-jelly" },
  ];
  assert.equal(coinsInBag(lines, COIN), 12);
  assert.equal(coinsInBag([lines[2]!], COIN), 0);
});

test("bag card skips coins (shown on the money row) and folds extra rows", () => {
  const lines = [
    { stackId: "c", name: "เหรียญ", qty: 9, itemTypeId: COIN },
    ...Array.from({ length: 8 }, (_, i) => ({ stackId: `s${i}`, name: `ของ ${i}`, qty: i + 1, itemTypeId: `mat.${i}` })),
  ];
  const { rows, more } = bagCardRows(lines, COIN, 6);
  assert.equal(rows.length, 6);
  assert.equal(more, 2);
  assert.ok(rows.every((r) => r.itemTypeId !== COIN));
  // บรรทัดที่ไม่มีชนิดไอเทม (ฉากยังไม่ส่ง) ยังแสดงตามเดิม
  assert.equal(bagCardRows([{ stackId: "x", name: "เหรียญ", qty: 1 }], COIN).rows.length, 1);
});

test("minimap: zoom 1 shows the whole map, zooming follows the player without showing past the edge", () => {
  const world = { width: 2400, height: 1600 };
  const whole = miniProjection(world, { x: 1200, y: 800 }, 1);
  assert.ok(whole.w >= MINI_PORT.width - 1e-9 && whole.h >= MINI_PORT.height - 1e-9);
  assert.ok(whole.w <= MINI_PORT.width + 1 || whole.h <= MINI_PORT.height + 1);
  const mid = miniPoint({ x: 1200, y: 800 }, whole);
  assert.ok(Math.abs(mid.x - MINI_PORT.width / 2) < 1e-6 && Math.abs(mid.y - MINI_PORT.height / 2) < 1e-6);

  const zoomed = miniProjection(world, { x: 1200, y: 800 }, 2);
  const me = miniPoint({ x: 1200, y: 800 }, zoomed);
  assert.ok(Math.abs(me.x - MINI_PORT.width / 2) < 1e-6 && Math.abs(me.y - MINI_PORT.height / 2) < 1e-6);

  // มุมซ้ายบนของโลก: แผนที่ไม่เลื่อนเลยขอบ
  const corner = miniProjection(world, { x: 0, y: 0 }, 2);
  assert.equal(corner.ox, 0);
  assert.equal(corner.oy, 0);
  const far = miniProjection(world, { x: 2400, y: 1600 }, 2);
  assert.ok(Math.abs(far.ox + far.w - MINI_PORT.width) < 1e-6);
  assert.ok(Math.abs(far.oy + far.h - MINI_PORT.height) < 1e-6);

  // ไม่มีตำแหน่งตัวเรา ใช้กลางแผนที่ · ขนาดโลกผิดไม่ทำให้หาร 0
  const none = miniProjection(world, undefined, 1.5);
  assert.ok(Number.isFinite(none.ox) && Number.isFinite(none.oy));
  assert.ok(Number.isFinite(miniProjection({ width: 0, height: 0 }, undefined, 1).scale));
});

test("minimap zoom steps by 0.5 from the whole map (1) to about one screen (4) and stops at both ends", () => {
  assert.equal(stepZoom(1, 1), 1.5);
  assert.equal(stepZoom(1, -1), MINI_ZOOM.min);
  assert.equal(stepZoom(3.5, 1), 4);
  assert.equal(stepZoom(4, 1), MINI_ZOOM.max);
  let z: number = MINI_ZOOM.min;
  for (let i = 0; i < 20; i++) z = stepZoom(z, 1);
  assert.equal(z, MINI_ZOOM.max);
  assert.ok(MINI_ZOOM.start >= MINI_ZOOM.min && MINI_ZOOM.start <= MINI_ZOOM.max);
});

// (G18.58 · แชมป์ 22 ธ.ค.) ปุ่ม + / − ของมินิแมป (art-hud makeZoomButton → stepZoom): จากค่าเริ่ม 2 กด + ถึง 4 แล้วกด − ถึง 1 ทีละ 0.5
// e2e town.mjs 1v เคยเห็น "2 → 2" เพราะจอโหลด #arrival ยังคลุมหน้าตอนคลิก ไม่ใช่เพราะปุ่มเสีย
test("minimap + and − walk every step between 1 and 4 from the start zoom and back (G18.58)", () => {
  assert.equal(MINI_ZOOM.start, 2);
  const up: number[] = [MINI_ZOOM.start];
  while (up.at(-1)! < MINI_ZOOM.max) up.push(stepZoom(up.at(-1)!, 1));
  assert.deepEqual(up, [2, 2.5, 3, 3.5, 4]);
  assert.equal(stepZoom(4, 1), 4, "+ at 4 stays at 4 (the button is disabled there)");
  const down: number[] = [MINI_ZOOM.max];
  while (down.at(-1)! > MINI_ZOOM.min) down.push(stepZoom(down.at(-1)!, -1));
  assert.deepEqual(down, [4, 3.5, 3, 2.5, 2, 1.5, 1]);
  assert.equal(stepZoom(1, -1), 1, "− at 1 stays at 1 (the button is disabled there)");
  assert.notEqual(stepZoom(MINI_ZOOM.start, 1), MINI_ZOOM.start, "one + from the start zoom changes it");
  assert.notEqual(stepZoom(MINI_ZOOM.start, -1), MINI_ZOOM.start, "one − from the start zoom changes it");
});

// (G18.59 · แชมป์ 22 ธ.ค.) ปุ่มของระบบที่ยังไม่เปิด (ปุ่มลัดบน 6 + เมนูกิลด์ คลัง) กดแล้ว art-hud locked() ขึ้นข้อความ TH.r8.locked(ชื่อปุ่ม)
// e2e town.mjs 1l ตรวจว่าข้อความมีทั้ง "ยังไม่เปิด" และชื่อปุ่ม · เคยตกเพราะคลิกโดนจอโหลด #arrival ไม่ใช่เพราะข้อความหาย
test("locked system buttons get a short notice with their own name and \"not open yet\" (G18.59)", () => {
  const locked = [...TH.r8.shortcuts.slice(0, 6), TH.r8.menu[5], TH.r8.menu[6]];
  assert.equal(locked.length, 8);
  assert.equal(new Set(locked).size, 8, "every locked button has its own name");
  for (const name of locked) {
    const text = TH.r8.locked(name);
    assert.ok(text.includes(name), `${name}: notice names the button`);
    assert.ok(text.includes(TH.r8.notOpen), `${name}: notice says ${TH.r8.notOpen}`);
    assert.ok(text.length <= name.length + 12, `${name}: notice stays short (${text})`);
  }
  assert.deepEqual([TH.r8.menu[5], TH.r8.menu[6]], ["กิลด์", "คลัง"]);
});

test("minimap on the v64 meadow (7680 × 4320): start zoom shows about a quarter of the map, max zoom about one Full HD screen", () => {
  const world = { width: 7_680, height: 4_320 };
  const seen = (zoom: number) => {
    const pr = miniProjection(world, { x: 3_840, y: 2_160 }, zoom);
    return { w: MINI_PORT.width / pr.scale, h: MINI_PORT.height / pr.scale };
  };
  const start = seen(MINI_ZOOM.start);
  const share = (start.w * start.h) / (world.width * world.height);
  assert.ok(share > 0.18 && share < 0.3, `start zoom shows ${(share * 100).toFixed(0)}% of the map`);
  const max = seen(MINI_ZOOM.max);
  assert.ok(max.w > 1_400 && max.w < 2_200 && max.h > 900 && max.h < 1_300, `max zoom shows ${max.w.toFixed(0)} × ${max.h.toFixed(0)}`);
});

test("minimap draws only the part of the map picture that is inside the frame", () => {
  const world = { width: 7_680, height: 4_320 };
  const img = { width: 1_920, height: 1_080 }; // ภาพแผนที่ = โลกหาร 4
  const pr = miniProjection(world, { x: 3_840, y: 2_160 }, 2);
  const part = miniSourceRect(pr, img)!;
  assert.ok(part);
  // เต็มช่องพอดี
  assert.ok(Math.abs(part.dx) < 1e-9 && Math.abs(part.dy) < 1e-9);
  assert.ok(Math.abs(part.dw - MINI_PORT.width) < 1e-9 && Math.abs(part.dh - MINI_PORT.height) < 1e-9);
  // ส่วนของภาพตรงกับพิกัดโลกจริง: กลางช่อง = กลางแมพ = กลางภาพ
  const midX = part.sx + part.sw / 2;
  const midY = part.sy + part.sh / 2;
  assert.ok(Math.abs(midX - 960) < 1e-6 && Math.abs(midY - 540) < 1e-6);
  // จุดใด ๆ ในโลกตกที่เดียวกันทั้งบนภาพและบนจุดของมินิแมป
  const w = { x: 4_500, y: 2_304 };
  const onPort = miniPoint(w, pr);
  const fromImg = { x: part.dx + ((w.x / 4 - part.sx) * part.dw) / part.sw, y: part.dy + ((w.y / 4 - part.sy) * part.dh) / part.sh };
  assert.ok(Math.abs(onPort.x - fromImg.x) < 1e-6 && Math.abs(onPort.y - fromImg.y) < 1e-6);
  // ขอบแมพ: ไม่อ่านเลยขอบภาพ
  const corner = miniSourceRect(miniProjection(world, { x: 0, y: 0 }, 4), img)!;
  assert.ok(corner.sx >= 0 && corner.sy >= 0);
  const far = miniSourceRect(miniProjection(world, { x: 7_680, y: 4_320 }, 4), img)!;
  assert.ok(far.sx + far.sw <= img.width + 1e-6 && far.sy + far.sh <= img.height + 1e-6);
});

test("player arrow faces the way the player last moved", () => {
  assert.equal(facingFrom(undefined, 100, 1), 1);
  assert.equal(facingFrom(100, 90, 1), -1);
  assert.equal(facingFrom(90, 90.2, -1), -1);
  assert.equal(facingFrom(90, 120, -1), 1);
});

test("MP / Job EXP text: maxMp 0, mp over max, jobExpToNext 0 (trial formats)", () => {
  assert.equal(mpText(30, 50), "30 / 50");
  assert.equal(mpText(80, 50), "50 / 50");
  assert.equal(mpText(-3, 50), "0 / 50");
  assert.equal(mpText(10, 0), "0 / 0");
  assert.equal(ratio(10, 0), 0);
  assert.equal(ratio(80, 50), 1);
  assert.equal(expText(5, 0), "MAX");
  assert.equal(expText(40, 100), "40.0%");
});
