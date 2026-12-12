// ทัวร์แมพทุ่งใบอ่อน v64 ในเกมจริง · เจ้าของไฟล์: หัวหน้า (เพิ่ม 12 ธันวาคม 2026)
//
// เปิด Chrome แบบไม่มีหน้าจอ 1 ตัว เข้าเกมจริง (vite dev + เซิร์ฟเวอร์เกม) แล้ว:
//   1. เดินจริงด้วยปุ่ม: ไปยืนหลังต้นสนใกล้จุดเกิด (ดูต้นไม้โปร่ง) → ขึ้นไปแนวสะพานกลาง → ข้ามไปตะวันออก → ข้ามกลับ
//   2. เลื่อนกล้องอย่างเดียวแบบงูเลื้อยทั่ว 16 จอ (ผู้เล่นยืนนิ่ง) วัด FPS, เฟรมที่พื้นยังโหลดไม่ทัน, หน่วยความจำ
//   3. ถ่ายภาพจุดสำคัญ 11 จุด + มุมแมพ ด้วยการเลื่อนกล้องไปดู (ไม่ใช่เดินไป) รอให้พื้นชิ้นจริงโหลดครบก่อนถ่าย
//   4. เปิดใหม่ด้วย ?debug=collide แล้วถ่ายจุดเดิมอีกรอบ ไว้เทียบขอบชนกับภาพ
// ผลอยู่ใน --out (results.json, results.md, ภาพ PNG) ไม่ commit ภาพ
//
// ใช้: node tools/e2e/map-tour.mjs --size 1920x1080 --out <โฟลเดอร์>
// ตัวเลือกเหมือน two-players.mjs: --client --port --chrome --gl --keep  และ --skip-walk --skip-debug
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5173").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2567"));
const [W, H] = opt("size", "1920x1080").split("x").map(Number);
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-tour-${STAMP}`)));
const NAME = `ทัวร์-${String(Date.now()).slice(-4)}`;
const SIZE = `${W}x${H}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ]
    .filter(Boolean)
    .find((p) => fs.existsSync(p));
}

function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host: "127.0.0.1" });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), 30_000);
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
  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };
    return this.send("Input.dispatchKeyEvent", { type, code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] ?? 0 });
  }
  async shot(name) {
    const r = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, `${SIZE}-${name}.png`);
    fs.writeFileSync(file, Buffer.from(r.data, "base64"));
    return path.basename(file);
  }
}

async function launch(debugPort, chrome) {
  const profile = path.join(OUT, `profile-${SIZE}`);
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
      "--enable-precise-memory-info",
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
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch {
      /* ยังไม่พร้อม */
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
  return { page, proc, profile };
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const url = (debug) => {
  const q = new URLSearchParams({ name: NAME, fps: "1" });
  if (debug) q.set("debug", "collide");
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
  return `${CLIENT}/?${q}`;
};

const ART = "globalThis.__upclassMapArt ? globalThis.__upclassMapArt() : undefined";
const POS = "globalThis.__upclass ? globalThis.__upclass.predicted() : undefined";

/** ตัวนับเฟรม: เก็บเวลาแต่ละเฟรม และนับเฟรมที่พื้นในกล้องยังเป็นภาพสำรอง */
const RECORDER = `(() => {
  const r = { d: [], fallbackFrames: 0, frames: 0, maxMB: 0, maxHeapMB: 0, on: true };
  let last = performance.now();
  const f = (t) => {
    if (!r.on) return;
    r.d.push(t - last); last = t; r.frames++;
    const a = globalThis.__upclassMapArt?.();
    if (a) { if (a.tilesFallback > 0) r.fallbackFrames++; r.maxMB = Math.max(r.maxMB, a.decodedMB); }
    if (performance.memory) r.maxHeapMB = Math.max(r.maxHeapMB, performance.memory.usedJSHeapSize / 1048576);
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  globalThis.__tour = r;
  return true;
})()`;
const READ_RECORDER = `(() => { const r = globalThis.__tour; r.on = false; const d = r.d.slice(1).sort((a, b) => a - b);
  const avg = d.reduce((s, x) => s + x, 0) / Math.max(1, d.length);
  return { frames: r.frames, avgFps: Math.round(1000 / avg * 10) / 10, p95Ms: Math.round((d[Math.floor(d.length * 0.95)] ?? 0) * 10) / 10,
    worstMs: Math.round((d[d.length - 1] ?? 0) * 10) / 10, fallbackFrames: r.fallbackFrames, maxDecodedMB: r.maxMB, maxHeapMB: Math.round(r.maxHeapMB * 10) / 10 }; })()`;

async function openGame(page, debug) {
  await page.send("Page.navigate", { url: url(debug) });
  await waitFor("เข้าเกม", () => page.eval(`(() => { const p = ${POS}; return p && p.x > 0 ? p : undefined; })()`).catch(() => undefined), 30_000);
  await waitFor("ภาพแมพพร้อม", () => page.eval(`(() => { const a = ${ART}; return a && a.ready && a.tilesFallback === 0 && a.tilesPending === 0 && a.tilesShown > 0; })()`).catch(() => false), 30_000);
}

/** เดินด้วยปุ่มจริงจนตำแหน่งแกนหนึ่งถึงเป้า หรือหยุดนิ่ง (ติดของ) */
async function walkAxis(page, axis, target, maxMs = 12_000) {
  const now = await page.eval(POS);
  const sign = Math.sign(target - now[axis]);
  if (sign === 0) return now;
  const code = axis === "x" ? (sign > 0 ? "KeyD" : "KeyA") : sign > 0 ? "KeyS" : "KeyW";
  await page.keyEvent("keyDown", code);
  const end = Date.now() + maxMs;
  let last = now[axis];
  let still = 0;
  let p = now;
  while (Date.now() < end) {
    await sleep(40);
    p = await page.eval(POS);
    if ((p[axis] - target) * sign >= -4) break;
    if (Math.abs(p[axis] - last) < 0.5) {
      if (++still > 12) break;
    } else still = 0;
    last = p[axis];
  }
  await page.keyEvent("keyUp", code);
  await sleep(300);
  return page.eval(POS);
}

async function lookAt(page, x, y) {
  await page.eval(`(() => { const c = globalThis.__upclass.scene.cameras.main; c.stopFollow(); c.centerOn(${x}, ${y}); return true; })()`);
}

async function main() {
  const chrome = findChrome();
  if (!chrome) throw Object.assign(new Error("ไม่พบ Chrome"), { code: 2 });
  const clientUp = await fetch(CLIENT).then((r) => r.ok).catch(() => false);
  if (!(await portOpen(GAME_PORT)) || !clientUp) throw Object.assign(new Error("เซิร์ฟเวอร์เกมหรือหน้าเว็บยังไม่รัน"), { code: 2 });
  fs.mkdirSync(OUT, { recursive: true });
  const { page, proc, profile } = await launch(9400 + Math.floor(Math.random() * 400), chrome);
  const result = { size: SIZE, name: NAME, walk: {}, sweep: {}, spots: [], debugSpots: [], errors: [] };
  try {
    await openGame(page, false);
    result.gpu = await page.eval(`(() => { const gl = document.createElement("canvas").getContext("webgl"); const d = gl && gl.getExtension("WEBGL_debug_renderer_info"); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?"; })()`);
    const landmarks = await page.eval(`fetch("/art/v64/manifest.json").then((r) => r.json()).then((m) => m.landmarks)`);
    log(`เข้าเกม ${NAME} ที่ ${SIZE} GPU ${result.gpu}`);

    if (!flag("skip-walk")) {
      await page.eval(RECORDER);
      const start = await page.eval(POS);
      // 1) ไปยืนหลังต้นสน (4198, 2431): เดินตะวันออก แล้วลงใต้จนติดต้นไม้
      await walkAxis(page, "x", 4198);
      const behind = await walkAxis(page, "y", 2381);
      result.walk.behindTree = { at: behind, shot: await page.shot("walk-behind-tree") };
      log("ยืนหลังต้นสน", behind);
      // 2) ขึ้นไปแนวกลางสะพานกลาง (y 2304) แล้วข้ามไปตะวันออกและกลับ
      await walkAxis(page, "y", 2304);
      const onBridge = await walkAxis(page, "x", 4500);
      result.walk.onBridge = { at: onBridge, shot: await page.shot("walk-on-bridge") };
      const east = await walkAxis(page, "x", 4800);
      const west = await walkAxis(page, "x", 4200);
      result.walk.crossEast = { at: east, ok: east.x >= 4780 };
      result.walk.crossWest = { at: west, ok: west.x <= 4220 };
      // 3) เดินตรงข้ามน้ำนอกสะพาน (y + 260) ต้องติด
      await walkAxis(page, "y", 2564);
      const blocked = await walkAxis(page, "x", 4800, 6000);
      result.walk.waterBlocks = { at: blocked, ok: blocked.x < 4700 };
      result.walk.start = start;
      result.walk.frames = await page.eval(READ_RECORDER);
      log("เดิน", JSON.stringify(result.walk.frames), "ข้ามไป", result.walk.crossEast.ok, "ข้ามกลับ", result.walk.crossWest.ok, "น้ำกั้น", result.walk.waterBlocks.ok);

      // 4) เลื่อนกล้องอย่างเดียวทั่วแมพ (งูเลื้อย 4 แถว) ความเร็ว 600 พิกเซล/วินาที
      await page.eval(RECORDER);
      const before = await page.eval(ART);
      const rows = [540, 1620, 2700, 3780];
      const xs = [W / 2, 7680 - W / 2];
      const speed = 600;
      for (let r = 0; r < rows.length; r++) {
        const [x0, x1] = r % 2 === 0 ? xs : [xs[1], xs[0]];
        const dist = Math.abs(x1 - x0);
        const t0 = Date.now();
        for (;;) {
          const k = Math.min(1, ((Date.now() - t0) / 1000) * (speed / dist));
          await lookAt(page, x0 + (x1 - x0) * k, rows[r]);
          if (k >= 1) break;
          await sleep(16);
        }
      }
      const after = await page.eval(ART);
      result.sweep = { ...(await page.eval(READ_RECORDER)), speedPxPerS: speed, loads: after.loads - before.loads, releases: after.releases - before.releases, tilesLoadedAtEnd: after.tilesLoaded, failures: after.failures };
      log("กวาดกล้อง", JSON.stringify(result.sweep));
    }

    // 5) ภาพจุดสำคัญและมุมแมพ (เลื่อนกล้องไปดู)
    const spots = [
      ...landmarks.map((l) => ({ id: l.id, name: l.name, x: l.x, y: l.y })),
      { id: "edge-nw", name: "มุมซ้ายบน", x: 0, y: 0 },
      { id: "edge-se", name: "มุมขวาล่าง", x: 7680, y: 4320 },
    ];
    const shoot = async (list, prefix) => {
      for (const s of list) {
        await lookAt(page, s.x, s.y);
        await sleep(100);
        await waitFor(`พื้นที่ ${s.name}`, () => page.eval(`(() => { const a = ${ART}; return a && a.tilesPending === 0 && a.tilesFallback === 0; })()`), 10_000, 100).catch(() => undefined);
        await sleep(350);
        const a = await page.eval(ART);
        list === spots ? result.spots.push({ ...s, shot: await page.shot(`${prefix}${s.id}`), tilesShown: a.tilesShown, propsDrawn: a.propsDrawn, fallback: a.tilesFallback })
          : result.debugSpots.push({ ...s, shot: await page.shot(`${prefix}${s.id}`) });
      }
    };
    await shoot(spots, "spot-");
    log(`ถ่ายจุดสำคัญ ${result.spots.length} ภาพ`);

    if (!flag("skip-debug")) {
      await openGame(page, true);
      const debugList = spots.filter((s) => ["glade", "shrine", "cave", "north", "city", "bridge", "south", "edge-nw"].includes(s.id));
      result.debugSpots = [];
      const keep = result.spots;
      await shoot(debugList, "collide-");
      result.spots = keep;
      log(`ถ่ายภาพขอบชน ${result.debugSpots.length} ภาพ`);
    }
  } finally {
    result.errors = page.errors;
    fs.writeFileSync(path.join(OUT, `results-${SIZE}.json`), JSON.stringify(result, null, 2));
    proc.kill();
    await sleep(500);
    if (!flag("keep")) fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  log(`ผลอยู่ที่ ${OUT}`);
  if (result.errors.length) log("ข้อผิดพลาดในหน้าเว็บ:", result.errors);
  const ok = flag("skip-walk") || (result.walk.crossEast.ok && result.walk.crossWest.ok && result.walk.waterBlocks.ok);
  process.exit(ok && result.errors.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(err.code ?? 1);
});
