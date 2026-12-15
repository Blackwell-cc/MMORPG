// เทสต์ 2 หน้าต่าง โหมดทดลองเล่น: โล่มอน BREAK สตัน และเลขแยกโล่ (G6.23 + ฝั่งเครื่องผู้เล่นของ G6.10)
// เจ้าของไฟล์: แชมป์ (ทีมฝั่งเกม) · 16 ธันวาคม 2026
//
// ผู้เล่น ก เดินไปหามอนทุ่งใบอ่อนที่มีโล่ใกล้ที่สุด ตีจนโล่แตก (ห้องตัดสินทั้งหมด) ตีต่อระหว่างสตัน แล้วรอจนหมดสตัน
// ผู้เล่น ข ยืนดูอยู่ข้าง ๆ · ทั้งสองหน้าต่างบันทึกภาพที่เกมวาดทุกเฟรม (ตัววาดมอนใน world.ts) แล้วตรวจ:
//   1. หลอดโล่: ตัววาดของทั้งสองหน้าต่างมีโล่เท่ากับห้อง (มีโล่สูงสุด > 0 และเห็นโล่ลดก่อนแตก)
//   2. เลขแยก: ฮิตที่โล่ดูด (absorbed) มีเลขโล่สีเทาขึ้นทั้งสองหน้าต่าง
//   3. BREAK ครั้งเดียว: ห้องส่ง broke 1 ครั้ง · แต่ละหน้าต่างเริ่มภาพระเบิด 1 ครั้ง ไม่ซ้ำ
//   4. สตันตรงกัน: stunUntil ที่ทั้งสองหน้าต่างได้เท่ากัน · ภาพสตันจบตรง stunUntil (เวลาเซิร์ฟเวอร์) ทั้งสองหน้าต่าง
//   5. โบนัส: ฮิตระหว่างสตันมี bonusPct และมีป้าย +N% (ไม่มีฮิตลงช่วงสตัน = ไม่ได้ตรวจ ไม่นับว่าพัง)
//   6. วงเตือน: ถ้ามอนกำลังง้างตอนโล่แตก วงเตือนของมันหายภายใน 150 ms (ไม่เกิด = ไม่ได้ตรวจ)
//   7. ไม่มีข้อผิดพลาดบนหน้าเว็บ
// พร้อมวัดเฟรม (เวลาระหว่างเฟรม · งาน JS ต่อเฟรม) ของทั้งสองหน้าต่างช่วงต่อสู้ และจำนวนมอนที่อยู่ในจอ
//
// ต้องมีเซิร์ฟเวอร์ทดสอบโหมดทดลองเล่นและหน้าเว็บ vite ของตัวเองก่อน (ห้ามใช้ 2567/5173 ของเจ้าของ):
//   node --import tsx tools/e2e/test-server.mts --port 2693 --save <ไฟล์ทิ้งได้.sqlite> --playtest
//   cd packages/client && npx vite --port 5193 --strictPort
// แล้วรัน:
//   node --import tsx tools/e2e/youngleaf-break.mjs --client http://localhost:5193 --port 2693 --out <โฟลเดอร์>
// ตัวเลือก: --size 1366x768 · --headed (Chrome มีหน้าต่างจริง ใช้รอบจอจริง) · --window-pos x,y (headed · เช่น -2600,40 วางนอกจอ ไม่บังเจ้าของ)
//           --rounds 1 (จำนวนมอนที่ตีให้แตก) · --chrome <path> · --gl d3d11|swiftshader|auto
// Chrome เปิดแบบไม่มีเสียง (--mute-audio) และที่อยู่เกมมี mute=1 เสมอ (กติกาเจ้าของ: เทสต์ต้องเงียบ)
// ผล: ตารางบนจอ + <out>/results.json + ภาพหน้าจอตอนโล่แตก · exit 0 = ผ่านทุกข้อที่ตรวจ, 1 = มีข้อไม่ผ่าน, 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { MEADOW_01 } = await import("@upclass/shared/data/maps.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { compileCollision } = await import("@upclass/shared/rules/collision.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5193").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2693"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const HEADED = flag("headed");
const WINDOW_POS = opt("window-pos", "0,0");
const ROUNDS = Number(opt("rounds", "1"));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], auto: [] }[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-youngleaf-break-${STAMP}`)));
if (GAME_PORT === 2567 || /:5173$/.test(CLIENT)) {
  console.error("พอร์ต 2567/5173 เป็นของเจ้าของ ใช้พอร์ตของตัวเอง");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = (v) => Math.round(v * 10) / 10;

function findChrome() {
  const candidates = [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

/** vite เปิดที่ ::1 ได้ (localhost บน Windows) จึงลองทั้งสองที่อยู่ */
async function portOpen(port) {
  return (await portOpenAt(port, "127.0.0.1")) || portOpenAt(port, "::1");
}

function portOpenAt(port, host) {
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
 * ใส่ก่อนหน้าเว็บโหลด: นับเฟรม (เวลาระหว่างเฟรม · งาน JS ใน requestAnimationFrame) และบันทึกภาพที่ตัววาดมอนวาดทุกเฟรม
 * __g623.target = รหัสมอนที่ตาม · __g623.samples = [{t, s(เวลาเซิร์ฟเวอร์), shield, shieldMax, stun:{age,leftMs}|null, nums, tags, tele, inView}]
 */
const INSTRUMENT = `(() => {
  if (globalThis.__g623) return;
  const raf = window.requestAnimationFrame.bind(window);
  const g = (globalThis.__g623 = { target: null, samples: [], frames: [], work: 0, record: false, maxNums: 0 });
  window.requestAnimationFrame = (cb) => raf((t) => {
    const s = performance.now();
    try { cb(t); } finally { g.work += performance.now() - s; }
  });
  let last = 0;
  const tick = (t) => {
    if (g.record && last) g.frames.push([t - last, g.work]);
    g.work = 0;
    last = t;
    try {
      const u = globalThis.__upclass;
      const w = u?.scene?.world;
      const v = g.target ? w?.monsters?.get(g.target) : undefined;
      if (v && g.record) {
        const now = performance.now() / 1000;
        const st = v.stunLook(now);
        let tele = 0;
        for (const x of u.scene.telegraphs.values()) if (x.hostile && x.actorId === g.target) tele++;
        let inView = 0;
        const view = u.scene.cameras.main.worldView;
        for (const m of w.monsters.values()) if (!m.hidden && m.wx >= view.x && m.wx <= view.right && m.wy >= view.y && m.wy <= view.bottom) inView++;
        g.samples.push({ t: performance.now(), s: u.serverNow(), shield: v.shield, shieldMax: v.shieldMax, hidden: v.hidden,
          stun: st ? { age: Math.round(st.age * 1000) / 1000, leftMs: Math.round(st.leftMs) } : null,
          nums: w.shieldNumbers.length, tags: w.bonusTags.length, tele, inView, cls: v.constructor.name });
        if (g.samples.length > 20000) g.samples.splice(0, 10000);
      }
    } catch (e) { g.err = String(e).slice(0, 200); }
    raf(tick);
  };
  raf(tick);
})()`;

class Page {
  constructor(ws, name) {
    this.ws = ws;
    this.name = name;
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

  view() {
    return this.eval("globalThis.__upclass ? __upclass.view() : null").catch(() => null);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };
    return this.send("Input.dispatchKeyEvent", { type, code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  async click(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(25);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }

  async shot(file) {
    try {
      const { data } = await this.send("Page.captureScreenshot", { format: "png" }, 15_000);
      fs.writeFileSync(path.join(OUT, file), Buffer.from(data, "base64"));
      return file;
    } catch {
      return undefined;
    }
  }
}

async function launch(name, chrome, profile, slot) {
  const debugPort = await freePort();
  const [px, py] = WINDOW_POS.split(",").map(Number);
  const proc = spawn(
    chrome,
    [
      ...(HEADED ? [`--window-position=${px + slot * (W + 20)},${py}`] : ["--headless=new"]),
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
  const page = new Page(ws, name);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  if (!HEADED) await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  // (แชมป์ G1.9) เซิร์ฟเวอร์ที่มี G1.2 ถามชื่อตัวละครใหม่ทุกตัว: กดยืนยันชื่อที่ช่องเติมไว้ทันที (ไม่มี G1.2 = ไม่ทำอะไร)
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (n && n.flow.phase === "editing") { if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } } catch {} }, 150)` });
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { page, proc, exited, debugPort, profile };
}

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
    /* ปิดแล้ว */
  }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
  fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

function gameUrl(name) {
  // mute=1: เทสต์ต้องเงียบ (กติกาเจ้าของ) คู่กับ --mute-audio
  const q = new URLSearchParams({ mute: "1", slot: `yb${String(Date.now()).slice(-7)}${name}`, name, port: String(GAME_PORT) });
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 30_000, every = 120) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const me = (v) => v?.players.find((p) => p.self);

// ---------- เดินด้วยปุ่มจริง (แบบเดียวกับ frame-budget.mjs) ----------
const GRID = new RouteGrid(compileCollision(MEADOW_01), { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
const DIR_KEYS = { x: { "-1": "KeyA", 1: "KeyD" }, y: { "-1": "KeyW", 1: "KeyS" } };

async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}

/** เดินไปจนใกล้ goal() (ตำแหน่งเปลี่ยนได้ เช่นมอนเดิน) ไม่เกิน stopAt */
async function walkNear(page, goal, stopAt, timeoutMs = 45_000) {
  const end = Date.now() + timeoutMs;
  const held = new Set();
  let follower;
  let aim;
  try {
    while (Date.now() < end) {
      const pos = await page.eval("__upclass.predicted() ?? null").catch(() => null);
      const g = await goal();
      if (!pos || !g) {
        await sleep(80);
        continue;
      }
      if (dist(g, pos) <= stopAt) return true;
      if (!follower || follower.done || !aim || dist(aim, g) > 60) {
        const route = findRoute(GRID, pos, g);
        if (!route) {
          await setKeys(page, held, eightWay(g.x - pos.x, g.y - pos.y));
          await sleep(60);
          continue;
        }
        follower = new RouteFollower(route, 12);
        aim = g;
      }
      await setKeys(page, held, follower.done ? eightWay(g.x - pos.x, g.y - pos.y) : follower.steer(pos));
      await sleep(30);
    }
    return false;
  } finally {
    await setKeys(page, held, { x: 0, y: 0 });
  }
}

// ---------- ตรวจ ----------
const results = [];
function record(id, name, ok, detail) {
  results.push({ id, name, ok, detail });
  log(`${ok === true ? "ผ่าน" : ok === false ? "ไม่ผ่าน" : "ไม่ได้ตรวจ"} · ${id} ${name} · ${detail}`);
}

function frameStats(frames) {
  if (frames.length < 10) return undefined;
  const gaps = frames.map((f) => f[0]).sort((a, b) => a - b);
  const work = frames.map((f) => f[1]).sort((a, b) => a - b);
  const q = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];
  const mean = gaps.reduce((s, v) => s + v, 0) / gaps.length;
  return { frames: frames.length, fps: r1(1000 / mean), gapP50: r1(q(gaps, 0.5)), gapP95: r1(q(gaps, 0.95)), gapMax: r1(gaps.at(-1)), workP50: r1(q(work, 0.5)), workP95: r1(q(work, 0.95)), workMax: r1(work.at(-1)) };
}

/** มอนทุ่งใบอ่อนที่ยังมีโล่เต็ม ไม่สตัน ใกล้ตัวเราที่สุด */
function pickTarget(v, skip) {
  const self = me(v);
  if (!self) return undefined;
  return v.monsters
    .filter((m) => m.mode !== "dead" && m.mode !== "stunned" && m.shieldMax > 0 && m.shield === m.shieldMax && !String(m.typeId).startsWith("slime") && !skip.has(m.key))
    .sort((a, b) => dist(a, self) - dist(b, self))[0];
}

async function round(n, A, B) {
  const skip = new Set();
  const vA = await A.page.view();
  const target = pickTarget(vA, skip);
  if (!target) throw new Error("ไม่มีมอนทุ่งใบอ่อนที่มีโล่ใกล้ ๆ (ห้องไม่ได้เปิดโหมดทดลองเล่น?)");
  const id = target.key;
  log(`รอบ ${n}: เป้า ${id} (${target.typeId}) โล่ ${target.shield}/${target.shieldMax} HP ${target.hp}`);
  const goalOf = (page) => async () => (await page.view())?.monsters.find((m) => m.key === id);
  // ข เดินไปยืนใกล้ ๆ ก่อน (เห็นในจอเดียวกัน) แล้ว ก เข้าไปตี
  await Promise.all([walkNear(B.page, goalOf(B.page), 220), walkNear(A.page, goalOf(A.page), 70)]);
  for (const br of [A, B]) await br.page.eval(`(__g623.target = ${JSON.stringify(id)}, __g623.samples = [], __g623.frames = [], __g623.record = true, __upclass.hits.length)`);
  const hitsBase = { A: await A.page.eval("__upclass.hits.length"), B: await B.page.eval("__upclass.hits.length") };

  // ตีด้วยคลิกซ้ายจริงที่ตัวมอนบนจอ จนห้องส่ง broke · ระหว่างสตันตีต่อเพื่อดูโบนัส · แล้วหยุดรอหมดสตัน
  let broke;
  let shotsAt;
  const end = Date.now() + 60_000;
  while (Date.now() < end) {
    const v = await A.page.view();
    const m = v?.monsters.find((x) => x.key === id);
    const self = me(v);
    if (!m || m.mode === "dead") break;
    const hits = await A.page.eval(`__upclass.hits.slice(${hitsBase.A}).filter((h) => h.targetId === ${JSON.stringify(id)})`);
    broke ??= hits.find((h) => h.broke);
    if (broke && !shotsAt) {
      shotsAt = Date.now();
      await Promise.all([A.page.shot(`r${n}-break-a.png`), B.page.shot(`r${n}-break-b.png`)]);
    }
    if (broke && Date.now() > broke.receivedAt + 900) break;
    if (self && dist(self, m) > 80) await walkNear(A.page, goalOf(A.page), 60, 4_000);
    else if (m.screen) await A.page.click(m.screen.x, m.screen.y - 20);
    await sleep(120);
  }
  if (!broke) throw new Error(`รอบ ${n}: ตี 60 วินาทีแล้วโล่ไม่แตก`);
  // รอจนหมดสตัน + 600 ms
  await sleep(Math.max(0, broke.stunUntil - (await A.page.eval("__upclass.serverNow()"))) + 600);
  for (const br of [A, B]) await br.page.eval("(__g623.record = false)");

  const data = {};
  for (const [k, br] of [["A", A], ["B", B]]) {
    data[k] = await br.page.eval(`({ samples: __g623.samples, frames: __g623.frames, err: __g623.err ?? null,
      hits: __upclass.hits.slice(${hitsBase[k]}).filter((h) => h.targetId === ${JSON.stringify(id)}) })`);
  }
  check(n, id, target, data);
  return { id, typeId: target.typeId, broke, frames: { A: frameStats(data.A.frames), B: frameStats(data.B.frames) }, inViewMax: Math.max(...data.A.samples.map((s) => s.inView), 0) };
}

function check(n, id, target, data) {
  const P = `r${n}.`;
  const both = ["A", "B"];
  // 1. หลอดโล่
  const shieldOk = both.map((k) => {
    const s = data[k].samples;
    const before = s.filter((x) => !x.stun);
    const hasMax = before.length > 0 && before.every((x) => x.shieldMax === target.shieldMax);
    const dropped = before.some((x) => x.shield > 0 && x.shield < x.shieldMax);
    return { k, hasMax, dropped, cls: s[0]?.cls };
  });
  record(`${P}1`, "หลอดโล่ทั้งสองหน้าต่าง", shieldOk.every((x) => x.hasMax && x.dropped && x.cls === "YoungleafView"), shieldOk.map((x) => `${x.k}: โล่สูงสุด ${x.hasMax ? target.shieldMax : "ไม่ตรง"} · เห็นโล่ลด ${x.dropped ? "ใช่" : "ไม่"} · ตัววาด ${x.cls}`).join(" | "));

  // 2. เลขแยก: ฮิตที่โล่ดูดแล้วตัวนับเลขโล่เพิ่ม
  const numOk = both.map((k) => {
    const absorbed = data[k].hits.filter((h) => (h.absorbed ?? 0) > 0);
    const rises = data[k].samples.reduce((c, x, i, arr) => c + (i > 0 && x.nums > arr[i - 1].nums ? 1 : 0), 0);
    return { k, absorbed: absorbed.length, rises };
  });
  record(`${P}2`, "เลขแยกโล่ (เลขเทา)", numOk.every((x) => x.absorbed > 0 && x.rises > 0), numOk.map((x) => `${x.k}: ฮิตที่โล่ดูด ${x.absorbed} · เลขเทาขึ้น ${x.rises} ครั้ง`).join(" | "));

  // 3. BREAK ครั้งเดียว
  const breakOk = both.map((k) => {
    const brokeHits = data[k].hits.filter((h) => h.broke).length;
    const s = data[k].samples;
    let bursts = 0;
    for (let i = 0; i < s.length; i++) if (s[i].stun && s[i].stun.age < 0.5 && !(i > 0 && s[i - 1].stun)) bursts++;
    const firstStun = s.find((x) => x.stun);
    return { k, brokeHits, bursts, firstAt: firstStun?.s };
  });
  const gap = breakOk[0].firstAt !== undefined && breakOk[1].firstAt !== undefined ? Math.abs(breakOk[0].firstAt - breakOk[1].firstAt) : Infinity;
  record(`${P}3`, "BREAK ครั้งเดียวทั้งสองหน้าต่าง", breakOk.every((x) => x.brokeHits === 1 && x.bursts === 1) && gap <= 250, `${breakOk.map((x) => `${x.k}: ห้องส่ง broke ${x.brokeHits} · ภาพระเบิดเริ่ม ${x.bursts} ครั้ง`).join(" | ")} · เริ่มห่างกัน ${Number.isFinite(gap) ? Math.round(gap) : "-"} ms (เวลาเซิร์ฟเวอร์)`);

  // 4. สตันตรงกัน
  const until = both.map((k) => data[k].hits.find((h) => h.broke)?.stunUntil);
  const ends = both.map((k) => {
    const s = data[k].samples;
    const i = s.findIndex((x, j) => j > 0 && !x.stun && s[j - 1].stun);
    return i > 0 ? (s[i].s + s[i - 1].s) / 2 : undefined;
  });
  const endErr = ends.map((e, i) => (e !== undefined && until[i] ? Math.round(e - until[i]) : undefined));
  const stunOk = until[0] !== undefined && until[0] === until[1] && endErr.every((e) => e !== undefined && Math.abs(e) <= 150);
  record(`${P}4`, "สตันจบตรงกันทั้งสองหน้าต่าง", stunOk, `stunUntil ก ${until[0]} · ข ${until[1]} · ภาพสตันจบคลาด ก ${endErr[0] ?? "-"} ms · ข ${endErr[1] ?? "-"} ms (เกณฑ์ ±150)`);

  // 5. โบนัส
  const bonusHits = data.A.hits.filter((h) => (h.bonusPct ?? 0) > 0 && (h.damage ?? 0) > (h.absorbed ?? 0));
  const tagRises = data.A.samples.reduce((c, x, i, arr) => c + (i > 0 && x.tags > arr[i - 1].tags ? 1 : 0), 0);
  if (bonusHits.length === 0) record(`${P}5`, "ป้ายโบนัสระหว่างสตัน", undefined, "ไม่มีฮิตลงช่วงสตัน (จังหวะตี) ไม่ได้ตรวจ");
  else record(`${P}5`, "ป้ายโบนัสระหว่างสตัน", tagRises > 0, `ฮิตมีโบนัส ${bonusHits.length} (${bonusHits[0].bonusPct}%) · ป้ายขึ้น ${tagRises} ครั้ง`);

  // 6. วงเตือนท่าที่ถูกยกเลิก
  const teleOk = both.map((k) => {
    const s = data[k].samples;
    const i = s.findIndex((x) => x.stun);
    if (i <= 0 || s[i - 1].tele === 0) return { k, had: false };
    const after = s.slice(i).filter((x) => x.t - s[i].t >= 150);
    return { k, had: true, gone: after.length > 0 && after[0].tele === 0 };
  });
  if (!teleOk.some((x) => x.had)) record(`${P}6`, "วงเตือนท่าที่ถูกยกเลิกหายทันที", undefined, "มอนไม่ได้ง้างตอนโล่แตก ไม่ได้ตรวจ (มีเทสต์หน่วยแทน)");
  else record(`${P}6`, "วงเตือนท่าที่ถูกยกเลิกหายทันที", teleOk.every((x) => !x.had || x.gone), teleOk.map((x) => `${x.k}: ${x.had ? (x.gone ? "หายใน 150 ms" : "ยังค้าง") : "ไม่มีวง"}`).join(" | "));
  for (const k of both) if (data[k].err) record(`${P}err${k}`, "ตัวบันทึกในหน้าเว็บ", false, data[k].err);
}

async function main() {
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome (ใช้ --chrome หรือ CHROME_PATH)");
    process.exit(2);
  }
  const url = new URL(CLIENT);
  if (!(await portOpen(GAME_PORT)) || !(await portOpen(Number(url.port)))) {
    console.error(`ต้องเปิดเซิร์ฟเวอร์ทดสอบ --playtest ที่พอร์ต ${GAME_PORT} และ vite ที่ ${CLIENT} ก่อน`);
    process.exit(2);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const prof = (n) => fs.mkdtempSync(path.join(os.tmpdir(), `upclass-yb-${n}-`));
  const A = await launch("A", chrome, prof("a"), 0);
  const B = await launch("B", chrome, prof("b"), 1);
  const rounds = [];
  let setupError;
  try {
    const tag = String(Date.now()).slice(-4);
    await A.page.send("Page.navigate", { url: gameUrl(`yA${tag}`) });
    await B.page.send("Page.navigate", { url: gameUrl(`yB${tag}`) });
    for (const br of [A, B]) await waitFor(`หน้าต่าง ${br.page.name} เข้าทุ่ง`, async () => ((await br.page.view())?.monsters?.length ?? 0) > 0 && me(await br.page.view()), 45_000);
    const v = await A.page.view();
    const yl = v.monsters.filter((m) => m.shieldMax > 0 && !String(m.typeId).startsWith("slime"));
    record("0", "ห้องเปิดโหมดทดลองเล่น (มีมอนมีโล่)", yl.length > 0, `มอนทั้งหมด ${v.monsters.length} · มีโล่ ${yl.length}`);
    if (yl.length === 0) throw new Error("ห้องไม่มีมอนมีโล่ (เปิด test-server ด้วย --playtest)");
    await sleep(1500);
    for (let n = 1; n <= ROUNDS; n++) rounds.push(await round(n, A, B));
  } catch (e) {
    setupError = String(e?.message ?? e);
    record("x", "เทสต์จบก่อนกำหนด", false, setupError);
  } finally {
    for (const br of [A, B]) {
      const errs = br.page.errors.filter((e) => !/WebSocket|favicon/.test(e));
      record(`7${br.page.name}`, `ไม่มีข้อผิดพลาดบนหน้าเว็บ ${br.page.name}`, errs.length === 0, errs.length ? errs.slice(0, 3).join(" / ") : "ไม่มี");
    }
    await Promise.all([closeChrome(A), closeChrome(B)]);
  }
  const summary = { when: new Date().toISOString(), client: CLIENT, port: GAME_PORT, size: SIZE, mode: HEADED ? "headed" : "headless", gl: GL, rounds, results };
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(summary, null, 2));
  console.log("\nเฟรมช่วงต่อสู้ (ms):");
  for (const r of rounds) for (const k of ["A", "B"]) if (r.frames[k]) console.log(`  รอบ ${r.typeId} ${k}: ${JSON.stringify(r.frames[k])} · มอนในจอสูงสุด ${r.inViewMax}`);
  const failed = results.filter((r) => r.ok === false);
  console.log(`\nผ่าน ${results.filter((r) => r.ok === true).length} · ไม่ผ่าน ${failed.length} · ไม่ได้ตรวจ ${results.filter((r) => r.ok === undefined).length} · ผล ${OUT}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
