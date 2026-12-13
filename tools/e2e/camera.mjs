// เทสต์กล้อง V80 ในเกมจริง (ผู้เล่น 1 หน้าต่าง) · เจ้าของไฟล์: ลูกทีม ก (รอบ 9 · 13 ธ.ค. 2026)
//
// ตรวจตาม coord/visual-handoff-v80.md ของ Codex (สาขา codex/visual-team-v71) และคำสั่งหัวหน้ารอบ 9:
//   1. เข้าทุ่งที่จุดเกิด: กล้อง 0.805 ที่ 100% เห็นโลก = หน้าต่าง / 0.805 · สไลม์และเงาวาด ×0.8 (ภาพ × 0.805 ครั้งเดียว)
//      ป้ายชื่อบนจอ 18 px · ภาพ glade-100
//   2. ล้อเมาส์: ล้อลงที่ 100% ไม่ถอย (ป้าย "100%") · ล้อขึ้น 1 จังหวะ = 105% · Ctrl+ล้อ เกมไม่รับและไม่ยกเลิก (ปล่อยให้เบราว์เซอร์)
//      ล้อบนแผง HUD (มินิแมป) ไม่ซูม · แผนที่ใหญ่เปิดอยู่ไม่ซูม · หมุนขึ้นเกินขอบหยุด 150% · ป้ายระดับหายเองหลัง 1.6 วินาที
//   3. ปุ่ม 0 คืน 100% · หมุนหลายจังหวะต่อกัน (125 → 120 → 100)
//   4. ที่ 150%: ป้ายชื่อและแผง HUD ขนาดบนจอเท่าเดิม · สไลม์ ×0.8 ยังถูก · ภาพแมพถอดใหม่ให้คม (สเกลถอด 1.2075) · ภาพ glade-150
//   5. เมาส์บนสไลม์ที่ 100% และ 150%: ล็อกเป้าตัวนั้น จุดโลกใต้เมาส์ตรงตัวสไลม์ · คลิกแล้วตีโดนตัวนั้น
//   6. ซูม 130% แล้วเดินเข้าประตูเมือง: ถึงเมืองยัง 130% · รีโหลดในเมือง = 100% ที่ 0.805 (ค่าเริ่มของเมือง)
//   7. เจ้าหน้าที่กิลด์: คลิกตัวที่ 100% และ 150% เปิดบทสนทนาทั้งสองครั้ง · ล้อระหว่างคุยไม่ซูม · ภาพ clerk-100 / clerk-150
//   8. ซูม 150% แล้วเดินออกประตูกลับทุ่ง: ถึงทุ่งยัง 150%
//   9. ไม่มี error ในหน้าเว็บ
//  10. ป้ายชื่อตัวเราบนจอ 18 px ทั้ง 100% และ 150% (ป้ายคงขนาดเป็นงานของทีม ค: 7fe7eee บนสาขา claude/r1-client-e2bbd2
//      ถ้ายังไม่รวมสาขานั้น ข้อนี้ตกตามคาด ข้ออื่นไม่ขึ้นกับป้าย)
// ภาพเทียบของ Codex (v80) คัดจาก git ไปไว้ในโฟลเดอร์ผลด้วย (codex-v80-*.jpg) ถ้ามีสาขา origin/codex/visual-team-v71
//
// ต้องมีเซิร์ฟเวอร์ก่อน (ตัวละครใหม่เกิดในทุ่ง):
//   node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้>
//   cd packages/client && npx vite --port 5174 --strictPort
// แล้วรัน:
//   node --import tsx tools/e2e/camera.mjs --client http://localhost:5174 --port 2667 --size 1366x768 --out <โฟลเดอร์>
// ตัวเลือก: --size 1920x1080 · --chrome <path> · --gl d3d11|swiftshader|auto · --debug-port N · --keep (ไม่ลบโปรไฟล์ Chrome)
// ผลออก: exit 0 = ผ่านทุกข้อ, 1 = มีข้อไม่ผ่าน, 2 = เตรียมไม่ได้
// ตัวช่วยเปิด Chrome / DevTools / เดินตามทาง คัดจาก tools/e2e/town.mjs (ไม่มีไฟล์ตัวช่วยกลาง)
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { MEADOW_01 } = await import("@upclass/shared/data/maps.ts");
const { TOWN_01, TOWN_01_SPOTS } = await import("@upclass/shared/data/town-01.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { compileCollision } = await import("@upclass/shared/rules/collision.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5174").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2667"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-camera-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAME = `กล้อง-${RUN}`;

/** ค่ากล้อง V80 (ตรงกับ packages/client/src/logic/camera-zoom.ts) */
const BASE = 0.805;
const scaleOf = (percent) => (BASE * percent) / 100;
/** หน่วยวาดของภาพ Codex (art/world/units.ts) และขนาดภาพสไลม์/เงาในหน่วยนั้น */
const UNIT = 1.23;
const SLIME_W = 80;
const SLIME_SHADOW_W = 61;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const r2 = (v) => Math.round(v * 100) / 100;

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

/**
 * วัดสิ่งที่วาดบนผืนโลก (canvas.art-world) ทุกเฟรม ใส่ก่อนหน้าเว็บโหลด:
 * - ความกว้างบนจอ (พิกเซล CSS) ของภาพสไลม์ (drawImage(-40, -73, 80, 80) ใน slime.ts) และของเงาที่ส่งความกว้าง 61×0.8
 *   (เงาสไลม์ตอนอยู่บนพื้น · เงาผู้เล่นกว้าง 56) · จับจากค่าที่ส่งให้ drawImage เพราะ Phaser โหลดภาพเป็น blob: ไม่เห็นชื่อไฟล์
 * - ขนาดตัวอักษรบนจอของป้ายชื่อตัวเรา ("Lv. …  <ชื่อ>")
 * - ล้อเมาส์: กดปุ่มร่วมไหม และถูกยกเลิก (preventDefault) หลังทุกตัวฟังทำงานแล้วหรือไม่
 */
const INSTRUMENT = `(() => {
  const rec = (globalThis.__cam = { slime: [], shadow: [], plate: [], wheels: [] });
  const keep = (list, v) => { list.push(v); if (list.length > 400) list.splice(0, list.length - 400); };
  const P = CanvasRenderingContext2D.prototype;
  const drawImage = P.drawImage;
  const fillText = P.fillText;
  const scaleNow = (c) => { const t = c.getTransform(); return Math.hypot(t.a, t.b) / (Math.min(2, devicePixelRatio || 1)); };
  P.drawImage = function (img, ...a) {
    if (this.canvas && this.canvas.classList && this.canvas.classList.contains("art-world")) {
      if (a.length === 4) {
        const w = Math.abs(a[2]) * scaleNow(this);
        if (a[0] === -40 && a[1] === -73 && a[2] === 80 && a[3] === 80) keep(rec.slime, w);
        if (Math.abs(a[2] - 61 * 0.8) < 1e-6) keep(rec.shadow, w);
      }
    }
    return drawImage.call(this, img, ...a);
  };
  P.fillText = function (text, x, y, ...rest) {
    if (this.canvas && this.canvas.classList && this.canvas.classList.contains("art-world") && typeof text === "string" && text.startsWith("Lv. ")) {
      const px = Number((/([\\d.]+)px/.exec(this.font) || [])[1] || 0);
      keep(rec.plate, { text, px: px * scaleNow(this) });
    }
    return fillText.call(this, text, x, y, ...rest);
  };
  addEventListener("wheel", (e) => {
    const entry = { ctrl: e.ctrlKey, deltaY: e.deltaY, target: e.target && e.target.tagName };
    rec.wheels.push(entry);
    setTimeout(() => { entry.prevented = e.defaultPrevented; }, 0);
  }, { passive: true });
})()`;

class Page {
  constructor(label, ws) {
    this.label = label;
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") {
        this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      }
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 20_000);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${this.label}: ${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${this.label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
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
  zoom() {
    return this.read("__upclass.zoom.read()");
  }
  town(fn, ...a) {
    return this.read(`__upclass.town.${fn}(${a.map((x) => JSON.stringify(x)).join(",")})`);
  }

  async key(code, ms = 60) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyE: 69, KeyM: 77, Escape: 27, Digit0: 48 };
    const key = code === "Escape" ? "Escape" : code === "Digit0" ? "0" : code.slice(3).toLowerCase();
    const text = type === "keyDown" && code === "Digit0" ? { text: "0" } : {};
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0, ...text });
  }

  move(x, y) {
    return this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }

  /** ล้อเมาส์จริง (deltaY บวก = หมุนลง) · modifiers: 2 = Ctrl */
  wheel(x, y, deltaY, modifiers = 0) {
    return this.send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY, modifiers });
  }

  async click(x, y) {
    await this.move(x, y);
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }

  async shot(name) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, `${name}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

async function launch(debugPort, chrome) {
  const profile = path.join(OUT, "profile");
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
  const page = new Page("ก", ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { page, proc, profile, exited };
}

function gameUrl() {
  // mute=1: เทสต์ต้องเงียบ (กติกาเจ้าของ 13 ธ.ค.) คู่กับ --mute-audio ของ Chrome · สาขาที่ยังไม่มี startMuted (8c158ac) ไม่สนค่านี้
  const q = new URLSearchParams({ mute: "1", slot: "1", name: NAME, fps: "1" });
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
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
const snap = (mapId, p) => MAPS[mapId].grid.centerOf(MAPS[mapId].grid.nearestFree(p));

async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}

const predicted = (page) => page.eval("__upclass.predicted() ?? null").catch(() => null);

async function walkTo(page, mapId, goal, stopAt = 16, timeoutMs = 30_000, until) {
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

// ---------- ผล ----------
const results = [];
function record(no, name, pass, detail) {
  results.push({ no, name, pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} ${no}. ${name} · ${detail}`);
}

const near = (a, b, eps) => Math.abs(a - b) <= eps;
const CX = Math.round(W / 2);
const CY = Math.round(H / 2);

/** หมุนล้อที่จุด (x, y) แล้วรอจนกล้องนิ่ง (เลื่อนนุ่ม 160 ms) */
async function wheelAt(page, x, y, deltaY, modifiers = 0) {
  await page.wheel(x, y, deltaY, modifiers);
  await sleep(60);
  return settle(page);
}

/** รอจนสเกลกล้องถึงระดับที่เลือก (หรือ 1.5 วินาที) คืนค่าที่อ่านได้ */
async function settle(page) {
  let z;
  for (let i = 0; i < 25; i++) {
    z = await page.zoom();
    if (z && Math.abs(z.scale - z.targetScale) < 1e-9) return z;
    await sleep(60);
  }
  return z;
}

/** กรอบบนจอของแผง HUD ทุกแผ่น (canvas ใน .ahud) */
const HUD_RECTS = `[...document.querySelectorAll(".ahud canvas")].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })`;
/** กลางแผง HUD ทุกแผ่นที่เห็น: แผงแคนวาส และแผง DOM ของ HUD V34 (แชท มินิแมป ตัวติดตามภารกิจ) ถ้ามี */
const HUD_POINTS = `(() => {
  const out = [];
  for (const el of document.querySelectorAll(".ahud canvas, .ahud-chat, .ahud-mini, .ahud-tracker")) {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (r.width < 8 || r.height < 8 || s.display === "none" || s.visibility === "hidden") continue;
    const name = (el.className || (el.parentElement && el.parentElement.className) || el.tagName).toString().replace(/ahud-anchor /, "");
    out.push({ name, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) });
  }
  return out;
})()`;

/** ค่าที่วัดจากผืนโลกในช่วงหลังสุด (เคลียร์ก่อนวัด) */
async function measure(page, ms = 700) {
  await page.eval("(() => { const r = globalThis.__cam; r.slime.length = 0; r.shadow.length = 0; r.plate.length = 0; return true; })()");
  await sleep(ms);
  return page.eval("(() => { const r = globalThis.__cam; return { slime: [...r.slime], shadow: [...r.shadow], plate: [...r.plate] }; })()");
}

/** สไลม์ยืนนิ่งไม่ย่อ/ยืด: มีเฟรมที่กว้างตรงค่าที่ควรเป็น (ภาพ 80 × 1.23 × 0.8 × สเกลกล้อง) */
function slimeCheck(m, scale) {
  const want = SLIME_W * UNIT * 0.8 * scale;
  const wantShadow = SLIME_SHADOW_W * UNIT * 0.8 * scale;
  const exact = m.slime.filter((w) => near(w, want, 0.05)).length;
  const shadowExact = m.shadow.filter((w) => near(w, wantShadow, 0.05)).length;
  const old = SLIME_W * UNIT * scale;
  const tooBig = m.slime.filter((w) => near(w, old, 0.05)).length;
  return { ok: exact > 0 && shadowExact > 0 && tooBig === 0, want: r2(want), wantShadow: r2(wantShadow), frames: m.slime.length, exact, shadowExact, oldSize: tooBig };
}

/** ป้ายชื่อตัวเรา: ตัวอักษรบนจอ 18 px ทุกระดับซูม */
function plateCheck(m) {
  const mine = m.plate.filter((p) => p.text.includes(NAME));
  const sizes = [...new Set(mine.map((p) => r2(p.px)))];
  return { ok: mine.length > 0 && sizes.every((s) => near(s, 18, 0.05)), sizes };
}

/** ผลป้ายชื่อแต่ละระดับ (ข้อ 10 สรุปท้าย) */
const plates = [];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome (ใส่ --chrome <path>)");
    process.exit(2);
  }
  // หน้าเว็บ: vite อาจฟังเฉพาะ ::1 (localhost) จึงถามด้วย HTTP แทนการต่อพอร์ต 127.0.0.1
  const clientUp = await fetch(CLIENT).then((r) => r.ok, () => false);
  if (!(await portOpen(GAME_PORT)) || !clientUp) {
    console.error(`ต้องเปิดเซิร์ฟเวอร์เกม (พอร์ต ${GAME_PORT}) และหน้าเว็บ (${CLIENT}) ก่อน`);
    process.exit(2);
  }
  copyCodexShots();
  const debugPort = Number(opt("debug-port", "0")) || (await freePort());
  log(`Chrome ${chrome} · ${W}×${H} · ผล ${OUT}`);
  const br = await launch(debugPort, chrome);
  const page = br.page;
  const shots = [];
  try {
    await page.send("Page.navigate", { url: gameUrl() });
    const start = await waitFor("เข้าทุ่ง", async () => {
      const v = await page.view();
      return v?.status === "connected" && v.mapId === "meadow-01" && me(v) ? v : undefined;
    }, 30_000);
    // รอพื้นในจอโหลดครบก่อนวัดและถ่ายภาพ
    await waitFor("พื้นในจอโหลดครบ", async () => {
      const a = await page.eval("globalThis.__upclassMapArt?.() ?? null");
      return a && a.ready && a.tilesFallback === 0 && a.tilesPending === 0 ? a : undefined;
    }, 30_000).catch(() => undefined);
    await sleep(1200);

    // ---------- 1. ค่าเริ่มต้นในทุ่ง ----------
    {
      const z = await page.zoom();
      const cam = await page.read("__upclass.cameraProbe()");
      const m = await measure(page, 1200);
      const slime = slimeCheck(m, BASE);
      const plate = plateCheck(m);
      const art = await page.eval("globalThis.__upclassMapArt?.() ?? null");
      const viewOk = near(cam.view.width, W / BASE, 0.5) && near(cam.view.height, H / BASE, 0.5);
      const centered = cam.centerOffset && Math.hypot(cam.centerOffset.x, cam.centerOffset.y) <= 2;
      // ป้ายระดับซูมขึ้นเฉพาะตอนเปลี่ยนระดับ: เข้าเกมใหม่ต้องไม่เห็น (ตรวจจาก display ที่คำนวณแล้ว ไม่ใช่แค่แอตทริบิวต์)
      const hintOff = !z.hint.visible && (await page.eval("(() => { const h = document.querySelector('.camera-zoom-hint'); return !!h && getComputedStyle(h).display === 'none'; })()"));
      const ok = z.percent === 100 && near(z.scale, BASE, 1e-9) && viewOk && centered && slime.ok && hintOff;
      plates.push({ percent: 100, ...plate });
      shots.push(await page.shot(`glade-100-${W}`));
      record(1, "ทุ่ง: กล้องเริ่ม 100% = 0.805 สไลม์และเงา ×0.8 · ป้ายซูมไม่ขึ้นตอนเข้าเกม", ok,
        `ระดับ ${z.percent}% สเกล ${z.scale} · ป้ายซูมซ่อน ${hintOff} · เห็นโลก ${r2(cam.view.width)}×${r2(cam.view.height)} (หน้าต่าง/0.805 = ${r2(W / BASE)}×${r2(H / BASE)}) · กลางจอห่างตัว ${JSON.stringify(cam.centerOffset)} · ` +
          `สไลม์กว้าง ${slime.want} px ตรง ${slime.exact}/${slime.frames} เฟรม เงา ${slime.wantShadow} px ตรง ${slime.shadowExact} · ขนาดเดิม(ไม่ย่อ) ${slime.oldSize} เฟรม · ป้ายชื่อ ${JSON.stringify(plate.sizes)} px · สเกลถอดภาพ ${z.decodeScale} ภาพถอดอยู่ ${art?.decodedMB} MB (${art?.imagesLoaded} ภาพ) · จุดเกิด (${Math.round(me(start)?.x)},${Math.round(me(start)?.y)})`);
    }

    // ---------- 2. ล้อเมาส์และสิ่งที่ไม่ให้ซูม ----------
    {
      const notes = [];
      let ok = true;
      const expect = (label, z, percent) => {
        const good = z && z.percent === percent && near(z.scale, scaleOf(percent), 1e-9);
        if (!good) ok = false;
        notes.push(`${label} ${z?.percent}%${good ? "" : ` (ควร ${percent}%)`}`);
      };
      await page.move(CX, CY);
      let z = await wheelAt(page, CX, CY, 100);
      expect("ล้อลงที่ 100%", z, 100);
      const hint100 = z.hint;
      if (!(hint100.visible && hint100.text === "100%")) ok = false;
      notes.push(`ป้าย ${hint100.visible ? hint100.text : "ไม่ขึ้น"}`);
      // ป้ายไม่ทับแผง HUD (แผงแคนวาส แชท มินิแมป ตัวติดตาม): ห้ามบังปุ่มลัดของ HUD
      const overlap = await page.eval(`(() => {
        const h = document.querySelector(".camera-zoom-hint").getBoundingClientRect();
        const hits = [];
        for (const el of document.querySelectorAll(".ahud canvas, .ahud-chat, .ahud-mini, .ahud-tracker")) {
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1 || getComputedStyle(el).display === "none") continue;
          if (h.left < r.right && h.right > r.left && h.top < r.bottom && h.bottom > r.top) hits.push((el.className || el.parentElement.className).toString());
        }
        return { at: [Math.round(h.left), Math.round(h.top), Math.round(h.width), Math.round(h.height)], hits };
      })()`);
      if (overlap.hits.length) ok = false;
      notes.push(`ป้ายอยู่ที่ ${JSON.stringify(overlap.at)} ทับแผง HUD ${overlap.hits.length ? overlap.hits.join(", ") : "ไม่มี"}`);
      z = await wheelAt(page, CX, CY, -100);
      expect("ล้อขึ้น 1", z, 105);
      // Ctrl+ล้อ: เกมไม่ซูมและไม่ยกเลิกเหตุการณ์ (เบราว์เซอร์ซูมหน้าได้)
      const before = await page.eval("({ dpr: devicePixelRatio, w: innerWidth, wheels: __cam.wheels.length })");
      z = await wheelAt(page, CX, CY, -100, 2);
      await sleep(50);
      const ctrl = await page.eval(`__cam.wheels.slice(${before.wheels})`);
      expect("Ctrl+ล้อ", z, 105);
      const ctrlFree = ctrl.length > 0 && ctrl.every((w) => w.ctrl && w.prevented === false);
      if (!ctrlFree) ok = false;
      notes.push(`Ctrl+ล้อ ไม่ถูกยกเลิก ${ctrlFree}`);
      const after = await page.eval("({ dpr: devicePixelRatio, w: innerWidth })");
      if (after.dpr !== before.dpr || after.w !== before.w) notes.push(`(หน้าเว็บถูกซูมโดยเบราว์เซอร์ ${JSON.stringify(after)})`);
      const plain = await page.eval("__cam.wheels.filter((w) => !w.ctrl).slice(-1)[0]");
      if (plain?.prevented !== true) ok = false;
      notes.push(`ล้อปกติถูกยกเลิก (หน้าไม่เลื่อน) ${plain?.prevented}`);
      // ล้อบนแผง HUD ทุกแผ่น (กลางแผง): ไม่ซูม
      const panels = await page.eval(HUD_POINTS);
      const zoomedOn = [];
      for (const p of panels) {
        const zp = await wheelAt(page, p.x, p.y, -100);
        if (zp?.percent !== 105) zoomedOn.push(`${p.name} (${p.x},${p.y}) → ${zp?.percent}%`);
      }
      if (panels.length === 0 || zoomedOn.length) ok = false;
      notes.push(`ล้อบนแผง HUD ${panels.length} แผ่น ไม่ซูม ${panels.length - zoomedOn.length}/${panels.length}${zoomedOn.length ? ` ซูม: ${zoomedOn.join(", ")}` : ""} [${panels.map((p) => p.name).join(", ")}]`);
      // แผนที่ใหญ่เปิดอยู่
      await page.key("KeyM");
      await waitFor("แผนที่ใหญ่เปิด", async () => (await page.read("__upclass.worldMap.read()"))?.open, 5_000).catch(() => undefined);
      z = await wheelAt(page, CX, CY, -100);
      expect("ล้อตอนเปิดแผนที่ใหญ่", z, 105);
      await page.key("Escape");
      await sleep(300);
      // หมุนเข้าเกินขอบ
      for (let i = 0; i < 12; i++) await page.wheel(CX, CY, -100);
      z = await settle(page);
      expect("หมุนขึ้น 12 จังหวะ", z, 150);
      z = await wheelAt(page, CX, CY, -400);
      expect("หมุนขึ้นต่อที่ 150%", z, 150);
      // ป้ายหายเองหลัง 1.6 วินาที (มองไม่เห็นจริง: display none)
      await sleep(1700);
      const gone = !(await page.zoom()).hint.visible && (await page.eval("getComputedStyle(document.querySelector('.camera-zoom-hint')).display === 'none'"));
      if (!gone) ok = false;
      notes.push(`ป้ายหายหลัง 1.6 วิ ${gone}`);
      const zz = await page.zoom();
      record(2, "ล้อขึ้นซูมเข้า 5% ต่อจังหวะ 100–150% · Ctrl+ล้อ / บนแผง HUD / แผนที่ใหญ่ ไม่ซูม", ok, `${notes.join(" · ")} · ล้อที่เกมรับ ${zz.wheels} ไม่รับ ${zz.ignored}`);
    }

    // ---------- 4. ที่ 150% (ต่อจากข้อ 2): ป้ายและ HUD คงขนาด ภาพแมพคม ----------
    {
      const hud150 = await page.eval(HUD_RECTS);
      await waitFor("ส่งสเกลถอดภาพ 150%", async () => near((await page.zoom())?.decodeScale ?? 0, scaleOf(150), 1e-9), 5_000).catch(() => undefined);
      await waitFor("ภาพแมพถอดใหม่ครบ", async () => {
        const a = await page.eval("globalThis.__upclassMapArt?.() ?? null");
        return a && a.tilesPending === 0 && a.tilesFallback === 0 ? a : undefined;
      }, 20_000).catch(() => undefined);
      await sleep(500);
      const art150 = await page.eval("globalThis.__upclassMapArt?.() ?? null");
      const z = await page.zoom();
      const m = await measure(page, 1200);
      const slime = slimeCheck(m, scaleOf(150));
      const plate = plateCheck(m);
      shots.push(await page.shot(`glade-150-${W}`));
      // กลับ 100% ด้วยปุ่ม 0 แล้วเทียบ HUD และหน่วยความจำ
      await page.key("Digit0");
      const back = await settle(page);
      await sleep(400);
      const hud100 = await page.eval(HUD_RECTS);
      const art100 = await page.eval("globalThis.__upclassMapArt?.() ?? null");
      const hudSame = JSON.stringify(hud100) === JSON.stringify(hud150) && hud100.length > 0;
      const ok = z.percent === 150 && near(z.decodeScale, scaleOf(150), 1e-9) && art150?.redecodes > 0 && slime.ok && hudSame && back.percent === 100 && near(back.scale, BASE, 1e-9);
      plates.push({ percent: 150, ...plate });
      record(4, "150%: แผง HUD เท่าเดิม · สไลม์ ×0.8 · พื้นถอดใหม่ให้คม · ปุ่ม 0 คืน 100%", ok,
        `สเกล ${z.scale} สเกลถอดภาพ ${z.decodeScale} · ถอดใหม่ ${art150?.redecodes} ภาพ · ภาพถอดอยู่ ${art150?.decodedMB} MB (${art150?.imagesLoaded} ภาพ) พื้นในจอ ${art150?.tilesShown} ใช้ภาพรอง ${art150?.tilesFallback} · ` +
          `สไลม์ ${slime.want} px ตรง ${slime.exact}/${slime.frames} เงา ${slime.wantShadow} ตรง ${slime.shadowExact} · ป้ายชื่อ ${JSON.stringify(plate.sizes)} px · แผง HUD ${hud100.length} แผ่น เท่าเดิม ${hudSame} · ` +
          `ปุ่ม 0 → ${back.percent}% (${back.scale}) · ที่ 100% ภาพถอดอยู่ ${art100?.decodedMB} MB`);
    }

    // ---------- 3. ปุ่ม 0 และหมุนหลายจังหวะ ----------
    {
      await page.move(CX, CY);
      const a = await wheelAt(page, CX, CY, -500);
      const b = await wheelAt(page, CX, CY, 100);
      const c = await wheelAt(page, CX, CY, 2000);
      const d = await wheelAt(page, CX, CY, -300);
      await page.key("Digit0");
      const e = await settle(page);
      const ok = a.percent === 125 && b.percent === 120 && c.percent === 100 && d.percent === 115 && e.percent === 100 && near(e.scale, BASE, 1e-9) && e.hint.text === "100%";
      record(3, "หมุน 5 จังหวะ = 125% · ลง 1 = 120% · ลงแรง = 100% · ปุ่ม 0 คืน 100%", ok, `${a.percent} → ${b.percent} → ${c.percent} → ${d.percent} → ปุ่ม 0 ${e.percent}% (${e.scale}) ป้าย "${e.hint.text}"`);
    }

    // ---------- 5. เมาส์บนสไลม์ ที่ 100% และ 150% ----------
    {
      const notes = [];
      let ok = true;
      // เดินไปใกล้สไลม์ที่ใกล้ที่สุด (ภายในระยะตี) ให้คลิกแล้วโดน
      const nearest = async () => {
        const v = await page.view();
        const self = me(v)?.drawn;
        const alive = (v?.monsters ?? []).filter((m) => m.mode !== "dead" && m.hp > 0 && m.drawn);
        alive.sort((x, y) => dist(x.drawn, self) - dist(y.drawn, self));
        return { self, slime: alive[0] };
      };
      for (const percent of [100, 150]) {
        if (percent === 100) {
          await page.key("Digit0");
          await settle(page);
        } else {
          for (let i = 0; i < 10; i++) await page.wheel(CX, CY, -100);
          await settle(page);
        }
        let target;
        for (let tries = 0; tries < 4 && !target; tries++) {
          const { self, slime } = await nearest();
          if (!slime) break;
          if (dist(self, slime.drawn) > 130) {
            const side = snap("meadow-01", { x: slime.drawn.x - 90, y: slime.drawn.y + 10 });
            await walkTo(page, "meadow-01", side, 14, 15_000);
            await sleep(200);
            continue;
          }
          target = slime;
        }
        if (!target) {
          ok = false;
          notes.push(`${percent}%: เดินไปหาสไลม์ไม่ได้`);
          continue;
        }
        // เล็งกลางตัวสไลม์ (เท้า − 25 หน่วยโลก) แล้วอ่าน ในครั้งเดียว: จุดเมาส์บนจอ จุดโลกใต้เมาส์ (positionToCamera)
        // และตำแหน่งสไลม์บนจอ/ในโลก → (โลกเมาส์ − โลกสไลม์) × ซูม ต้องเท่ากับ (จอเมาส์ − จอสไลม์) และเมาส์ต้องอยู่บนตัวสไลม์
        const v = await page.view();
        const s = v.monsters.find((m) => m.key === target.key);
        const sx = Math.round(s.screen.x);
        const sy = Math.round(s.screen.y - 25 * scaleOf(percent));
        await page.move(sx, sy);
        await sleep(150);
        const probe = await page.eval(`(() => {
          const sc = __upclass.scene; const cam = sc.cameras.main; const ptr = sc.input.activePointer;
          const w = ptr.positionToCamera(cam);
          const m = __upclass.view().monsters.find((m) => m.key === ${JSON.stringify(target.key)});
          return { px: ptr.x, py: ptr.y, x: w.x, y: w.y, zoom: cam.zoom, m, targeted: __upclass.targeted() };
        })()`);
        const err = probe.m?.drawn
          ? Math.hypot((probe.x - probe.m.drawn.x) * probe.zoom - (probe.px - probe.m.screen.x), (probe.y - probe.m.drawn.y) * probe.zoom - (probe.py - probe.m.screen.y)) / probe.zoom
          : Infinity;
        const onBody = probe.m?.drawn ? Math.abs(probe.x - probe.m.drawn.x) < 30 && probe.y < probe.m.drawn.y && probe.y > probe.m.drawn.y - 70 : false;
        const hitsBefore = await page.eval(`__upclass.hits.filter((h) => h.targetId === ${JSON.stringify(target.key)}).length`);
        await page.click(sx, sy);
        const landed = await waitFor("ตีโดนสไลม์", async () => {
          const n = await page.eval(`__upclass.hits.filter((h) => h.targetId === ${JSON.stringify(target.key)}).length`);
          return n > hitsBefore ? n : undefined;
        }, 3_000).catch(() => 0);
        const z = await page.zoom();
        const good = z.percent === percent && probe.targeted === target.key && err < 1 && onBody && landed > hitsBefore;
        if (!good) ok = false;
        notes.push(`${percent}% (สเกล ${r2(z.scale)}): เมาส์ (${sx},${sy}) → โลก (${Math.round(probe.x)},${Math.round(probe.y)}) สไลม์ยืน (${Math.round(probe.m?.drawn?.x)},${Math.round(probe.m?.drawn?.y)}) · จอ↔โลกคลาด ${r2(err)} หน่วยโลก · อยู่บนตัว ${onBody} · ล็อก ${probe.targeted ?? "-"} (ควร ${target.key}) · ตีโดน ${landed > hitsBefore}`);
      }
      record(5, "เมาส์ชี้/คลิกสไลม์ผ่านกล้อง ที่ 100% และ 150%", ok, notes.join(" · "));
    }

    // ---------- 6. ซูม 130% แล้วเข้าเมือง · รีโหลดในเมือง = 100% ----------
    {
      await page.key("Digit0");
      await settle(page);
      for (let i = 0; i < 6; i++) await page.wheel(CX, CY, -100);
      const z0 = await settle(page);
      const gate = MEADOW_01.links.find((l) => l.to === "town-01");
      const inTown = async () => (await page.view())?.mapId === "town-01";
      const reached = await walkTo(page, "meadow-01", { x: gate.x, y: gate.y }, 10, 60_000, inTown);
      await waitFor("ถึงเมือง", async () => {
        const v = await page.view();
        return v?.mapId === "town-01" && v.status === "connected" && me(v) ? v : undefined;
      }, 20_000);
      await sleep(600);
      const z1 = await page.zoom();
      const cam1 = await page.read("__upclass.cameraProbe()");
      await page.eval("globalThis.__camBeforeReload = true");
      await page.send("Page.reload");
      await waitFor("กลับเมืองหลังรีโหลด", async () => {
        const fresh = await page.eval("!globalThis.__camBeforeReload").catch(() => false);
        const v = fresh ? await page.view() : undefined;
        return v?.mapId === "town-01" && v.status === "connected" && me(v) ? v : undefined;
      }, 30_000);
      await sleep(800);
      const z2 = await waitFor("อ่านกล้องหลังรีโหลด", () => page.zoom(), 10_000);
      const cam2 = await page.read("__upclass.cameraProbe()");
      const ok = z0.percent === 130 && reached && z1.percent === 130 && near(z1.scale, scaleOf(130), 1e-9) && z2.percent === 100 && near(z2.scale, BASE, 1e-9) && near(cam2.view.width, W / BASE, 0.5);
      record(6, "ซูม 130% เดินเข้าประตูเมือง ถึงเมืองยัง 130% · รีโหลดในเมืองกลับ 100% (0.805)", ok,
        `ก่อนเข้าประตู ${z0.percent}% · ถึงเมือง ${z1.percent}% สเกล ${z1.scale} เห็นโลก ${r2(cam1.view.width)}×${r2(cam1.view.height)} · รีโหลด ${z2.percent}% สเกล ${z2.scale} เห็นโลก ${r2(cam2.view.width)}×${r2(cam2.view.height)}`);
    }

    // ---------- 7. คลิกเจ้าหน้าที่กิลด์ ที่ 100% และ 150% ----------
    {
      const notes = [];
      let ok = true;
      const clerk = TOWN_01_SPOTS.clerk;
      const spot = snap("town-01", { x: clerk.x - 85, y: clerk.y + 35 });
      const reached = await walkTo(page, "town-01", spot, 10, 40_000);
      if (!reached) {
        ok = false;
        notes.push("เดินไปหน้าเจ้าหน้าที่ไม่ถึง");
      }
      await sleep(500);
      for (const percent of [100, 150]) {
        if (percent === 100) {
          await page.key("Digit0");
          await settle(page);
        } else {
          for (let i = 0; i < 10; i++) await page.wheel(CX, CY, -100);
          await settle(page);
        }
        await sleep(400);
        shots.push(await page.shot(`clerk-${percent}-${W}`));
        const at = await page.town("screenOf", "guild-clerk");
        await page.click(Math.round(at.x), Math.round(at.y));
        const dlg = await waitFor("บทสนทนาเปิด", async () => {
          const d = await page.town("dialog");
          return d?.open ? d : undefined;
        }, 5_000).catch(() => undefined);
        // ล้อระหว่างคุยไม่ซูม
        const zBefore = await page.zoom();
        const zDuring = await wheelAt(page, 80, CY, percent === 150 ? 100 : -100);
        const blocked = zDuring.percent === zBefore.percent;
        await page.key("Escape");
        await sleep(300);
        const good = !!dlg && dlg.npcId === "guild-clerk" && zBefore.percent === percent && blocked;
        if (!good) ok = false;
        notes.push(`${percent}%: คลิก (${Math.round(at.x)},${Math.round(at.y)}) → บทสนทนา ${dlg ? dlg.npcId : "ไม่เปิด"} · ล้อระหว่างคุยไม่ซูม ${blocked}`);
      }
      record(7, "คลิกเจ้าหน้าที่กิลด์เปิดบทสนทนา ที่ 100% และ 150% · ล้อระหว่างคุยไม่ซูม", ok, notes.join(" · "));
    }

    // ---------- 8. 150% เดินออกประตูกลับทุ่ง ----------
    {
      const z0 = await page.zoom();
      const gate = TOWN_01.links.find((l) => l.to === "meadow-01");
      const inMeadow = async () => (await page.view())?.mapId === "meadow-01";
      const reached = await walkTo(page, "town-01", { x: gate.x, y: gate.y }, 10, 60_000, inMeadow);
      await waitFor("ถึงทุ่ง", async () => {
        const v = await page.view();
        return v?.mapId === "meadow-01" && v.status === "connected" && me(v) ? v : undefined;
      }, 20_000);
      await sleep(600);
      const z1 = await page.zoom();
      const ok = z0.percent === 150 && reached && z1.percent === 150 && near(z1.scale, scaleOf(150), 1e-9);
      record(8, "150% เดินออกประตูเมือง ถึงทุ่งยัง 150%", ok, `ก่อนออก ${z0.percent}% · ถึงทุ่ง ${z1.percent}% สเกล ${z1.scale}`);
    }

    // ---------- 9. ไม่มี error ----------
    record(9, "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 5).join(" | ") : "ไม่มี");
    record(10, "ป้ายชื่อตัวเราบนจอ 18 px ที่ 100% และ 150% (ป้ายคงขนาด = 7fe7eee ของทีม ค)", plates.length === 2 && plates.every((p) => p.ok),
      plates.map((p) => `${p.percent}%: ${JSON.stringify(p.sizes)} px`).join(" · "));
  } catch (err) {
    record("x", "สคริปต์หยุดกลางทาง", false, err.stack ?? String(err));
  } finally {
    try {
      br.proc.kill();
    } catch {}
    await Promise.race([br.exited, sleep(3000)]);
    if (!flag("keep")) fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  results.sort((a, b) => String(a.no).localeCompare(String(b.no), undefined, { numeric: true }));
  const failed = results.filter((r) => !r.pass);
  const report = [
    `# กล้อง V80 ในเกม · ${W}×${H} · ${new Date().toISOString()}`,
    "",
    ...results.map((r) => `- ${r.pass ? "ผ่าน" : "**ไม่ผ่าน**"} ${r.no}. ${r.name}\n  ${r.detail}`),
    "",
    `ภาพ: ${shots.filter(Boolean).map((f) => path.basename(f)).join(", ")}`,
  ].join("\n");
  fs.writeFileSync(path.join(OUT, `report-${W}.md`), report);
  log(`สรุป: ผ่าน ${results.length - failed.length}/${results.length} · รายงาน ${path.join(OUT, `report-${W}.md`)}`);
  process.exit(failed.length ? 1 : 0);
}

/** ภาพเทียบของ Codex v80 จาก git (ถ้ามีสาขา) ไว้ข้างภาพของเกม */
function copyCodexShots() {
  const ref = "origin/codex/visual-team-v71";
  for (const name of ["glade-1366.jpg", "glade-1920.jpg", "zoom-100.jpg", "zoom-150.jpg", "clerk.jpg"]) {
    try {
      const buf = execFileSync("git", ["show", `${ref}:previews/guide-v77/evidence/v80/${name}`], { maxBuffer: 64 * 1024 * 1024 });
      fs.writeFileSync(path.join(OUT, `codex-v80-${name}`), buf);
    } catch {
      /* ไม่มีสาขาของ Codex ในเครื่อง: ข้าม */
    }
  }
}

await main();
