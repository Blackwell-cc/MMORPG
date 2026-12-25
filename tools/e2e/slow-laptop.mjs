// (G18.83 · แชมป์ ทีม H 25 ธ.ค. 2026) เกมลื่นไหมบนเครื่องธรรมดา: วัดเฟรมสามแบบ คำสั่งเดียว · เครื่องมือวัดเท่านั้น ไม่แก้โค้ดเกม
//
// ทำไม: ตัวเลขเฟรมที่มีทั้งหมดมาจาก RTX 2060 แต่ผู้เล่นใช้โน้ตบุ๊กธรรมดา
// แบบที่วัด (ตามลำดับ · Chrome โปรไฟล์ใหม่ต่อแบบ · ไม่มีหน้าจอ · เงียบ --mute-audio และ ?mute=1 · 1366×768):
//   normal    = เครื่องนี้ตามจริง (ANGLE D3D11 บนการ์ดจอจริง)
//   cpu4      = CPU ช้าลง 4 เท่า (CDP Emulation.setCPUThrottlingRate ชะลอเธรดหลักของหน้าเกม) บนการ์ดจอจริง
//   cpu4-weak = CPU ช้าลง 4 เท่า บนทางวาดภาพที่อ่อนที่สุดที่ใช้ได้จริงบนเครื่องนี้:
//               ชิปภาพในตัวที่ Chrome ใช้ได้ (ถ้ามี) · ไม่มี = SwiftShader (วาดด้วย CPU) ซึ่งช้ากว่าโน้ตบุ๊กทุกเครื่อง
//               รายงานแยกเสมอ ห้ามเรียกว่า "โน้ตบุ๊ก" · ผลบอกชื่อชิปที่ WebGL เห็นจริง (renderer)
// ฉากละ --seconds วินาที (ค่าเริ่ม 20):
//   town          ยืนในเมือง (Novice ใหม่ เซิร์ฟเวอร์ --start-map town-01)
//   meadow        เดินไปกลับในทุ่ง (Novice · เดินตามคลิกของเกม ไม่ส่งคำสั่งจากเครื่องมือระหว่างวัด)
//   novice-auto   AUTO กลางฝูงมอน (Novice ฟันฉับ · หาจุดที่มอนหนาแน่นสุดใกล้ตัวแล้วเดินเข้าไป)
//   bag           เปิดกระเป๋า (ปุ่ม I) ระหว่าง AUTO ยังสู้อยู่ (ต่อจาก novice-auto)
//   warrior-auto  AUTO กลางฝูงมอนเป็น Warrior ติ๊กสกิลทำดาเมจที่เรียนได้ทั้งหมด (เซิร์ฟเวอร์ --playtest)
// ต่อฉาก: มัธยฐานและ p95 ของเวลาต่อเฟรม เฟรมเกิน 33 และ 50 ms (แยก 5 วินาทีแรกไว้: โปรไฟล์ใหม่ยังคอมไพล์ shader)
//   + เวลาเธรดหลักต่อเฟรมแยกตามกลุ่มโค้ด (ตัวอย่าง CPU ของ V8 ทุก --sample-us µs: ป้าย มอน พื้น HUD เอฟเฟกต์ เครือข่าย ...)
//   + เวลาไม่ว่างต่อเฟรมของเธรดอื่นใน Chrome (โพรเซสการ์ดจอ คอมโพสิเตอร์) จาก trace หมวด toplevel
//   จอโหลดวิ่งเต็มความเร็ว (ชะลอเฉพาะหลังจอโหลดหาย) เพื่อให้ทั้งรอบอยู่ใน 12 นาที · ไม่ได้วัดเวลาโหลดบนเครื่องช้า
//
// ใช้ (เปิดเซิร์ฟเวอร์เองทั้งหมดบนพอร์ตว่าง ไฟล์บันทึกทิ้งได้ในโฟลเดอร์ชั่วคราว (ไดรฟ์ C) ปิดและลบเมื่อจบ):
//   node tools/e2e/slow-laptop.mjs --dry                   ตรวจความพร้อม: Chrome ชิปภาพ เปิด/ปิด Vite และเซิร์ฟเวอร์ทดสอบ 3 ตัว ไม่เปิดเบราว์เซอร์
//   node tools/e2e/slow-laptop.mjs --out <โฟลเดอร์>        วัดจริง (ราว 10 นาที · หยุดเองก่อน --budget-min 12)
// ตัวเลือก: --settings normal,cpu4,cpu4-weak · --scenes town,meadow,novice-auto,bag,warrior-auto · --seconds 20 · --rate 4
//   --weak auto|swiftshader|warp|d3d11-low-power (auto = ชิปในตัวถ้า Chrome ใช้ได้ ไม่งั้น SwiftShader) · --probe (ตรวจชิปด้วย Chrome ตอน --dry)
//   --level 8 (เลเวลตัวละครทดสอบ กันตายกลางฝูง) · --switches on|off (near area compact owner แบบเกมจริง ค่าเริ่ม on)
//   --stop-if-online <url|off> (ค่าเริ่ม http://127.0.0.1:8097: ก่อนทุกฉากอ่าน /health อย่างเดียว มีผู้เล่นจริง = หยุด)
//   --no-profile · --no-trace · --sample-us 500 · --keep-profiles (เก็บ .cpuprofile เปิดใน DevTools ได้) · --headed · --chrome <path>
// ผล: <out>/slow-laptop.json และ <out>/slow-laptop.md · exit 0 = ครบ · 1 = บางฉากวัดไม่ได้/ข้าม · 2 = เตรียมไม่ได้
// ห้ามใช้พอร์ต 2567 5173 8080 8096 8097 20249 (เกมจริงและเครื่องของคนอื่น) · ไม่แตะเกมจริง นอกจากอ่าน /health
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startTrace, stopTrace } from "./frame-trace.mjs";
import { GROUP_NAMES, frameStats, groupProfile, threadBusy } from "./frame-groups.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const DRY = flag("dry");
const SECONDS = Number(opt("seconds", "20"));
const RATE = Number(opt("rate", "4"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const SETTINGS = opt("settings", "normal,cpu4,cpu4-weak").split(",").filter(Boolean);
const SCENES = opt("scenes", "town,meadow,novice-auto,bag,warrior-auto").split(",").filter(Boolean);
const WEAK = opt("weak", "auto");
const LEVEL = Number(opt("level", "8"));
const SWITCHES = opt("switches", "on") !== "off";
const LIVE = opt("stop-if-online", "http://127.0.0.1:8097");
const PROFILE = !flag("no-profile");
const TRACE = !flag("no-trace");
const SAMPLE_US = Number(opt("sample-us", "500"));
const KEEP_PROFILES = flag("keep-profiles");
const HEADED = flag("headed");
const BUDGET_S = Number(opt("budget-min", "12")) * 60;
const SETTLE_MS = 2000;
const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097, 20249]);
const REPO = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const CLIENT_DIR = path.join(REPO, "packages", "client");
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-slow-laptop-${STAMP}`)));
/** ไฟล์บันทึกทิ้งได้ โปรไฟล์ Chrome และบันทึกของเซิร์ฟเวอร์ (os.tmpdir() = ไดรฟ์ C · D ช้ามาก) · ลบเมื่อจบ */
const TMP = path.join(os.tmpdir(), `upclass-slow-laptop-tmp-${STAMP}`);
/** ชื่อตัวละครทดสอบขึ้นต้นด้วยคำนี้ (เซิร์ฟเวอร์ตั้งเลเวลให้ด้วย --level-for) */
const PREFIX = "sl";

const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const elapsedS = () => (Date.now() - T0) / 1000;
const log = (...m) => console.log(`[${elapsedS().toFixed(1).padStart(6)}s]`, ...m);
const r1 = (v) => Math.round(v * 10) / 10;

// ---------- ทางวาดภาพ ----------
const GL = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  /** ขอชิปประหยัดไฟ (ชิปในตัว) บนเครื่องที่มีสองชิป · เครื่องชิปเดียว = ได้ชิปเดิม */
  "d3d11-low-power": ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--force_low_power_gpu"],
  /** WARP ของ Windows = วาดด้วย CPU (ไม่ใช่ชิปภาพ) */
  warp: ["--use-angle=d3d11-warp", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
};
const SOFT = /swiftshader|llvmpipe|software|basic render|warp/i;
const GPU_NAME = `(() => { const gl = document.createElement("canvas").getContext("webgl"); if (!gl) return { webgl: false };
  const x = gl.getExtension("WEBGL_debug_renderer_info"); const renderer = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const vendor = String(x ? gl.getParameter(x.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)); gl.getExtension("WEBGL_lose_context")?.loseContext();
  return { renderer, vendor }; })()`;

/** ชิปภาพที่ Windows เห็น (รวมอุปกรณ์ที่ไม่ได้เสียบอยู่) · เครื่องอื่นที่ไม่ใช่ Windows = [] */
function windowsAdapters() {
  if (process.platform !== "win32") return { video: [], pnp: [] };
  const ps = (cmd) => {
    try {
      return execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", cmd], { encoding: "utf8", timeout: 20_000 }).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    } catch {
      return [];
    }
  };
  return {
    video: ps("Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name }"),
    pnp: ps("Get-PnpDevice -Class Display -ErrorAction SilentlyContinue | ForEach-Object { $_.FriendlyName + ' (' + $_.Status + ')' }"),
  };
}

// ---------- พอร์ตและโพรเซส ----------
function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}

async function freePort() {
  for (;;) {
    const port = await new Promise((resolve, reject) => {
      const srv = net.createServer();
      srv.unref();
      srv.on("error", reject);
      srv.listen(0, "127.0.0.1", () => {
        const { port: p } = srv.address();
        srv.close(() => resolve(p));
      });
    });
    if (!FORBIDDEN.has(port)) return port;
  }
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 150) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (last) return last;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

/** โพรเซสที่เครื่องมือนี้เปิด (ปิดเองเมื่อจบ ทีละตัวตามที่เปิด) */
const CHILDREN = [];
function own(proc, label) {
  CHILDREN.push({ proc, label });
  return proc;
}
async function stopChildren() {
  for (const { proc } of CHILDREN.splice(0).reverse()) {
    if (proc.exitCode !== null) continue;
    proc.kill();
    await Promise.race([new Promise((r) => proc.once("exit", r)), sleep(5000)]);
  }
}

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean).find((p) => fs.existsSync(p));
}

/** Vite ของเราเอง (packages/client) + เซิร์ฟเวอร์ทดสอบ 3 ตัว: เมือง (Novice เกิดในเมือง) ทุ่ง (Novice) Warrior (--playtest) */
async function startServers() {
  const viteBin = path.join(REPO, "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(viteBin)) throw new Error(`ไม่พบ Vite ที่ ${viteBin}`);
  fs.mkdirSync(TMP, { recursive: true });
  const env = { ...process.env };
  // แบบเกมจริง (ชุดเดียวกับรอบวัดโหลด G18.70): ส่งเฉพาะมอนใกล้ตัว เหตุการณ์เฉพาะแถว สถานะแบบย่อ ช่องส่วนตัวเฉพาะเจ้าของ
  if (SWITCHES) Object.assign(env, { UPCLASS_NEAR_MONSTERS: "1", UPCLASS_AREA_EVENTS: "1", UPCLASS_COMPACT_STATE: "1", UPCLASS_OWNER_FIELDS: "1" });
  for (const k of ["UPCLASS_ACCOUNTS", "UPCLASS_NOVICE_ENTRY", "UPCLASS_ACCOUNT_ORIGIN", "UPCLASS_ENV"]) delete env[k];
  const spawnLogged = (label, argv, cwd, extraEnv = env) => {
    const fd = fs.openSync(path.join(TMP, `${label}.log`), "w");
    return own(spawn(process.execPath, argv, { cwd, env: extraEnv, stdio: ["ignore", fd, fd], windowsHide: true }), label);
  };
  const vitePort = await freePort();
  const t0 = Date.now();
  spawnLogged("vite", [viteBin, "--port", String(vitePort), "--strictPort"], CLIENT_DIR);
  const level = ["--level-for", `${PREFIX}=${LEVEL}`];
  const plan = { town: ["--novice-lab", "--start-map", "town-01", ...level], novice: ["--novice-lab", ...level], warrior: ["--playtest", ...level] };
  const ports = {};
  for (const [key, extra] of Object.entries(plan)) {
    ports[key] = await freePort();
    spawnLogged(`server-${key}`, ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(ports[key]), "--save", path.join(TMP, `${key}.sqlite`), ...extra], REPO);
  }
  const client = `http://localhost:${vitePort}`;
  await waitFor("Vite ตอบ", async () => (await fetch(client).then((r) => r.ok, () => false)) || undefined, 60_000, 300);
  for (const [key, port] of Object.entries(ports)) await waitFor(`เซิร์ฟเวอร์ ${key} พอร์ต ${port}`, () => portOpen(port), 90_000, 300);
  return { client, ports, readyMs: Date.now() - t0 };
}

// ---------- Chrome ----------
/** ใส่ก่อนเกมโหลด: ห่อ requestAnimationFrame (แบบ frame-budget.mjs) · __fb.frames = [เวลา, ห่างจากเฟรมก่อน, งาน JS ใน callback] */
const INSTRUMENT = `(() => {
  if (globalThis.__fb) return;
  const raf = window.requestAnimationFrame.bind(window);
  const fb = (globalThis.__fb = { frames: [], work: 0 });
  window.requestAnimationFrame = (cb) => raf((t) => { const s = performance.now(); try { cb(t); } finally { fb.work += performance.now() - s; } });
  let last = 0;
  const tick = (t) => { if (last) fb.frames.push(t, t - last, fb.work); fb.work = 0; last = t; if (fb.frames.length > 90000) fb.frames.splice(0, 45000); raf(tick); };
  raf(tick);
})()`;
/** ตัวละครใหม่เจอหน้าตั้งชื่อ: ยืนยันชื่อจาก ?name= (แบบ first-use.mjs) */
const AUTO_NAME = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) (this.pending.get(msg.id)(msg), this.pending.delete(msg.id));
    });
  }
  send(method, params = {}, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => (clearTimeout(timer), msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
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
  async key(code, key, vk) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(60);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async metrics() {
    const { metrics } = await this.send("Performance.getMetrics");
    const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
    return { task: m.TaskDuration * 1000, script: m.ScriptDuration * 1000, layout: m.LayoutDuration * 1000, style: m.RecalcStyleDuration * 1000, heapMB: m.JSHeapUsedSize / 1048576 };
  }
}

async function launch(chrome, glFlags, profile) {
  const debugPort = await freePort();
  const proc = own(spawn(chrome, [
    ...(HEADED ? ["--window-position=-2600,40"] : ["--headless=new"]),
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", ...glFlags,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" }), "chrome");
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => undefined);
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Performance.enable", { timeDomain: "threadTicks" }).catch(() => page.send("Performance.enable"));
  await page.send("Profiler.enable");
  if (!HEADED) await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
  return { page, proc, debugPort, profile, exited: new Promise((r) => proc.once("exit", r)) };
}

async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch {
    /* ปิดไปแล้ว */
  }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
  fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

/** ตรวจด้วย Chrome ว่าแต่ละทางวาดภาพได้ชิปไหนจริง (หน้าเปล่า ไม่โหลดเกม ราว 2 วินาทีต่อแบบ) */
async function probeGpu(chrome) {
  const out = {};
  for (const [key, flags] of Object.entries(GL)) {
    const br = await launch(chrome, flags, path.join(TMP, `probe-${key}`));
    try {
      const g = await br.page.eval(GPU_NAME);
      out[key] = { ...g, software: SOFT.test(g.renderer ?? "") };
    } catch (e) {
      out[key] = { error: String(e.message ?? e).slice(0, 160) };
    } finally {
      await closeChrome(br);
    }
  }
  return out;
}

/** ทางที่อ่อนที่สุดที่ใช้ได้จริง: ชิปจริงอีกตัวที่ไม่ใช่ตัวหลัก (ชิปในตัว) ก่อน · ไม่มี = SwiftShader */
function pickWeak(probe) {
  if (WEAK !== "auto") return { key: WEAK, why: `เลือกเองด้วย --weak ${WEAK}` };
  const main = probe.d3d11?.renderer;
  const low = probe["d3d11-low-power"];
  if (low?.renderer && !low.software && low.renderer !== main) return { key: "d3d11-low-power", why: `ชิปในตัว: ${low.renderer}` };
  return { key: "swiftshader", why: `ไม่มีชิปภาพตัวที่สองที่ Chrome ใช้ได้ (ขอชิปประหยัดไฟแล้วได้ ${low?.renderer ?? "?"}) → SwiftShader วาดด้วย CPU` };
}

// ---------- ในเกม ----------
const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");
const settledTiles = (page) => waitFor("พื้นในจอโหลดครบ", async () => {
  const a = await page.eval("globalThis.__upclassMapArt?.() ?? null").catch(() => null);
  return a && a.ready && a.tilesFallback === 0 && a.tilesPending === 0 ? a : undefined;
}, 30_000).catch(() => undefined);

/** สภาพตอนนี้ (อ่านครั้งเดียว เบา): มอน ผู้เล่น HP AUTO กระเป๋า จำนวนท่าและฮิต */
const CONTEXT = `(() => { const sc = globalThis.__upclass?.scene; const st = sc?.link?.state; if (!st) return null; const me = __upclass.predicted?.();
  let all = 0, near = 0, players = 0; st.monsters?.forEach((m) => { if (m.hp <= 0) return; all++; if (me && Math.hypot(m.x - me.x, m.y - me.y) < 700) near++; });
  st.players?.forEach(() => players++); const self = st.players?.get(sc.link.sessionId);
  const art = globalThis.__upclassMapArt?.();
  return { mapId: sc.mapId, monsters: all, near, players, hp: self?.hp, maxHp: self?.maxHp, auto: !!sc.auto?.active, bag: !!sc.hud?.bagOpen?.(),
    x: me && Math.round(me.x), y: me && Math.round(me.y), art: art ? { tilesShown: art.tilesShown, tilesLoaded: art.tilesLoaded } : null }; })()`;
/** นับท่าของตัวเองและฮิตที่เกิดในช่วงวัด: บันทึกของฉากเก็บแค่ 40 ท่า / 300 ฮิตล่าสุด จึงนับรายการใหม่ทุก 500 ms (เทียบกับรายการล่าสุดที่เห็น) */
const COUNT_START = `(() => { const sc = __upclass.scene; const c = (globalThis.__slCount = { swings: 0, hits: 0, lastS: __upclass.swings.at(-1), lastH: sc.hitLog.at(-1) });
  const fresh = (list, last) => { let n = 0; for (let i = list.length - 1; i >= 0 && list[i] !== last; i--) n++; return n; };
  c.timer = setInterval(() => { const s = __upclass.swings, h = sc.hitLog;
    for (let i = s.length - 1, n = fresh(s, c.lastS); n > 0; i--, n--) if (s[i].own) c.swings++;
    c.hits += fresh(h, c.lastH); c.lastS = s.at(-1); c.lastH = h.at(-1); }, 500); return true; })()`;
const COUNT_STOP = `(() => { const c = globalThis.__slCount; if (!c) return null; clearInterval(c.timer); globalThis.__slCount = undefined; return { swings: c.swings, hits: c.hits }; })()`;

/** เข้าเกมด้วยตัวละครใหม่บนเซิร์ฟเวอร์นี้ · จอโหลดวิ่งเต็มความเร็ว แล้วจึงชะลอ CPU */
async function enter(br, ctx, port, mapId, tag, rate) {
  const page = br.page;
  await page.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const id = `${tag}${String(Date.now()).slice(-5)}`;
  const q = new URLSearchParams({ mute: "1", port: String(port), map: mapId, slot: `${PREFIX}${id}`, name: `${PREFIX}${id}` });
  const t0 = Date.now();
  await page.send("Page.navigate", { url: `${ctx.client}/?${q}` });
  await waitFor(`เข้า ${mapId}`, async () => {
    const v = await page.read("(() => { const s = __upclass.scene; return { status: s.link.status, mapId: s.mapId, self: !!s.link.state?.players?.get(s.link.sessionId) }; })()");
    return v?.status === "connected" && v.mapId === mapId && v.self ? v : undefined;
  }, 90_000, 300);
  await waitFor("จอโหลดหาย", async () => (await coverUp(page)) === false, 60_000, 150);
  await settledTiles(page);
  const loadMs = Date.now() - t0;
  if (rate !== 1) await page.send("Emulation.setCPUThrottlingRate", { rate });
  await sleep(SETTLE_MS);
  return { loadMs };
}

async function learn(page, ranks) {
  const before = await page.read("__upclass.growth().log.length");
  const sent = await page.read(`__upclass.growth().requestLearn(${JSON.stringify(ranks)})`);
  if (!sent) return false;
  return waitFor("ผลลงแต้มสกิล", async () => (await page.read(`__upclass.growth().log.slice(${before})`))?.find((l) => l.kind === "skills"), 4_000).then(() => true, () => false);
}

const ranksNow = (page) => page.read("__upclass.hotbar.ranks()");

/** Novice: ฟันฉับระดับ 1 (ชื่อสกิล Novice ก่อน ไม่ได้ = รหัสท่าเดิม แบบ first-use.mjs) และอยู่บนแถบลัด */
async function noviceSkills(page) {
  const has = (r) => Object.entries(r ?? {}).some(([id, n]) => /slash|skill1/.test(id) && n > 0);
  if (!has(await ranksNow(page))) {
    if (!(await learn(page, { "novice.slash": 1 }))) await learn(page, { "warrior.thrust": 1, "warrior.skill1": 1 });
    await sleep(400);
  }
  const ranks = await ranksNow(page);
  const slots = (await page.read("__upclass.hotbar.slots()")) ?? {};
  const onBar = Object.values(slots).some((e) => e?.kind === "skill" && /slash|skill1/.test(e.id));
  if (!onBar) await page.read(`__upclass.hotbar.place("1", "novice.slash")`);
  return ranks;
}

/** Warrior (--playtest: Job สูงสุด): เรียนสกิลทำดาเมจทุกตัว (ตามลำดับที่ต้องเรียนก่อน) แล้ววางบนช่อง 1–6 */
const WARRIOR_HUNT = ["warrior.skill1", "warrior.thrust", "warrior.bash", "warrior.cleave", "warrior.storm", "warrior.quake"];
async function warriorSkills(page) {
  // (G5.92) ทุกท่าเริ่ม 0: รอแค่รู้ระดับ แล้วลงท่าที่ต้องเรียนก่อนด้วย (รวม 13 จาก 14 แต้ม)
  await waitFor("รู้ระดับสกิลตั้งต้น", async () => {
    const r = await ranksNow(page);
    return r && "warrior.skill1" in r ? r : undefined;
  }, 15_000).catch(() => undefined);
  for (const step of [{ "warrior.thrust": 1, "warrior.bash": 1, "warrior.skill1": 3, "warrior.guard": 1 }, { "warrior.cleave": 3, "warrior.rally": 2 }, { "warrior.storm": 1, "warrior.quake": 1 }]) await learn(page, step);
  await sleep(400);
  const ranks = (await ranksNow(page)) ?? {};
  const use = WARRIOR_HUNT.filter((id) => (ranks[id] ?? 0) > 0);
  for (const [i, id] of use.entries()) await page.read(`__upclass.hotbar.place("${i + 1}", ${JSON.stringify(id)})`);
  return { ranks, use };
}

/** จุดที่มอนหนาแน่นสุดใกล้ตัว (มอนในรัศมี 260 นับเป็นฝูง หักระยะทาง) */
const PACK = `(() => { const sc = __upclass.scene; const me = __upclass.predicted(); if (!me) return null; const ms = [];
  sc.link.state.monsters.forEach((m) => { if (m.hp > 0) ms.push({ x: m.x, y: m.y }); });
  let best = null; for (const a of ms) { const d = Math.hypot(a.x - me.x, a.y - me.y); if (d > 1800) continue; let n = 0, sx = 0, sy = 0;
    for (const b of ms) if (Math.hypot(a.x - b.x, a.y - b.y) < 260) { n++; sx += b.x; sy += b.y; }
    const score = n - d / 600; if (!best || score > best.score) best = { score, n, x: Math.round(sx / n), y: Math.round(sy / n), d: Math.round(d), seen: ms.length }; }
  return best; })()`;

/** เดินเข้ากลางฝูง (ตัวเดินตามคลิกของเกม) สูงสุด 12 วินาที */
async function goToPack(page) {
  const pack = await page.read(PACK);
  if (!pack) return { pack: null };
  const go = (x, y) => page.read(`(() => { const p = __upclass.predicted(); return !!p && !!__upclass.scene.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, performance.now()); })()`);
  let ok = await go(pack.x, pack.y);
  if (!ok) ok = await go(pack.x + 60, pack.y + 60);
  const end = Date.now() + 12_000;
  let d = pack.d;
  while (ok && Date.now() < end) {
    const me = await page.read("__upclass.predicted()");
    d = me ? Math.round(Math.hypot(me.x - pack.x, me.y - pack.y)) : d;
    if (d < 180) break;
    await sleep(300);
  }
  return { pack, walked: ok, leftPx: d };
}

/** เปิด AUTO ด้วยสกิลบนแถบลัดทั้งหมด (AUTO กรองเองว่าใช้ได้ไหม) · ยา HP < 45% MP < 15% · แบบกดปุ่ม Z (ไม่เปิดหน้าตั้งค่า) */
async function startAuto(page) {
  const r = await page.read(`(() => { const sc = __upclass.scene, a = sc.auto; const ids = [...new Set(Object.values(__upclass.hotbar.slots()).flatMap((e) => e?.kind === "skill" ? [e.id] : []))];
    Object.assign(a.config, { skills: ids, basic: true, hp: 45, mp: 15 }); if (!a.active) a.press(); return { active: a.active, skills: ids, targets: a.config.targets.length }; })()`);
  await sleep(300);
  return { ...r, active: !!(await page.read("__upclass.scene.auto.active")) };
}

/** เดินไปกลับรอบจุดยืน (ตัวเดินตามคลิกของเกม) · ตัวนับในหน้า (ไม่ส่งคำสั่งจากเครื่องมือระหว่างวัด) */
const WALKER_START = `(() => { const sc = __upclass.scene; const p0 = __upclass.predicted(); if (!p0) return "no-pos";
  let A, B; for (const [ux, uy] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) { const a = { x: p0.x - ux * 320, y: p0.y - uy * 320 }, b = { x: p0.x + ux * 320, y: p0.y + uy * 320 };
    if (sc.clickMove.start(p0, { ...b, kind: "ground" }, performance.now())) { A = a; B = b; break; } }
  if (!B) return "no-route";
  const w = (globalThis.__slWalk = { A, B, goal: B, legs: 1, dist: 0, last: { x: p0.x, y: p0.y }, still: 0 });
  w.timer = setInterval(() => { const p = __upclass.predicted(); if (!p) return; const moved = Math.hypot(p.x - w.last.x, p.y - w.last.y);
    w.dist += moved; w.last = { x: p.x, y: p.y }; w.still = moved < 2 ? w.still + 1 : 0;
    if (Math.hypot(w.goal.x - p.x, w.goal.y - p.y) < 48 || w.still >= 3) { w.goal = w.goal === w.B ? w.A : w.B; w.still = 0;
      if (sc.clickMove.start(p, { ...w.goal, kind: "ground" }, performance.now())) w.legs++; } }, 200);
  return "ok"; })()`;
const WALKER_STOP = `(() => { const w = globalThis.__slWalk; if (!w) return null; clearInterval(w.timer); globalThis.__slWalk = undefined; return { legs: w.legs, distPx: Math.round(w.dist) }; })()`;

// ---------- วัด 1 ช่วง ----------
async function measure(br, scene, setting, during) {
  const page = br.page;
  if (PROFILE) await page.send("Profiler.setSamplingInterval", { interval: SAMPLE_US });
  const trace = TRACE ? await startTrace(br.debugPort, ["toplevel", "blink.user_timing"]) : undefined;
  const ctx0 = await page.eval(CONTEXT);
  await page.eval(COUNT_START).catch(() => false);
  const m0 = await page.metrics();
  if (PROFILE) await page.send("Profiler.start");
  const from = await page.eval(`(performance.mark("sl-from"), performance.now())`);
  if (during) await during(SECONDS * 1000);
  else await sleep(SECONDS * 1000);
  const to = await page.eval(`(performance.mark("sl-to"), performance.now())`);
  const prof = PROFILE ? (await page.send("Profiler.stop", {}, 90_000)).profile : undefined;
  const m1 = await page.metrics();
  const ctx1 = await page.eval(CONTEXT);
  const counts = await page.eval(COUNT_STOP).catch(() => null);
  const events = trace ? await stopTrace(trace, 60_000) : undefined;
  const rows = await page.eval(`(() => { const f = globalThis.__fb.frames, out = []; for (let i = 0; i < f.length; i += 3) if (f[i] >= ${from} && f[i] <= ${to}) out.push([f[i], f[i + 1], f[i + 2]]); return out; })()`);
  const frames = frameStats(rows, { from });
  const n = Math.max(1, frames.frames);
  if (prof && KEEP_PROFILES) fs.writeFileSync(path.join(OUT, `${setting}-${scene}.cpuprofile`), JSON.stringify(prof));
  return {
    frames,
    main: {
      taskPerFrame: r1((m1.task - m0.task) / n), scriptPerFrame: r1((m1.script - m0.script) / n),
      layoutPerFrame: Math.round(((m1.layout - m0.layout) / n) * 100) / 100, stylePerFrame: Math.round(((m1.style - m0.style) / n) * 100) / 100,
      busyPct: r1(((m1.task - m0.task) / Math.max(1, to - from)) * 100), heapMB: r1(m1.heapMB),
    },
    ...(prof ? { profile: groupProfile(prof, { frames: n }) } : {}),
    ...(events ? { threads: threadBusy(events, { fromMark: "sl-from", toMark: "sl-to", frames: n }) } : {}),
    before: ctx0,
    after: ctx1,
    swings: counts?.swings ?? null,
    hits: counts?.hits ?? null,
  };
}

// ---------- เวลาและเกมจริง ----------
/** ประมาณเวลาที่ฉากต้องใช้ (วินาที) · โหลดใช้ค่าจริงล่าสุด */
let lastLoadS = 15;
const COST = { town: () => lastLoadS + 3 + SECONDS, meadow: () => lastLoadS + 3 + SECONDS, "novice-auto": () => 18 + SECONDS, bag: () => 3 + SECONDS, "warrior-auto": () => lastLoadS + 24 + SECONDS };

async function livePlayers() {
  if (LIVE === "off") return 0;
  try {
    const h = await (await fetch(`${LIVE}/health`, { signal: AbortSignal.timeout(3000) })).json();
    return Number(h.players ?? 0);
  } catch {
    return 0; // เกมจริงไม่ตอบ = ไม่มีใครเล่นอยู่บนเครื่องนี้
  }
}

function lineOf(setting, scene, r) {
  if (r.error || r.skipped) return `${setting} ${scene}: ${r.error ? `วัดไม่ได้ (${r.error})` : `ข้าม (${r.skipped})`}`;
  const f = r.frames;
  const g = r.profile?.groups.filter((x) => x.group !== "idle").slice(0, 4).map((x) => `${x.group} ${x.msPerFrame}`).join(" · ") ?? "-";
  const gpu = r.threads?.threads?.find((t) => /^gpu\/CrGpuMain/.test(t.name));
  return `${setting} ${scene}: ${f.fps} FPS · มัธยฐาน ${f.median} p95 ${f.p95} ms · >33 ${f.over33} · >50 ${f.over50} (5 วิแรก ${f.firstSeconds.over50}) · JS/เฟรม ${r.profile?.busyMsPerFrame ?? "-"} ms [${g}]${gpu ? ` · การ์ดจอ ${gpu.msPerFrame} ms/เฟรม` : ""} · มอนใกล้ ${r.after?.near ?? "-"} · AUTO ${r.after?.auto ? "ทำงาน" : "-"} · ท่า ${r.swings ?? "-"} ฮิต ${r.hits ?? "-"}`;
}

// ---------- รอบของแต่ละแบบ ----------
async function runSetting(chrome, ctx, setting) {
  const out = { setting: setting.id, label: setting.label, gl: setting.gl, rate: setting.rate, scenes: {} };
  const br = await launch(chrome, GL[setting.gl], path.join(TMP, `profile-${setting.id}`));
  const want = (s) => SCENES.includes(s);
  let stop;
  const scene = async (name, fn) => {
    if (!want(name) || stop) return;
    const need = COST[name]();
    if (elapsedS() + need > BUDGET_S - 25) return void (out.scenes[name] = { skipped: `เวลาไม่พอ (ต้องการ ~${Math.round(need)} วิ)` });
    const players = await livePlayers();
    if (players > 0) {
      stop = `เกมจริงมีผู้เล่น ${players} คน`;
      return void (out.scenes[name] = { skipped: stop });
    }
    try {
      out.scenes[name] = await fn();
    } catch (e) {
      out.scenes[name] = { error: String(e.message ?? e).slice(0, 240) };
    }
    log(lineOf(setting.id, name, out.scenes[name]));
  };
  try {
    out.gpu = await br.page.eval(GPU_NAME).catch((e) => ({ error: String(e) }));
    log(`${setting.id}: ${setting.label} · WebGL เห็น ${out.gpu.renderer ?? JSON.stringify(out.gpu)}`);
    await scene("town", async () => {
      const e = await enter(br, ctx, ctx.ports.town, "town-01", "t", setting.rate);
      lastLoadS = e.loadMs / 1000;
      return { ...e, ...(await measure(br, "town", setting.id)) };
    });
    let novice;
    const enterNovice = async () => {
      if (novice) return novice;
      const e = await enter(br, ctx, ctx.ports.novice, "meadow-01", "n", setting.rate);
      lastLoadS = e.loadMs / 1000;
      return (novice = { ...e, ranks: await noviceSkills(br.page) });
    };
    await scene("meadow", async () => {
      const e = await enterNovice();
      const walk = await br.page.eval(WALKER_START);
      if (walk !== "ok") throw new Error(`เดินไม่ได้: ${walk}`);
      let walked;
      const r = await measure(br, "meadow", setting.id, async (ms) => (await sleep(ms), (walked = await br.page.eval(WALKER_STOP))));
      return { loadMs: e.loadMs, walk: walked, ...r };
    });
    let auto;
    await scene("novice-auto", async () => {
      const e = await enterNovice();
      const pack = await goToPack(br.page);
      auto = await startAuto(br.page);
      if (!auto.active) throw new Error(`AUTO ไม่เริ่ม (${JSON.stringify(auto)})`);
      await sleep(2500);
      return { loadMs: e.loadMs, ranks: e.ranks, pack, auto, ...(await measure(br, "novice-auto", setting.id)) };
    });
    await scene("bag", async () => {
      await enterNovice();
      if (!auto?.active) {
        await goToPack(br.page);
        auto = await startAuto(br.page);
        await sleep(2500);
      }
      await br.page.key("KeyI", "i", 73);
      await sleep(600);
      let open = await br.page.read("__upclass.scene.hud.bagOpen?.() ?? false");
      if (!open) (await br.page.read("(__upclass.scene.hud.openBag?.(), true)"), await sleep(400), (open = await br.page.read("__upclass.scene.hud.bagOpen?.() ?? false")));
      if (!open) throw new Error("เปิดกระเป๋าไม่ได้");
      const r = await measure(br, "bag", setting.id);
      await br.page.key("Escape", "Escape", 27);
      return { bagOpen: open, autoStillOn: !!r.after?.auto, ...r };
    });
    await scene("warrior-auto", async () => {
      const e = await enter(br, ctx, ctx.ports.warrior, "meadow-01", "w", setting.rate);
      lastLoadS = e.loadMs / 1000;
      const skills = await warriorSkills(br.page);
      const pack = await goToPack(br.page);
      const a = await startAuto(br.page);
      if (!a.active) throw new Error(`AUTO ไม่เริ่ม (${JSON.stringify(a)})`);
      await sleep(2500);
      return { loadMs: e.loadMs, skills, pack, auto: a, ...(await measure(br, "warrior-auto", setting.id)) };
    });
    out.errors = br.page.errors.slice(0, 10);
    if (stop) out.stopped = stop;
    return out;
  } finally {
    await br.page.send("Emulation.setCPUThrottlingRate", { rate: 1 }).catch(() => {});
    await closeChrome(br);
  }
}

// ---------- รายงาน ----------
function markdown(res) {
  const L = [];
  L.push(`# G18.83 เครื่องช้า: ${res.startedAt} · ${res.cpu} · ${res.size} · ฉากละ ${res.seconds} วิ`);
  L.push("");
  L.push(`ชิปภาพที่ Windows เห็น: ${res.adapters.video.join(", ") || "-"} · ทางอ่อนสุด: ${res.weak.why}`);
  L.push("");
  L.push("| แบบ | ฉาก | FPS | มัธยฐาน ms | p95 ms | >33 | >50 | >50 ใน 5 วิแรก | JS ms/เฟรม | layout+style | การ์ดจอ ms/เฟรม | มอนใกล้ |");
  L.push("|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const s of res.settings) for (const [name, r] of Object.entries(s.scenes)) {
    if (r.error || r.skipped) {
      L.push(`| ${s.setting} | ${name} | ${r.error ? `วัดไม่ได้: ${r.error}` : `ข้าม: ${r.skipped}`} | | | | | | | | | |`);
      continue;
    }
    const f = r.frames;
    const gpu = r.threads?.threads?.find((t) => /^gpu\/CrGpuMain/.test(t.name))?.msPerFrame ?? "-";
    L.push(`| ${s.setting} | ${name} | ${f.fps} | ${f.median} | ${f.p95} | ${f.over33} | ${f.over50} | ${f.firstSeconds.over50} | ${r.profile?.busyMsPerFrame ?? "-"} | ${r1(r.main.layoutPerFrame + r.main.stylePerFrame)} | ${gpu} | ${r.after?.near ?? "-"} |`);
  }
  for (const s of res.settings) {
    L.push("");
    L.push(`## ${s.setting}: ${s.label} · WebGL ${s.gpu?.renderer ?? "-"}`);
    for (const [name, r] of Object.entries(s.scenes)) {
      if (!r.profile) continue;
      L.push("");
      L.push(`### ${name}: กลุ่มโค้ดบนเธรดหลัก (ms ต่อเฟรม · % ของเวลาที่ไม่ว่าง) · network รวมทุกอย่างที่วิ่งจากข้อความ ${r.profile.networkAllMsPerFrame} ms`);
      L.push("");
      L.push(r.profile.groups.map((g) => `${g.group} ${g.msPerFrame} (${g.pct}%)`).join(" · "));
      L.push("");
      L.push(`ฟังก์ชันที่กินเวลามากสุด: ${r.profile.topFns.slice(0, 8).map((t) => `${t.fn} ${t.path.replace(/^client\//, "")}:${t.line} ${t.msPerFrame}`).join(" · ")}`);
      const nat = Object.entries(r.profile.nativeTop).slice(0, 5).map(([g, l]) => `${g}: ${l.map((x) => `${x.name} ${x.msPerFrame}`).join(", ")}`).join(" · ");
      if (nat) L.push(`คำสั่งของเบราว์เซอร์ในกลุ่ม: ${nat}`);
      if (r.profile.worldLines.length) L.push(`world.ts render บรรทัดที่กินเวลาเอง (บรรทัดของไฟล์ที่ Vite ส่ง): ${r.profile.worldLines.map((x) => `${x.line} ${x.msPerFrame}`).join(" · ")}`);
      if (r.threads?.threads) L.push(`เธรด: ${r.threads.threads.map((t) => `${t.name} ${t.msPerFrame}`).join(" · ")}`);
    }
  }
  L.push("");
  L.push(`กลุ่ม: ${Object.entries(GROUP_NAMES).map(([k, v]) => `${k} = ${v}`).join(" · ")}`);
  return L.join("\n");
}

// ---------- เริ่ม ----------
async function main() {
  const chrome = findChrome();
  const cpu = `${os.cpus()[0]?.model?.trim() ?? "?"} · ${os.cpus().length} เธรด`;
  const adapters = windowsAdapters();
  log(`CPU ${cpu} · ชิปภาพที่ Windows เห็น: ${adapters.video.join(", ") || "-"} · อุปกรณ์ภาพ (รวมที่ซ่อน): ${adapters.pnp.join(", ") || "-"}`);
  if (!chrome) {
    console.error("ไม่พบ Chrome (ใส่ --chrome <path>)");
    process.exit(2);
  }
  const unknown = SETTINGS.filter((s) => !["normal", "cpu4", "cpu4-weak"].includes(s));
  if (unknown.length || (WEAK !== "auto" && !GL[WEAK])) {
    console.error(`แบบที่ไม่รู้จัก: ${unknown.join(", ") || WEAK}`);
    process.exit(2);
  }
  const est = SETTINGS.length * (3 * 15 + SCENES.length * (SECONDS + 4) + 30) + 40;
  log(`Chrome ${chrome} · แบบ ${SETTINGS.join(", ")} · ฉาก ${SCENES.join(", ")} · ฉากละ ${SECONDS} วิ · CPU ช้า ${RATE} เท่า · ประมาณ ${Math.round(est / 60)} นาที (หยุดเองที่ ${BUDGET_S / 60}) · ผล ${OUT}`);
  let code = 0;
  const cleanup = async () => {
    await stopChildren();
    fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  };
  process.once("SIGINT", () => void cleanup().then(() => process.exit(130)));
  try {
    const ctx = await startServers();
    log(`เซิร์ฟเวอร์พร้อมใน ${(ctx.readyMs / 1000).toFixed(1)} วิ: Vite ${ctx.client} · เมือง ${ctx.ports.town} · ทุ่ง ${ctx.ports.novice} · Warrior ${ctx.ports.warrior} · สวิตช์แบบเกมจริง ${SWITCHES ? "เปิด" : "ปิด"}`);
    if (DRY) {
      // หน้าเกมและไฟล์ที่โปรไฟล์ต้องอ่าน (Vite แปลงได้) โดยไม่เปิดเบราว์เซอร์
      for (const p of ["/", "/src/main.ts", "/src/art/world/world.ts", "/src/scenes/FieldScene.ts"]) {
        const t = Date.now();
        const r = await fetch(`${ctx.client}${p}`);
        const body = await r.text();
        log(`Vite ${p}: ${r.status} · ${Math.round(body.length / 1024)} kB · ${Date.now() - t} ms`);
        if (!r.ok) code = 2;
      }
      log(`เกมจริง: ผู้เล่น ${await livePlayers()} คน (อ่าน ${LIVE === "off" ? "ปิด" : `${LIVE}/health`})`);
      if (flag("probe")) log(`ตรวจชิปด้วย Chrome: ${JSON.stringify(await probeGpu(chrome))}`);
      else log("ตรวจชิปด้วย Chrome: ข้ามตอน --dry (ไม่เปิดเบราว์เซอร์นอกช่องวัด) · รอบจริงตรวจก่อนวัด ราว 10 วิ");
      log(code ? "ตรวจไม่ผ่าน" : "ตรวจผ่าน: พร้อมวัดเมื่อถึงช่อง");
      return;
    }
    fs.mkdirSync(OUT, { recursive: true });
    const probe = await probeGpu(chrome);
    const weak = pickWeak(probe);
    log(`ทางวาดภาพ: ${Object.entries(probe).map(([k, v]) => `${k} = ${v.renderer ?? v.error}`).join(" · ")}`);
    log(`ทางอ่อนสุด: ${weak.key} (${weak.why})`);
    const all = {
      normal: { id: "normal", label: "เครื่องนี้ตามจริง", gl: "d3d11", rate: 1 },
      cpu4: { id: "cpu4", label: `CPU ช้า ${RATE} เท่า การ์ดจอจริง`, gl: "d3d11", rate: RATE },
      "cpu4-weak": { id: "cpu4-weak", label: `CPU ช้า ${RATE} เท่า ${weak.key === "swiftshader" || weak.key === "warp" ? `วาดด้วย CPU (${weak.key}: ช้ากว่าโน้ตบุ๊กทุกเครื่อง ไม่ใช่ตัวแทนโน้ตบุ๊ก)` : "ชิปภาพในตัว"}`, gl: weak.key, rate: RATE },
    };
    const res = { startedAt: new Date(T0).toISOString(), cpu, size: `${W}x${H}`, seconds: SECONDS, rate: RATE, switches: SWITCHES, level: LEVEL, adapters, probe, weak, settings: [] };
    const file = path.join(OUT, "slow-laptop.json");
    for (const id of SETTINGS) {
      res.settings.push(await runSetting(chrome, ctx, all[id]));
      fs.writeFileSync(file, JSON.stringify(res, null, 1));
      if (res.settings.at(-1).stopped) break;
    }
    res.totalS = Math.round(elapsedS());
    fs.writeFileSync(file, JSON.stringify(res, null, 1));
    fs.writeFileSync(path.join(OUT, "slow-laptop.md"), markdown(res));
    const bad = res.settings.flatMap((s) => Object.values(s.scenes)).filter((r) => r.error || r.skipped).length;
    code = bad || res.settings.length < SETTINGS.length ? 1 : 0;
    log(`ผล ${file} · ${path.join(OUT, "slow-laptop.md")} · ใช้เวลา ${Math.round(elapsedS() / 60 * 10) / 10} นาที${bad ? ` · ${bad} ฉากวัดไม่ได้หรือข้าม` : ""}`);
  } catch (e) {
    console.error(e);
    code = 2;
  } finally {
    await cleanup();
  }
  process.exit(code);
}

main();
