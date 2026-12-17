// (G9.25 แชมป์) ป้ายประตูหมู่บ้านหลบกรอบ HUD: ที่เดิมถ้าไม่ทับ → ใต้วง → เลื่อนข้าง → ทับน้อยที่สุด
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MapLink } from "@upclass/shared/data/maps.ts";
import { boxesOverlap, dodgeSign, signBox, type ScreenBox, type SignExtent } from "../src/art/world/sign-dodge.ts";
import { paintVillage } from "../src/art/world/paint-village.ts";

const SCREEN = { width: 1366, height: 768 };
// กรอบ HUD ที่ 1366×768 ขนาด 85% (วัดจากภาพตรวจ G9.23)
const HUD_85: ScreenBox[] = [
  { x: 22, y: 22, w: 300, h: 190 }, // สถานะ + เงิน
  { x: 655, y: 22, w: 370, h: 70 }, // ปุ่มลัดบน
  { x: 1047, y: 24, w: 296, h: 230 }, // มินิแมป
  { x: 1047, y: 265, w: 296, h: 75 }, // เควส
  { x: 22, y: 582, w: 315, h: 162 }, // แชท
  { x: 347, y: 610, w: 670, h: 135 }, // ช่องลัด + AUTO
  { x: 1055, y: 605, w: 290, h: 140 }, // เมนู 4×2
];
const SIGN: SignExtent = { half: 127, top: -40, bottom: 60 };

const clearOf = (c: { x: number; y: number }, frames: readonly ScreenBox[], e = SIGN) =>
  frames.every((f) => !boxesOverlap(signBox(c, e, 6), f));
const inside = (c: { x: number; y: number }, e = SIGN) => {
  const b = signBox(c, e, 6);
  return b.x >= 0 && b.y >= 0 && b.x + b.w <= SCREEN.width && b.y + b.h <= SCREEN.height;
};

test("ป้ายที่ไม่ทับกรอบอยู่ที่เดิม แม้ทับตัวเรา (ตัววาดเดิมหลบตัวเราเอง)", () => {
  const at = { x: 683, y: 300 };
  const r = dodgeSign({ at, below: { x: 683, y: 500 }, extent: SIGN, frames: HUD_85, screen: SCREEN, keepClear: [{ x: 640, y: 250, w: 90, h: 120 }] });
  assert.deepEqual(r, { ...at, how: "kept" });
});

test("ป้ายประตูเหนือใต้แถวปุ่มลัดบน ย้ายลงใต้วง", () => {
  const r = dodgeSign({ at: { x: 690, y: 60 }, below: { x: 690, y: 260 }, extent: SIGN, frames: HUD_85, screen: SCREEN });
  assert.equal(r.how, "below");
  assert.deepEqual({ x: r.x, y: r.y }, { x: 690, y: 260 });
  assert.ok(clearOf(r, HUD_85));
});

test("ใต้วงทับตัวเรา: เลื่อนข้างไปที่ว่างที่ใกล้ที่สุด ไม่ทับกรอบและตัวเรา", () => {
  const me: ScreenBox = { x: 640, y: 180, w: 100, h: 150 };
  const r = dodgeSign({ at: { x: 690, y: 60 }, below: { x: 690, y: 260 }, extent: SIGN, frames: HUD_85, keepClear: [me], screen: SCREEN });
  assert.equal(r.how, "beside");
  assert.ok(clearOf(r, [...HUD_85, me]));
  assert.ok(inside(r));
  assert.equal(r.y, 260, "เลื่อนข้างที่แถวใต้วงก่อน");
});

test("ป้ายตะวันออกถูกมินิแมปตัด และใต้วงตกขอบจอ: เลื่อนข้างที่แถวเดิมให้พ้นมินิแมป", () => {
  const r = dodgeSign({ at: { x: 1000, y: 150 }, below: { x: 1000, y: 760 }, extent: SIGN, frames: HUD_85, screen: SCREEN });
  assert.equal(r.how, "beside");
  assert.ok(clearOf(r, HUD_85));
  assert.ok(inside(r));
  assert.ok(r.x + SIGN.half <= 1047, "ปลายป้ายอยู่ซ้ายของมินิแมป");
});

test("ป้ายตะวันตกขอบซ้ายใต้กล่องสถานะ ย้ายพ้นกล่อง", () => {
  const r = dodgeSign({ at: { x: 385, y: 165 }, below: { x: 330, y: 420 }, extent: SIGN, frames: HUD_85, screen: SCREEN });
  assert.notEqual(r.how, "kept");
  assert.ok(clearOf(r, HUD_85));
  assert.ok(inside(r));
});

test("ขนาด HUD 50% 85% 110%: ป้ายทุกจุดบนจอไม่ทับกรอบหลังหลบ", () => {
  const scaleFrames = (k: number): ScreenBox[] =>
    HUD_85.map((f) => {
      // กลุ่มขยายจากมุมที่ยึด (ซ้าย/ขวา บน/ล่าง) เหมือน HUD จริง
      const w = (f.w * k) / 0.85;
      const h = (f.h * k) / 0.85;
      const x = f.x + f.w / 2 < SCREEN.width / 2 ? f.x : f.x + f.w - w;
      const y = f.y < SCREEN.height / 2 ? f.y : f.y + f.h - h;
      return { x, y, w, h };
    });
  for (const k of [0.5, 0.85, 1.1]) {
    const frames = scaleFrames(k);
    let moved = 0;
    for (let x = 0; x <= SCREEN.width; x += 61)
      for (let y = 40; y <= 700; y += 47) {
        const r = dodgeSign({ at: { x, y }, below: { x, y: y + 200 }, extent: SIGN, frames, screen: SCREEN });
        if (r.how === "kept") continue;
        moved++;
        assert.notEqual(r.how, "least", `HUD ${k * 100}% ที่ (${x}, ${y}) ต้องหาที่ว่างได้`);
        assert.ok(clearOf(r, frames) && inside(r), `HUD ${k * 100}% ที่ (${x}, ${y}) → (${r.x}, ${r.y})`);
      }
    assert.ok(moved > 0);
  }
});

test("จอไม่มีที่ว่าง: เลือกจุดในจอที่ทับกรอบน้อยที่สุด", () => {
  const full: ScreenBox[] = [{ x: 0, y: 0, w: 1366, h: 700 }];
  const r = dodgeSign({ at: { x: 683, y: 300 }, below: { x: 683, y: 500 }, extent: SIGN, frames: full, screen: SCREEN });
  assert.equal(r.how, "least");
  assert.ok(inside(r));
});

// ---------- ตัววาดจริง: ctx ปลอมที่จดตำแหน่งป้าย ----------
function fakeCtx() {
  const translates: [number, number][] = [];
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctx = new Proxy(
    {},
    {
      get(_t, key) {
        if (key === "translate") return (x: number, y: number) => translates.push([x, y]);
        if (key === "measureText") return (s: string) => ({ width: s.length * 8 });
        if (key === "createLinearGradient" || key === "createRadialGradient") return () => grad;
        return noop;
      },
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D;
  return { ctx, translates };
}

const GATE: MapLink = { id: "amber-gate", label: "ทางไปป่ารากอำพัน", x: 7190, y: 2010, radius: 60, arrive: { x: 7080, y: 2220 }, to: null } as MapLink;

test("paintVillage: ไม่มีกรอบ = ตำแหน่งเดิม · ป้ายทับมินิแมปถูกย้ายบนจอ แต่ป้ายอยู่ในจอและไม่ทับกรอบ", () => {
  const zoom = 1;
  const view = { x: 6200, y: 1650, width: 1366, height: 768 };
  const me = { x: 6700, y: 2100, level: 1 };
  const plain = fakeCtx();
  paintVillage(plain.ctx, "sign", [GATE], view, me, zoom, 0, {});
  assert.ok(plain.translates.length >= 1, "ตำแหน่งป้ายคือ translate แรก (ที่เหลือเป็นเพชรข้างป้าย)");
  const [ox, oy] = plain.translates[0]!;
  const origin = { x: (ox - view.x) * zoom, y: (oy - view.y) * zoom };
  const ext: SignExtent = { half: 127 + 7, top: -40, bottom: 60 };
  assert.ok(!clearOf(origin, HUD_85, ext), "ป้ายเดิมทับกรอบ (เงื่อนไขของการทดสอบ)");

  const moved = fakeCtx();
  paintVillage(moved.ctx, "sign", [GATE], view, me, zoom, 0, {}, [], { frames: HUD_85 });
  const [mx, my] = moved.translates[0]!;
  const at = { x: (mx - view.x) * zoom, y: (my - view.y) * zoom };
  assert.ok(clearOf(at, HUD_85, ext), `ป้ายใหม่ที่ (${at.x}, ${at.y}) ไม่ทับกรอบ`);
  assert.ok(inside(at, ext));
});

// (G9.30) ป้ายประตูทุ่ง: ขอบที่ Codex เว้นไว้คงที่ (350 px ทางขวา) ไม่พอเมื่อ HUD 110% · กรอบจริงทำให้ป้ายพ้น
test("paintMeadow: ป้ายประตูตะวันออกพ้นแถบมินิแมปที่ HUD 110%", async () => {
  const { paintMeadow, meadowLabelPosition } = await import("../src/art/world/paint-meadow.ts");
  const zoom = 1;
  const crystal: MapLink = { id: "crystal-gate", label: "ถ้ำผลึก", x: 7410, y: 2100, radius: 56, arrive: { x: 7160, y: 2100 }, to: null } as MapLink;
  const view = { x: 6310, y: 1800, width: 1366, height: 768 };
  const me = { x: 6500, y: 2300 };
  const rail110: ScreenBox[] = [{ x: 963, y: 24, w: 383, h: 440 }, { x: 22, y: 22, w: 388, h: 245 }];
  const at = meadowLabelPosition(1100, 300, 1366, 768, me.x - view.x, me.y - view.y);
  const ext: SignExtent = { half: at.half, top: -24, bottom: 24 };
  assert.ok(!clearOf(at, rail110, ext), "ตำแหน่งเดิมทับแถบมินิแมป 110% (เงื่อนไขของการทดสอบ)");
  const placed: { id: string; box: ScreenBox; how: string }[] = [];
  const { ctx } = fakeCtx();
  paintMeadow(ctx, "sign", [crystal], view, me, zoom, 0, { frames: rail110, onPlaced: (id, box, how) => placed.push({ id, box, how }) });
  assert.equal(placed.length, 1);
  assert.notEqual(placed[0]!.how, "kept");
  assert.ok(rail110.every((f) => !boxesOverlap(placed[0]!.box, f)), JSON.stringify(placed[0]));
});
