// (G6.78 · แชมป์ 23 ธ.ค.) แมพฟาร์มในเบราว์เซอร์: มอนชุดฟาร์ม (farm-crowd.ts) วางถูกที่ ภาพหน้าจอ เฟรมเรต และเกิดใหม่ 4 วินาที
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) · ไม่ใช้บัญชี (ลิงก์ ?slot= ตรง) · เซฟทิ้งได้ · แมพละ 1 รอบ:
//   <สวิตช์แมพแบบออนไลน์> node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --start-map caravan-camp-01 \
//     --bron-level-10-for ฟาร์ม --give potion.hp-m:20
//   (สวิตช์แมพแบบออนไลน์ ทั้ง Vite และเซิร์ฟเวอร์: UPCLASS_HOLLOWWOOD UPCLASS_WEST_FIELDS UPCLASS_CARAVAN_CAMP UPCLASS_WINDMILL
//    UPCLASS_AMBER_BRIDGE UPCLASS_CRYSTAL_CAVERN = 1 · coord/amber-root-live.md)
//   node tools/e2e/farm-crowd.mjs --client http://localhost:5231 --port 2735 --map caravan-camp-01 --out <โฟลเดอร์> [--http-errors]
// ตรวจ:
//   f1. เข้าแมพที่สั่ง จอโหลดหาย
//   f2. มอนทุกตัวที่ยังไม่ตาย จุดกลางตัวไม่อยู่ในของชน (ต้นไม้ หน้าผา ของประกอบ) ตามผังชนของเกม · ตรวจ 3 ครั้ง (ตอนเข้า ข้างฝูง ขอบแมพ)
//   f3. เดินไปข้างฝูงที่แน่นที่สุด ภาพ f3-crowd · เฟรมเรต 3 วินาที
//   f4. เดินไปใกล้ขอบแมพที่ใกล้สุด ภาพ f4-edge · เฟรมเรต 3 วินาที
//   f5. ตีมอนเลเวลต่ำสุดที่ใกล้สุดจนตาย: กลับมาภายใน 3.5–6.5 วินาที (เกิดใหม่ 4 วินาที) และไม่โผล่ทับผู้เล่น (ห่างอย่างน้อย 80 px)
//   f9. ไม่มี error ในหน้าเว็บ · f9h (--http-errors) ไม่มีไฟล์หาย
// (แชมป์ 23 ธ.ค. · ดูแมพฟาร์มในเกม) --look เพิ่ม:
//   f2 ตรวจทั้งวงเท้า (รัศมีตัวของชนิดนั้น MONSTER_TYPES หรือ farm-crowd.ts) ไม่ใช่แค่จุดกลาง
//   g1. ยืนกลางฝูงที่แน่นที่สุด (จุดเดินได้ที่ใกล้กลางฝูง) เฟรมเรต 3 วินาที ภาพ g1-densest
//   g2. AUTO ที่จุดนั้น 60 วินาที (ทุกชนิดเป้า รัศมีเดิม ตีปกติ): ฆ่าได้ · ไม่มีมอนเลือดเพิ่ม ≥ 10% โดยไม่ตาย (เติมเลือด)
//       · ไม่มีมอนค้าง (โหมดไล่ ขยับ < 4 px นาน 3 วินาที และห่างผู้เล่น > 150) · AUTO ไม่ปิดเอง · ตัวละครไม่ล้ม
//       · เวลาเกิดใหม่ของตัวที่ตาย (ตาย → กลับมา) และระยะจากผู้เล่นตอนเกิด
//   g3. ประตูขาเข้า (FARM_CROWD[แมพ].entrance): เดินด้วยตัวนำทางของเกมออกไปแมพข้าง แล้วกลับเข้ามาทางประตูนี้
//       มาถึงแล้วยืนนิ่ง 5 วินาที: ไม่โดนตี (HP ไม่ลด) · มอนที่ใกล้สุด · ภาพ g3-arrival
//   g4. จากประตูขาเข้าเดินด้วยตัวนำทางไปประตูถัดไป (ประตูอื่นที่ใกล้สุด) ถึงแมพปลายทาง
//   --auto-only: ทำแค่ f1 g1 g2 f9 (ลองเลเวลอื่น) · g1 g2 บันทึกเลเวลจริงในเกม
//   --gates-only: ทำแค่ f1 g3 g4 f9 · จุดยืน/จุดขอบแมพไม่เลือกที่ใกล้วงประตู · g3 g4 ไม่ตรวจถ้าตัวละครไม่อยู่ในแมพนี้แล้ว
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5231").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2735"));
const MAP = opt("map", "caravan-camp-01");
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-farm-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")}`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const HTTP_ERRORS = args.includes("--http-errors");
const LOOK = args.includes("--look");
const AUTO_MS = Number(opt("auto-sec", "60")) * 1000;
/** --auto-only (กับ --look): เข้าแมพ แล้วทำแค่ g1 g2 (ยืนกลางฝูง + AUTO) ไว้ลองเลเวลอื่นเร็ว ๆ */
const AUTO_ONLY = LOOK && args.includes("--auto-only");
/** --gates-only (กับ --look): เข้าแมพ แล้วทำแค่ g3 g4 (ประตูขาเข้าและประตูถัดไป) · ราว 1–2 นาที */
const GATES_ONLY = LOOK && args.includes("--gates-only");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..").replace(/\\/g, "/");
const RUN = String(Date.now()).slice(-5);
const NAME = `ฟาร์ม${RUN}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);

const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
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

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    /** (G18.72 --http-errors) คำขอที่ตอบ ≥ 400 หรือล้ม · ทั้งหน้าและ worker */
    this.http = [];
    this.requests = new Map();
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (HTTP_ERRORS) this.watchHttp(msg);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}, timeoutMs = 20_000, sessionId = undefined) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify(sessionId ? { id: i, method, params, sessionId } : { id: i, method, params }));
    });
  }
  /** (G18.72) บันทึกคำขอที่ตอบ ≥ 400 หรือล้ม · worker (ตัวโหลดภาพแผนที่) ต่อผ่าน Target.setAutoAttach แบบ flatten */
  watchHttp(msg) {
    const where = msg.sessionId ? "worker" : "page";
    const key = `${msg.sessionId ?? ""}|${msg.params?.requestId}`;
    if (msg.method === "Target.attachedToTarget" && /worker/.test(msg.params.targetInfo.type)) {
      this.send("Network.enable", {}, 20_000, msg.params.sessionId).catch(() => {});
    } else if (msg.method === "Network.requestWillBeSent") {
      this.requests.set(key, msg.params.request.url);
    } else if (msg.method === "Network.responseReceived" && msg.params.response.status >= 400) {
      this.http.push({ at: Math.round((Date.now() - T0) / 1000), where, status: msg.params.response.status, url: msg.params.response.url });
    } else if (msg.method === "Network.loadingFailed" && !msg.params.canceled) {
      this.http.push({ at: Math.round((Date.now() - T0) / 1000), where, status: msg.params.errorText, url: this.requests.get(key) ?? "?" });
    }
    if (msg.method === "Network.loadingFinished" || msg.method === "Network.loadingFailed") this.requests.delete(key);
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
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, `${name}-${SIZE}.png`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }
  async mouse(type, x, y, buttons = 0) {
    await this.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
  }
  async click(x, y) {
    await this.mouse("mouseMoved", x, y);
    await this.mouse("mousePressed", x, y, 1);
    await sleep(40);
    await this.mouse("mouseReleased", x, y);
  }
  async key(code, key, vk) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(40);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  type(text) {
    return this.send("Input.insertText", { text });
  }
  path() {
    return this.eval("location.pathname + location.search").catch(() => "");
  }
}

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch { /* ยังไม่พร้อม */ }
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  if (HTTP_ERRORS) {
    await page.send("Network.enable");
    await page.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  }
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  return { page, proc, debugPort, exited: new Promise((r) => proc.once("exit", r)) };
}

async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch { /* ปิดแล้ว */ }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
}

async function waitFor(what, fn, timeoutMs = 30_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const me = (page) => page.read("__upclass.predicted() ?? false");
/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน · สคริปต์นี้ไม่ได้ทดสอบหน้านั้น: กดยืนยันชื่อจาก ?name= ทันที (แบบ bag-hover.mjs) */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;
async function walk(page, x, y, timeoutMs = 40_000) {
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return "no-route";
  const rec = await waitFor(`เดินถึง (${Math.round(x)}, ${Math.round(y)})`, () =>
    page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 150).catch(() => ({ stop: "timeout" }));
  await sleep(200);
  return rec.stop;
}
const screenOf = (page, x, y) =>
  page.eval(`(() => { const sc = __upclass.scene; const cam = sc.cameras.main; const cv = sc.game.canvas; const r = cv.getBoundingClientRect(); const k = r.width / cv.width;
    return { x: r.left + (${x} - cam.worldView.x) * cam.zoom * k, y: r.top + (${y} - cam.worldView.y) * cam.zoom * k }; })()`);
const monster = (page, id) => page.read(`(() => { const m = __upclass.scene.link.state.monsters.get(${JSON.stringify(id)});
  return m ? { x: Math.round(m.x), y: Math.round(m.y), hp: m.hp, mode: m.mode } : false; })()`);
/** มอนที่ยังไม่ตายทุกตัว และตัวที่จุดกลางอยู่ในของชนตามผังชนของเกม (Vite dev: โหลดโมดูลผังชนของหน้าเว็บ) */
const placement = (page) => page.eval(`(async () => {
  const mc = await import("/src/logic/map-collision.ts");
  const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const st = __upclass.scene.link.state; const id = __upclass.scene.mapId; const layout = mc.layoutFor(id);
  const world = mc.collisionFor(id, { width: layout?.width ?? 1, height: layout?.height ?? 1 });
  const alive = []; st.monsters.forEach((m, k) => { if (m.hp > 0 && m.mode !== "dead") alive.push({ id: k, x: Math.round(m.x), y: Math.round(m.y), typeId: m.typeId, level: m.level }); });
  let radius = () => 6, src = "จุดกลาง (6 px)";
  if (${LOOK}) {
    const slime = await import("/@fs/${ROOT}/packages/shared/src/data/slime.ts");
    const farm = await import("/@fs/${ROOT}/packages/shared/src/data/farm-crowd.ts");
    const byType = new Map(); for (const p of farm.farmCrowdPlans(id)) byType.set(p.def.typeId, p.def.bodyRadius);
    const fallback = Math.max(0, ...byType.values());
    const miss = new Set();
    radius = (t) => slime.MONSTER_TYPES[t]?.bodyRadius ?? byType.get(t) ?? (miss.add(t), fallback);
    src = () => ({ foot: true, fallbackRadius: fallback, unknownTypes: [...miss] });
  }
  const blocked = alive.filter((m) => col.isBlocked(world, m.x, m.y, radius(m.typeId))).map((m) => ({ ...m, r: radius(m.typeId) }));
  // (ดูแมพ) มอนทับกัน: คู่ที่ห่างกันน้อยกว่าครึ่งของรัศมีรวม (ดูเป็นก้อนเดียว)
  const overlaps = [];
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) { const a = alive[i], b = alive[j];
    if (Math.hypot(a.x - b.x, a.y - b.y) < (radius(a.typeId) + radius(b.typeId)) / 2) overlaps.push([a.id, b.id, a.x, a.y]); }
  return { map: id, width: layout?.width, height: layout?.height, alive: alive.length, blocked, overlaps: overlaps.length, overlapSample: overlaps.slice(0, 5), mons: alive, radius: typeof src === "function" ? src() : src }; })()`);
const fps = (page) => page.eval(`new Promise((res) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else res(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(tick); })`);
/** เดินได้ และ (แชมป์ 23 ธ.ค.) ห่างวงประตูที่ย้ายแมพได้อย่างน้อยรัศมีวง + 80 px: จุดยืนหรือจุดขอบแมพไม่พาเข้าประตูไปแมพอื่น */
const walkable = (page, x, y) => page.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const id = __upclass.scene.mapId; const l = mc.layoutFor(id);
  if ((l.links ?? []).some((g) => g.to && Math.hypot(g.x - ${x}, g.y - ${y}) < g.radius + 80)) return false;
  return !col.isBlocked(mc.collisionFor(id, { width: l.width, height: l.height }), ${x}, ${y}, 24); })()`);

/** ตีมอนตัวนี้จนตาย: เดินเข้าใกล้ แล้วกดเมาส์ซ้ายค้างที่ตัวมัน (ตามตัวที่ขยับ) · คืนเวลาที่ตาย (ms ของเครื่องนี้) */
async function killOne(page, id, limitMs = 70_000) {
  let pressed = false;
  const end = Date.now() + limitMs;
  try {
    while (Date.now() < end) {
      const m = await monster(page, id);
      if (!m || m.hp <= 0 || m.mode === "dead") return Date.now();
      const mine = await me(page);
      if (mine && Math.hypot(m.x - mine.x, m.y - mine.y) > 110) {
        if (pressed) await page.mouse("mouseReleased", 0, 0), (pressed = false);
        await walk(page, m.x - 45, m.y + 10, 10_000);
        continue;
      }
      const at = await screenOf(page, m.x, m.y);
      if (!pressed) {
        await page.mouse("mouseMoved", at.x, at.y);
        await page.mouse("mousePressed", at.x, at.y, 1);
        pressed = true;
      } else await page.mouse("mouseMoved", at.x, at.y, 1);
      await sleep(120);
    }
  } finally {
    if (pressed) await page.mouse("mouseReleased", W / 2, H / 2).catch(() => {});
  }
  return 0;
}

/** รอจนอยู่ในแมพนี้ จอโหลดหาย และเชื่อมต่อแล้ว */
const settledIn = (mapId, ms) => waitFor(`อยู่ใน ${mapId}`, async () => {
  const v = await page.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? { map: sc.mapId } : false; })()");
  const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
  return v && v.map === mapId && clear ? v : undefined;
}, ms, 300);
const myHp = () => page.read("(() => { const l = __upclass.scene.link; const p = l.state.players.get(l.sessionId); return p ? { hp: p.hp, maxHp: p.maxHp, level: p.level } : false; })()");
/** เดินด้วยตัวนำทางของเกมไปประตูที่ไปแมพ to (linkId ถ้าระบุ) แล้วรอถึงแมพนั้น */
async function gateTo(from, to, linkId, ms = 180_000) {
  const t0 = Date.now();
  const ok = await page.eval(`__upclass.autoWalk.startAutoWalk(${JSON.stringify({ kind: "gate", mapId: from, toMapId: to, ...(linkId ? { linkId } : {}) })})`);
  if (!ok) return { ok: false, why: "ตัวนำทางไม่เริ่ม (ไม่มีทาง)" };
  const r = await settledIn(to, ms).catch((e) => ({ error: e.message }));
  const last = await page.eval("(() => { const l = __upclass.autoWalk.log; return l[l.length - 1] ?? null; })()").catch(() => null);
  return { ok: !r.error, ms: Date.now() - t0, ...(r.error ? { why: r.error, walk: last } : {}) };
}
async function lookDense(p0) {
  // g1 ยืนกลางฝูงที่แน่นที่สุด
  const dense = p0.mons.map((m) => ({ ...m, n: p0.mons.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 500).length })).sort((a, b) => b.n - a.n)[0];
  let stand = null;
  for (const r of [0, 60, 120, 180, 240]) {
    for (const a of [0, 1.57, 3.14, 4.71, 0.78, 2.36, 3.93, 5.5]) {
      const p = { x: Math.round(dense.x + Math.cos(a) * r), y: Math.round(dense.y + Math.sin(a) * r) };
      if (await walkable(page, p.x, p.y)) { stand = p; break; }
    }
    if (stand) break;
  }
  const stop = stand ? await walk(page, stand.x, stand.y, 90_000) : "no-spot";
  await sleep(1500);
  const rate = await fps(page);
  await page.shot("g1-densest");
  check("g1", "ยืนกลางฝูงที่แน่นที่สุด: เฟรมเรต · ภาพ g1-densest", !!stand && stop !== "no-route" && rate > 0, { crowd: { x: dense.x, y: dense.y, n: dense.n }, stand, stop, fps: rate, hp: await myHp() });

  // g2 AUTO 60 วินาที
  const detail = {};
  let ok = false;
  try {
    await page.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
    await waitFor("หน้า AUTO เปิด", () => page.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
    await page.eval(`(() => { for (const b of document.querySelectorAll("dialog.auto-window .au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click(); return true; })()`);
    detail.config = await page.eval("(() => { const c = __upclass.scene.auto.config; return { radius: c.radius, targets: c.targets.length }; })()");
    await page.eval(`document.querySelector(".auto-window .au-go")?.click()`);
    await waitFor("AUTO เริ่ม", () => page.eval("__upclass.scene.auto.active === true"), 8_000);
    const t0 = Date.now();
    const seen = new Map(); // id → { hp, maxHp, x, y, still (ms ที่ไล่แต่ไม่ขยับ), deadAt }
    const refills = [], stuck = [], respawns = [], offs = [];
    let kills = 0, minHp = Infinity, deaths = 0, exp0 = null, exp1 = null;
    while (Date.now() - t0 < AUTO_MS) {
      const snap = await page.eval(`(() => { const s = __upclass.scene, l = s.link, me = l.state.players.get(l.sessionId); const out = [];
        l.state.monsters.forEach((m, id) => out.push([id, Math.round(m.hp), m.maxHp, Math.round(m.x), Math.round(m.y), m.mode]));
        return { now: performance.now(), on: s.auto.active, me: me ? { x: Math.round(me.x), y: Math.round(me.y), hp: me.hp, exp: me.exp } : null, mons: out,
          avoid: [...(s.auto.avoid ?? [])].map(([k]) => k) }; })()`).catch(() => null);
      if (!snap) { await sleep(500); continue; }
      const t = Date.now() - t0;
      if (!snap.on) offs.push(t);
      if (snap.me) { minHp = Math.min(minHp, snap.me.hp); if (snap.me.hp <= 0) deaths += 1; exp0 ??= snap.me.exp; exp1 = snap.me.exp; }
      for (const [id, hp, maxHp, x, y, mode] of snap.mons) {
        const prev = seen.get(id);
        const dead = hp <= 0 || mode === "dead";
        if (prev) {
          if (!prev.dead && dead) { kills += 1; prev.deadAt = t; }
          if (prev.dead && !dead && prev.deadAt !== undefined) respawns.push({ id, ms: t - prev.deadAt, fromPlayer: snap.me ? Math.round(Math.hypot(x - snap.me.x, y - snap.me.y)) : null });
          if (!prev.dead && !dead && hp >= prev.hp + maxHp * 0.1) refills.push({ id, t, from: prev.hp, to: hp, maxHp });
          const moved = Math.hypot(x - prev.x, y - prev.y);
          const far = snap.me ? Math.hypot(x - snap.me.x, y - snap.me.y) > 150 : false;
          prev.still = mode === "chase" && moved < 4 && far ? (prev.still ?? 0) + (t - prev.t) : 0;
          if (prev.still >= 3000 && !prev.flagged) { prev.flagged = true; stuck.push({ id, t, x, y, d: snap.me ? Math.round(Math.hypot(x - snap.me.x, y - snap.me.y)) : null }); }
        }
        seen.set(id, { ...(prev ?? {}), hp, maxHp, x, y, dead, t, still: prev?.still ?? 0, flagged: prev?.flagged, deadAt: dead ? (prev?.deadAt ?? (prev && !prev.dead ? t : undefined)) : undefined });
      }
      detail.avoid = snap.avoid;
      await sleep(500);
    }
    await page.shot("g2-auto-end");
    await page.eval("(__upclass.scene.auto.stop?.('ทดสอบจบ'), true)").catch(() => {});
    Object.assign(detail, { levelInGame: (await myHp())?.level, kills, expGained: (exp1 ?? 0) - (exp0 ?? 0), refills, stuck, respawns: respawns.slice(0, 8), autoOffAt: offs.slice(0, 3), minPlayerHp: minHp, playerDown: deaths > 0 });
    ok = kills > 0 && refills.length === 0 && stuck.length === 0 && offs.length === 0 && deaths === 0;
  } catch (err) {
    detail.error = String(err?.message ?? err);
    await page.shot("g2-fail").catch(() => undefined);
  }
  check("g2", `AUTO ที่จุดแน่นสุด ${AUTO_MS / 1000} วินาที: ฆ่าได้ ไม่มีมอนเติมเลือด ไม่มีมอนค้าง AUTO ไม่ปิดเอง ตัวละครไม่ล้ม`, ok, detail);
}
async function lookGates() {
  const info = await page.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const farm = await import("/@fs/${ROOT}/packages/shared/src/data/farm-crowd.ts");
    const id = __upclass.scene.mapId; return { entrance: farm.FARM_CROWD[id]?.entrance, links: (mc.layoutFor(id)?.links ?? []).map((l) => ({ id: l.id, to: l.to, x: l.x, y: l.y, arrive: l.arrive })) }; })()`);
  const entrance = info.links.find((l) => l.id === info.entrance);
  // ตัวละครต้องยังอยู่ในแมพที่ดู (เคยตายแล้วเดินเข้าประตูไปแมพอื่น ผลข้อต่อมาจึงเป็นของแมพอื่น)
  const here = await page.eval("__upclass.scene.mapId");
  if (here !== MAP) {
    check("g3", "ออกทางประตูขาเข้าแล้วกลับเข้ามา", false, `ไม่ได้ตรวจ: ตัวละครอยู่ ${here} ไม่ใช่ ${MAP}`);
    check("g4", "จากประตูขาเข้าไปประตูถัดไป", false, `ไม่ได้ตรวจ: ตัวละครอยู่ ${here} ไม่ใช่ ${MAP}`);
    return;
  }
  // g3 ออกทางประตูขาเข้า แล้วกลับเข้ามา
  const d3 = { entrance, links: info.links.map((l) => `${l.id}→${l.to}`) };
  let ok3 = false;
  try {
    if (!entrance?.to) throw new Error(`ประตูขาเข้า ${info.entrance} ไม่มีปลายทาง`);
    d3.out = await gateTo(MAP, entrance.to, entrance.id);
    if (!d3.out.ok) throw new Error(`ออกไป ${entrance.to} ไม่ได้`);
    await sleep(1500);
    d3.back = await gateTo(entrance.to, MAP);
    if (!d3.back.ok) throw new Error(`กลับ ${MAP} ไม่ได้`);
    const hp0 = await myHp();
    const at = await me(page);
    const watch = [];
    for (let i = 0; i < 10; i++) {
      await sleep(500);
      const h = await myHp();
      const near = await page.eval(`(() => { const l = __upclass.scene.link, me = __upclass.predicted(); let best = null;
        l.state.monsters.forEach((m, id) => { if (m.hp <= 0 || m.mode === "dead") return; const d = Math.hypot(m.x - me.x, m.y - me.y); if (!best || d < best.d) best = { id, d: Math.round(d), mode: m.mode }; }); return best; })()`);
      watch.push({ hp: h.hp, near });
    }
    await page.shot("g3-arrival");
    const lost = hp0.hp - Math.min(...watch.map((w) => w.hp));
    d3.arrival = { at: at && { x: Math.round(at.x), y: Math.round(at.y) }, fromGateArrive: at && entrance.arrive ? Math.round(Math.hypot(at.x - entrance.arrive.x, at.y - entrance.arrive.y)) : null,
      hp: [hp0.hp, Math.min(...watch.map((w) => w.hp))], nearest: watch.map((w) => w.near?.d ?? null), nearestEnd: watch[watch.length - 1].near };
    ok3 = lost <= 0;
  } catch (err) {
    d3.error = String(err?.message ?? err);
    await page.shot("g3-fail").catch(() => undefined);
  }
  check("g3", "ออกทางประตูขาเข้าแล้วกลับเข้ามา: มาถึงแล้วยืนนิ่ง 5 วินาทีไม่โดนตี · ภาพ g3-arrival", ok3, d3);

  // g4 จากประตูขาเข้าไปประตูถัดไป
  const d4 = {};
  let ok4 = false;
  try {
    const here = await me(page);
    const next = info.links.filter((l) => l.to && l.id !== info.entrance && l.to !== entrance?.to).sort((a, b) => Math.hypot(a.x - here.x, a.y - here.y) - Math.hypot(b.x - here.x, b.y - here.y))[0];
    if (!next) throw new Error("ไม่มีประตูอื่นที่เปิดอยู่");
    d4.next = { id: next.id, to: next.to, distance: Math.round(Math.hypot(next.x - here.x, next.y - here.y)) };
    d4.walk = await gateTo(MAP, next.to, next.id, 240_000);
    if (d4.walk.ok) await page.shot("g4-next-map");
    ok4 = d4.walk.ok;
  } catch (err) {
    d4.error = String(err?.message ?? err);
  }
  check("g4", "จากประตูขาเข้าเดินด้วยตัวนำทางไปประตูถัดไป ถึงแมพปลายทาง", ok4, d4);
}

const br = await launch();
const page = br.page;
const blockedSeen = [];
try {
  log(`farm-crowd.mjs · ${MAP} · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ชื่อ ${NAME} · ผลที่ ${OUT}`);
  // f1
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  await page.send("Page.navigate", { url: `${CLIENT}/?slot=farm${RUN}&name=${encodeURIComponent(NAME)}&mute=1&port=${GAME_PORT}` });
  const entered = await waitFor("เข้าแมพ", async () => {
    const v = await page.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? { map: sc.mapId } : false; })()");
    const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    return v && clear ? v : undefined;
  }, 240_000, 500).catch((e) => ({ error: e.message }));
  await sleep(2500);
  await page.shot("f1-enter");
  check("f1", `เข้าแมพ ${MAP} จอโหลดหาย`, entered.map === MAP, entered);
  if (entered.map !== MAP) throw new Error("ไม่ได้อยู่ในแมพที่สั่ง");

  // f2 (ครั้งที่ 1)
  let p0 = await placement(page);
  blockedSeen.push(...p0.blocked.map((b) => ({ at: "enter", ...b })));
  log(`มอน ${p0.alive} ตัว · ขนาดแมพ ${p0.width}×${p0.height} · อยู่ในของชน ${p0.blocked.length} · ทับกัน ${p0.overlaps} คู่ ${JSON.stringify(p0.overlapSample)}`);

  if (GATES_ONLY) await lookGates();
  else if (AUTO_ONLY) await lookDense(p0);
  else {
  // f3 ข้างฝูงที่แน่นที่สุด
  {
    const start = await me(page);
    const dense = p0.mons.map((m) => ({ ...m, n: p0.mons.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 500).length })).sort((a, b) => b.n - a.n)[0];
    // ยืนห่างกลางฝูง 320 px ทางฝั่งที่เดินมา (จุดที่เดินได้)
    let stand = null;
    for (const r of [320, 400, 480, 240]) {
      const dx = start.x - dense.x, dy = start.y - dense.y, k = Math.hypot(dx, dy) || 1;
      const p = { x: Math.round(dense.x + (dx / k) * r), y: Math.round(dense.y + (dy / k) * r) };
      if (await walkable(page, p.x, p.y)) { stand = p; break; }
    }
    const stop = stand ? await walk(page, stand.x, stand.y, 60_000) : "no-spot";
    await sleep(1500);
    const rate = await fps(page);
    await page.shot("f3-crowd");
    const p = await placement(page);
    blockedSeen.push(...p.blocked.map((b) => ({ at: "crowd", ...b })));
    const near = p.mons.filter((m) => Math.hypot(m.x - dense.x, m.y - dense.y) < 600).length;
    check("f3", "ข้างฝูงที่แน่นที่สุด: ภาพ f3-crowd · เฟรมเรต", stop !== "no-route" && rate > 0, { crowd: { x: dense.x, y: dense.y, n: dense.n }, stand, stop, fps: rate, monstersWithin600: near, me: await me(page).then((m) => m && { x: Math.round(m.x), y: Math.round(m.y) }) });
  }

  if (LOOK) await lookDense(p0);

  // f4 ใกล้ขอบแมพที่ใกล้สุด
  {
    const m0 = await me(page);
    // ขอบแมพมักเป็นต้นไม้หรือหน้าผา: ไล่จากขอบเข้ามาทีละ 80 px (ถึง 900) หาจุดที่เดินได้จุดแรก ใกล้ขอบที่สุด
    const sides = [{ side: "left", d: m0.x }, { side: "right", d: p0.width - m0.x }, { side: "top", d: m0.y }, { side: "bottom", d: p0.height - m0.y }].sort((a, b) => a.d - b.d);
    let pick = null;
    for (const { side } of sides) {
      for (let inset = 120; inset <= 900 && !pick; inset += 80) {
        for (const off of [0, 160, -160, 320, -320, 480, -480]) {
          const p = side === "left" ? { x: inset, y: Math.round(m0.y + off) } : side === "right" ? { x: p0.width - inset, y: Math.round(m0.y + off) }
            : side === "top" ? { x: Math.round(m0.x + off), y: inset } : { x: Math.round(m0.x + off), y: p0.height - inset };
          if (await walkable(page, p.x, p.y)) { pick = { ...p, side, inset }; break; }
        }
      }
      if (pick) break;
    }
    const stop = pick ? await walk(page, pick.x, pick.y, 60_000) : "no-spot";
    await sleep(1500);
    const rate = await fps(page);
    await page.shot("f4-edge");
    const p = await placement(page);
    blockedSeen.push(...p.blocked.map((b) => ({ at: "edge", ...b })));
    const at = await me(page);
    check("f4", "ใกล้ขอบแมพ: ภาพ f4-edge · เฟรมเรต", !!pick && stop !== "no-route" && rate > 0, { pick, stop, fps: rate, me: at && { x: Math.round(at.x), y: Math.round(at.y) } });
  }
  check("f2", LOOK ? "มอนไม่อยู่ในต้นไม้ หน้าผา หรือของประกอบ (ทั้งวงเท้าไม่ทับของชน ตรวจทุกครั้งที่ดู)" : "มอนไม่อยู่ในต้นไม้ หน้าผา หรือของประกอบ (จุดกลางตัวไม่อยู่ในของชน ตรวจ 3 ครั้ง)", blockedSeen.length === 0, { alive: p0.alive, radius: p0.radius, blocked: blockedSeen.slice(0, 8) });

  // f5 เกิดใหม่
  {
    const mine = await me(page);
    const st = await placement(page);
    const low = Math.min(...st.mons.map((m) => m.level ?? 99));
    const target = st.mons.filter((m) => (m.level ?? 99) === low).sort((a, b) => Math.hypot(a.x - mine.x, a.y - mine.y) - Math.hypot(b.x - mine.x, b.y - mine.y))[0];
    const detail = { target };
    let ok = false;
    try {
      const deadAt = await killOne(page, target.id);
      if (!deadAt) throw new Error("ฆ่าไม่ได้ภายใน 70 วินาที");
      const back = await waitFor("เกิดใหม่", async () => {
        const m = await monster(page, target.id);
        return m && m.hp > 0 && m.mode !== "dead" ? m : undefined;
      }, 20_000, 100);
      const after = Date.now() - deadAt;
      const p = await me(page);
      detail.respawnMs = after;
      detail.at = { x: back.x, y: back.y };
      detail.fromPlayer = p ? Math.round(Math.hypot(back.x - p.x, back.y - p.y)) : null;
      detail.playerHp = await page.read("(() => { const l = __upclass.scene.link; return l.state.players.get(l.sessionId)?.hp; })()");
      await sleep(500);
      await page.shot("f5-respawn");
      ok = after >= 3500 && after <= 6500 && (detail.fromPlayer ?? 0) >= 80;
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("f5-fail");
    }
    check("f5", "ฆ่าแล้วเกิดใหม่ราว 4 วินาที (3.5–6.5) ไม่โผล่ทับผู้เล่น (≥ 80 px)", ok, detail);
  }

  if (LOOK) await lookGates();
  }

  check("f9", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
  if (HTTP_ERRORS) {
    const origin = new URL(CLIENT).origin;
    const files = page.http.filter((h) => { try { return new URL(h.url).origin === origin; } catch { return false; } });
    fs.writeFileSync(path.join(OUT, "http-errors.json"), JSON.stringify({ files, other: page.http.filter((h) => !files.includes(h)) }, null, 2));
    check("f9h", "ไม่มีไฟล์หาย", files.length === 0, files.length ? files.slice(0, 5).map((h) => `${h.status} ${h.where} ${h.url}`).join(" | ") : "ไม่มี");
  }
} catch (err) {
  await page.shot("fail").catch(() => undefined);
  check("fx", "สคริปต์หยุดกลางทาง", false, String(err?.message ?? err));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
