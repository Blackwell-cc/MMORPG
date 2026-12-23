// (G12.18 แชมป์ 23 ธ.ค.) เดินในเบราว์เซอร์หลังจำกัดข้อความเดินจังหวะละครั้ง: WASD คลิกเดิน AUTO และเน็ตค้าง 1.2 วินาที
// นับข้อความเดินที่ส่งจริง (ห่อ link.sendInput) ทุกเฟรมดูส่วนแก้ตำแหน่ง · Chrome ไม่มีหน้าจอ 1 ตัว เงียบ · ลิงก์ ?slot= เซฟทิ้งได้
// ใช้: node tools/e2e/steady-walk.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์> [--uncapped]
//   w0 เข้าแมพ · w1 WASD (กดแรกส่งทันที ปล่อยส่งหยุด) · w2 คลิกเดิน 3 ทิศ · w3 เน็ตค้างระหว่างเดิน · w4 AUTO 20 วินาที · w9 error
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
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-walk-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")}`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const HTTP_ERRORS = args.includes("--http-errors");
/** --uncapped: ปิด vsync และเพดานเฟรม (เฟรมเรตสูงเท่าที่เครื่องทำได้ ใช้แทน 144/240 Hz) · ไม่ใส่ = 60 Hz ตามจอ */
const UNCAPPED = args.includes("--uncapped");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..").replace(/\\/g, "/");
const RUN = String(Date.now()).slice(-5);
const NAME = `เดิน${RUN}`;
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
    ...(UNCAPPED ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : []), "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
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

// ---------- steady-walk (G12.18) ----------
/** นับข้อความเดินที่ส่งจริง และดูทุกเฟรม: ตำแหน่ง ส่วนแก้ ทิศที่ส่ง เทียบกับเซิร์ฟเวอร์ */
const HOOK_JS = `(() => { const u = __upclass, sc = u.scene, link = sc.link; if (sc.__sw) return true;
  const sw = sc.__sw = { sends: [], frames: [], on: false };
  const orig = link.sendInput.bind(link);
  link.sendInput = (m) => { sw.sends.push({ t: performance.now(), x: m.moveX, y: m.moveY }); return orig(m); };
  const tick = () => { if (sw.on) { const p = sc.predictor, r = sc.lastReconcile ?? {}; sw.frames.push({ t: performance.now(), x: p.x, y: p.y, cx: p.corrected.x, cy: p.corrected.y, err: r.errPx ?? 0, mx: sc.moves.current.x, my: sc.moves.current.y }); }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return true; })()`;
const begin = () => page.eval("(() => { const sw = __upclass.scene.__sw; sw.sends.length = 0; sw.frames.length = 0; sw.on = true; return performance.now(); })()");
const finish = () => page.eval(`(() => { const sw = __upclass.scene.__sw; sw.on = false; const f = sw.frames, s = sw.sends;
  const dur = f.length > 1 ? (f[f.length - 1].t - f[0].t) / 1000 : 0; let inSec = 0;
  for (let i = 0, j = 0; i < s.length; i++) { while (s[i].t - s[j].t >= 1000) j++; inSec = Math.max(inSec, i - j + 1); }
  let nudge = 0, path = 0, err = 0, gaps = [];
  for (let i = 1; i < f.length; i++) { nudge = Math.max(nudge, Math.hypot(f[i].cx - f[i - 1].cx, f[i].cy - f[i - 1].cy)); path += Math.hypot(f[i].x - f[i - 1].x, f[i].y - f[i - 1].y); err = Math.max(err, f[i].err); }
  for (let i = 1; i < s.length; i++) gaps.push(s[i].t - s[i - 1].t);
  const nonStopGapMin = Math.min(Infinity, ...s.slice(1).map((m, i) => (m.x || m.y) ? m.t - s[i].t : Infinity));
  return { seconds: Math.round(dur * 10) / 10, fps: dur ? Math.round(f.length / dur) : 0, messages: s.length, perSec: dur ? Math.round((s.length / dur) * 10) / 10 : 0, maxInOneSec: inSec,
    minGapToNewDirMs: Number.isFinite(nonStopGapMin) ? Math.round(nonStopGapMin) : null, pathPx: Math.round(path), maxErrPx: Math.round(err * 10) / 10, maxNudgePx: Math.round(nudge * 10) / 10 }; })()`);
async function holdKeys(keys, ms) {
  const K = { w: ["KeyW", 87], a: ["KeyA", 65], s: ["KeyS", 83], d: ["KeyD", 68] };
  for (const k of keys) await page.send("Input.dispatchKeyEvent", { type: "keyDown", code: K[k][0], key: k, windowsVirtualKeyCode: K[k][1] });
  await sleep(ms);
}
async function releaseKeys(keys) {
  const K = { w: ["KeyW", 87], a: ["KeyA", 65], s: ["KeyS", 83], d: ["KeyD", 68] };
  for (const k of keys) await page.send("Input.dispatchKeyEvent", { type: "keyUp", code: K[k][0], key: k, windowsVirtualKeyCode: K[k][1] });
}
/** ทางเดินว่างจากตัวเรา ทิศ deg ระยะ dist (ลดระยะจนเดินได้) */
const freeSpot = (deg, dist) => page.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const id = __upclass.scene.mapId, l = mc.layoutFor(id), w = mc.collisionFor(id, { width: l.width, height: l.height }), p = __upclass.predicted();
  for (const turn of [0, 90, 180, 270]) for (let d = ${dist}; d >= 200; d -= 50) { const a = (${deg} + turn) * Math.PI / 180, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (x > 40 && y > 40 && x < l.width - 40 && y < l.height - 40 && !col.isBlocked(w, x, y, 24)) return { x: Math.round(x), y: Math.round(y), deg: ${deg} + turn, d }; }
  return null; })()`);
/** เน็ตค้างทั้งสองทาง ms: ข้อความออกและเข้ากองไว้ แล้วปล่อยพร้อมกัน (จำลองเน็ตสะดุด) · คืนจำนวนข้อความเดินที่ส่งระหว่างค้าง */
const stall = (ms) => page.eval(`new Promise((done) => { const sc = __upclass.scene, ws = sc.link.room.connection.transport.ws;
  const send0 = ws.send.bind(ws), onm = ws.onmessage, outQ = [], inQ = [], n0 = sc.__sw.sends.length;
  ws.send = (d) => outQ.push(d); ws.onmessage = (e) => inQ.push(e);
  setTimeout(() => { ws.send = send0; ws.onmessage = onm; const during = sc.__sw.sends.slice(n0); for (const d of outQ) send0(d); for (const e of inQ) onm(e);
    const after = []; const t1 = performance.now(); setTimeout(() => { for (const s of sc.__sw.sends) if (s.t >= t1 && s.t < t1 + 300) after.push(s); done({ queuedMoves: during.length, queuedFrames: outQ.length, firstAfter: after.length }); }, 300); }, ${ms}); })`);

const FPS_LABEL = UNCAPPED ? "uncapped" : "60";
const br = await launch();
const page = br.page;
try {
  log(`steady-walk.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · เฟรม ${FPS_LABEL} · ชื่อ ${NAME} · ผลที่ ${OUT}`);
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  await page.send("Page.navigate", { url: `${CLIENT}/?slot=walk${RUN}&name=${encodeURIComponent(NAME)}&mute=1&port=${GAME_PORT}` });
  const entered = await waitFor("เข้าแมพ", async () => {
    const v = await page.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? { map: sc.mapId } : false; })()");
    const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    return v && clear ? v : undefined;
  }, 240_000, 500).catch((e) => ({ error: e.message }));
  check("w0", "เข้าแมพ", !!entered.map, entered);
  if (!entered.map) throw new Error("เข้าแมพไม่ได้");
  await sleep(2500);
  await page.eval(HOOK_JS);

  // w1 WASD: กดครั้งแรกส่งทันที · เดินตรง แล้วเฉียง แล้วปล่อย = ข้อความหยุดทันที
  {
    const t0 = await begin();
    await holdKeys(["d"], 1500);
    await holdKeys(["s"], 1200);
    const tUp = await page.eval("performance.now()");
    await releaseKeys(["d", "s"]);
    await sleep(800);
    const sends = await page.eval("__upclass.scene.__sw.sends.map((s) => ({ t: Math.round(s.t), x: s.x, y: s.y }))");
    const r = await finish();
    const first = sends[0], stop = sends.find((s) => s.t >= tUp && !s.x && !s.y);
    check("w1", "WASD: กดครั้งแรกส่งทันที · เปลี่ยนทิศส่ง · ปล่อยแล้วส่งหยุด", !!first && first.t - t0 < 120 && first.x === 1 && !!stop && sends.some((s) => s.x === 1 && s.y === 1),
      { ...r, firstSendMs: first ? Math.round(first.t - t0) : null, stopAfterReleaseMs: stop ? Math.round(stop.t - tUp) : null, sends });
  }
  // w1t แตะ WASD สั้น ๆ: แตะ D 3 ครั้ง (40 ms) และแตะเฉียง W+D · ทุกแตะต้องขยับและหยุด ไม่ไถลต่อ
  {
    const p0 = await me(page);
    await begin();
    for (let i = 0; i < 3; i++) { await holdKeys(["d"], 40); await releaseKeys(["d"]); await sleep(250); }
    await holdKeys(["w", "d"], 60); await releaseKeys(["w", "d"]); await sleep(250);
    await holdKeys(["a"], 20); await releaseKeys(["a"]);
    await sleep(900);
    const sends = await page.eval("__upclass.scene.__sw.sends.map((s) => ({ t: Math.round(s.t), x: s.x, y: s.y }))");
    const r = await finish();
    const p1 = await me(page);
    const srv = await page.eval("(() => { const l = __upclass.scene.link; const p = l.state.players.get(l.sessionId); return { x: p.x, y: p.y }; })()");
    const lastStop = sends.length && !sends[sends.length - 1].x && !sends[sends.length - 1].y;
    check("w1t", "แตะ WASD สั้น ๆ และแตะเฉียง: ทุกแตะส่ง · ข้อความสุดท้ายคือหยุด · ตัวที่ทายตรงกับเซิร์ฟเวอร์หลังนิ่ง", lastStop && sends.some((s) => s.x === 1 && s.y === -1) && Math.hypot(p1.x - srv.x, p1.y - srv.y) < 3,
      { ...r, moved: Math.round(Math.hypot(p1.x - p0.x, p1.y - p0.y)), restGapPx: Math.round(Math.hypot(p1.x - srv.x, p1.y - srv.y) * 10) / 10, sends });
  }
  // w2 คลิกเดิน: ทิศระหว่างสองทิศ (22°) และอีกสองทิศ
  for (const deg of [22, 10, 33]) {
    const spot = await freeSpot(deg, 700);
    if (!spot) { check(`w2-${deg}`, `คลิกเดินทิศ ${deg}°`, false, "ไม่มีที่ว่าง"); continue; }
    await begin();
    const stop = await walk(page, spot.x, spot.y, 30_000);
    await sleep(600);
    const r = await finish();
    check(`w2-${deg}`, `คลิกเดินทิศ ${spot.deg}° ${spot.d} px: ถึง · ไม่เกิน 21 ข้อความใน 1 วินาที`, stop === "arrived" && r.maxInOneSec <= 21, { stop, ...r });
  }
  // w3 เน็ตค้าง 1.2 วินาทีระหว่างคลิกเดิน
  {
    const spot = await freeSpot(22, 900);
    await begin();
    const startAt = await page.eval(`(() => { const t = performance.now(); return __upclass.scene.clickMove.start(__upclass.predicted(), { x: ${spot?.x}, y: ${spot?.y}, kind: "ground" }, t) ? t : false; })()`);
    await sleep(700);
    const s = await stall(1200);
    const rec = await waitFor("เดินจบหลังเน็ตค้าง", () => page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), 30_000).catch(() => ({ stop: "timeout" }));
    await sleep(600);
    const r = await finish();
    check("w3", "เน็ตค้าง 1.2 วินาที: ข้อความที่กองไม่เกินราวหนึ่งวินาทีแรก (≤ 21) · หลังเน็ตกลับส่งทิศล่าสุดไม่เกิน 2 ข้อความ · ยังเดินจบ", !!startAt && s.queuedMoves <= 21 && s.firstAfter <= 2 && rec.stop !== "timeout", { ...s, stop: rec.stop, ...r });
  }
  // w4 AUTO 20 วินาที
  {
    await page.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
    await waitFor("หน้า AUTO เปิด", () => page.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
    await page.eval(`(() => { for (const b of document.querySelectorAll("dialog.auto-window .au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click(); return true; })()`);
    await page.eval(`document.querySelector(".auto-window .au-go")?.click()`);
    await waitFor("AUTO เริ่ม", () => page.eval("__upclass.scene.auto.active === true"), 8_000);
    await begin();
    await sleep(20_000);
    const r = await finish();
    const on = await page.eval("__upclass.scene.auto.active");
    await page.eval("(__upclass.scene.auto.stop?.('ทดสอบจบ'), true)").catch(() => {});
    check("w4", "AUTO 20 วินาที: ไม่เกิน 21 ข้อความใน 1 วินาที · AUTO ยังทำงาน", on && r.maxInOneSec <= 21, { ...r, autoStillOn: on });
  }
  check("w9", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
} catch (err) {
  check("x", "สคริปต์หยุดกลางทาง", false, String(err?.stack ?? err));
} finally {
  fs.writeFileSync(path.join(OUT, `steady-walk-${FPS_LABEL}.json`), JSON.stringify(results, null, 1));
  await closeChrome(br);
  const failed = results.filter((r) => !r.ok);
  log(`จบ · ผ่าน ${results.length - failed.length}/${results.length}`);
  process.exitCode = failed.length ? 1 : 0;
}
