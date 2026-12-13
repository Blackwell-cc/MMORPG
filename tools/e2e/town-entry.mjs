// วัดเฟรมสะดุดตอนเดินจากทุ่งเข้าเมือง (ผู้เล่น 1 หน้าต่าง) · เจ้าของไฟล์: ลูกทีม ก (รอบ 10 · 13 ธ.ค. 2026)
//
// ทำอะไร (ต่อ Chrome 1 ครั้ง = 1 รอบ):
//   1. เกิดในทุ่ง (ตัวละครใหม่) ตั้งซูมตาม --zoom รอพื้นในจอโหลดครบ
//   2. เดินไปยืนหน้าประตูเมืองฝั่งทุ่ง รอนิ่ง 2 วินาที แล้วล้างตัวนับ
//   3. เดินเข้าประตู → จอเปลี่ยนแมพ → ถึงเมือง → เก็บต่อ --after วินาที (ค่าเริ่ม 6)
//      = "เข้าเมืองครั้งแรก" ของหน้านี้
//   4. ถ้า --entries 2 (ค่าเริ่ม): เดินออกประตูกลับทุ่ง รอนิ่ง แล้วเข้าเมืองอีกครั้ง = "เข้าซ้ำ"
// เก็บ: เวลาทุกเฟรม (requestAnimationFrame) · เฟรมยาว ≥ 50 ms ของ Chrome (long-animation-frame) พร้อมสคริปต์ที่กินเวลา
//       ลำดับภาพแมพที่โหลดเสร็จ · ตัวนับ MapArt (ถอดรหัสในเธรดไหน) · ผลเตรียม shader (__upclassGpuWarm)
//       ผู้เล่นอื่นในเมืองตอนถึง (others: ตัวละครรอบก่อนที่ยังค้าง 30 วินาที วาดจาง = แบบวาดใหม่ของการ์ดจอ)
//       --trace: บันทึก trace ของ Chrome ช่วงเข้าเมืองครั้งแรก (รอบแรก) แล้วสรุปงานบนเธรดหลัก/GPU
//
// ต้องมีเซิร์ฟเวอร์ก่อน (ตัวละครใหม่เกิดในทุ่ง):
//   node --import tsx tools/e2e/test-server.mts --port 2691 --save <ไฟล์ทิ้งได้>
//   cd packages/client && npx vite --port 5191 --strictPort
// แล้วรัน:
//   node --import tsx tools/e2e/town-entry.mjs --client http://localhost:5191 --port 2691 --size 1366x768 --zoom 100 --runs 3 --out <โฟลเดอร์>
// ตัวเลือก: --entries 1|2 · --after <วินาที> · --trace · --profile <โฟลเดอร์> (ใช้โปรไฟล์เดิมซ้ำ = ผู้เล่นที่เคยเข้าแล้ว ไม่ลบ)
//           --trace-light (trace เบา: งานระดับบน + การสร้าง shader · ทุกรอบ ไฟล์ละรอบ)
//           --query "<k=v&...>" (ต่อท้ายที่อยู่เกม) · --chrome <path> · --gl d3d11|swiftshader|auto
// เทียบก่อน/หลังในตัวเกมเดียวกัน: --query "bitmapworker=0&gpuwarm=0" = ทางเดิมก่อนรอบ 10 (ถอดรหัสในเธรดหลัก ไม่เตรียม shader)
// Chrome เปิดแบบไม่มีเสียง (--mute-audio) และที่อยู่เกมมี mute=1 เสมอ (กติกาเจ้าของ: เทสต์ต้องเงียบ)
// ผล: <out>/entry-<size>-<zoom>.json (ทุกค่า) + ตารางสรุปบนจอ · exit 0 = วัดครบ, 1 = บางรอบวัดไม่ได้, 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { MEADOW_01 } = await import("@upclass/shared/data/maps.ts");
const { TOWN_01 } = await import("@upclass/shared/data/town-01.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { compileCollision } = await import("@upclass/shared/rules/collision.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5191").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2691"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const ZOOM = Number(opt("zoom", "100"));
const RUNS = Number(opt("runs", "3"));
const ENTRIES = Number(opt("entries", "2"));
const AFTER_MS = Number(opt("after", "6")) * 1000;
const TRACE_LIGHT = flag("trace-light");
const TRACE = flag("trace") || TRACE_LIGHT;
const KEEP_PROFILE = opt("profile", "");
const EXTRA_QUERY = opt("query", "");
/** --css "<กฎ CSS>": ใส่สไตล์ทับตอนเปิดหน้า (ทดลองเทียบ เช่น ปิดเบลอของจอเปลี่ยนแมพ) · --sig: จดชนิดการวาดบน canvas 2D ครั้งแรก */
const EXTRA_CSS = opt("css", "");
const SIG = flag("sig");
/**
 * --try <ชื่อ,ชื่อ>: จำลองวิธีแก้ในหน้าที่ทดสอบเท่านั้น (ไม่แก้ไฟล์เกม) ไว้วัดว่าแก้แล้วได้เท่าไร
 *   no-blur   = จอเปลี่ยนแมพไม่มี backdrop-filter และ drop-shadow (ui/town-panels.ts .tswitch)
 *   hud-stops = ช่องลัดที่จางในเมือง: ใส่ความจางในสีของ gradient แทน globalAlpha (art/hud/art-hud.ts drawHotbar)
 *               ภาพเท่าเดิมทุกพิกเซล (SrcOver: alpha × gradient = gradient ที่สีจางลง) แต่ไม่ต้องสร้าง shader ใหม่ตอนเข้าเมืองครั้งแรก
 *   prewarm-card = คงหน้าตาจอเปลี่ยนแมพเดิม แต่ให้จอนั้นขึ้นครั้งหนึ่งตอนเข้าเกม (หลังถึงทุ่ง) ก่อนเดินเข้าเมือง
 *   warm-gradient = วาด gradient ใต้ globalAlpha < 1 ครั้งหนึ่งตอนเปิดหน้า (แคนวาสที่ไม่แสดง) ให้ shader พร้อมก่อนเข้าเมือง ไม่แก้โค้ดวาดของใคร
 *   warm-blur = กล่องทึบ 1% ที่ใช้ CSS แบบจอเปลี่ยนแมพ 0.5 วินาทีตอนเปิดหน้า (shader เบลอ/เงาพร้อมก่อนเหยียบประตู)
 *   (warm-gradient + warm-blur ใส่ในเกมจริงแล้วที่ src/art/gpu-warmup.ts · ตัวจำลองเก็บไว้วัดเทียบ)
 */
const TRY = new Set(opt("try", "").split(",").filter(Boolean));
const GL =opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-town-entry-${STAMP}`)));
const TAG = `${SIZE}-${ZOOM}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = (v) => Math.round(v * 10) / 10;

function findChrome() {
  const given = opt("chrome", process.env.CHROME_PATH);
  const candidates = [
    given,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** ใส่ก่อนหน้าเว็บโหลด: เวลาทุกเฟรม (rAF) และเฟรมยาวของ Chrome */
const INSTRUMENT = `(() => {
  if (globalThis.__te) return;
  const te = (globalThis.__te = { frames: [], loaf: [] });
  let last = 0;
  const tick = (t) => {
    if (last) te.frames.push(last, t - last);
    last = t;
    if (te.frames.length > 40000) te.frames.splice(0, 20000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) te.loaf.push(e.toJSON()); }).observe({ type: "long-animation-frame", buffered: true });
  } catch {}
})()`;

/** ทดลองเทียบ: ใส่กฎ CSS ทับ (!important) ทันทีที่มี <head> */
const CSS_JS = (css) => `(() => {
  const add = () => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(css)}; (document.head || document.documentElement).append(s); };
  if (document.head) add(); else document.addEventListener("DOMContentLoaded", add, { once: true });
})()`;

/** ค่าแฮช (FNV-1a) ของพิกเซลทุก canvas ใน .ahud เรียงตามลำดับในหน้า */
const HUD_HASH_JS = `(() => [...document.querySelectorAll(".ahud canvas")].map((c) => {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0;
  return c.width + "x" + c.height + ":" + h.toString(16);
}))()`;

/**
 * จำลอง hud-stops: canvas ใน .ahud ที่ fill/stroke ด้วย gradient ตอน globalAlpha < 1
 * → สร้าง gradient เดิมที่สีทุกจุดคูณความจางแล้ว วาดด้วย globalAlpha = 1 (ผลบนจอเท่าเดิม)
 */
// --try warm-gradient: ตอนเปิดหน้า วาด gradient ใต้ globalAlpha < 1 ครั้งหนึ่งบนแคนวาสที่ไม่แสดง แล้วอ่านพิกเซล 1 จุด (บังคับให้การ์ดจอวาดจริง)
// shader "gradient × ความจาง" จะถูกสร้างตอนโหลดเกม แทนตอนเข้าเมือง (ช่องลัดจาง · แถบเลือดคนหลุด) · หน้าตาเกมไม่เปลี่ยน
const WARM_GRADIENT_JS = `addEventListener("DOMContentLoaded", () => {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 512;
  const c = cv.getContext("2d");
  const g = c.createLinearGradient(0, 8, 0, 72);
  g.addColorStop(0, "#247482"); g.addColorStop(1, "#201e27");
  c.globalAlpha = 0.45;
  c.beginPath(); c.roundRect(8, 8, 64, 64, 13); c.fillStyle = g; c.fill();
  c.getImageData(0, 0, 1, 1);
  globalThis.__teWarm = performance.now();
});`;

// --try warm-blur: ตอนเปิดหน้า โชว์กล่องเล็กจางเกือบมองไม่เห็น (ทึบ 1%) ที่ใช้ CSS ชุดเดียวกับจอเปลี่ยนแมพ 0.5 วินาที แล้วเอาออก
// shader ของพื้นทึบ + เบลอฉากหลัง + เงาการ์ด ถูกสร้างตอนโหลดเกม แทนตอนเหยียบประตู · จอเปลี่ยนแมพยังเบลอเหมือนเดิม
const WARM_BLUR_JS = `addEventListener("DOMContentLoaded", () => {
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:0;top:0;width:96px;height:96px;opacity:.01;pointer-events:none;z-index:2147483647;background:#061414cc;backdrop-filter:blur(4px)";
  const card = document.createElement("div");
  card.style.cssText = "width:64px;height:24px;background:#fff2cf;filter:drop-shadow(0 6px 14px #0008)";
  box.append(card);
  document.body.append(box);
  setTimeout(() => box.remove(), 500);
});`;

const HUD_STOPS_JS = `(() => {
  const P = CanvasRenderingContext2D.prototype;
  const stops = new WeakMap();
  const mk = (kind) => { const orig = P[kind]; P[kind] = function (...a) { const g = orig.apply(this, a); stops.set(g, { kind, a, list: [] }); return g; }; };
  mk("createLinearGradient");
  mk("createRadialGradient");
  const add = CanvasGradient.prototype.addColorStop;
  CanvasGradient.prototype.addColorStop = function (o, c) { stops.get(this)?.list.push([o, c]); return add.call(this, o, c); };
  const probe = document.createElement("canvas").getContext("2d");
  const fade = (color, k) => {
    probe.fillStyle = "#000"; probe.fillStyle = color;
    const s = probe.fillStyle;
    if (s.startsWith("#")) return "rgba(" + parseInt(s.slice(1, 3), 16) + "," + parseInt(s.slice(3, 5), 16) + "," + parseInt(s.slice(5, 7), 16) + "," + k + ")";
    const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return color;
    const p = m[1].split(",").map(Number); return "rgba(" + p[0] + "," + p[1] + "," + p[2] + "," + (p.length > 3 ? p[3] : 1) * k + ")";
  };
  const baked = (ctx, g) => {
    const rec = stops.get(g); if (!rec) return undefined;
    const ng = P[rec.kind === "createLinearGradient" ? "createLinearGradient" : "createRadialGradient"].apply(ctx, rec.a);
    for (const [o, c] of rec.list) add.call(ng, o, fade(c, ctx.globalAlpha));
    return ng;
  };
  const inHud = (ctx) => !!ctx.canvas.closest?.(".ahud");
  for (const [fn, prop] of [["fill", "fillStyle"], ["fillRect", "fillStyle"], ["stroke", "strokeStyle"]]) {
    const orig = P[fn];
    P[fn] = function (...a) {
      const st = this[prop];
      if (this.globalAlpha < 1 && st instanceof CanvasGradient && inHud(this)) {
        const ng = baked(this, st);
        if (ng) { const ga = this.globalAlpha; this[prop] = ng; this.globalAlpha = 1; try { return orig.apply(this, a); } finally { this.globalAlpha = ga; this[prop] = st; } }
      }
      return orig.apply(this, a);
    };
  }
})()`;

/**
 * ชนิดการวาดบน canvas 2D (ชื่อ canvas | คำสั่ง | ชนิดภาพ/สี | สถานะ: alpha, โหมดผสม, filter, เงาเบลอ, การทำภาพเรียบ, ชนิด transform)
 * แต่ละชนิดอาจต้องใช้ shader คนละตัวของการ์ดจอ · จดเวลาที่เห็นครั้งแรก ไว้หาชนิดที่เมืองใช้แต่ทุ่งไม่ใช้ (ช้าลง ใช้ตอนหาสาเหตุเท่านั้น)
 */
const SIG_JS = `(() => {
  const P = CanvasRenderingContext2D.prototype;
  const seen = new Map();
  const out = (globalThis.__teSig = { list: [] });
  const name = (c) => (c.className || c.id || c.parentElement?.className || "?").toString().split(" ")[0] + ":" + (c.width * c.height > 250000 ? "L" : "s");
  const tf = (ctx) => { const m = ctx.getTransform(); return m.b || m.c ? "rot" : m.a < 0 || m.d < 0 ? "flip" : Math.abs(m.a) !== 1 || Math.abs(m.d) !== 1 ? "scale" : "tr"; };
  const st = (ctx) => [ctx.globalAlpha < 1 ? "alpha" : "", ctx.globalCompositeOperation !== "source-over" ? ctx.globalCompositeOperation : "",
    ctx.filter && ctx.filter !== "none" ? "filter:" + ctx.filter.replace(/[\\d.]+/g, "#") : "", ctx.shadowBlur > 0 && !/,\\s*0\\)$/.test(ctx.shadowColor) ? "shadow" : "",
    ctx.imageSmoothingEnabled ? "smooth-" + ctx.imageSmoothingQuality : "nosmooth", tf(ctx)].filter(Boolean).join(",");
  const rec = (ctx, op, extra) => {
    const sig = name(ctx.canvas) + "|" + op + "|" + extra + "|" + st(ctx);
    if (!seen.has(sig)) { seen.set(sig, 1); out.list.push([Math.round(performance.now()), sig]); }
  };
  const wrap = (fn, extra) => { const orig = P[fn]; P[fn] = function (...a) { try { rec(this, fn, extra(this, a)); } catch {} return orig.apply(this, a); }; };
  const src = (s) => (typeof ImageBitmap !== "undefined" && s instanceof ImageBitmap ? "bitmap" : s instanceof HTMLImageElement ? "img" : s instanceof HTMLCanvasElement ? "canvas" : "other") + ":" + (s.width * s.height > 1000000 ? "big" : "small");
  const style = (s) => (typeof s === "string" ? "color" : s instanceof CanvasGradient ? "gradient" : s instanceof CanvasPattern ? "pattern" : "?");
  wrap("drawImage", (ctx, a) => src(a[0]) + (a.length === 9 ? ":subrect" : ""));
  wrap("fill", (ctx) => style(ctx.fillStyle));
  wrap("fillRect", (ctx) => style(ctx.fillStyle));
  wrap("stroke", (ctx) => style(ctx.strokeStyle));
  wrap("fillText", (ctx) => ctx.font.replace(/[\\d.]+px/, "#px"));
  wrap("strokeText", (ctx) => ctx.font.replace(/[\\d.]+px/, "#px"));
})()`;

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") {
        this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      }
      if (msg.method) for (const fn of this.listeners.get(msg.method) ?? []) fn(msg.params);
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }

  on(method, fn) {
    const list = this.listeners.get(method) ?? [];
    list.push(fn);
    this.listeners.set(method, list);
  }

  once(method) {
    return new Promise((resolve) => {
      const fn = (p) => {
        this.listeners.set(method, (this.listeners.get(method) ?? []).filter((f) => f !== fn));
        resolve(p);
      };
      this.on(method, fn);
    });
  }

  send(method, params = {}, timeoutMs = 20_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  }

  async read(expr) {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval(`globalThis.__upclass ? (${expr}) : undefined`).catch(() => undefined);
      if (v !== undefined) return v;
      await sleep(100);
    }
    return undefined;
  }

  view() {
    return this.read("__upclass.view()");
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };
    return this.send("Input.dispatchKeyEvent", { type, code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] ?? 0 });
  }
}

async function launch(debugPort, chrome, profile) {
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${profile}`,
      `--window-size=${W},${H}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--hide-scrollbars",
      ...GL_FLAGS,
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      target = list.find((t) => t.type === "page");
    } catch {
      /* Chrome ยังไม่พร้อม */
    }
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  if (EXTRA_CSS) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: CSS_JS(EXTRA_CSS) });
  if (SIG) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: SIG_JS });
  if (TRY.has("no-blur")) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: CSS_JS(".tswitch{backdrop-filter:none!important}.tswitch-card{filter:none!important}") });
  if (TRY.has("hud-stops")) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: HUD_STOPS_JS });
  if (TRY.has("warm-gradient")) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: WARM_GRADIENT_JS });
  if (TRY.has("warm-blur")) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: WARM_BLUR_JS });
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { page, proc, exited, debugPort };
}

/** ปิด Chrome แบบปกติ (โปรไฟล์เดิมได้เขียนแคชลงดิสก์ครบ) ไม่ทันค่อยฆ่า */
async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch {
    /* ปิดไปแล้ว */
  }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
}

function gameUrl(name) {
  // mute=1: เทสต์ต้องเงียบ (กติกาเจ้าของ 13 ธ.ค.) คู่กับ --mute-audio ของ Chrome
  // ช่องตัวละครใหม่ทุกรอบ: โปรไฟล์เดิมจำตัวละครของช่องไว้ (ตัวที่ค้างในเมืองจากรอบก่อน)
  const q = new URLSearchParams({ mute: "1", slot: `te${String(Date.now()).slice(-7)}`, name, fps: "1" });
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
  for (const [k, v] of new URLSearchParams(EXTRA_QUERY)) q.set(k, v);
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 120) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (last) return last;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const me = (v) => v?.players.find((p) => p.self);

// ---------- เดินตามทางด้วยปุ่มจริง (จาก town.mjs) ----------
const MAPS = {
  "town-01": { world: compileCollision(TOWN_01) },
  "meadow-01": { world: compileCollision(MEADOW_01) },
};
for (const m of Object.values(MAPS)) m.grid = new RouteGrid(m.world, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
const DIR_KEYS = { x: { "-1": "KeyA", 1: "KeyD" }, y: { "-1": "KeyW", 1: "KeyS" } };

async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}

const predicted = (page) => page.eval("__upclass.predicted() ?? null").catch(() => null);

async function walkTo(page, mapId, goal, stopAt = 16, timeoutMs = 60_000, until) {
  const end = Date.now() + timeoutMs;
  const held = new Set();
  let replans = 0;
  let follower;
  let lastMoveAt = Date.now();
  let lastPos;
  try {
    while (Date.now() < end) {
      if (until && (await until())) return true;
      const pos = await predicted(page);
      if (!pos) {
        await sleep(80);
        continue;
      }
      const left = dist(goal, pos);
      if (left <= stopAt) return true;
      if (!lastPos || dist(pos, lastPos) > 3) {
        lastPos = pos;
        lastMoveAt = Date.now();
      }
      const stuck = Date.now() - lastMoveAt > 1_200;
      if (follower?.done && !stuck && left <= stopAt + 24) {
        await setKeys(page, held, eightWay(goal.x - pos.x, goal.y - pos.y));
        await sleep(30);
        continue;
      }
      if (!follower || follower.done || stuck) {
        if (follower && (stuck || follower.done)) replans++;
        if (replans > 3) return false;
        const route = findRoute(MAPS[mapId].grid, pos, goal);
        if (!route) return false;
        follower = new RouteFollower(route, 12);
        lastMoveAt = Date.now();
      }
      await setKeys(page, held, follower.steer(pos));
      await sleep(30);
    }
    return false;
  } finally {
    await setKeys(page, held, { x: 0, y: 0 });
  }
}

const MEADOW_GATE = MEADOW_01.links.find((l) => l.to === "town-01");
const TOWN_GATE = TOWN_01.links.find((l) => l.to === "meadow-01");

async function settledTiles(page) {
  return waitFor("พื้นในจอโหลดครบ", async () => {
    const a = await page.eval("globalThis.__upclassMapArt?.() ?? null");
    return a && a.ready && a.tilesFallback === 0 && a.tilesPending === 0 ? a : undefined;
  }, 30_000).catch(() => undefined);
}

// ---------- trace ของ Chrome ----------
const TRACE_CATEGORIES = [
  "-*",
  "devtools.timeline",
  "disabled-by-default-devtools.timeline",
  "disabled-by-default-devtools.timeline.frame",
  "v8.execute",
  "blink",
  "cc",
  "gpu",
  "viz",
  "loading",
  "toplevel",
  "blink.user_timing",
  "skia",
  "skia.gpu",
  "disabled-by-default-skia.gpu",
  "disabled-by-default-skia.shaders",
  "gpu.angle",
  "gpu.dawn",
  "disabled-by-default-gpu.dawn",
  "gpu.graphite.dawn",
].join(",");
// --trace-light: เฉพาะงานระดับบน + การสร้าง shader ของการ์ดจอ (trace เบาจนแทบไม่เปลี่ยนจังหวะเฟรม)
const TRACE_LIGHT_CATEGORIES = "-*,toplevel,blink.user_timing,disabled-by-default-skia.shaders";

async function startTrace(page) {
  await page.send("Tracing.start", { transferMode: "ReturnAsStream", traceConfig: { recordMode: "recordContinuously", includedCategories: (TRACE_LIGHT ? TRACE_LIGHT_CATEGORIES : TRACE_CATEGORIES).split(",").filter((c) => !c.startsWith("-")), excludedCategories: ["*"] } });
}

async function stopTrace(page, file) {
  const done = page.once("Tracing.tracingComplete");
  await page.send("Tracing.end");
  const { stream } = await done;
  const out = fs.createWriteStream(file);
  for (;;) {
    const r = await page.send("IO.read", { handle: stream, size: 4 * 1024 * 1024 }, 60_000);
    out.write(r.base64Encoded ? Buffer.from(r.data, "base64") : r.data);
    if (r.eof) break;
  }
  await page.send("IO.close", { handle: stream });
  await new Promise((resolve) => out.end(resolve));
  return file;
}

/**
 * สรุป trace: งานยาว (≥ 30 ms) บนเธรดหลักของหน้าเกม และบนเธรดหลักของ GPU
 * แต่ละงานบอกเวลาเฉพาะตัว (ไม่นับงานย่อย) ของชนิดงานที่กินมากสุด และฟังก์ชัน JS ที่กินมากสุด
 */
function summarizeTrace(file) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const events = Array.isArray(raw) ? raw : raw.traceEvents;
  const threads = new Map();
  for (const e of events) if (e.ph === "M" && e.name === "thread_name") threads.set(`${e.pid}:${e.tid}`, e.args.name);
  const byThread = new Map();
  for (const e of events) {
    if (e.ph !== "X" || typeof e.dur !== "number") continue;
    const k = `${e.pid}:${e.tid}`;
    let list = byThread.get(k);
    if (!list) byThread.set(k, (list = []));
    list.push(e);
  }
  const busiest = (name) => {
    let best;
    let bestDur = -1;
    for (const [k, list] of byThread) {
      if (threads.get(k) !== name) continue;
      const d = list.reduce((s, e) => s + e.dur, 0);
      if (d > bestDur) (bestDur = d), (best = k);
    }
    return best;
  };
  const report = {};
  // เวลา 0 = performance.mark("te-from") ที่ measureEntry ใส่ตอนเริ่มเก็บ (ไม่มี = event แรกของ trace)
  let t0 = events.find((e) => e.name === "te-from" && typeof e.ts === "number")?.ts ?? Infinity;
  if (t0 === Infinity) for (const e of events) if (typeof e.ts === "number" && e.ts > 0 && e.ts < t0) t0 = e.ts;
  for (const [label, threadName] of [["main", "CrRendererMain"], ["gpu", "CrGpuMain"], ["viz", "VizCompositorThread"], ["compositor", "Compositor"]]) {
    const k = busiest(threadName);
    if (!k) continue;
    const list = byThread.get(k).sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    const tops = list.filter((e) => (e.name === "ThreadControllerImpl::RunTask" || e.name === "RunTask") && e.dur >= 30_000);
    // งานยาวซ้อนกันได้ (RunTask ซ้อนใน RunTask) ใช้เฉพาะตัวนอกสุด
    const outer = [];
    for (const t of tops) if (!outer.some((o) => t.ts >= o.ts && t.ts + t.dur <= o.ts + o.dur)) outer.push(t);
    report[label] = outer.map((t) => {
      const inside = list.filter((e) => e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur);
      const self = new Map();
      const fns = new Map();
      // เวลาเฉพาะตัว = เวลาของงาน − เวลาของลูกโดยตรง (เรียงตามเวลาเริ่ม ใช้กองซ้อน)
      const own = new Map(inside.map((e) => [e, e.dur]));
      const stack = [];
      for (const e of inside) {
        while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts) stack.pop();
        const parent = stack[stack.length - 1];
        if (parent && e.ts + e.dur <= parent.ts + parent.dur) own.set(parent, own.get(parent) - e.dur);
        stack.push(e);
      }
      for (const e of inside) {
        const key = e.name === "FunctionCall" || e.name === "EventDispatch" || e.name === "TimerFire" || e.name === "FireAnimationFrame"
          ? `${e.name}${e.args?.data?.type ? `(${e.args.data.type})` : ""}`
          : e.name;
        self.set(key, (self.get(key) ?? 0) + Math.max(0, own.get(e)));
        if (e.name === "FunctionCall" && e.args?.data) {
          const d = e.args.data;
          const f = `${d.functionName || "(anon)"} @${String(d.url || "").split("/").pop().split("?")[0]}:${d.lineNumber ?? ""}`;
          fns.set(f, (fns.get(f) ?? 0) + e.dur);
        }
      }
      const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, d]) => `${n} ${r1(d / 1000)}ms`);
      const topFns = [...fns].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, d]) => `${n} ${r1(d / 1000)}ms`);
      return { atMs: Math.round((t.ts - t0) / 1000), ms: r1(t.dur / 1000), top, fns: topFns };
    });
  }
  return report;
}

// ---------- วัด 1 ครั้งที่เข้าเมือง ----------
/** อ่านเฟรมและเฟรมยาวในช่วงเวลา [from, to] (performance.now ของหน้า) */
const WINDOW_JS = (from, to) => `(() => {
  const te = globalThis.__te;
  const frames = [];
  for (let i = 0; i < te.frames.length; i += 2) {
    const at = te.frames[i], d = te.frames[i + 1];
    if (at >= ${from} && at <= ${to}) frames.push([Math.round(at - ${from}), Math.round(d * 10) / 10]);
  }
  const loaf = te.loaf.filter((e) => e.startTime >= ${from} - 5 && e.startTime <= ${to} && e.duration >= 50).map((e) => ({
    at: Math.round(e.startTime - ${from}),
    ms: Math.round(e.duration),
    block: Math.round(e.blockingDuration),
    script: Math.round(e.scripts.reduce((s, x) => s + x.duration, 0)),
    render: e.renderStart > 0 ? Math.round(e.startTime + e.duration - e.renderStart) : 0,
    layout: e.styleAndLayoutStart > 0 ? Math.round(e.startTime + e.duration - e.styleAndLayoutStart) : 0,
    top: [...e.scripts].sort((x, y) => y.duration - x.duration).slice(0, 3).map((s) =>
      Math.round(s.duration) + "ms " + String(s.invoker).slice(0, 60) + " @" + String(s.sourceURL).split("/").pop().split("?")[0] + ":" + s.sourceFunctionName),
  }));
  return { frames, loaf };
})()`;

function frameStats(frames) {
  const d = frames.map((f) => f[1]).sort((a, b) => b - a);
  const total = frames.reduce((s, f) => s + f[1], 0);
  const p = (q) => (d.length ? d[Math.min(d.length - 1, Math.floor(d.length * (1 - q)))] : 0);
  return {
    frames: frames.length,
    worst: d[0] ?? 0,
    second: d[1] ?? 0,
    third: d[2] ?? 0,
    over50: d.filter((x) => x >= 50).length,
    over100: d.filter((x) => x >= 100).length,
    over200: d.filter((x) => x >= 200).length,
    p95: p(0.95),
    // เวลาที่เสียไปกับเฟรมยาว (ส่วนที่เกิน 1 เฟรม 16.7 ms)
    lostMs: Math.round(frames.reduce((s, f) => s + Math.max(0, f[1] - 16.7), 0)),
    spanMs: Math.round(total),
  };
}

async function measureEntry(page, label, traceFile) {
  // ยืนหน้าประตูฝั่งทุ่ง (จุดที่ออกจากเมืองมาถึง) รอนิ่ง แล้วเดินเข้า
  let ok = false;
  for (let i = 0; i < 3 && !ok; i++) ok = await walkTo(page, "meadow-01", MEADOW_GATE.arrive, 14, 90_000);
  if (!ok) throw new Error("เดินไปหน้าประตูเมืองไม่ถึง");
  await settledTiles(page);
  await sleep(2000);
  if (traceFile) await startTrace(page);
  const from = await page.eval(`(performance.mark("te-from"), performance.now())`);
  const before = (await page.read("__upclass.town.transferLog()"))?.length ?? 0;
  const inTown = async () => (await page.view())?.mapId === "town-01";
  const reached = await walkTo(page, "meadow-01", { x: MEADOW_GATE.x, y: MEADOW_GATE.y }, 8, 20_000, inTown);
  const v = await waitFor("ถึงเมือง", async () => {
    const view = await page.view();
    return view?.mapId === "town-01" && view.status === "connected" && me(view) ? view : undefined;
  }, 30_000);
  const t = await waitFor("บันทึกการย้ายแมพ", async () => {
    const list = await page.read("__upclass.town.transferLog()");
    const last = list?.[list.length - 1];
    return list && list.length > before && last.arrivedAt !== undefined ? last : undefined;
  }, 20_000);
  // เก็บต่อหลังถึงเมือง
  await sleep(AFTER_MS);
  const to = await page.eval("performance.now()");
  const w = await page.eval(WINDOW_JS(from, to));
  const art = await page.eval("globalThis.__upclassMapArt?.() ?? null");
  const gpuWarm = await page.eval("globalThis.__upclassGpuWarm ?? null");
  // ลายนิ้วมือพิกเซลของ canvas ใน HUD (เทียบว่า --try hud-stops ได้ภาพเท่าเดิมทุกพิกเซล)
  const hudHash = await page.eval(HUD_HASH_JS).catch(() => null);
  // ชนิดการวาดที่เห็นครั้งแรกหลังเริ่มเดินเข้าประตู (--sig)
  const sigs = SIG ? await page.eval(`(globalThis.__teSig?.list ?? []).filter((s) => s[0] >= ${from}).map((s) => [s[0] - ${from}, s[1]])`) : undefined;
  const order = await page.eval("globalThis.__upclassMapArtOrder?.() ?? []");
  let trace;
  if (traceFile) {
    await stopTrace(page, traceFile);
    trace = summarizeTrace(traceFile);
  }
  const transferAt = Math.round(t.at - from);
  const arrivedAt = Math.round(t.arrivedAt - from);
  // ช่วงสนใจ: ตั้งแต่ได้ตั๋วย้ายแมพ ถึง --after วินาทีหลังถึงเมือง (ไม่นับเดินในทุ่งก่อนเข้าประตู)
  const inWindow = w.frames.filter((f) => f[0] >= transferAt);
  const stats = frameStats(inWindow);
  const worstAt = inWindow.reduce((b, f) => (f[1] > (b?.[1] ?? 0) ? f : b), undefined);
  return {
    label,
    reached,
    mapId: v.mapId,
    // ผู้เล่นอื่นในเมืองตอนถึง (สคริปต์นี้ใช้ client เดียว = ตัวละครของรอบก่อนที่ยังค้างในช่วงรอต่อใหม่ 30 วินาที)
    others: v.players.filter((p) => !p.self).length,
    gpuWarm,
    transferAt,
    arrivedAt,
    transferMs: arrivedAt - transferAt,
    worstAtMs: worstAt ? worstAt[0] - arrivedAt : null,
    ...stats,
    longFrames: inWindow.filter((f) => f[1] >= 50).map((f) => ({ atFromArrival: f[0] - arrivedAt, ms: f[1] })),
    loaf: w.loaf.filter((e) => e.at >= transferAt - 20).map((e) => ({ ...e, atFromArrival: e.at - arrivedAt })),
    art: art && { npcSet: art.npcSet, npcSheets: art.npcSheets, npcSheetMB: art.npcSheetMB, decodedMB: art.decodedMB, imagesLoaded: art.imagesLoaded, tilesFallback: art.tilesFallback, loads: art.loads, failures: art.failures, decodes: art.decodes },
    // ภาพของแมพใหม่ที่โหลดเสร็จ (ms นับจากสร้าง MapArt ของเมือง ≈ ถึงเมือง)
    order: order.slice(0, 60),
    trace,
    hudHash,
    ...(sigs ? { newDrawKinds: sigs.map(([at, s]) => ({ atFromArrival: Math.round(at - arrivedAt), kind: s })) } : {}),
  };
}

async function leaveTown(page) {
  const inMeadow = async () => (await page.view())?.mapId === "meadow-01";
  await walkTo(page, "town-01", { x: TOWN_GATE.x, y: TOWN_GATE.y }, 8, 60_000, inMeadow);
  await waitFor("กลับถึงทุ่ง", async () => {
    const view = await page.view();
    return view?.mapId === "meadow-01" && view.status === "connected" && me(view) ? view : undefined;
  }, 30_000);
  await settledTiles(page);
}

async function oneRun(run, chrome) {
  const profile = KEEP_PROFILE ? path.resolve(KEEP_PROFILE) : path.join(OUT, `profile-${TAG}-${run}`);
  const debugPort = await freePort();
  const br = await launch(debugPort, chrome, profile);
  const page = br.page;
  const name = `เข้าเมือง-${String(Date.now()).slice(-5)}`;
  const entries = [];
  try {
    await page.send("Page.navigate", { url: gameUrl(name) });
    await waitFor("เข้าทุ่ง", async () => {
      const v = await page.view();
      return v?.status === "connected" && v.mapId === "meadow-01" && me(v) ? v : undefined;
    }, 40_000);
    await settledTiles(page);
    if (ZOOM !== 100) {
      await page.read(`__upclass.zoom.set(${ZOOM})`);
      await waitFor("ซูมนิ่ง", async () => {
        const z = await page.read("__upclass.zoom.read()");
        return z && z.percent === ZOOM && Math.abs(z.scale - z.targetScale) < 1e-6 && z.decodeScale === z.targetScale ? z : undefined;
      }, 10_000);
      await settledTiles(page);
    }
    if (TRY.has("prewarm-card")) {
      // จำลองทางเลือก B: การ์ด "กำลังเข้า ทุ่งใบอ่อน" ขึ้นตอนเข้าเกม (shader เบลอ/เงาสร้างตอนนี้แทนตอนเหยียบประตูเมือง)
      await page.read(`(__upclass.scene.transferScreen.show("ทุ่งใบอ่อน", "meadow-01"), setTimeout(() => __upclass.scene.transferScreen.arrive("ทุ่งใบอ่อน", "meadow-01"), 50), true)`);
      await sleep(1500);
    }
    for (let i = 0; i < ENTRIES; i++) {
      const label = i === 0 ? "first" : `again${i}`;
      // --trace = ครั้งแรกของรอบ 1 · --trace-light = ครั้งแรกของทุกรอบ (ไฟล์ละรอบ)
      const traceFile = TRACE && (run === 1 || TRACE_LIGHT) && i === 0 ? path.join(OUT, `trace-${TAG}${TRACE_LIGHT ? `-r${run}` : ""}.json`) : undefined;
      const e = await measureEntry(page, label, traceFile);
      entries.push(e);
      log(`รอบ ${run} ${label}: ย้ายแมพ ${e.transferMs} ms · ช้าสุด ${e.worst} ms (หลังถึง ${e.worstAtMs} ms) · อันดับ 2 ${e.second} · ≥50 ms ${e.over50} เฟรม · ≥100 ms ${e.over100} · เสีย ${e.lostMs} ms`);
      if (i + 1 < ENTRIES) await leaveTown(page);
    }
    const zoom = await page.read("__upclass.zoom.read()");
    return { run, zoom: zoom?.percent, entries, errors: page.errors.slice(0, 10) };
  } finally {
    await closeChrome(br);
    if (!KEEP_PROFILE) fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

async function main() {
  // --summarize <trace.json>: สรุป trace ที่บันทึกไว้แล้ว ไม่เปิดเกม
  const summarize = opt("summarize", "");
  if (summarize) {
    console.log(JSON.stringify(summarizeTrace(summarize), null, 1));
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome (ใส่ --chrome <path>)");
    process.exit(2);
  }
  const clientUp = await fetch(CLIENT).then((r) => r.ok, () => false);
  if (!(await portOpen(GAME_PORT)) || !clientUp) {
    console.error(`ต้องเปิดเซิร์ฟเวอร์เกม (พอร์ต ${GAME_PORT}) และหน้าเว็บ (${CLIENT}) ก่อน`);
    process.exit(2);
  }
  log(`Chrome ${chrome} · ${W}×${H} · ซูม ${ZOOM}% · ${RUNS} รอบ × ${ENTRIES} ครั้ง · โปรไฟล์ ${KEEP_PROFILE ? "เดิม " + KEEP_PROFILE : "ใหม่ทุกรอบ"} · ผล ${OUT}`);
  const runs = [];
  let failed = 0;
  for (let run = 1; run <= RUNS; run++) {
    try {
      runs.push(await oneRun(run, chrome));
    } catch (err) {
      failed++;
      log(`รอบ ${run} วัดไม่ได้: ${err.message}`);
      runs.push({ run, error: err.message });
    }
  }
  const label = opt("label", "");
  const file = path.join(OUT, `entry-${TAG}${KEEP_PROFILE ? "-warm" : ""}${EXTRA_QUERY ? "-" + EXTRA_QUERY.replace(/[^a-z0-9=]+/gi, "_") : ""}${TRY.size ? "-try-" + [...TRY].join("+") : ""}${label ? "-" + label : ""}.json`);
  fs.writeFileSync(file, JSON.stringify({ size: SIZE, zoom: ZOOM, query: EXTRA_QUERY, css: EXTRA_CSS, sig: SIG, try: [...TRY], profile: KEEP_PROFILE ? "warm" : "fresh", runs }, null, 1));
  console.log(`\nสรุป ${SIZE} ซูม ${ZOOM}% (ms):`);
  console.log("รอบ | ครั้ง | ย้ายแมพ | ช้าสุด | อันดับ2 | อันดับ3 | ≥50 | ≥100 | เสียรวม");
  for (const r of runs) for (const e of r.entries ?? []) console.log(`${r.run} | ${e.label} | ${e.transferMs} | ${e.worst} | ${e.second} | ${e.third} | ${e.over50} | ${e.over100} | ${e.lostMs}`);
  console.log(`ผล ${file}`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
