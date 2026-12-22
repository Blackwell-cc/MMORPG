// (G9.75) ใช้กับ tools/e2e/pollen-bench.mjs เท่านั้น: เทียบภาพและเวลาเกสรเดิม (Codex) กับรุ่นเร็ว ในเบราว์เซอร์จริง
import { paintPollen } from "../../packages/client/src/art/world/paint-pollen.ts";
import { paintPollenFast } from "../../packages/client/src/art/world/pollen-paint.ts";

// none = พื้นอย่างเดียว (ฐานไว้หักออก)
const PAINTERS = { old: paintPollen, fast: paintPollenFast, none: () => {} } as const;
type Which = keyof typeof PAINTERS;
// ศูนย์กลางเกสรหนาที่สุดของทุ่ง (1480,1520) · พื้นหลังสีเดียวแทนพื้นหญ้า (โหมด lighter ต้องมีพื้นทึบเหมือนในเกม)
const CENTER = { x: 1480, y: 1520 };
const GROUND = "#4b6a3c";

function frame(ctx: CanvasRenderingContext2D, which: Which, t: number, k: number) {
  const { width, height } = ctx.canvas;
  const view = { x: CENTER.x - width / k / 2, y: CENTER.y - height / k / 2, width: width / k, height: height / k };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
  PAINTERS[which](ctx, view, t);
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  document.body.append(c);
  return c.getContext("2d")!;
}

/** เทียบพิกเซลสองตัววาดที่เวลาและซูมเดียวกัน คืนค่าต่างมากสุดต่อช่องสี ค่าเฉลี่ย และจำนวนพิกเซลที่ต่างเกิน 8 */
function compare(t: number, k: number, w = 1366, h = 768) {
  const a = canvas(w, h), b = canvas(w, h);
  frame(a, "old", t, k);
  frame(b, "fast", t, k);
  const da = a.getImageData(0, 0, w, h).data, db = b.getImageData(0, 0, w, h).data;
  let max = 0, sum = 0, over8 = 0, over16 = 0, lit = 0;
  for (let i = 0; i < da.length; i += 4) {
    let px = 0;
    for (let c = 0; c < 3; c++) px = Math.max(px, Math.abs(da[i + c] - db[i + c]));
    max = Math.max(max, px);
    sum += px;
    if (px > 8) over8++;
    if (px > 16) over16++;
  }
  // พิกเซลที่เกสรหรือหมอกเปลี่ยนจากพื้น (ไว้บอกว่าภาพมีเกสรจริง)
  const g = [0x4b, 0x6a, 0x3c];
  for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - g[0]) + Math.abs(da[i + 1] - g[1]) + Math.abs(da[i + 2] - g[2]) > 6) lit++;
  a.canvas.remove(); b.canvas.remove();
  return { t, k, max, mean: +(sum / (w * h)).toFixed(4), over8, over16, lit, pixels: w * h };
}

/** เวลาต่อเฟรม: วาด n เฟรมต่อเนื่อง เวลาเดินทีละ 1/60 วินาที · flush = อ่านพิกเซล 1 จุดทุกเฟรมให้การ์ดจอวาดจริงก่อนจับเวลาต่อ */
function time(which: Which, k: number, n: number, flush: boolean, w = 1366, h = 768) {
  const ctx = canvas(w, h);
  for (let i = 0; i < 30; i++) frame(ctx, which, i / 60, k); // อุ่นเครื่อง (ภาพหมอกและเม็ดสร้างครั้งแรก)
  ctx.getImageData(0, 0, 1, 1);
  const each: number[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    frame(ctx, which, 10 + i / 60, k);
    if (flush) ctx.getImageData(0, 0, 1, 1);
    each.push(performance.now() - t0);
  }
  ctx.canvas.remove();
  each.sort((x, y) => x - y);
  const avg = each.reduce((s, x) => s + x, 0) / n;
  return { which, k, flush, n, avg: +avg.toFixed(3), p50: +each[n >> 1].toFixed(3), p95: +each[Math.floor(n * 0.95)].toFixed(3) };
}

/**
 * เวลาต่อเฟรมแบบเดียวกับเกม: แคนวาสที่แสดงบนจอ วาดครั้งละเฟรมใน requestAnimationFrame ไม่อ่านพิกเซลกลับ
 * (อ่านกลับทุกเฟรมทำให้ Chrome ย้ายแคนวาสออกจากการ์ดจอ ซึ่งในเกมไม่เกิด)
 * js = เวลาสั่งวาดในเธรดหลัก · gap = ระยะห่างระหว่างเฟรมจริง (รวมงานวาดที่ Chrome ทำตอนส่งเฟรม)
 */
function raf(which: Which, k: number, n: number, w = 1366, h = 768) {
  const ctx = canvas(w, h);
  return new Promise((done) => {
    const js: number[] = [], gap: number[] = [];
    let i = -30, last = 0;
    const step = (ts: number) => {
      if (i >= 0 && last) gap.push(ts - last);
      last = ts;
      const t0 = performance.now();
      frame(ctx, which, 10 + i / 60, k);
      if (i >= 0) js.push(performance.now() - t0);
      if (++i < n) requestAnimationFrame(step);
      else {
        ctx.canvas.remove();
        const stat = (a: number[]) => {
          const s = [...a].sort((x, y) => x - y);
          return { avg: +(a.reduce((p, x) => p + x, 0) / a.length).toFixed(3), p50: +s[s.length >> 1]!.toFixed(3), p95: +s[Math.floor(s.length * 0.95)]!.toFixed(3) };
        };
        done({ which, k, n, js: stat(js), gap: stat(gap) });
      }
    };
    requestAnimationFrame(step);
  });
}

(globalThis as { __pollenBench?: unknown }).__pollenBench = { compare, time, raf };
