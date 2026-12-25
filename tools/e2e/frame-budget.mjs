// วัดเวลาต่อเฟรมตอนเล่นปกติ (ไม่ใช่ตอนย้ายแมพ) · เจ้าของไฟล์: ลูกทีม ก (รอบ 11 · 13 ธ.ค. 2026)
//
// ทำอะไร (ต่อ Chrome 1 ครั้ง = 1 รอบ):
//   1. เกิดในทุ่ง (ตัวละครใหม่) ตั้งซูมตาม --zoom รอพื้นในจอโหลดครบ
//   2. ทุ่ง: ยืนนิ่ง --stand วินาที แล้วเดินไปกลับ --walk วินาที (กล้องเลื่อน = ต้องวาดพื้นใหม่)
//   3. เดินเข้าเมือง ไปลานกิลด์ (จุดเดียวกับ town.mjs ข้อ 9) ยืนนิ่งและเดินแบบเดียวกัน
// เก็บต่อช่วง:
//   - เวลาระหว่างเฟรม (requestAnimationFrame) = จอขึ้นภาพถี่แค่ไหน (ขึ้นกับรอบจอ: headless จำลอง · จอจริงเครื่องนี้ 239 Hz)
//   - งาน JS ต่อเฟรมใน callback ของ requestAnimationFrame (Phaser step + วาดโลก POST_RENDER + HUD ที่วาดในเฟรม)
//   - เธรดหลักไม่ว่างเท่าไร (Performance.getMetrics ของ Chrome: TaskDuration ScriptDuration LayoutDuration RecalcStyleDuration)
//   - --trace: trace เบา ช่วงยืนนิ่ง 3 วินาที → เวลาที่แต่ละเธรดของ Chrome ไม่ว่าง ต่อเฟรม (หน้าเกม · GPU · ตัวประกอบภาพ)
// งบเฟรม 60 FPS = 16.7 ms: ถ้า "งานต่อเฟรม" ของเธรดใดเกินนี้ = เกินงบจริง · ถ้าแค่ "เวลาระหว่างเฟรม" เกิน แต่งานน้อย = จังหวะจอ/การรอ
//
// ต้องมีเซิร์ฟเวอร์ก่อน (ตัวละครใหม่เกิดในทุ่ง):
//   node --import tsx tools/e2e/test-server.mts --port 2691 --save <ไฟล์ทิ้งได้>
//   cd packages/client && npx vite --port 5191 --strictPort
// แล้วรัน:
//   node --import tsx tools/e2e/frame-budget.mjs --client http://localhost:5191 --port 2691 --size 1920x1080 --zoom 100 --runs 2 --out <โฟลเดอร์>
// ตัวเลือก: --boot (วัดแค่ตอนเปิดเกม) · --window-pos x,y (headed: ตำแหน่งหน้าต่าง ค่าเริ่ม 0,0) · --where meadow,plaza · --stand <วินาที> (8) · --walk <วินาที> (8) · --trace · --headed (Chrome มีหน้าต่างจริง ใช้รอบจอจริง)
//           --query "<k=v&...>" (ต่อท้ายที่อยู่เกม) · --label <ชื่อ> · --chrome <path> · --gl d3d11|swiftshader|auto
//           --skill: (รอบ 20) เกิดในทุ่งแล้วกด Q --presses ครั้ง (3) ห่างกัน 2.4 วินาที วัดเฟรมช้าสุดหลังกดแต่ละครั้ง (ครั้งแรกของหน้า = โหลดภาพสกิล)
//             + --trace: trace ครอบการกดครั้งแรก (แยกว่าเธรดไหนช้า) · เทียบไม่เตรียม: --query skillwarm=0
// Chrome เปิดแบบไม่มีเสียง (--mute-audio) และที่อยู่เกมมี mute=1 เสมอ (กติกาเจ้าของ: เทสต์ต้องเงียบ)
// ผล: <out>/budget-<size>-<zoom>-<headless|headed>[-label].json + ตารางบนจอ · exit 0 = วัดครบ, 1 = บางรอบวัดไม่ได้, 2 = เตรียมไม่ได้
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
const RUNS = Number(opt("runs", "2"));
const WHERE = opt("where", "meadow,plaza").split(",").filter(Boolean);
const STAND_MS = Number(opt("stand", "8")) * 1000;
const WALK_MS = Number(opt("walk", "8")) * 1000;
const TRACE = flag("trace");
const HEADED = flag("headed");
/** --boot: วัดแค่ตอนเปิดเกม (ตั้งแต่เห็นโลกจนพื้นโหลดครบ) ไม่เดินไปจุดวัด */
const BOOT_ONLY = flag("boot");
/** --skill: วัดการกด Q ครั้งแรกของหน้า (ทีม ข พบเฟรมยาว 273–354 ms ทำให้ปุ่มที่กดตรงนั้นหาย) */
const SKILL = flag("skill");
const PRESSES = Number(opt("presses", "3"));
/** --window-pos x,y (headed): วางหน้าต่างนอกจอได้ เช่น -2600,40 เพื่อไม่บังจอเจ้าของ (ปิดการลดงานหน้าต่างที่ถูกบังไว้แล้ว) */
const WINDOW_POS = opt("window-pos", "0,0");
const EXTRA_QUERY = opt("query", "");
const LABEL = opt("label", "");
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-frame-budget-${STAMP}`)));
const MODE = HEADED ? "headed" : "headless";
const TAG = `${SIZE}-${ZOOM}-${MODE}${SKILL ? "-skill" : ""}`;
/** ลานกิลด์ (จุดวัดของ town.mjs ข้อ 9) */
const PLAZA = { x: 3855, y: 1298 };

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

/**
 * ใส่ก่อนหน้าเว็บโหลด: ห่อ requestAnimationFrame ให้นับเวลาที่ callback ของหน้าเกมใช้
 * __fb.frames = [เวลา, ห่างจากเฟรมก่อน, งาน JS ใน callback ตั้งแต่เฟรมก่อน] ต่อเฟรม
 */
const INSTRUMENT = `(() => {
  if (globalThis.__fb) return;
  const raf = window.requestAnimationFrame.bind(window);
  const fb = (globalThis.__fb = { frames: [], work: 0, loaf: [] });
  window.requestAnimationFrame = (cb) => raf((t) => {
    const s = performance.now();
    try { cb(t); } finally { fb.work += performance.now() - s; }
  });
  let last = 0;
  const tick = (t) => {
    // เฟรมแรกที่มีผืนผ้าใบโลก = ผู้เล่นเริ่มเห็นเกม (ใช้แบ่ง "ตอนเปิดเกม" ใน --boot)
    if (!fb.worldAt && document.querySelector(".art-world")) fb.worldAt = t;
    if (last) fb.frames.push(t, t - last, fb.work);
    fb.work = 0;
    last = t;
    if (fb.frames.length > 60000) fb.frames.splice(0, 30000);
    raf(tick);
  };
  raf(tick);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) fb.loaf.push({ startTime: e.startTime, duration: e.duration, block: e.blockingDuration,
      render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0, layout: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0,
      scripts: (e.scripts ?? []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((x) => ({ ms: Math.round(x.duration), fn: x.sourceFunctionName, src: (x.sourceURL ?? "").split("/").pop()?.split("?")[0], inv: x.invoker })) }); }).observe({ type: "long-animation-frame", buffered: true });
  } catch {}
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
    // (G2.12) เลิกปุ่ม Q: สกิลช่อง 1 กดเลข 1
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, Digit1: 49 };
    const key = code.startsWith("Digit") ? code.slice(5) : code.slice(3).toLowerCase();
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  /** ตัวนับสะสมของ Chrome (วินาที → ms) */
  async metrics() {
    const { metrics } = await this.send("Performance.getMetrics");
    const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
    return { task: m.TaskDuration * 1000, script: m.ScriptDuration * 1000, layout: m.LayoutDuration * 1000, style: m.RecalcStyleDuration * 1000, heapMB: m.JSHeapUsedSize / 1048576 };
  }
}

async function launch(debugPort, chrome, profile) {
  const proc = spawn(
    chrome,
    [
      ...(HEADED ? [`--window-position=${WINDOW_POS}`] : ["--headless=new"]),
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
  await page.send("Performance.enable", { timeDomain: "threadTicks" }).catch(() => page.send("Performance.enable"));
  // headless: กำหนดขนาดหน้าเว็บตรง ๆ · headed: หน้าต่างจริงมีแถบด้านบน ขนาดหน้าเว็บจึงเล็กกว่า --size (บันทึกขนาดจริงไว้ในผล)
  if (!HEADED) await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { page, proc, exited, debugPort };
}

/** ปิด Chrome แบบปกติ ไม่ทันค่อยฆ่า */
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
  const q = new URLSearchParams({ mute: "1", slot: `fb${String(Date.now()).slice(-7)}`, name });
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

// ---------- เดินตามทางด้วยปุ่มจริง (จาก town-entry.mjs) ----------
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

/** ช่องว่างในตารางทางเดินที่ใกล้ want ที่สุด (ไม่มีเลยใช้ want) */
function freeSpotNear(mapId, want) {
  const g = MAPS[mapId].grid;
  const i = g.nearestFree(want);
  return i >= 0 ? g.centerOf(i) : want;
}

const MEADOW_GATE = MEADOW_01.links.find((l) => l.to === "town-01");

async function settledTiles(page) {
  return waitFor("พื้นในจอโหลดครบ", async () => {
    const a = await page.eval("globalThis.__upclassMapArt?.() ?? null");
    return a && a.ready && a.tilesFallback === 0 && a.tilesPending === 0 ? a : undefined;
  }, 30_000).catch(() => undefined);
}

// ---------- trace ของ Chrome ----------
const TRACE_CATEGORIES = ["toplevel", "blink.user_timing", "devtools.timeline", "disabled-by-default-devtools.timeline.frame"];

async function startTrace(page) {
  await page.send("Tracing.start", { transferMode: "ReturnAsStream", traceConfig: { recordMode: "recordContinuously", includedCategories: TRACE_CATEGORIES, excludedCategories: ["*"] } });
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
 * สรุป trace ช่วง [fb-from, fb-to]: เวลาไม่ว่างของแต่ละเธรด (งานระดับบนสุด ไม่ซ้อนกัน) ต่อวินาที และต่อเฟรม
 * + ชนิดงานบนเธรดหลักของหน้าเกมที่กินเวลามากสุด (devtools.timeline)
 */
function summarizeTrace(file, frames) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const ev = Array.isArray(raw) ? raw : raw.traceEvents;
  const names = new Map();
  const procs = new Map();
  for (const e of ev) if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name);
  // ชื่อโปรเซสนำหน้าชื่อเธรด: page = หน้าเกม (Renderer) · gpu = GPU Process · browser = ตัว Chrome (งานจัดโปรไฟล์ใหม่ ไม่ใช่งานเกม)
  for (const e of ev) if (e.ph === "M" && e.name === "process_name") procs.set(e.pid, { Renderer: "page", "GPU Process": "gpu", Browser: "browser" }[e.args.name] ?? e.args.name);
  const from = ev.find((e) => e.name === "fb-from")?.ts;
  const to = ev.find((e) => e.name === "fb-to")?.ts;
  if (from === undefined || to === undefined) return { error: "ไม่พบจุด fb-from/fb-to" };
  const spanMs = (to - from) / 1000;
  const busy = new Map();
  const byName = new Map();
  // งานระดับบน: ตัด X ที่ซ้อนในงานอื่นของเธรดเดียวกันออก (เรียงตามเวลา แล้วนับเฉพาะส่วนที่ไม่ทับงานก่อน)
  const perThread = new Map();
  for (const e of ev) {
    if (e.ph !== "X" || !e.dur || e.ts < from || e.ts > to) continue;
    const key = `${e.pid}:${e.tid}`;
    if (e.cat?.includes("toplevel")) (perThread.get(key) ?? perThread.set(key, []).get(key)).push(e);
    if (e.cat?.includes("devtools.timeline") && /CrRendererMain/.test(names.get(key) ?? "")) {
      byName.set(e.name, (byName.get(e.name) ?? 0) + e.dur / 1000);
    }
  }
  for (const [key, list] of perThread) {
    list.sort((a, b) => a.ts - b.ts);
    let end = 0;
    let sum = 0;
    for (const e of list) {
      const s = Math.max(e.ts, end);
      const f = e.ts + e.dur;
      if (f > s) sum += f - s;
      end = Math.max(end, f);
    }
    const name = `${procs.get(Number(key.split(":")[0])) ?? "?"}/${names.get(key) ?? key}`;
    busy.set(name, (busy.get(name) ?? 0) + sum / 1000);
  }
  const n = Math.max(1, frames);
  return {
    spanMs: Math.round(spanMs),
    frames,
    // เธรดชื่อซ้ำในโปรเซสเดียว (ThreadPool*) รวมกัน จึงเกิน 100% ได้ · GpuVSyncThread = รอจังหวะจอ ไม่ใช่งาน
    threads: [...busy].filter(([name]) => !/GpuVSyncThread/.test(name)).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, ms]) => ({ name, busyPct: r1((ms / spanMs) * 100), msPerFrame: r1(ms / n) })),
    rendererMainTop: [...byName].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, ms]) => ({ name, msPerFrame: Math.round((ms / n) * 100) / 100 })),
  };
}

/** ตอนเปิดเกม: เฟรมตั้งแต่เห็นผืนผ้าใบโลก อย่างน้อย BOOT_MS (ครอบตัวเตรียม GPU ที่แสดง 0.5 วินาที) และจนพื้นในจอโหลดครบ */
const BOOT_MS = 3000;
async function bootFrames(page) {
  await waitFor("เปิดเกมครบ 3 วินาที", async () => (await page.eval(`(globalThis.__fb.worldAt ?? Infinity) + ${BOOT_MS} <= performance.now()`)) || undefined, 30_000);
  const r = await page.eval(`(() => { const f = globalThis.__fb.frames, w = globalThis.__fb.worldAt ?? 0, a = [], b = []; for (let i = 0; i < f.length; i += 3) (f[i] >= w ? a : b).push([f[i], f[i + 1]]); return { w, a, b }; })()`);
  const gaps = r.a.map((x) => x[1]).sort((x, y) => y - x);
  const worstAt = r.a.find((x) => x[1] === gaps[0])?.[0] ?? r.w;
  // เฟรมแรกที่เห็นโลก = รอยต่อจากหน้าโหลด (สร้างฉากครั้งแรก) แยกไว้ ไม่ปนกับเฟรมหลังจากนั้น
  const rest = r.a.slice(1);
  const later = rest.map((x) => x[1]).sort((x, y) => y - x);
  return {
    firstWorldFrame: r1(r.a[0]?.[1] ?? 0),
    worstLater: r1(later[0] ?? 0),
    worstLaterAt: Math.round((rest.find((x) => x[1] === later[0])?.[0] ?? r.w) - r.w),
    secondLater: r1(later[1] ?? 0),
    over50Later: later.filter((g) => g >= 50).length,
    lostLater: Math.round(later.reduce((s, g) => s + Math.max(0, g - 16.7), 0)),
    worldAt: Math.round(r.w),
    spanMs: Math.round((r.a.at(-1)?.[0] ?? r.w) - r.w),
    frames: r.a.length,
    worst: r1(gaps[0] ?? 0),
    worstAfter: Math.round(worstAt - r.w),
    second: r1(gaps[1] ?? 0),
    third: r1(gaps[2] ?? 0),
    over50: gaps.filter((g) => g >= 50).length,
    over100: gaps.filter((g) => g >= 100).length,
    lostMs: Math.round(gaps.reduce((s, g) => s + Math.max(0, g - 16.7), 0)),
    worstBefore: r1(Math.max(0, ...r.b.map((x) => x[1]))),
  };
}

// ---------- วัด 1 ช่วง ----------
const pct = (sorted, q) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0);

function sumUp(rows) {
  const gaps = rows.map((r) => r[1]).sort((a, b) => a - b);
  const work = rows.map((r) => r[2]).sort((a, b) => a - b);
  const span = rows.reduce((s, r) => s + r[1], 0);
  return {
    frames: rows.length,
    fps: r1((rows.length / Math.max(1, span)) * 1000),
    gap: { p50: r1(pct(gaps, 0.5)), p95: r1(pct(gaps, 0.95)), max: r1(gaps[gaps.length - 1] ?? 0) },
    // งาน JS ใน callback ของ requestAnimationFrame ต่อเฟรม
    rafWork: { avg: r1(work.reduce((s, x) => s + x, 0) / Math.max(1, work.length)), p50: r1(pct(work, 0.5)), p95: r1(pct(work, 0.95)), max: r1(work[work.length - 1] ?? 0) },
    over17: gaps.filter((x) => x > 17.5).length,
    over33: gaps.filter((x) => x > 34).length,
  };
}

async function measureWindow(page, kind, ms, traceFile, during) {
  if (traceFile) await startTrace(page);
  const m0 = await page.metrics();
  const from = await page.eval(`(performance.mark("fb-from"), performance.now())`);
  if (during) await during(ms);
  else await sleep(ms);
  const to = await page.eval(`(performance.mark("fb-to"), performance.now())`);
  const m1 = await page.metrics();
  const rows = await page.eval(`(() => { const f = globalThis.__fb.frames, out = []; for (let i = 0; i < f.length; i += 3) if (f[i] >= ${from} && f[i] <= ${to}) out.push([f[i], f[i + 1], f[i + 2]]); return out; })()`);
  const loaf = await page.eval(`globalThis.__fb.loaf.filter((e) => e.startTime >= ${from} && e.startTime <= ${to}).length`);
  const s = sumUp(rows);
  const n = Math.max(1, s.frames);
  const res = {
    kind,
    ...s,
    // เธรดหลักไม่ว่าง (ตัวนับของ Chrome) ต่อเฟรม และต่อวินาที
    main: {
      taskPerFrame: r1((m1.task - m0.task) / n),
      scriptPerFrame: r1((m1.script - m0.script) / n),
      layoutPerFrame: Math.round(((m1.layout - m0.layout) / n) * 100) / 100,
      stylePerFrame: Math.round(((m1.style - m0.style) / n) * 100) / 100,
      busyPct: r1(((m1.task - m0.task) / Math.max(1, to - from)) * 100),
    },
    longFrames: loaf,
    heapMB: r1(m1.heapMB),
  };
  if (traceFile) {
    await stopTrace(page, traceFile);
    res.trace = summarizeTrace(traceFile, s.frames);
  }
  return res;
}

/** เดินไปกลับรอบ ๆ จุด c (ซ้าย-ขวา 260 px) จนครบเวลา */
function walkLoop(page, mapId, c) {
  const a = freeSpotNear(mapId, { x: c.x - 260, y: c.y });
  const b = freeSpotNear(mapId, { x: c.x + 260, y: c.y });
  return async (ms) => {
    const end = Date.now() + ms;
    let goal = b;
    while (Date.now() < end) {
      await walkTo(page, mapId, goal, 24, Math.max(500, end - Date.now()));
      goal = goal === a ? b : a;
    }
  };
}

async function measureSpot(page, where, run) {
  const v = await page.view();
  const mapId = v.mapId;
  const pos = (await predicted(page)) ?? me(v);
  await settledTiles(page);
  await sleep(3000);
  const tfile = TRACE ? path.join(OUT, `trace-${TAG}-${where}-r${run}.json`) : undefined;
  const stand = await measureWindow(page, "stand", STAND_MS, tfile);
  const walk = WALK_MS > 0 ? await measureWindow(page, "walk", WALK_MS, undefined, walkLoop(page, mapId, pos)) : undefined;
  const art = await page.eval("globalThis.__upclassMapArt?.() ?? null");
  const players = (await page.view())?.players.length ?? 0;
  return { where, mapId, at: pos && { x: Math.round(pos.x), y: Math.round(pos.y) }, players, stand, walk, art: art && { tilesShown: art.tilesShown, propsDrawn: art.propsDrawn, decodedMB: art.decodedMB } };
}

/**
 * --skill: ยืนนิ่งในทุ่งแล้วกด Q (กดค้าง 50 ms) PRESSES ครั้ง ห่างกัน 2.4 วินาที (คูลดาวน์ 1.28 วินาที)
 * ต่อครั้ง: สกิลออกไหม (swings ของเรา warrior.skill1) · เฟรมช้าสุดใน 1.8 วินาทีหลังกด และงาน JS ในเฟรมนั้น · เฟรมยาว (LoAF) ที่มีสคริปต์ช้าสุด
 */
async function measureSkill(page, run) {
  // (G5.92) สกิลอาชีพเริ่ม 0 และแถบลัดว่าง: ลงแทงเปิดทาง 1 ดาบกวาด 1 (จาก 5 แต้มตั้งต้น) แล้ววางดาบกวาดช่อง 1 ก่อนวัด
  const sweepRank = async () => (await page.read("__upclass.hotbar.ranks()"))?.["warrior.skill1"];
  await waitFor("รู้ระดับสกิล", async () => ((await sweepRank()) !== undefined ? true : undefined), 15_000);
  if (!((await sweepRank()) > 0)) await page.eval(`__upclass.growth().requestLearn({ "warrior.thrust": 1, "warrior.skill1": 1 })`);
  await waitFor("เรียนดาบกวาด", async () => ((await sweepRank()) > 0 ? true : undefined), 15_000);
  await page.eval(`__upclass.hotbar.place("1", "warrior.skill1")`);
  await sleep(3000);
  const presses = [];
  const tfile = TRACE ? path.join(OUT, `trace-${TAG}-r${run}.json`) : undefined;
  for (let i = 1; i <= PRESSES; i++) {
    if (tfile && i === 1) await startTrace(page);
    const at = await page.eval(`(performance.mark("fb-from"), performance.now())`);
    await page.keyEvent("keyDown", "Digit1");
    await sleep(50);
    await page.keyEvent("keyUp", "Digit1");
    await sleep(1800);
    const to = await page.eval(`(performance.mark("fb-to"), performance.now())`);
    let trace;
    if (tfile && i === 1) {
      await stopTrace(page, tfile);
      trace = summarizeTrace(tfile, 1);
    }
    const rows = await page.eval(`(() => { const f = globalThis.__fb.frames, out = []; for (let i = 0; i < f.length; i += 3) if (f[i] >= ${at} && f[i] <= ${to}) out.push([f[i], f[i + 1], f[i + 2]]); return out; })()`);
    const loaf = await page.eval(`globalThis.__fb.loaf.filter((e) => e.startTime >= ${at} - 50 && e.startTime <= ${to}).sort((a, b) => b.duration - a.duration).slice(0, 3)`);
    const swing = await page.eval(`__upclass.swings.find((s) => s.own && s.moveId === "warrior.skill1" && s.at >= ${at}) ?? null`);
    const gaps = rows.map((r) => r[1]).sort((a, b) => b - a);
    const worst = rows.find((r) => r[1] === gaps[0]);
    presses.push({
      press: i,
      fired: !!swing,
      firedAfterMs: swing ? Math.round(swing.at - at) : null,
      worst: r1(gaps[0] ?? 0),
      worstAt: worst ? Math.round(worst[0] - at) : null,
      worstWork: worst ? r1(worst[2]) : null,
      second: r1(gaps[1] ?? 0),
      over50: gaps.filter((g) => g >= 50).length,
      lostMs: Math.round(gaps.reduce((s, g) => s + Math.max(0, g - 16.7), 0)),
      frames: rows.length,
      loaf: loaf.map((e) => ({ at: Math.round(e.startTime - at), ms: Math.round(e.duration), render: Math.round(e.render), scripts: e.scripts })),
      ...(trace ? { trace } : {}),
    });
    await sleep(600);
  }
  const warm = await page.eval("globalThis.__upclassSkillWarm ?? null");
  return { presses, warm };
}

function skillLine(run, r) {
  return r.presses
    .map((p) => `รอบ ${run} Q ครั้งที่ ${p.press}: ${p.fired ? `ออกที่ +${p.firedAfterMs} ms` : "ไม่ออก"} · ช้าสุด ${p.worst} ms (+${p.worstAt} ms · JS ${p.worstWork}) อันดับ 2 ${p.second} · ≥50 ms ${p.over50} · เสีย ${p.lostMs} ms${p.trace?.threads ? ` · trace: ${p.trace.threads.slice(0, 3).map((x) => `${x.name} ${x.msPerFrame}`).join(", ")} ms` : ""}`)
    .join("\n");
}

async function oneRun(run, chrome) {
  const profile = path.join(OUT, `profile-${TAG}-${run}`);
  const debugPort = await freePort();
  const br = await launch(debugPort, chrome, profile);
  const page = br.page;
  const name = `งบเฟรม-${String(Date.now()).slice(-5)}`;
  const spots = [];
  try {
    await page.send("Page.navigate", { url: gameUrl(name) });
    await waitFor("เข้าทุ่ง", async () => {
      const v = await page.view();
      return v?.status === "connected" && v.mapId === "meadow-01" && me(v) ? v : undefined;
    }, 40_000);
    await settledTiles(page);
    const boot = await bootFrames(page);
    log(`รอบ ${run} เปิดเกม: เห็นโลกที่ ${boot.worldAt} ms · เฟรมแรกของโลก ${boot.firstWorldFrame} ms · หลังจากนั้นช้าสุด ${boot.worstLater} ms (ที่ +${boot.worstLaterAt} ms) อันดับ 2 ${boot.secondLater} · ≥50 ms ${boot.over50Later} · เสีย ${boot.lostLater} ms ใน ${boot.spanMs} ms · ก่อนเห็นโลกช้าสุด ${boot.worstBefore} ms`);
    if (BOOT_ONLY) return { run, boot, spots, errors: page.errors.slice(0, 10) };
    if (ZOOM !== 100) {
      await page.read(`__upclass.zoom.set(${ZOOM})`);
      await waitFor("ซูมนิ่ง", async () => {
        const z = await page.read("__upclass.zoom.read()");
        return z && z.percent === ZOOM && Math.abs(z.scale - z.targetScale) < 1e-6 && z.decodeScale === z.targetScale ? z : undefined;
      }, 10_000);
      await settledTiles(page);
    }
    const viewport = await page.eval("({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, x: screenX, y: screenY, vis: document.visibilityState })");
    if (SKILL) {
      const skill = await measureSkill(page, run);
      log(skillLine(run, skill));
      return { run, viewport, boot, skill, errors: page.errors.slice(0, 10) };
    }
    if (WHERE.includes("meadow")) {
      const s = await measureSpot(page, "meadow", run);
      spots.push(s);
      log(line(run, s));
    }
    if (WHERE.includes("plaza")) {
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) ok = await walkTo(page, "meadow-01", MEADOW_GATE.arrive, 14, 90_000);
      if (!ok) throw new Error("เดินไปหน้าประตูเมืองไม่ถึง");
      const inTown = async () => (await page.view())?.mapId === "town-01";
      await walkTo(page, "meadow-01", { x: MEADOW_GATE.x, y: MEADOW_GATE.y }, 8, 20_000, inTown);
      await waitFor("ถึงเมือง", async () => {
        const view = await page.view();
        return view?.mapId === "town-01" && view.status === "connected" && me(view) ? view : undefined;
      }, 30_000);
      await settledTiles(page);
      let there = false;
      for (let i = 0; i < 3 && !there; i++) there = await walkTo(page, "town-01", freeSpotNear("town-01", PLAZA), 20, 90_000);
      if (!there) throw new Error("เดินไปลานกิลด์ไม่ถึง");
      const s = await measureSpot(page, "plaza", run);
      spots.push(s);
      log(line(run, s));
    }
    const zoom = await page.read("__upclass.zoom.read()");
    return { run, zoom: zoom?.percent, viewport, boot, spots, errors: page.errors.slice(0, 10) };
  } finally {
    await closeChrome(br);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
}

function line(run, s) {
  const f = (w) => (w ? `${w.fps} FPS · ห่าง p50 ${w.gap.p50} p95 ${w.gap.p95} · JS/เฟรม ${w.rafWork.avg} (p95 ${w.rafWork.p95}) · เธรดหลัก/เฟรม ${w.main.taskPerFrame} ms (${w.main.busyPct}%)` : "-");
  const t = s.stand.trace ? ` · trace: ${s.stand.trace.threads.slice(0, 4).map((x) => `${x.name} ${x.msPerFrame}`).join(", ")} ms/เฟรม` : "";
  return `รอบ ${run} ${s.where}: ยืน ${f(s.stand)}${t} | เดิน ${f(s.walk)}`;
}

async function main() {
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
  log(`Chrome ${MODE} · ${W}×${H} · ซูม ${ZOOM}% · ${RUNS} รอบ · ${BOOT_ONLY ? "เปิดเกมอย่างเดียว" : SKILL ? `กด Q ${PRESSES} ครั้ง` : WHERE.join("+")} · ยืน ${STAND_MS / 1000} วิ เดิน ${WALK_MS / 1000} วิ · ผล ${OUT}`);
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
  const file = path.join(OUT, `budget-${TAG}${EXTRA_QUERY ? "-" + EXTRA_QUERY.replace(/[^a-z0-9=]+/gi, "_") : ""}${LABEL ? "-" + LABEL : ""}.json`);
  fs.writeFileSync(file, JSON.stringify({ size: SIZE, zoom: ZOOM, mode: MODE, query: EXTRA_QUERY, runs }, null, 1));
  console.log(`ผล ${file}`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
