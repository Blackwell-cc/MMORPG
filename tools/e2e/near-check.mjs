// ⚠ (หัวหน้าสั่ง 23 ธ.ค. จากผล H) ตัวละครในสคริปต์นี้มาทางทดลอง (ไม่ผ่าน Novice): ไม่คิดอุปกรณ์และ DEF มอนตีเต็ม (Lv 20 มี HP 328)
//   ใช้ได้กับสิ่งที่ "เห็น" (การโดน ตัวเลข แถบปาร์ตี้ ภาพ ประตู AUTO เปิดค้าง) · ห้ามสรุปเรื่องรอดตาย ดาเมจ หรือความเร็วฟาร์ม
//   ถ้าจะวัดเรื่องเหล่านั้น: ใช้สวิตช์แบบออนไลน์ UPCLASS_NOVICE_ENTRY=1 UPCLASS_TRIAL_CLASSES=0 ไม่ใช้ --playtest และตัวละครที่ผ่าน Novice มาแล้ว
// (แชมป์ 23 ธ.ค.) สองผู้เล่นในเบราว์เซอร์กับสวิตช์ส่งเฉพาะที่อยู่ใกล้ (NEAR_MONSTERS AREA_EVENTS COMPACT_STATE OWNER_FIELDS)
// มอนโผล่กลางจอ · B เห็นการตีของ A · ปาร์ตี้ห่างกัน · เดินเข้ากลางการต่อสู้ · AUTO · Archer · แผนที่ · ค่าของตัวเอง · สายหลุด 5 วินาที
// ใช้: node tools/e2e/near-check.mjs --client http://localhost:5231 --port 2735 --size 1920x1080 --out <โฟลเดอร์> --tag on|off
//   --b-class warrior|archer|mage (B) · --c-class archer|mage (ผู้เล่นคนที่สาม C ใช้แค่ข้อ n6) · Archer/Mage ต้องเปิดเซิร์ฟเวอร์ทดสอบด้วย --playtest
//   --only g1873: ตรวจ AUTO ที่แก้ใน G18.73 (สวิตช์เปิด) c0 ข้อความมุมจอ · c1 หลุดนานจนได้รหัสใหม่ · c3 เริ่ม AUTO ก่อนจุดเกิดมา · c4 สองคนเดินอิสระ 60 วินาที
//   --only corner: เข้าแมพ ยืนที่จุดเริ่ม อ่านข้อความมุมจอ (ใช้กับสวิตช์ปิด เทียบกับ c0)
//   --only auto: n0 ปาร์ตี้ แล้ว AUTO ของ A 60 วินาที --rounds ครั้ง (เริ่มจุดเดิม) และ n6 ยิงไกลที่จุดเดิม · ทุกข้อบันทึกเหตุที่ AUTO หยุดและสถานะ AUTO ทุก 250 ms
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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-near-${Date.now()}`)));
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

// ---------- near-only check (G18.x, แชมป์ 23 ธ.ค.) ----------
const ROLE_OUT = (r) => path.join(OUT, r);
async function launchAs(role) {
  const chrome = findChrome();
  const debugPort = await freePort();
  fs.mkdirSync(ROLE_OUT(role), { recursive: true });
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(ROLE_OUT(role), "profile")}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page"); } catch { /* ยัง */ } }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  page.role = role;
  await page.send("Page.enable"); await page.send("Runtime.enable"); await page.send("Network.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  page.shotAs = async (name) => { const { data } = await page.send("Page.captureScreenshot", { format: "png" }); const f = path.join(OUT, `${TAG}-${role}-${name}.png`); fs.writeFileSync(f, Buffer.from(data, "base64")); return f; };
  return { page, proc, debugPort, exited: new Promise((r) => proc.once("exit", r)) };
}
/** ทุกเฟรม: มอนที่โผล่ใหม่ในสถานะ (ยังมีชีวิต) อยู่ในจอลึกเท่าไร · จำนวนภาพมอน/ผู้เล่นเทียบสถานะ (ซ้ำ) */
const TRACK_JS = `(() => { const sc = __upclass.scene; if (sc.__nt) return true; const nt = sc.__nt = { pops: [], known: new Map(), frames: 0, maxDupM: 0, maxDupP: 0 };
  const tick = () => { try { nt.frames++; const st = sc.link.state; const cam = sc.cameras.main.worldView; const now = performance.now();
    if (st) { const seen = new Set(); st.monsters.forEach((m, k) => { seen.add(k); const alive = m.hp > 0 && m.mode !== "dead";
        if (!nt.known.has(k) && nt.frames > 60 && alive) { const inX = Math.min(m.x - cam.x, cam.right - m.x), inY = Math.min(m.y - cam.y, cam.bottom - m.y);
          const depth = Math.min(inX, inY); nt.pops.push({ t: Math.round(now), id: k, typeId: m.typeId, x: Math.round(m.x), y: Math.round(m.y), depth: Math.round(depth), full: m.hp >= m.maxHp }); }
        nt.known.set(k, now); });
      for (const k of [...nt.known.keys()]) if (!seen.has(k)) nt.known.delete(k);
      nt.maxDupM = Math.max(nt.maxDupM, sc.monsters.size - st.monsters.size); nt.maxDupP = Math.max(nt.maxDupP, sc.others.size - (st.players.size - 1)); } } catch {} requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return true; })()`;
const enterAs = async (p, role, extra = "") => {
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  await p.send("Page.navigate", { url: `${CLIENT}/?slot=near${role}${RUN}&name=${encodeURIComponent(`ใกล้${role}${RUN}`)}&mute=1&port=${GAME_PORT}${extra}` });
  return waitFor(`${role} เข้าแมพ`, async () => {
    const v = await p.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? { map: sc.mapId, sid: sc.link.sessionId } : false; })()");
    const clear = await p.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    return v && clear ? v : undefined;
  }, 240_000, 500);
};
const pos = (p) => p.read("(() => { const q = __upclass.predicted(); return q ? { x: Math.round(q.x), y: Math.round(q.y) } : false; })()");
const walkTo = async (p, x, y, ms = 60_000) => {
  const at = await p.eval(`(() => { const t = performance.now(); return __upclass.scene.clickMove.start(__upclass.predicted(), { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : false; })()`);
  if (!at) return "no-route";
  const r = await waitFor("เดินถึง", () => p.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${at}); return r && r.stop ? r.stop : false; })()`), ms, 200).catch(() => "timeout");
  return r;
};
const freeNear = (p, x, y, minD = 0) => p.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const id = __upclass.scene.mapId, l = mc.layoutFor(id), w = mc.collisionFor(id, { width: l.width, height: l.height });
  for (let r = ${minD}; r < ${minD} + 900; r += 60) for (let a = 0; a < 6.28; a += 0.5) { const px = ${x} + Math.cos(a) * r, py = ${y} + Math.sin(a) * r;
    if (px < 80 || py < 80 || px > l.width - 80 || py > l.height - 80) continue;
    if ((l.links ?? []).some((g) => g.to && Math.hypot(g.x - px, g.y - py) < g.radius + 120)) continue;
    if (!col.isBlocked(w, px, py, 24)) return { x: Math.round(px), y: Math.round(py) }; }
  return null; })()`);
const mapSize = (p) => p.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const l = mc.layoutFor(__upclass.scene.mapId); return { w: l.width, h: l.height }; })()`);
/** keys: ช่องลัดที่ให้ AUTO ใช้ (เหมือน p1-playtest) · ไม่ให้ = ไม่แตะช่อง */
const startAutoOn = async (p, keys) => {
  await p.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
  await waitFor("หน้า AUTO", () => p.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
  if (keys) await p.eval(`(() => { const d = document.querySelector("dialog.auto-window"); const want = ${JSON.stringify(keys)};
    for (const lab of d.querySelectorAll(".au-bar label")) { const key = lab.querySelector("b")?.textContent, box = lab.querySelector("input");
      if (box) { const on = want.includes(key); if (box.checked !== on) { box.checked = on; box.dispatchEvent(new Event("change")); } } } return true; })()`);
  await p.eval(`(() => { for (const b of document.querySelectorAll("dialog.auto-window .au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click(); return true; })()`);
  await p.eval(`document.querySelector(".auto-window .au-go")?.click()`);
  await waitFor("AUTO เริ่ม", () => p.eval("__upclass.scene.auto.active === true"), 8_000);
};
const stopAuto = (p) => p.eval("(__upclass.scene.auto.stop?.('ทดสอบ'), true)").catch(() => {});
const hitsOf = (p) => p.eval("__upclass.hits.map((h) => ({ k: h.actionId + '|' + h.hitIndex + '|' + h.targetId, t: h.targetId, shown: h.shown, killed: !!h.killed, dmg: h.damage }))");
const monsterTable = (p) => p.eval(`(() => { const o = {}; __upclass.scene.link.state.monsters.forEach((m, k) => o[k] = { hp: Math.round(m.hp), mode: m.mode, x: Math.round(m.x), y: Math.round(m.y) }); return o; })()`);

/**
 * (แชมป์ 23 ธ.ค.) บันทึก AUTO: ทุกครั้งที่ AUTO หยุด (เหตุผล เวลา HP ตำแหน่ง) · ทุก 250 ms สถานะ AUTO เป้า ระยะเป้า มอนที่รู้ มอนในวงล่า
 * · ทุกการโดนที่หน้านี้ได้รับ: รหัสท่า ระยะจากตัวเรา ระยะเข้าไปในจอ (ติดลบ = นอกจอ) และแสดงตัวเลขได้ไหม
 */
const AUTO_TRACE_JS = `(() => { const sc = __upclass.scene; if (sc.__at) return true; const at = sc.__at = { stops: [], samples: [], hits: [] };
  const a = sc.auto, l = sc.link; const meOf = () => l.state?.players.get(l.sessionId);
  const stop0 = a.stop.bind(a);
  // ตอนหยุด: เลเวล HP ยา HP ที่เหลือ มอนที่อยู่ใกล้ (160 px) และจำนวนครั้งที่โดนตีใน 5 วินาทีก่อนหยุด
  a.stop = (reason) => { if (a.active) { const p = meOf(); let potions = 0; sc.bag.forEach((it) => { if (String(it.itemTypeId).startsWith("potion.hp")) potions += it.qty; });
      const near = []; l.state?.monsters.forEach((m, k) => { if (p && m.hp > 0 && m.mode !== "dead" && Math.hypot(m.x - p.x, m.y - p.y) < 160) near.push(k + ":" + m.mode); });
      const since = Date.now() - 5000, hitsOnMe = sc.hitLog.filter((h) => h.targetId === l.sessionId && h.receivedAt >= since);
      at.stops.push({ t: Math.round(performance.now()), reason, level: p?.level, hp: p?.hp, maxHp: p?.maxHp, potionsHp: potions, x: Math.round(p?.x ?? -1), y: Math.round(p?.y ?? -1), windowOpen: a.open,
        roam: !!a.config?.roam, nearMonsters: near, hitsOnMe5s: hitsOnMe.length, damageOnMe5s: hitsOnMe.reduce((n, h) => n + (h.damage ?? 0), 0), attackers5s: [...new Set(hitsOnMe.map((h) => h.actionId))].length }); } return stop0(reason); };
  const hl = sc.hitLog, push0 = hl.push.bind(hl);
  hl.push = (...es) => { for (const e of es) { try { const m = l.state.monsters.get(e.targetId), me = meOf(), cam = sc.cameras.main.worldView;
      let mine = false; if (m && me) { let best = Infinity, who = null; l.state.players.forEach((q, k) => { const d = Math.hypot(q.x - m.x, q.y - m.y); if (q.hp > 0 && d < best) { best = d; who = k; } }); mine = who === l.sessionId; }
      at.hits.push({ t: Math.round(performance.now()), action: e.actionId, id: e.targetId, mine, shown: e.shown, killed: !!e.killed,
        d: m && me ? Math.round(Math.hypot(m.x - me.x, m.y - me.y)) : null, depth: m ? Math.round(Math.min(m.x - cam.x, cam.right - m.x, m.y - cam.y, cam.bottom - m.y)) : null }); } catch {} }
    if (at.hits.length > 3000) at.hits.shift(); return push0(...es); };
  setInterval(() => { try { const st = l.state; if (!st) return; const me = meOf(), r = a.run, R = (a.config?.radius ?? 15) * 64, o = r?.origin;
    let alive = 0, inArea = 0; st.monsters.forEach((m) => { if (m.hp > 0 && m.mode !== "dead") { alive++; if (o && Math.hypot(m.x - o.x, m.y - o.y) <= R) inArea++; } });
    const f = r?.focus ? st.monsters.get(r.focus) : undefined;
    at.samples.push({ t: Math.round(performance.now()), on: !!r, roam: !!a.config?.roam, radius: a.config?.radius, paused: r?.paused ?? null, site: r?.site ?? null, sid: l.sessionId,
      ox: r ? Math.round(r.origin.x) : null, oy: r ? Math.round(r.origin.y) : null, focus: r?.focus ?? null, fd: f && me ? Math.round(Math.hypot(f.x - me.x, f.y - me.y)) : null,
      known: st.monsters.size, alive, inArea, hp: me?.hp, x: Math.round(me?.x ?? -1), y: Math.round(me?.y ?? -1) });
    if (at.samples.length > 6000) at.samples.shift(); } catch {} }, 250);
  return true; })()`;
const pageNow = (p) => p.eval("Math.round(performance.now())");
/** สรุปบันทึก AUTO ช่วง [t0, t1] · samples เก็บทั้งชุดใน json */
const traceOf = async (p, t0, t1) => {
  const at = await p.eval(`(() => { const a = __upclass.scene.__at, own = new Set(__upclass.swings.filter((s) => s.own).map((s) => s.actionId));
    const w = (x) => x.t >= ${t0} && x.t <= ${t1};
    return { stops: a.stops.filter(w), samples: a.samples.filter(w), hits: a.hits.filter(w).map((h) => ({ ...h, own: h.mine || own.has(h.action) })) }; })()`);
  const s = at.samples; let idle = 0, longestIdle = 0, lastT = t0;
  for (const x of s) { idle = x.on && !x.focus ? idle + (x.t - lastT) : 0; lastT = x.t; longestIdle = Math.max(longestIdle, idle); }
  const nums = (k) => s.map((x) => x[k]).filter((v) => typeof v === "number");
  const own = at.hits.filter((h) => h.own);
  return { stops: at.stops, samples: s.length, mode: [...new Set(s.filter((x) => x.on).map((x) => (x.roam ? "roam" : `circle ${x.radius} m`)))], onShare: s.length ? Math.round(100 * s.filter((x) => x.on).length / s.length) : 0, longestNoTargetMs: longestIdle,
    paused: [...new Set(s.map((x) => x.paused).filter(Boolean))], minHp: Math.min(...nums("hp")), down: s.some((x) => x.hp <= 0),
    known: [Math.min(...nums("known")), Math.max(...nums("known"))], inArea: [Math.min(...nums("inArea")), Math.max(...nums("inArea"))],
    ownHits: own.length, ownKills: own.filter((h) => h.killed).length, ownNotShown: own.filter((h) => !h.shown).length,
    ownMaxDist: Math.max(0, ...own.map((h) => h.d ?? 0)), ownNearEdge: own.filter((h) => h.depth !== null && h.depth < 200).length, ownOffScreen: own.filter((h) => h.depth !== null && h.depth < 0).length,
    allHits: at.hits.length, raw: at };
};
/** Archer/Mage: ลงแต้มสกิลและวางช่องลัดแบบ p1-playtest (G12.17) · คืนช่องที่ให้ AUTO ใช้ */
const arm = async (p, cls) => {
  const plan = cls === "archer" ? { learn: { "archer.volley": 2, "archer.pierce": 1 }, slots: [["1", "archer.pierce"], ["2", "archer.volley"]] }
    : cls === "mage" ? { learn: { "mage541.fire.1": 5, "mage541.fire.2": 1, "mage541.fire.advanced": 1 }, slots: [["1", "mage541.fire.2"], ["2", "mage541.fire.advanced"]] } : null;
  if (!plan) return { keys: undefined, cls };
  const n0 = await p.eval("__upclass.growth().log.length");
  await p.eval(`__upclass.growth().requestLearn(${JSON.stringify(plan.learn)})`);
  const res = await waitFor("ผลลงแต้มสกิล", async () => (await p.eval(`__upclass.growth().log.slice(${n0})`))?.find((x) => x.kind === "skills"), 10_000).catch(() => null);
  await sleep(500);
  for (const [k, id] of plan.slots) await p.eval(`__upclass.hotbar.place(${JSON.stringify(k)}, ${JSON.stringify(id)})`).catch(() => {});
  const me = await p.eval("(() => { const l = __upclass.scene.link, q = l.state.players.get(l.sessionId); return { archer: !!q.archerTrial, mage: !!q.mageTrial }; })()");
  return { keys: plan.slots.map(([k]) => k), cls, learned: res ? (res.ok ?? true) : "no-answer", me };
};
const classQ = (c) => (c === "archer" ? "&archer=1" : c === "mage" ? "&mage=1" : "");
const ONLY = opt("only", "all");
const ROUNDS = Number(opt("rounds", "3"));
const B_CLASS = opt("b-class", "warrior");
const C_CLASS = opt("c-class", "");

const NEAR = ["UPCLASS_NEAR_MONSTERS", "UPCLASS_AREA_EVENTS", "UPCLASS_COMPACT_STATE", "UPCLASS_OWNER_FIELDS"];
const TAG = opt("tag", "run");
const A = await launchAs("A");
const B = await launchAs("B");
const C = C_CLASS ? await launchAs("C") : null;
const pa = A.page, pb = B.page, pc = C?.page;
const errs = () => ({ A: pa.errors.slice(0, 5), B: pb.errors.slice(0, 5), ...(pc ? { C: pc.errors.slice(0, 5) } : {}) });
const joinParty = async () => {
  await pa.eval(`__upclass.scene.link.sendParty("invite", { requestId: "inv${RUN}", targetName: ${JSON.stringify(`ใกล้B${RUN}`)} })`);
  const inv = await waitFor("B ได้คำเชิญ", () => pb.eval("(() => { const d = __upclass.party.debug(); return d.invites?.[0]?.inviteId ?? false; })()"), 15_000).catch(() => null);
  if (inv) await pb.eval(`__upclass.scene.link.sendParty("answer", { requestId: "ans${RUN}", inviteId: ${JSON.stringify(inv)}, accept: true })`);
  return waitFor("ปาร์ตี้ครบ 2", () => pb.eval("(() => { const v = __upclass.party.debug().view; return v && v.members && v.members.length === 2 ? true : false; })()"), 15_000).catch(() => false);
};
/** n5: AUTO ของ A 60 วินาที พร้อมบันทึก · ok = เปิดอยู่ตลอด ไม่ว่างเกิน 5 วินาที มีฆ่า */
const autoMinute = async (id, label) => {
  const t0 = await pageNow(pa);
  await startAutoOn(pa);
  await sleep(60_000);
  const on = await pa.eval("__upclass.scene.auto.active");
  const t1 = await pageNow(pa);
  await stopAuto(pa);
  const tr = await traceOf(pa, t0, t1);
  const firstStop = tr.stops[0] ? { ...tr.stops[0], afterMs: tr.stops[0].t - t0 } : null;
  const { raw, ...sum } = tr;
  check(id, label, on && tr.longestNoTargetMs <= 5000 && tr.ownKills > 0, { stillOn: on, firstStop, ...sum, hitsOwn: undefined });
  return raw;
};
/** n6: B (และ C) ใช้ AUTO 25 วินาทีที่จุดเดิมทุกรอบ (ห่างจุดเริ่ม 700 px) · ทุกการโดนของตัวเองต้องแสดงตัวเลข */
const rangedStep = async (start) => {
  const who = [[pb, "B", B_CLASS, [start.x + 700, start.y - 250]], ...(pc ? [[pc, "C", C_CLASS, [start.x - 700, start.y + 250]]] : [])];
  const armed = [];
  for (const [p, role, cls, [x, y]] of who) {
    const spot = await freeNear(p, x, y);
    await walkTo(p, spot.x, spot.y, 90_000);
    armed.push({ p, role, cls, spot, ...(await arm(p, cls)) });
  }
  const t0s = [];
  for (const w of armed) { t0s.push(await pageNow(w.p)); await startAutoOn(w.p, w.keys); }
  await sleep(25_000);
  const out = {};
  for (const [i, w] of armed.entries()) {
    const t1 = await pageNow(w.p);
    await w.p.shotAs(`n6-${w.cls}`);
    await stopAuto(w.p);
    const { raw, ...sum } = await traceOf(w.p, t0s[i], t1);
    out[w.role] = { cls: w.cls, spot: w.spot, learned: w.learned, me: w.me, ...sum };
    fs.writeFileSync(path.join(OUT, `trace-${TAG}-n6-${w.role}.json`), JSON.stringify(raw));
  }
  for (const [role, r] of Object.entries(out))
    check(`n6${role}`, `${r.cls} AUTO 25 วินาทีที่จุดเดิม: ตีโดน และการโดนของตัวเองทุกครั้งแสดงตัวเลข (นับที่ขอบจอและนอกจอแยก)`, r.ownHits > 0 && r.ownNotShown === 0, r);
};
try {
  log(`near-check · ${TAG} · ${CLIENT} · ${GAME_PORT} · ${SIZE}`);
  const ea = await enterAs(pa, "A");
  const eb = await enterAs(pb, "B", classQ(B_CLASS));
  const ec = pc ? await enterAs(pc, "C", classQ(C_CLASS)) : null;
  check("n0", "ผู้เล่นทุกคนเข้าแมพเดียวกัน", ea.map === eb.map && (!ec || ec.map === ea.map), { A: ea, B: eb, C: ec });
  await sleep(2500);
  for (const p of [pa, pb, pc].filter(Boolean)) { await p.eval(TRACK_JS); await p.eval(AUTO_TRACE_JS); }
  const size = await mapSize(pa);
  const home = await pos(pa);
  /** ข้อความมุมจอ "มอนใกล้ตัว N" (G18.73: นับในกล่องเดียวกับที่ห้องส่ง ไม่ขึ้นกับสวิตช์) */
  const corner = (p) => p.eval(`(() => { const m = document.body.innerText.match(/มอนใกล้ตัว\\s*(\\d+)/); const l = __upclass.scene.link, q = l.state.players.get(l.sessionId);
    return { n: m ? Number(m[1]) : null, known: l.state.monsters.size, at: { x: Math.round(q.x), y: Math.round(q.y) } }; })()`);
  const cornerAt = async (p) => { const xs = []; for (let i = 0; i < 6; i++) { xs.push(await corner(p)); await sleep(500); } return { n: [Math.min(...xs.map((x) => x.n)), Math.max(...xs.map((x) => x.n))], known: xs[0].known, at: xs[0].at }; };
  if (ONLY === "corner") {
    await walkTo(pa, home.x, home.y, 60_000);
    await sleep(2000);
    const c = await cornerAt(pa);
    await pa.shotAs("c0-corner");
    check("c0", "ข้อความมุมจอ มอนใกล้ตัว ที่จุดเริ่ม (เทียบสวิตช์เปิด/ปิด)", c.n[0] !== null, c);
    throw "done";
  }
  if (ONLY === "g1873") {
    const sidOf = (p) => p.eval("__upclass.scene.link.sessionId");
    const ownHitsSince = async (p, t) => (await p.eval(`__upclass.scene.__at.hits.filter((h) => h.t >= ${t} && h.mine).map((h) => h.t)`));
    // c0 ข้อความมุมจอที่จุดเริ่ม
    {
      await sleep(2000);
      const c = await cornerAt(pa);
      await pa.shotAs("c0-corner");
      check("c0", "ข้อความมุมจอ มอนใกล้ตัว ที่จุดเริ่ม (เทียบสวิตช์เปิด/ปิด)", c.n[0] !== null, c);
    }
    // c1 AUTO เปิดอยู่ แล้วสายหลุด 35 วินาที (เกินที่ห้องรอ 30 วินาที) จนต่อกลับได้รหัสใหม่ · บันทึกว่า AUTO หยุดไหม เหตุผลอะไร เมื่อไร · แล้วเปิด AUTO ใหม่ ต้องตีโดนใน 6 วินาที
    {
      const sid0 = await sidOf(pa);
      await startAutoOn(pa);
      await sleep(8000);
      const tDrop = await pageNow(pa);
      await pa.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await sleep(35_000);
      await pa.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      const back = await waitFor("ต่อใหม่", () => pa.read("__upclass.scene.link.status === 'connected' && !!__upclass.predicted()"), 90_000).catch(() => false);
      const tBack = await pageNow(pa);
      await sleep(2000);
      const sid1 = await sidOf(pa);
      const stops = (await pa.eval(`__upclass.scene.__at.stops.filter((x) => x.t >= ${tDrop})`)).map((x) => ({ reason: x.reason, afterDropMs: x.t - tDrop }));
      const stillOn = await pa.eval("__upclass.scene.auto.active");
      let restarted = false;
      if (!stillOn) { await startAutoOn(pa); restarted = true; }
      const t2 = await pageNow(pa);
      await sleep(6000);
      const hits = await ownHitsSince(pa, t2);
      const firstHitMs = hits.length ? hits[0] - t2 : null;
      await stopAuto(pa);
      await pa.shotAs("c1-after-new-session");
      check("c1", "สายหลุด 35 วินาทีระหว่าง AUTO: ต่อกลับได้รหัสใหม่ · ถ้า AUTO ยังเปิด ต้องตีต่อใน 6 วินาที · ถ้าหยุด บันทึกเหตุผล แล้วเปิดใหม่ต้องตีโดนใน 6 วินาที",
        !!back && sid1 !== sid0 && hits.length > 0 && firstHitMs <= 6000,
        { newSession: sid1 !== sid0, reconnectMs: tBack - tDrop, autoStillOnAfter: stillOn, stops, restartedByScript: restarted, ownHitsIn6s: hits.length, firstHitMs });
    }
    // c3 ตั้งเป้าเฉพาะบางชนิด บันทึก แล้วเปิดหน้าใหม่โดยกักคำขอจุดเกิดไว้ 5 วินาที: เปิดปิดหน้าต่าง AUTO และกดเริ่มก่อนจุดเกิดมา · เป้าและค่าที่บันทึกต้องเหมือนเดิมก่อนและหลัง
    {
      const slotKey = await pa.eval("Object.keys(localStorage).find((k) => k.startsWith('upclass.auto.v1.hollowwood-01')) ?? null");
      await pa.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
      await waitFor("หน้า AUTO", () => pa.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
      const want = await pa.eval(`(() => { const bs = [...document.querySelectorAll("dialog.auto-window .au-targets button")];
        for (const b of bs) if (b.getAttribute("aria-pressed") === "true") b.click();
        bs.slice(0, 2).forEach((b) => b.click()); return [...__upclass.scene.auto.config.targets].sort(); })()`);
      await pa.eval(`document.querySelector("dialog.auto-window .au-close")?.click()`);
      await sleep(800);
      const key = slotKey ?? (await pa.eval("Object.keys(localStorage).find((k) => k.startsWith('upclass.auto.v1.hollowwood-01')) ?? null"));
      const savedOf = (p) => p.eval(`(() => { try { const v = JSON.parse(localStorage.getItem(${JSON.stringify(key)}) ?? "null"); return v ? [...(v.targets ?? [])].sort() : null; } catch { return "bad"; } })()`);
      const saved0 = await savedOf(pa);
      // กักคำขอจุดเกิด: ห่อ link.requestMonsterSites ตั้งแต่หน้าเริ่ม (ตอบ false = ยังไม่ส่ง ฉากจะขอซ้ำเอง) จนกว่าจะปล่อย
      await pa.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__holdSites = true; (function hold() { const l = window.__upclass?.scene?.link;
        if (l && l.requestMonsterSites && !l.__held) { const o = l.requestMonsterSites.bind(l); l.requestMonsterSites = () => (window.__holdSites ? false : o()); l.__held = true; return; }
        setTimeout(hold, 2); })();` });
      await pa.send("Page.reload", {});
      await waitFor("A เข้าแมพอีกครั้ง", async () => {
        const v = await pa.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? true : false; })()");
        const clear = await pa.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
        return v && clear ? true : undefined;
      }, 120_000, 200);
      await pa.eval(TRACK_JS); await pa.eval(AUTO_TRACE_JS);
      const ready = () => pa.eval("(() => { const sc = __upclass.scene; return { held: !!sc.link.__held, near: sc.link.state?.nearMonsters === true, sites: sc.monsterSites?.mapId === sc.mapId }; })()");
      const r0 = await ready();
      await pa.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
      await waitFor("หน้า AUTO", () => pa.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
      const inWindow = await pa.eval("[...__upclass.scene.auto.config.targets].sort()");
      const pressed = await pa.eval(`document.querySelectorAll('dialog.auto-window .au-targets button[aria-pressed="true"]').length`);
      await pa.eval(`document.querySelector("dialog.auto-window .au-close")?.click()`);
      await sleep(300);
      await pa.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
      await waitFor("หน้า AUTO", () => pa.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
      await pa.eval(`document.querySelector(".auto-window .au-go")?.click()`);
      const started = await waitFor("AUTO เริ่ม", () => pa.eval("__upclass.scene.auto.active === true"), 8_000).catch(() => false);
      const r1 = await ready();
      const running = await pa.eval("[...__upclass.scene.auto.config.targets].sort()");
      const saved1 = await savedOf(pa);
      await sleep(5000);
      await pa.eval("window.__holdSites = false");
      const gotSites = await waitFor("จุดเกิดมาถึง", async () => ((await ready()).sites ? true : undefined), 10_000).catch(() => false);
      const t3 = await pageNow(pa);
      await sleep(4000);
      const after = await pa.eval("[...__upclass.scene.auto.config.targets].sort()");
      const saved2 = await savedOf(pa);
      const hits = await ownHitsSince(pa, t3);
      const on = await pa.eval("__upclass.scene.auto.active");
      await stopAuto(pa);
      const same = (x) => JSON.stringify(x) === JSON.stringify(want);
      check("c3", "เริ่ม AUTO ก่อนจุดเกิดมา (เปิดปิดหน้าต่างตอนนั้นด้วย): เป้าและค่าที่บันทึกเหมือนเดิมก่อน/ระหว่าง/หลังจุดเกิดมา",
        r0.held && !r0.sites && same(inWindow) && same(running) && same(after) && same(saved0) && same(saved1) && same(saved2) && started,
        { want, saved0, sitesBeforeStart: r0, inWindow, pressedButtons: pressed, started, atStart: r1, running, saved1, sitesArrived: gotSites, after, saved2, autoOnAfter: on, ownHits4s: hits.length });
    }
    // c4 A และ B เดินอิสระ (ทั่วทั้งพื้นที่) จากจุดเดียวกัน 60 วินาที: ไม่เดินไปจุดเกิดเดียวกันซ้ำ ๆ · ไม่ยืนนิ่งไม่มีเป้าเกิน 6 วินาที
    {
      await walkTo(pa, home.x, home.y, 90_000);
      const nb = await freeNear(pb, home.x + 60, home.y);
      await walkTo(pb, nb.x, nb.y, 90_000);
      const roamOn = async (p) => {
        await p.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
        await waitFor("หน้า AUTO", () => p.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
        await p.eval(`(() => { for (const b of document.querySelectorAll("dialog.auto-window .au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click();
          const m = document.querySelectorAll("dialog.auto-window .au-mode button"); m[1]?.click(); return true; })()`);
        await p.eval(`document.querySelector(".auto-window .au-go")?.click()`);
        await waitFor("AUTO เริ่ม", () => p.eval("__upclass.scene.auto.active === true"), 8_000);
        return p.eval("__upclass.scene.auto.config.roam");
      };
      const ta = await pageNow(pa), tb = await pageNow(pb);
      const roam = [await roamOn(pa), await roamOn(pb)];
      await sleep(60_000);
      const ta1 = await pageNow(pa), tb1 = await pageNow(pb);
      const on = [await pa.eval("__upclass.scene.auto.active"), await pb.eval("__upclass.scene.auto.active")];
      await pa.shotAs("c4-roam-A"); await pb.shotAs("c4-roam-B");
      await stopAuto(pa); await stopAuto(pb);
      const A4 = await traceOf(pa, ta, ta1), B4 = await traceOf(pb, tb, tb1);
      fs.writeFileSync(path.join(OUT, `trace-${TAG}-c4.json`), JSON.stringify({ A: A4.raw, B: B4.raw }));
      // ยืนนิ่งไม่มีเป้า: ขยับน้อยกว่า 24 px จากจุดที่เริ่มยืน และไม่มีเป้า
      const still = (sm) => { let from = null, best = 0, at = null; for (const x of sm) { if (!x.on || x.focus) { from = null; continue; }
          if (!from || Math.hypot(x.x - from.x, x.y - from.y) >= 24) { from = x; continue; } const d = x.t - from.t; if (d > best) { best = d; at = { x: from.x, y: from.y, site: x.site }; } } return { longestMs: best, at }; };
      // จุดเกิดเดียวกัน: เทียบตัวอย่างตามลำดับเวลา (สองหน้าเก็บทุก 250 ms)
      const sa = A4.raw.samples, sb = B4.raw.samples; let same = 0, run = 0, longest = 0;
      for (let i = 0; i < Math.min(sa.length, sb.length); i++) { if (sa[i].site && sa[i].site === sb[i].site) { same++; run += 250; longest = Math.max(longest, run); } else run = 0; }
      const kills = (tr) => tr.raw.hits.filter((h) => h.mine && h.killed).length;
      const sA = still(sa), sB = still(sb);
      check("c4", "สองคนเดินอิสระจากจุดเดียวกัน 60 วินาที: ไม่มุ่งไปจุดเกิดเดียวกันนานเกิน 3 วินาทีต่อเนื่อง · ไม่ยืนนิ่งไม่มีเป้าเกิน 6 วินาที",
        roam.every(Boolean) && on.every(Boolean) && longest <= 3000 && sA.longestMs <= 6000 && sB.longestMs <= 6000,
        { roam, stillOn: on, sameSiteSamples: same, sameSiteLongestMs: longest, stillA: sA, stillB: sB, killsA: kills(A4), killsB: kills(B4),
          sitesA: [...new Set(sa.map((x) => x.site).filter(Boolean))].length, sitesB: [...new Set(sb.map((x) => x.site).filter(Boolean))].length,
          stopsA: A4.stops.map((x) => x.reason), stopsB: B4.stops.map((x) => x.reason), knownA: A4.known });
    }
    throw "done";
  }
  if (ONLY === "auto") {
    // AUTO 60 วินาที ROUNDS ครั้ง เริ่มจุดเดิม ในปาร์ตี้ B ยืนข้าง ๆ (เหมือนรอบที่ AUTO ปิดเอง)
    const joined = await joinParty();
    const nb = await freeNear(pb, home.x + 120, home.y);
    await walkTo(pb, nb.x, nb.y, 60_000);
    const raws = [];
    for (let i = 1; i <= ROUNDS; i++) {
      await walkTo(pa, home.x, home.y, 90_000);
      await sleep(1500);
      log(`รอบ AUTO ${i}/${ROUNDS} เริ่มที่ ${JSON.stringify(await pos(pa))} · ปาร์ตี้ ${joined}`);
      raws.push(await autoMinute(`n5r${i}`, `AUTO 60 วินาที รอบ ${i} จากจุดเดิม: เปิดอยู่ตลอด ไม่ว่างเกิน 5 วินาที`));
    }
    fs.writeFileSync(path.join(OUT, `trace-${TAG}-n5.json`), JSON.stringify(raws));
    await rangedStep(home);
    throw "done";
  }

  // n1 เดินข้ามแมพ (มีพุ่ง) ดูมอนโผล่กลางจอ
  {
    const start = await pos(pa);
    const legs = [[size.w * 0.15, size.h * 0.2], [size.w * 0.85, size.h * 0.25], [size.w * 0.8, size.h * 0.8], [size.w * 0.2, size.h * 0.75]];
    const stops = [];
    let worst = 0;
    const n0 = (await pa.eval("__upclass.scene.__nt.pops.length"));
    for (const [lx, ly] of legs) {
      const spot = await freeNear(pa, lx, ly);
      if (!spot) continue;
      const at = await pa.eval(`(() => { const t = performance.now(); return __upclass.scene.clickMove.start(__upclass.predicted(), { x: ${spot.x}, y: ${spot.y}, kind: "ground" }, t) ? t : false; })()`);
      if (!at) { stops.push("no-route"); continue; }
      const end = Date.now() + 70_000; let k = 0, stop = null;
      while (Date.now() < end) {
        await sleep(250);
        if (++k % 6 === 0) await pa.send("Input.dispatchKeyEvent", { type: "keyDown", code: "ShiftLeft", key: "Shift", windowsVirtualKeyCode: 16 }).then(() => sleep(40)).then(() => pa.send("Input.dispatchKeyEvent", { type: "keyUp", code: "ShiftLeft", key: "Shift", windowsVirtualKeyCode: 16 }));
        const d = await pa.eval(`Math.max(0, ...__upclass.scene.__nt.pops.slice(${n0}).filter((p) => !p.full || true).map((p) => p.depth))`);
        if (d > worst + 60 && d > 200) { worst = d; await pa.shotAs(`n1-pop-${d}`); }
        stop = await pa.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${at}); return r && r.stop ? r.stop : false; })()`);
        if (stop) break;
      }
      stops.push(stop ?? "timeout");
    }
    const pops = (await pa.eval("__upclass.scene.__nt.pops")).slice(n0);
    const inside = pops.filter((p) => p.depth > 40);
    const deep = pops.filter((p) => p.depth > 200);
    check("n1", "เดินข้ามแมพ (มีพุ่ง): มอนโผล่ใหม่ในจอ (ลึกกว่า 40 px จากขอบ) · ตัวที่มีเลือดเต็ม = น่าจะเกิดใหม่", true,
      { stops, newMonsters: pops.length, inside: inside.length, insideFullHp: inside.filter((p) => p.full).length, deeperThan200: deep.length, worstDepth: Math.max(0, ...pops.map((p) => p.depth)), sample: deep.slice(0, 6), dupSprites: await pa.eval("[__upclass.scene.__nt.maxDupM, __upclass.scene.__nt.maxDupP]") });
    await walkTo(pa, start.x, start.y, 90_000);
  }

  // n2 ยืนใกล้กันแล้วสู้: B เห็นการตี ตัวเลข และการฆ่าของ A
  const sidA = ea.sid;
  {
    const a = await pos(pa);
    const spot = await freeNear(pb, a.x + 120, a.y, 0);
    await walkTo(pb, spot.x, spot.y, 90_000);
    const ha0 = (await hitsOf(pa)).length, hb0 = (await hitsOf(pb)).length;
    const sb0 = await pb.eval(`__upclass.swings.filter((s) => s.actorId === ${JSON.stringify(sidA)}).length`);
    const sa0 = await pa.eval("__upclass.swings.filter((s) => s.own).length");
    await startAutoOn(pa);
    await sleep(20_000);
    await stopAuto(pa);
    await sleep(1000);
    const ha = (await hitsOf(pa)).slice(ha0), hb = (await hitsOf(pb)).slice(hb0);
    const keysB = new Set(hb.map((h) => h.k));
    const missing = ha.filter((h) => !keysB.has(h.k));
    const sb = (await pb.eval(`__upclass.swings.filter((s) => s.actorId === ${JSON.stringify(sidA)}).length`)) - sb0;
    const sa = (await pa.eval("__upclass.swings.filter((s) => s.own).length")) - sa0;
    const dist = await pb.eval(`(() => { const st = __upclass.scene.link.state, a = st.players.get(${JSON.stringify(sidA)}), me = __upclass.predicted(); return a ? Math.round(Math.hypot(a.x - me.x, a.y - me.y)) : null; })()`);
    await pb.shotAs("n2-b-sees-a");
    check("n2", "ยืนใกล้กันแล้ว A ตี (AUTO 20 วินาที): B เห็นท่าตี ตัวเลขดาเมจ และการฆ่าของ A ครบ", ha.length > 0 && missing.length === 0 && sb >= sa * 0.9,
      { hitsA: ha.length, hitsSeenByB: ha.length - missing.length, missing: missing.slice(0, 5), killsA: ha.filter((h) => h.killed).length, killsSeenByB: hb.filter((h) => h.killed).length,
        shownOnB: hb.filter((h) => h.shown).length + "/" + hb.length, swingsA: sa, swingsSeenByB: sb, distAB: dist });
  }

  // n3 ปาร์ตี้ ห่างกันเกินจอ · n4 B เดินเข้าไปกลางการต่อสู้ของ A
  {
    const nameB = `ใกล้B${RUN}`;
    await pa.eval(`__upclass.scene.link.sendParty("invite", { requestId: "inv${RUN}", targetName: ${JSON.stringify(nameB)} })`);
    const inv = await waitFor("B ได้คำเชิญ", () => pb.eval("(() => { const d = __upclass.party.debug(); return d.invites?.[0]?.inviteId ?? false; })()"), 15_000).catch(() => null);
    if (inv) await pb.eval(`__upclass.scene.link.sendParty("answer", { requestId: "ans${RUN}", inviteId: ${JSON.stringify(inv)}, accept: true })`);
    const joined = await waitFor("ปาร์ตี้ครบ 2", () => pb.eval("(() => { const v = __upclass.party.debug().view; return v && v.members && v.members.length === 2 ? true : false; })()"), 15_000).catch(() => false);
    const a = await pos(pa);
    const far = await freeNear(pb, a.x, a.y, 1500);
    await walkTo(pb, far.x, far.y, 90_000);
    const expB0 = await pb.eval("(() => { const l = __upclass.scene.link; const p = l.state.players.get(l.sessionId); return { exp: p.exp, level: p.level }; })()");
    await startAutoOn(pa);
    const rows = [];
    for (let i = 0; i < 12; i++) {
      await sleep(2500);
      const ownA = await pa.eval("(() => { const l = __upclass.scene.link; const p = l.state.players.get(l.sessionId); return { hp: p.hp, maxHp: p.maxHp, level: p.level }; })()");
      const rowB = await pb.eval(`(() => { const v = __upclass.party.debug().view; const m = v?.members?.find((m) => m.name === ${JSON.stringify(`ใกล้A${RUN}`)}); return m ? { hp: m.hp, maxHp: m.maxHp, level: m.level, mapId: m.mapId, online: m.online } : null; })()`);
      rows.push({ ownA, rowB });
    }
    const expB1 = await pb.eval("(() => { const l = __upclass.scene.link; const p = l.state.players.get(l.sessionId); return { exp: p.exp, level: p.level }; })()");
    await pb.shotAs("n3-party-far");
    const bad = rows.filter((r) => !r.rowB || r.rowB.maxHp <= 0 || r.rowB.level !== r.ownA.level || Math.abs(r.rowB.hp - r.ownA.hp) > r.ownA.maxHp * 0.35);
    check("n3", "ปาร์ตี้ ห่างกันเกินจอ: แถบ HP และเลเวลของ A ในปาร์ตี้ของ B ถูก · EXP แบ่งมาถึง B", joined && bad.length === 0,
      { joined, invite: !!inv, samples: rows.filter((_, i) => i % 3 === 0), mismatches: bad.slice(0, 3), expB: [expB0, expB1], distAB: Math.round(Math.hypot(far.x - a.x, far.y - a.y)) });
    // n4: A ยังสู้อยู่ B เดินเข้าไป · มอนรอบ A ใน B ต้องตรงกับใน A (เลือด ท่า ตำแหน่ง)
    const aNow = await pos(pa);
    const near = await freeNear(pb, aNow.x + 100, aNow.y, 0);
    await walkTo(pb, near.x, near.y, 90_000);
    await sleep(1500);
    const [ta, tb] = [await monsterTable(pa), await monsterTable(pb)];
    const aHere = await pos(pa);
    const diffs = [], absentInB = [];
    for (const [k, m] of Object.entries(ta)) {
      if (Math.hypot(m.x - aHere.x, m.y - aHere.y) > 700) continue;
      const o = tb[k];
      if (!o) { absentInB.push(k); continue; }
      if (o.mode !== m.mode || Math.abs(o.hp - m.hp) > 0 || Math.hypot(o.x - m.x, o.y - m.y) > 40) diffs.push({ k, A: m, B: o });
    }
    const stuckDead = Object.entries(tb).filter(([, m]) => m.mode === "dead").length;
    await pb.shotAs("n4-walk-into-fight");
    await stopAuto(pa);
    check("n4", "B เดินเข้าไปกลางการต่อสู้ของ A: มอนรอบ A ใน B ตรงกับใน A (เลือด ท่า ตำแหน่ง) ไม่มีตัวหาย", absentInB.length === 0 && diffs.length <= 1,
      { compared: Object.keys(ta).length, absentInB: absentInB.slice(0, 5), diffs: diffs.slice(0, 4), deadInB: stuckDead });
  }

  // n5 AUTO 60 วินาที (A): หาเป้าได้ตลอด ไม่ยืนนิ่งเพราะรายการสั้น
  fs.writeFileSync(path.join(OUT, `trace-${TAG}-n5.json`), JSON.stringify(await autoMinute("n5", "AUTO 60 วินาที: หาเป้าได้ตลอด ไม่ว่างนานเกิน 5 วินาที")));

  // n6 Archer (B) ยิงไกลและสกิลวง ด้วย AUTO 20 วินาที: ทุกการโดนมีตำแหน่ง (ตัวเลขขึ้น)
  await rangedStep(home);

  // n7 แผนที่เล็กและแผนที่ใหญ่: ภาพ + จำนวนมอนในสถานะ
  {
    const n = await pa.eval("__upclass.scene.link.state.monsters.size");
    await pa.shotAs("n7-minimap");
    await pa.eval("__upclass.worldMap.open()");
    await sleep(800);
    const wm = await pa.eval("__upclass.worldMap.read()");
    await pa.shotAs("n7-bigmap");
    await pa.eval("__upclass.worldMap.close()");
    check("n7", "แผนที่เล็ก/ใหญ่: ภาพ n7-minimap n7-bigmap · จำนวนมอนที่เครื่องนี้รู้", true, { monstersInState: n, bigMapLabels: wm?.labels?.length, others: wm?.others });
  }

  // n8 ค่าของตัวเอง (OWNER_FIELDS) และของอีกคน
  {
    const own = await pa.eval("(() => { const l = __upclass.scene.link; const p = l.state.players.get(l.sessionId); return { hp: p.hp, maxHp: p.maxHp, mp: p.mp, maxMp: p.maxMp, exp: p.exp, level: p.level, statPoints: p.statPoints, skillPoints: p.skillPoints, coins: p.coins }; })()");
    const hud = await pa.eval(`[...document.querySelectorAll(".hud-portrait, .hud-bars, [class*='hud']")].map((e) => e.textContent).join(" ").replace(/\\s+/g, " ").slice(0, 300)`);
    const other = await pb.eval(`(() => { const p = __upclass.scene.link.state.players.get(${JSON.stringify(sidA)}); if (!p) return null; const o = {}; for (const k of ["name", "level", "hp", "maxHp", "mp", "maxMp", "exp", "x", "y"]) o[k] = p[k]; return o; })()`);
    const bag = await pa.eval("(__upclass.view().bag ?? []).length").catch(() => null);
    const slots = await pa.eval("JSON.stringify(__upclassHud?.slots?.() ?? null).slice(0, 200)").catch(() => null);
    check("n8", "ค่าของตัวเอง (HP MP EXP แต้ม กระเป๋า ช่องลัด) มีครบ · อีกคนเห็นชื่อ เลเวล HP ไม่ว่างไม่เป็น 0", own.maxHp > 0 && own.level > 0 && !!other && other.level > 0 && other.maxHp > 0,
      { own, hudText: hud, bagItems: bag, hotbar: slots, otherSeenByB: other });
  }

  // n9 สายหลุด 5 วินาที (A ออฟไลน์) แล้วต่อใหม่: มอนและผู้เล่นกลับมาครบ ไม่ซ้ำ
  {
    const before = await pa.eval("({ m: __upclass.scene.link.state.monsters.size, p: __upclass.scene.link.state.players.size })");
    await pa.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await sleep(5000);
    await pa.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    const back = await waitFor("ต่อใหม่", () => pa.read("__upclass.scene.link.status === 'connected' && !!__upclass.predicted()"), 60_000).catch(() => false);
    await sleep(3000);
    const after = await pa.eval("({ m: __upclass.scene.link.state.monsters.size, p: __upclass.scene.link.state.players.size, sprites: __upclass.scene.monsters.size, others: __upclass.scene.others.size, dup: [__upclass.scene.__nt.maxDupM, __upclass.scene.__nt.maxDupP] })");
    const bSees = await pb.eval(`!!__upclass.scene.link.state.players.get(${JSON.stringify(sidA)}) || [...__upclass.scene.link.state.players.values()].some((p) => p.name === ${JSON.stringify(`ใกล้A${RUN}`)})`);
    await pa.shotAs("n9-after-reconnect");
    check("n9", "สายหลุด 5 วินาทีแล้วต่อใหม่: กลับมาเชื่อม มอนและผู้เล่นครบ ภาพไม่ซ้ำ", !!back && after.sprites === after.m && after.others === after.p - 1 && bSees, { before, after, reconnected: !!back, bSeesA: bSees });
  }
} catch (err) {
  if (err !== "done") check("x", "สคริปต์หยุดกลางทาง", false, String(err?.stack ?? err).slice(0, 600));
} finally {
  check("n10", "error ในหน้าเว็บ/คอนโซล (ทุกคน)", [pa, pb, pc].filter(Boolean).every((p) => p.errors.length === 0), errs());
  fs.writeFileSync(path.join(OUT, `near-${TAG}.json`), JSON.stringify(results, null, 1));
  await closeChrome(A); await closeChrome(B); if (C) await closeChrome(C);
  log(`จบ · ผ่าน ${results.filter((r) => r.ok).length}/${results.length}`);
}
