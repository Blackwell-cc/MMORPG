// (G9.75) ตัววาดเกสรรุ่นเร็วต้องวาดที่เดียวกัน ขนาดเดียวกัน ความทึบเดียวกับ paint-pollen.ts ของ Codex
// แต่ไม่สร้างไล่สีใหม่ทุกเม็ดทุกเฟรม · เทสต์นี้บันทึกคำสั่งวาดของทั้งสองตัวบนแคนวาสปลอมแล้วเทียบกัน
// (เทียบพิกเซลจริงอยู่ใน tools/e2e/pollen-bench.mjs ที่รันในเบราว์เซอร์)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type Call = { op: string; args: number[]; alpha: number; mode: string; fill: string };

function recorder() {
  const calls: Call[] = [];
  let gradients = 0;
  const ctx: Record<string, unknown> = {
    globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "#000",
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    createRadialGradient() { gradients++; return { addColorStop() {} }; },
    fillRect(...args: number[]) { calls.push({ op: "fill", args, alpha: ctx.globalAlpha as number, mode: ctx.globalCompositeOperation as string, fill: typeof ctx.fillStyle === "string" ? ctx.fillStyle : "gradient" }); },
    drawImage(_img: unknown, ...args: number[]) { calls.push({ op: "image", args, alpha: ctx.globalAlpha as number, mode: ctx.globalCompositeOperation as string, fill: "" }); },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, gradients: () => gradients };
}

// แคนวาสปลอมสำหรับภาพหมอกและภาพเม็ดเกสรที่ตัววาดสร้างครั้งแรก
(globalThis as { document?: unknown }).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => recorder().ctx }),
};

const { paintPollen } = await import("../src/art/world/paint-pollen.ts");
const { paintPollenFast } = await import("../src/art/world/pollen-paint.ts");

// แถวดอกกระดิ่งที่เกสรหนาที่สุด (ศูนย์กลางเกสรใกล้ 1480,1520)
const VIEW = { x: 1000, y: 1150, width: 960, height: 540 };

test("fast painter draws every grain at the same place, size and opacity as the Codex painter", () => {
  for (const t of [0, 1.7, 42.25]) {
    const old = recorder();
    const fast = recorder();
    paintPollen(old.ctx, VIEW, t);
    paintPollenFast(fast.ctx, VIEW, t);
    const grainsOld = old.calls.filter((c) => c.op === "fill" && c.fill === "gradient");
    const grainsNew = fast.calls.filter((c) => c.op === "image" && c.mode === "lighter");
    assert.ok(grainsOld.length > 60, `few grains in view: ${grainsOld.length}`);
    assert.equal(grainsNew.length, grainsOld.length);
    grainsOld.forEach((g, i) => {
      assert.deepEqual(grainsNew[i]?.args, g.args, `grain ${i} rect at t=${t}`);
      assert.equal(grainsNew[i]?.alpha, g.alpha, `grain ${i} alpha at t=${t}`);
    });
    // หมอกและขาวกากบาทของเม็ดใหญ่เหมือนเดิมทุกคำสั่ง
    const rest = (calls: Call[]) => calls.filter((c) => !(c.op === "fill" && c.fill === "gradient") && !(c.op === "image" && c.mode === "lighter"));
    assert.deepEqual(rest(fast.calls), rest(old.calls));
  }
});

test("fast painter makes no gradient per frame; the Codex one makes one per grain", () => {
  const old = recorder();
  const fast = recorder();
  paintPollen(old.ctx, VIEW, 3);
  paintPollenFast(fast.ctx, VIEW, 3);
  assert.ok(old.gradients() > 60);
  assert.equal(fast.gradients(), 0);
});

test("the map draws pollen with the fast painter and the grain picture uses the original colours", () => {
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.match(world, /paintPollenFast\(ctx,view,/);
  assert.doesNotMatch(world, /\bpaintPollen\(/);
  const fast = readFileSync(new URL("../src/art/world/pollen-paint.ts", import.meta.url), "utf8");
  assert.match(fast, /addColorStop\(0,"#fffacb"\); g\.addColorStop\(\.21,"#ffc13fbb"\); g\.addColorStop\(1,"#ff992000"\)/);
});
