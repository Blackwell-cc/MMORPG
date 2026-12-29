// (G2.21 แชมป์ 28 ธ.ค. 2026) เล่นด้วยนิ้วในเบราว์เซอร์จำลองมือถือ (CDP touch จริง หลายนิ้ว ไม่ใช้เมาส์และคีย์บอร์ด)
// t แตะ NPC ไกล = เดินไปคุย · g เดินด้วยแป้นและหยุด · b สลับแอป/หมุนจอ/หน้าต่างเปิด ไม่ค้างเดิน · s แตะสกิลแล้วแตะช่อง และเอาออก
// v ผู้เล่นคนที่สองในแท็บใหม่: กดค้าง = เมนู ท้าประลอง แตะ ปุ่มตี และสกิลโดนคู่ · c ออกจากเมืองไปทุ่ง · a ปุ่มตีจนมอนตาย · m แตะมอน = เข้าไปตี · k เดินไปกดสกิลไป (สองนิ้ว) · d พุ่ง · p ยา · l แตะของ = เก็บ · u AUTO · z สองนิ้วซูม
// เซิร์ฟเวอร์: node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --start-map town-01 --novice-lab
// ใช้: node tools/e2e/touch-play.mjs --client http://127.0.0.1:5231 --port 2735 --out <โฟลเดอร์> --size 844x390 [--job novice|warrior|archer|mage] [--steps tgbsvcamkdpluz]
// เงียบ (--mute-audio ?mute=1) · โปรไฟล์ Chrome ใน temp ลบเมื่อจบ · ห้ามพอร์ตเกมจริง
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
const SIZE = opt("size", "844x390");
const [W, H] = SIZE.split("x").map(Number);
const DPR = Number(opt("dpr", "2"));
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-touch-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8090, 8096, 8097, 2667, 5174];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")}`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const RUN = String(Date.now()).slice(-5);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${JSON.stringify(detail)}`);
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

async function launch(name) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profileDir(name)}`, `--window-size=${W},${H}`,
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
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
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

async function waitFor(what, fn, timeoutMs = 30_000, every = 150, fatalErrors = false) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn().catch((err) => { if (fatalErrors && err?.fatal) throw err; return undefined; });
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}



/** โปรไฟล์ Chrome ใน temp ของระบบ (ไม่ใช่โฟลเดอร์ผล) · ลบเมื่อจบ */
const PROFILES = [];
function profileDir(name) {
  const base = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Temp") : os.tmpdir();
  const dir = path.join(base, `upclass-touch-${RUN}-${name}`);
  PROFILES.push(dir);
  return dir;
}

const JOB = opt("job", "novice");
const STEPS = opt("steps", "tgbsvcamkdpluz");
const has = (s) => STEPS.includes(s);

// ---------- นิ้ว ----------
const fingers = new Map();
async function touch(page, type) {
  await page.send("Input.dispatchTouchEvent", { type, touchPoints: [...fingers].map(([id, p]) => ({ id, x: p.x, y: p.y, radiusX: 8, radiusY: 8, force: 1 })) });
}
async function down(page, id, x, y) { fingers.set(id, { x, y }); await touch(page, "touchStart"); }
async function move(page, id, x, y) { fingers.set(id, { x, y }); await touch(page, "touchMove"); }
// CDP: touchEnd ยกเฉพาะนิ้วที่ใส่ในรายการ (ลองกับหน้าเปล่าแล้ว) · ว่าง = ยกทุกนิ้ว
async function up(page, id) {
  const p = fingers.get(id);
  fingers.delete(id);
  await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: fingers.size && p ? [{ id, x: p.x, y: p.y }] : [] });
}
async function tapAt(page, x, y, ms = 60) { await down(page, 9, x, y); await sleep(ms); await up(page, 9); }
async function drag(page, id, x, y, dx, dy) {
  await down(page, id, x, y);
  for (let i = 1; i <= 4; i++) { await move(page, id, x + (dx * i) / 4, y + (dy * i) / 4); await sleep(20); }
}
const T = "__upclass.scene.touch";
const button = (page, id) => page.eval(`(() => { const b = ${T}.debug().buttons.find((b) => b.id === "${id}"); return b ?? null; })()`);
const press = async (page, id, ms = 60) => {
  const b = await waitFor("ปุ่ม " + id, () => button(page, id), 5_000);
  await tapAt(page, b.x, b.y, ms);
  return b;
};
const el = (page, selector) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, text: e.textContent.trim().slice(0, 40), top: !!t && (t === e || e.contains(t)), cover: t ? t.className : null }; })()`);
const tapEl = async (page, selector) => { const e = await waitFor(selector, () => el(page, selector), 6_000); await tapAt(page, e.x, e.y); return e; };
const stick = () => ({ x: 84, y: H - 84 });
const state = (page) => page.eval("(() => { const s = __upclass.scene, p = __upclass.predicted(), sv = s.roomSelf(); return { x: Math.round(p.x), y: Math.round(p.y), sx: Math.round(sv?.x ?? 0), sy: Math.round(sv?.y ?? 0), map: s.mapId, auto: s.auto.active, walk: s.clickMove.active, target: s.clickAttack.target ?? null, dir: s.touch.dir, shown: s.touch.debug().visible }; })()");
const far = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y));
const RECORD = `(() => { const s = __upclass.scene, r = globalThis.__tp = { sends: [], hits: [], notes: [] }; const mine = new Set();
  s.link.on("action", (e) => { if (e.actorId === s.link.sessionId) mine.add(e.actionId); });
  s.link.on("hit", (h) => { if (mine.has(h.actionId)) r.hits.push({ t: performance.now(), target: h.targetId, killed: !!h.killed }); });
  const send = s.link.sendAttack; s.link.sendAttack = (m) => { const ok = send.call(s.link, m); if (ok) r.sends.push({ t: performance.now(), target: m.targetId, kind: m.kind, skill: m.skillId }); return ok; };
  const note = s.hud.notice; s.hud.notice = function (m, ...a) { r.notes.push({ t: performance.now(), m }); return note.call(this, m, ...a); }; return true; })()`;
const since = (page, t) => page.eval(`(() => { const c = (a) => a.filter((e) => e.t >= ${t}); return { sends: c(__tp.sends), hits: c(__tp.hits), notes: c(__tp.notes).map((n) => n.m) }; })()`);
const nowJs = (page) => page.eval("performance.now()");
const clearJs = 'document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")';
const inMap = (page, id, ms = 120_000) => waitFor("เข้าแมพ " + id, () => page.read(`(() => { const s = __upclass.scene; return s.mapId === "${id}" && s.transferTo === undefined && s.link.status === "connected" && !!s.touch && !!__upclass.predicted() && ${clearJs}; })()`), ms, 300);
/** จุดบนจอของพิกัดในโลก (CSS px) และเป็นผืนเกมจริงไหม */
const screenOf = (page, x, y) => page.eval(`(() => { const s = __upclass.scene, cv = s.game.canvas.getBoundingClientRect(), k = cv.width / s.scale.width, c = __upclass.screenOf(${x}, ${y}); const px = cv.left + c.x * k, py = cv.top + c.y * k; return { x: px, y: py, free: document.elementFromPoint(px, py) === s.game.canvas }; })()`);
const mobs = (page) => page.eval("(() => { const s = __upclass.scene, me = __upclass.predicted(); return __upclass.monsters().filter((m) => s.isAliveMonster(m.id)).map((m) => ({ id: m.id, x: m.x, y: m.y, d: Math.round(Math.hypot(m.x - me.x, m.y - me.y)) })).sort((a, b) => a.d - b.d); })()");
const closeAll = async (page) => { await page.eval('(() => { const s = __upclass.scene; s.keyTaps.push("ESC"); return true; })()'); await sleep(300); };
/** เดินด้วยแป้นไปหาจุด (นิ้วจริง) จนห่างไม่เกิน within */
async function stickTo(page, to, within, ms = 25_000) {
  const c = stick(), end = Date.now() + ms;
  let on = false, ok = false;
  while (Date.now() < end) {
    const p = await state(page), t = typeof to === "function" ? await to() : to;
    if (!t || Math.hypot(t.x - p.x, t.y - p.y) <= within) { ok = !!t; break; }
    const a = Math.atan2(t.y - p.y, t.x - p.x);
    if (!on) { await drag(page, 1, c.x, c.y, Math.cos(a) * 45, Math.sin(a) * 45); on = true; }
    else { const b = await page.eval(`(() => { const z = document.querySelector(".tctl-base").getBoundingClientRect(); return { x: z.x + z.width / 2, y: z.y + z.height / 2 }; })()`); await move(page, 1, b.x + Math.cos(a) * 45, b.y + Math.sin(a) * 45); }
    await sleep(120);
  }
  if (on) await up(page, 1);
  return ok;
}
/** หามอนที่ใกล้พอด้วยการเดินจริง */
async function nearMob(page, within) {
  for (let i = 0; i < 5; i++) {
    const m = (await mobs(page))[0];
    if (!m) { await sleep(1000); continue; }
    if (m.d <= within) return m;
    await page.eval(`(() => { __upclass.scene.rightClick = { x: ${m.x}, y: ${m.y} }; return true; })()`);
    await sleep(300);
    await waitFor("เดินถึง", async () => { const s = await state(page); const n = (await mobs(page))[0]; return !s.walk || (n && n.d <= within) ? true : undefined; }, 25_000).catch(() => undefined);
  }
  return (await mobs(page))[0];
}

const NAMING = "(() => { setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== 'editing') return; if (n.flow.error === 'taken') n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150); })()";
/** ผู้เล่นคนที่สองในแท็บใหม่ (คู่ประลอง) */
async function rivalPage(br, label) {
  // หน้าต่างของตัวเอง: แท็บที่สองในหน้าต่างเดียวทำให้แท็บแรกหยุดวาด
  const top = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json(), bs = new WebSocket(top.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (bs.addEventListener("open", resolve, { once: true }), bs.addEventListener("error", reject, { once: true })));
  const made = new Promise((resolve) => bs.addEventListener("message", (e) => resolve(JSON.parse(e.data)), { once: true }));
  bs.send(JSON.stringify({ id: 1, method: "Target.createTarget", params: { url: "about:blank", newWindow: true } }));
  const id = (await made).result.targetId;
  bs.close();
  const t = (await (await fetch(`http://127.0.0.1:${br.debugPort}/json/list`)).json()).find((x) => x.id === id);
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const p = new Page(ws);
  await p.send("Page.enable");
  await p.send("Runtime.enable");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 640, height: 360, deviceScaleFactor: 1, mobile: false });
  await p.send("Page.addScriptToEvaluateOnNewDocument", { source: NAMING });
  await p.send("Page.navigate", { url: CLIENT + "/?" + new URLSearchParams({ mute: "1", touch: "1", port: String(GAME_PORT), slot: "tpb" + JOB + RUN, name: label }) });
  await inMap(p, "town-01", 170_000);
  await p.eval('(() => { const s = __upclass.scene; s.link.sendNoviceLab({ requestId: s.newRequestId(), action: "to10" }); return true; })()');
  return p;
}

async function main() {
  const br = await launch(JOB);
  const { page } = br;
  const name = (s) => `${JOB}-${s}`;
  try {
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: NAMING });
    await page.send("Page.navigate", { url: CLIENT + "/?" + new URLSearchParams({ mute: "1", port: String(GAME_PORT), slot: "tp" + JOB + RUN, name: "Tp" + RUN.slice(-4) }) });
    await inMap(page, "town-01", 170_000);
    await sleep(1500);
    await page.eval(RECORD);
    const dbg = await page.eval(`(() => { const d = ${T}.debug(); return { visible: d.visible, touch: document.documentElement.dataset.touch, coarse: matchMedia("(pointer: coarse)").matches, viewport: document.querySelector("meta[name=viewport]").content, w: innerWidth, h: innerHeight, buttons: d.buttons.map((b) => [b.id, Math.round(b.x), Math.round(b.y), Math.round(b.w)]) }; })()`);
    await page.shot(name("town"));
    const off = dbg.buttons.filter(([, x, y, w]) => w < 44 || x - w / 2 < 0 || y - w / 2 < 0 || x + w / 2 > dbg.w || y + w / 2 > dbg.h);
    check("1", "จอสัมผัสเปิดปุ่มเอง ทุกปุ่มอยู่ในจอและ ≥ 44 px", dbg.visible && dbg.touch === "1" && dbg.w === W && !off.length, dbg);

    if (has("t")) {
      const n = await page.eval('(() => { const s = __upclass.scene, me = __upclass.predicted(); return s.npcs.filter((n) => n.role !== "ambient").map((n) => ({ id: n.id, x: n.x, y: n.y, d: Math.round(Math.hypot(n.x - me.x, n.y - me.y)) })).sort((a, b) => a.d - b.d); })()');
      let hit;
      // แนวตั้งจอแคบ: เดินเข้าไปอีกนิดให้ NPC อยู่ในจอ
      const near = n.filter((c) => c.d > 150)[0];
      if (near && !(await screenOf(page, near.x, near.y - 30)).free) { await stickTo(page, near, 190); await sleep(400); }
      for (const c of n.filter((c) => c.d > 150)) { const at = await screenOf(page, c.x, c.y - 30); if (at.free) { hit = { ...c, at }; break; } }
      if (!hit) check("t", "แตะ NPC ไกล เดินไปคุย", false, { why: "ไม่มี NPC ไกลบนจอ", n });
      else {
        await tapAt(page, hit.at.x, hit.at.y);
        await sleep(250);
        const walking = await state(page);
        const open = await waitFor("กล่องคุย", () => page.read("(() => { const s = __upclass.scene; return !!(s.talk?.isOpen || s.shop || s.storageWin?.isOpen || s.board?.isOpen || document.querySelector('dialog[open]')); })()"), 20_000).catch(() => false);
        await sleep(400);
        const st = await state(page);
        await page.shot(name("talk"));
        check("t", "แตะ NPC ไกล = เดินไปเองแล้วเปิดคุย และปุ่มบนจอซ่อน", open && !st.shown, { npc: hit.id, d: hit.d, walking: walking.walk, shown: st.shown });
        for (let i = 0; i < 4; i++) await closeAll(page);
      }
    }
    if (has("g")) {
      const a = await state(page), c = stick();
      const moves = [];
      for (const [dx, dy] of [[45, 0], [0, 45], [-45, 0], [0, -45]]) {
        const p = await state(page);
        await drag(page, 1, c.x, c.y, dx, dy);
        await sleep(700);
        const q = await state(page);
        await up(page, 1);
        await sleep(350);
        const r = await state(page);
        await sleep(300);
        const e = await state(page);
        moves.push({ dir: [dx, dy], went: [q.x - p.x, q.y - p.y], drift: far(r, e), gap: Math.round(Math.hypot(e.x - e.sx, e.y - e.sy)) });
      }
      const good = moves.filter((m) => m.went[0] * m.dir[0] + m.went[1] * m.dir[1] > 45 * 40).length;
      const st = await page.eval("({ scroll: [scrollX, scrollY], zoom: visualViewport.scale })");
      check("g", "แป้นเดินไปตามทิศที่ลาก ปล่อยแล้วหยุด ตรงกับเซิร์ฟเวอร์ หน้าไม่เลื่อน", good >= 3 && moves.every((m) => m.drift <= 3 && m.gap <= 6) && !st.scroll[0] && !st.scroll[1] && st.zoom === 1, { start: a, moves, ...st });
    }
    if (has("b")) {
      const c = stick(), out = {};
      const stopped = async (label, act, undo) => {
        await drag(page, 1, c.x, c.y, 45, 0);
        await sleep(250);
        const before = (await state(page)).dir;
        await act();
        await sleep(250);
        const x = await state(page);
        await sleep(350);
        const y = await state(page);
        out[label] = { before: before.x, dir: y.dir, drift: far(x, y) };
        fingers.clear();
        await page.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }).catch(() => undefined);
        await undo?.();
        await sleep(400);
      };
      await stopped("blur", () => page.eval("window.dispatchEvent(new Event('blur'))"));
      await stopped("hidden", () => page.eval("document.dispatchEvent(new Event('visibilitychange'))"));
      await stopped("cancel", async () => { fingers.clear(); await page.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }); });
      await stopped("window", () => page.eval("(__upclass.scene.hud.openBag(), true)"), async () => { const x = await page.eval('(() => { for (const e of document.querySelectorAll(".d2-close")) { const r = e.getBoundingClientRect(); if (r.width > 10 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".d2-close") === e) return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; } return null; })()'); if (x) await tapAt(page, x.x, x.y); await waitFor("ปิดกระเป๋า", async () => (await state(page)).shown, 5_000); });
      await stopped("rotate", () => page.send("Emulation.setDeviceMetricsOverride", { width: H, height: W, deviceScaleFactor: DPR, mobile: true }), async () => { await sleep(500); await page.shot(name("rotated")); await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: true }); await sleep(600); });
      for (let i = 0; i < 3 && !(await state(page)).shown; i++) await closeAll(page);
      check("b", "สลับแอป นิ้วหลุด เปิดหน้าต่าง หมุนจอ ระหว่างเดิน = หยุดทันที", Object.values(out).every((v) => v.before === 1 && v.dir.x === 0 && v.drift <= 3) && (await state(page)).shown, out);
    }
    // เลเวล 10 แต้มสกิล (ห้องทดลองมือใหม่ของเซิร์ฟเวอร์ทดสอบ)
    await page.eval('(() => { const s = __upclass.scene; s.link.sendNoviceLab({ requestId: s.newRequestId(), action: "to10" }); return true; })()');
    await waitFor("Lv.10", () => page.read("(() => { const s = __upclass.scene; return s.link.state.players.get(s.link.sessionId).level >= 10; })()"), 15_000);
    if (JOB !== "novice") {
      await page.eval("__upclass.scene.classPath.press()");
      await waitFor("คุยครูแล้ว", async () => { if (await page.read("__upclass.scene.classPath?.talked === true")) return true; if (await page.eval("(() => { const s = __upclass.scene; return !s.clickMove.active && !s.autoWalk.autoWalking && !s.talk?.isOpen; })()")) await page.eval("__upclass.scene.classPath.press()"); return undefined; }, 60_000, 800);
      await closeAll(page);
      await page.eval('(() => { const s = __upclass.scene; s.link.sendChangeJob({ requestId: s.newRequestId(), jobId: "' + JOB + '" }); return true; })()');
      await waitFor("เปลี่ยนเป็น " + JOB, () => page.read('__upclass.scene.noviceGrowth?.jobId === "' + JOB + '"'), 20_000);
      await sleep(3500);
      await closeAll(page);
    }
    if (has("s")) {
      const id = { novice: "novice.push" }[JOB];
      if (id) { await page.eval('(__upclass.scene.growthReq.requestLearn({ "' + id + '": 1 }), true)'); await waitFor("เรียนสกิล", () => page.read('(__upclass.scene.knownSkillRanks?.["' + id + '"] ?? 0) > 0'), 8_000).catch(() => undefined); }
      await page.eval('(() => { const h = __upclass.scene.hud; h.pressMenu(1); return true; })()');
      await sleep(900);
      // อาชีพใหม่ยังไม่มีสกิล: เรียนด้วยนิ้วเหมือนผู้เล่น แตะสกิล → วางแต้ม → ยืนยัน
      const learn = { id: null };
      if (JOB !== "novice") {
        const tapText = async (re) => {
          const p = await page.eval('(() => { for (const b of document.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (!b.disabled && ' + re + '.test(b.textContent.trim()) && r.width > 10 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("button") === b) return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: r.height, text: b.textContent.trim() }; } return null; })()');
          if (p) await tapAt(page, p.x, p.y);
          await sleep(500);
          return p && { text: p.text, h: Math.round(p.h) };
        };
        learn.id = await page.eval('(() => { for (const n of document.querySelectorAll(".skw-node[data-skill]")) if (n.dataset.state === "ready" && n.getClientRects().length && /กดใช้/.test(n.parentElement.textContent + n.textContent)) { n.scrollIntoView({ block: "center", inline: "center" }); return n.dataset.skill; } return null; })()');
        await sleep(300);
        if (learn.id) await tapEl(page, '.skw-node[data-skill="' + learn.id + '"]');
        await sleep(400);
        learn.states = await page.eval('[...new Set([...document.querySelectorAll(".skw-node[data-skill]")].map((n) => n.dataset.state))]');
        learn.stripEarly = await page.eval('(() => { const t = document.querySelector(".tslots"); return !!t && !t.hidden; })()');
        learn.plus = await tapText("/วางแต้ม/");
        learn.ok = await tapText("/^ยืนยันอัปสกิล/");
        learn.rank = await waitFor("เรียนสกิล", () => page.read('(__upclass.scene.knownSkillRanks?.["' + learn.id + '"] ?? 0)'), 8_000).catch(() => 0);
        await sleep(400);
        // ค่าของระดับนี้และระดับถัดไปต้องเห็นเหนือปุ่มโดยไม่ต้องเลื่อน
        learn.seen = await page.eval('(() => { const d = [...document.querySelectorAll(".skw-detail")].find((e) => e.getClientRects().length); const v = d?.querySelector(".skw-levels :is(.skw-value,.mage-compare)")?.getBoundingClientRect(), b = d?.querySelector(".skw-up")?.getBoundingClientRect(); return !!v && !!b && v.height > 10 && (Math.abs(v.left - b.left) > innerWidth / 2 || v.bottom <= b.top + 1); })()');
        await page.shot(name("learned"));
      }
      const pick = await page.eval(`(() => { const want = ${JSON.stringify(id ?? null)}; for (const n of document.querySelectorAll(".skw-node[data-skill]")) { if ((want ? n.dataset.skill === want : n.dataset.state === "learned") && n.getClientRects().length) { n.scrollIntoView({ block: "center", inline: "center" }); return n.dataset.skill; } } return null; })()`);
      await sleep(300);
      await page.shot(name("skills"));
      const node = pick && (await tapEl(page, '.skw-node[data-skill="' + pick + '"]'));
      await sleep(400);
      await page.shot(name("skill-pick"));
      const slotOf = (k) => page.eval('(() => { const e = __upclass.scene.potions.slots.entry("' + k + '"); return e ? e.skillId ?? e.id ?? e.itemTypeId ?? e.kind : null; })()');
      const size = await el(page, '[data-touch-slot="3"]');
      if (size) await tapEl(page, '[data-touch-slot="3"]');
      await sleep(300);
      const put = await slotOf("3");
      const covered = await page.eval('(() => { const t = document.querySelector(".tslots")?.getBoundingClientRect(); return [...document.querySelectorAll("button")].filter((b) => /ยืนยัน|วางแต้ม|ล้างแผน/.test(b.textContent) && b.getClientRects().length && !b.closest(".tslots")).filter((b) => { const r = b.getBoundingClientRect(); return t && r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top; }).map((b) => b.textContent.trim()); })()');
      await page.shot(name("skill-put"));
      if (node) await tapEl(page, '.skw-node[data-skill="' + pick + '"]').catch(() => undefined);
      await sleep(300);
      if (size) await tapEl(page, '[data-touch-slot="3"]');
      await sleep(300);
      const out = await slotOf("3");
      if (node) await tapEl(page, '.skw-node[data-skill="' + pick + '"]').catch(() => undefined);
      await sleep(300);
      if (size) await tapEl(page, '[data-touch-slot="2"]');
      await sleep(300);
      check("s", "แตะสกิลแล้วแตะช่อง 3 = วาง · แตะซ้ำ = เอาออก · วางช่อง 2", !!put && put !== out && !out && !covered.length && learn.seen !== false && !!(await slotOf("2")), { learn, pick, covered, node, size, put, out, slot2: await slotOf("2") });
      for (let i = 0; i < 4 && !(await state(page)).shown; i++) { await page.eval('(() => { const h = __upclass.scene.hud; if (h.windowOpen()) h.pressMenu(1); return true; })()'); await sleep(300); if (!(await state(page)).shown) await closeAll(page); }
    }
    if (has("v")) try {
      const label = "Rv" + RUN.slice(-4), b = await rivalPage(br, label);
      await sleep(1500);
      const rival = await waitFor("เห็นคู่", () => page.read('(() => { for (const [id, p] of __upclass.scene.link.state.players) if (p.name === "' + label + '") return id; })()'), 20_000);
      const at = () => page.eval('(() => { const r = __upclass.scene.others.get("' + rival + '"); return r && { x: r.rx, y: r.ry }; })()');
      const hp = () => page.eval('(() => { const d = __upclass.scene.social.duel; return d ? d.spar.fighters.find((f) => f.sid === "' + rival + '").hp : null; })()');
      // ไปยืนข้างคู่ ห่างพอให้แตะโดนคู่ ไม่โดนตัวเอง
      for (const [dx, dy] of [[130, 0], [-130, 0], [0, 130], [0, -130]]) {
        const r = await waitFor("คู่บนฉาก", at, 15_000);
        await page.eval(`(() => { __upclass.scene.rightClick = { x: ${r.x + dx}, y: ${r.y + dy} }; return true; })()`);
        await sleep(400);
        await waitFor("เดินถึงคู่", async () => !(await state(page)).walk, 15_000).catch(() => undefined);
        await sleep(400);
        const m = await state(page), d = Math.hypot(r.x - m.x, r.y - m.y);
        if (d > 80 && d < 190 && (await screenOf(page, r.x, r.y - 30)).free) break;
      }
      const r1 = await at(), s1 = await screenOf(page, r1.x, r1.y - 30);
      await tapAt(page, s1.x, s1.y, 650);
      await sleep(300);
      await page.shot(name("player-menu"));
      const menu = !!(await el(page, ".frd-pop [data-id=duel]"));
      if (menu) await tapEl(page, ".frd-pop [data-id=duel]");
      await waitFor("คำท้า", () => b.eval('(() => { const a = document.querySelector(".peer-card [data-action=accept]"); if (!a) return false; a.click(); return true; })()'), 10_000);
      await waitFor("วงประลอง", () => page.read('!!document.querySelector(".spar-ring")'), 10_000);
      await sleep(500);
      const shownIn = (await state(page)).shown;
      await waitFor("เริ่มสู้", () => page.read("(() => { const d = __upclass.scene.social.duel; return d && d.now >= d.spar.start; })()"), 12_000);
      await sleep(300);
      const full = await hp(), t = await nowJs(page), c = stick(), hits = {};
      const fell = async (from) => await waitFor("เลือดคู่ลด", async () => { const h = await hp(); return h === null ? "จบ" : h < from ? h : undefined; }, 10_000).catch(() => "ไม่ลด");
      // ถอยไปด้านข้าง คู่ยังอยู่กลางจอ (เดินขึ้นแล้วคู่ไปอยู่หลังกล่องแชต นิ้วไปโดนแชตแทน)
      const pause = async () => { const m = await state(page), r = await at(); await drag(page, 1, c.x, c.y, (r?.x ?? m.x) <= m.x ? 45 : -45, 0); await sleep(300); await up(page, 1); await sleep(700); return hp(); };
      // สกิลก่อน อาชีพแรง ๆ ล้มคู่ได้ในสองสามที
      const skill = (await button(page, "skill1")) ? await press(page, "skill1") : null;
      hits.skill = await fell(full);
      await page.shot(name("duel"));
      let before = await pause();
      if (before !== null) {
        const p2 = await at(), s2 = await screenOf(page, p2.x, p2.y - 30);
        const look = () => page.eval('(() => { const s = __upclass.scene, me = s.selfPos(), r = s.others.get(s.rivalId); return { rivalId: !!s.rivalId, peaceful: s.peaceful, auto: s.auto.active, pose: s.selfPose.kind, blocked: s.touchBlocked(), lock: !!s.rangedLock, chase: !!s.clickAttack.target, d: r && Math.round(Math.hypot(r.rx - me.x, r.ry - me.y)), cands: [...s.targetCandidates()].map((t) => t.alive), ready: Math.round(s.rangedReady - s.serverNow), walk: s.clickMove.active }; })()');
        hits.at = [Math.round(s2.x), Math.round(s2.y), s2.free];
        hits.look0 = await look();
        await tapAt(page, s2.x, s2.y);
        await sleep(150);
        hits.look1 = await look();
        await page.shot(name("duel-tap"));
        hits.locked = (await page.eval("__upclass.scene.clickAttack.target ?? __upclass.scene.rangedLock ?? null")) === rival;
        hits.tap = await fell(before);
        before = await pause();
      }
      if (before !== null) { await press(page, "attack"); hits.button = await fell(before); }
      await sleep(400);
      const log2 = await since(page, t);
      const only = log2.sends.filter((x) => x.target).every((x) => x.target === rival);
      const skillSent = log2.sends.some((x) => x.kind === "skill");
      await b.eval('(document.querySelector("[data-spar=leave]")?.click(), true)').catch(() => undefined);
      await waitFor("จบประลอง", () => page.read('!document.querySelector(".spar-ring")'), 75_000).catch(() => undefined);
      // คู่ล้มก่อนครบสามแบบ = แบบที่เหลือไม่มีค่าในผล (บอกตรง ๆ ว่าไม่ได้ลอง)
      check("v", "กดค้างผู้เล่น = เมนู · ประลอง: สกิล แตะคู่ และปุ่มตี โดนคู่ประลอง", menu && shownIn && skillSent && only && hits.locked !== false && ![hits.skill, hits.tap, hits.button].includes("ไม่ลด"),
        { menu, hidden: await page.eval("document.hidden"), shownIn, full, hits, skill: !!skill, skillSent, only, sends: log2.sends.length, notes: log2.notes.slice(0, 4) });
      await b.send("Page.navigate", { url: "about:blank" }).catch(() => undefined);
      await sleep(500);
    } catch (err) {
      await page.shot(name("duel-error")).catch(() => undefined);
      check("v", "ประลองสองคน", false, String(err?.message ?? err).slice(0, 300));
    }
    if (has("c")) {
      for (let i = 0; i < 4 && !(await state(page)).shown; i++) await closeAll(page);
      const ok = await page.eval('__upclass.scene.worldMap.onTravel(["town-01", "meadow-01"])');
      const went = await inMap(page, "meadow-01", 90_000).catch(() => false);
      await sleep(1500);
      const st = await state(page);
      check("c", "ออกจากเมืองไปทุ่ง ปุ่มกลับมาหลังจอโหลด", !!ok && !!went && st.shown && st.dir.x === 0, st);
      await page.shot(name("field"));
    }
    if (has("a")) {
      const m = await nearMob(page, 300), t = await nowJs(page);
      const b = await press(page, "attack");
      await sleep(400);
      await page.shot(name("attack"));
      const dead = await waitFor("มอนตาย", async () => (await since(page, t)).hits.some((h) => h.killed) || undefined, 25_000).catch(() => false);
      const s = await since(page, t);
      check("a", "แตะปุ่มตีครั้งเดียว วิ่งไปตีมอนใกล้สุดจนตาย", dead, { near: m, button: [b.x, b.y], sends: s.sends.length, hits: s.hits.length, targets: [...new Set(s.hits.map((h) => h.target))].length, notes: s.notes.slice(0, 3) });
      const t2 = await nowJs(page);
      const b2 = await button(page, "attack");
      await nearMob(page, 300);
      await down(page, 2, b2.x, b2.y);
      const two = await waitFor("ตายสองตัว", async () => ((await since(page, t2)).hits.filter((h) => h.killed).length >= 2) || undefined, 40_000).catch(() => false);
      await up(page, 2);
      check("a2", "กดปุ่มตีค้าง = ไปตัวถัดไปเอง", two, { killed: (await since(page, t2)).hits.filter((h) => h.killed).length });
    }
    if (has("m")) {
      let hit;
      for (let i = 0; i < 6 && !hit; i++) {
        for (const m of await mobs(page)) { if (m.d < 60) continue; const at = await screenOf(page, m.x, m.y - 20); if (at.free) { hit = { ...m, at }; break; } }
        if (hit) break;
        // ชิดตัวเกินไป (ตัวเราบัง) ถอยหนึ่งก้าว · ไกลเกินจอ เดินเข้าไป
        if (((await mobs(page))[0]?.d ?? 999) < 60) { const c = stick(); await drag(page, 1, c.x, c.y, 0, 45); await sleep(500); await up(page, 1); await sleep(300); } else await nearMob(page, 150);
      }
      const t = await nowJs(page);
      if (hit) await tapAt(page, hit.at.x, hit.at.y);
      await sleep(200);
      const st = await state(page);
      const lock = st.target ?? (await page.eval("__upclass.scene.rangedLock ?? null"));
      const first = hit && (await waitFor("โดนมอน", async () => (await since(page, t)).hits[0], 15_000, 80).catch(() => undefined));
      check("m", "แตะมอน = ล็อกและเข้าไปตี", !!first && !!lock, { hit, locked: lock, first, near: (await mobs(page)).slice(0, 3).map((m) => m.d) });
      await waitFor("จบสู้", async () => ((await state(page)).target ? undefined : true), 20_000).catch(() => undefined);
    }
    if (has("k")) {
      await waitFor("มานา", () => page.read("(__upclass.scene.knownMp ?? 0) >= 12"), 30_000).catch(() => undefined);
      await nearMob(page, 140);
      const b = await button(page, "skill1"), c = stick(), t = await nowJs(page), p = await state(page);
      await page.eval('(() => { window.__ups = []; for (const t of ["pointerdown", "pointerup", "pointercancel"]) window.addEventListener(t, (e) => __ups.push([t, e.pointerId, String(e.target.className || e.target.tagName)]), true); return true; })()');
      await drag(page, 1, c.x, c.y, 0, 45);
      await sleep(150);
      await down(page, 2, b.x, b.y);
      await sleep(90);
      const both = await state(page);
      await page.shot(name("two-fingers"));
      await up(page, 2);
      await sleep(400);
      const still = await state(page), ups = await page.eval("window.__ups");
      await up(page, 1);
      await sleep(300);
      const s = await since(page, t);
      check("k", "เดินด้วยนิ้วซ้ายพร้อมกดสกิลนิ้วขวา เดินไม่หลุด", s.sends.some((x) => x.kind === "skill") && ups.filter((u) => u[0] === "pointerup").length === 1 && both.dir.y === 1 && still.dir.y === 1 && far(p, still) > 40, { key: b.key, sends: s.sends, ups, both: both.dir, still: still.dir, moved: far(p, still), notes: s.notes.slice(0, 3) });
    }
    if (has("d")) {
      const c = stick();
      await sleep(1200);
      await drag(page, 1, c.x, c.y, -45, 0);
      await sleep(200);
      const n = await page.eval("__upclass.scene.dashLog.filter((d) => d.sent && !d.rejected).length");
      const p = await state(page);
      await press(page, "dash");
      await sleep(300);
      const q = await state(page);
      const n2 = await page.eval("__upclass.scene.dashLog.filter((d) => d.sent && !d.rejected).length");
      const cd = await button(page, "dash");
      await page.shot(name("dash"));
      await up(page, 1);
      check("d", "ปุ่มพุ่ง พุ่งไปทางที่ลากแป้น", n2 === n + 1, { from: [p.x, p.y], to: [q.x, q.y], cls: cd.cls });
    }
    if (has("p")) {
      const b = await button(page, "potion1");
      const before = await page.eval(`(() => { const s = __upclass.scene; return { hp: s.link.state.players.get(s.link.sessionId).hp, log: s.potions.useLog?.length ?? null, slots: ${T}.debug().buttons.filter((b) => b.id.startsWith("potion")).map((b) => b.key ?? null) }; })()`);
      const t = await nowJs(page);
      if (b) await tapAt(page, b.x, b.y);
      await sleep(700);
      const after = await page.eval("(() => { const s = __upclass.scene; return { hp: s.link.state.players.get(s.link.sessionId).hp, log: s.potions.useLog?.length ?? null }; })()");
      check("p", "ปุ่มยากดแล้วส่งใช้ยา (หรือบอกเหตุผล)", !!b?.key && (after.log > before.log || (await since(page, t)).notes.length > 0), { before, after, notes: (await since(page, t)).notes });
      if (b?.key) { await down(page, 2, b.x, b.y); await sleep(700); await page.shot(name("hold-potion")); await up(page, 2); }
      const k = await button(page, "skill1");
      await down(page, 2, k.x, k.y); await sleep(700); await page.shot(name("hold-skill"));
      const tip = await page.eval("document.querySelector('.ahud-tip.touch')?.textContent ?? null");
      await up(page, 2);
      await sleep(100);
      check("h", "กดค้างสกิล = กล่องรายละเอียด ปล่อยแล้วหาย", !!tip && (await page.eval("!document.querySelector('.ahud-tip.touch')")), { tip });
    }
    if (has("l")) {
      const drops = () => page.eval("(() => { const s = __upclass.scene, me = __upclass.predicted(), out = []; s.link.state.drops?.forEach((d, id) => out.push({ id, x: d.x, y: d.y, d: Math.round(Math.hypot(d.x - me.x, d.y - me.y)) })); return out.sort((a, b) => a.d - b.d); })()");
      let d, at;
      for (let i = 0; i < 8 && !d; i++) {
        for (const x of await drops()) { if (x.d < 70) continue; at = await screenOf(page, x.x, x.y); if (at.free) { d = x; break; } }
        if (d) break;
        await nearMob(page, 260);
        const t = await nowJs(page);
        await press(page, "attack");
        await waitFor("มอนตาย", async () => (await since(page, t)).hits.some((h) => h.killed) || undefined, 20_000).catch(() => undefined);
        await sleep(500);
        const near = (await drops())[0];
        if (near && near.d < 130) { await stickTo(page, { x: near.x + 220, y: near.y }, 40, 3_000); }
      }
      if (!d) check("l", "แตะของ = เก็บ", false, "ไม่มีของตกให้แตะ");
      else {
        await tapAt(page, at.x, at.y);
        const got = await waitFor("เก็บได้", async () => ((await drops()).some((x) => x.id === d.id) ? undefined : true), 12_000).catch(() => false);
        check("l", "แตะของบนพื้น = เดินไปเก็บ", got, d);
      }
    }
    if (has("u")) {
      await press(page, "auto");
      await sleep(600);
      const on = await state(page);
      await page.shot(name("auto"));
      const c = stick();
      await drag(page, 1, c.x, c.y, 45, 0);
      await sleep(250);
      const after = await state(page);
      await up(page, 1);
      check("u", "ปุ่ม AUTO เริ่มล่า · ลากแป้นเดิน = กลับมาควบคุมเอง", on.auto && !after.auto, { on: on.auto, after: after.auto });
      const b = await button(page, "auto");
      await down(page, 2, b.x, b.y); await sleep(700); await up(page, 2); await sleep(300);
      const open = await page.eval("__upclass.scene.auto.open");
      await page.shot(name("auto-settings"));
      check("u2", "กดค้าง AUTO = หน้าตั้งค่า", open && !(await state(page)).shown, { open });
      await page.eval("(document.querySelector('dialog[open]')?.close(), true)");
      await sleep(400);
      if (await page.eval("__upclass.scene.auto.open")) await closeAll(page);
    }
    if (has("z")) {
      const zoom = () => page.eval("__upclass.scene.cameraZoom.percent");
      const a = await zoom(), y = Math.round(H * 0.4), x = Math.round(W / 2);
      const free = await page.eval(`[document.elementFromPoint(${x - 30}, ${y}), document.elementFromPoint(${x + 30}, ${y})].every((e) => e === __upclass.scene.game.canvas)`);
      await down(page, 1, x - 30, y); await down(page, 2, x + 30, y);
      for (let i = 1; i <= 4; i++) { await move(page, 1, x - 30 - i * 12, y); await move(page, 2, x + 30 + i * 12, y); await sleep(30); }
      await up(page, 1); await up(page, 2);
      await sleep(200);
      const b = await zoom();
      check("z", "สองนิ้วกาง = ซูมกล้องของเกม ไม่ใช่ซูมหน้าเว็บ", b > a && (await page.eval("visualViewport.scale")) === 1, { free, a, b });
    }
  } catch (err) {
    check("x", "สคริปต์จบโดยไม่ล้ม", false, String(err?.stack ?? err).slice(0, 600));
    await page.shot(name("error")).catch(() => undefined);
  }
  log("ข้อผิดพลาดในหน้า", JSON.stringify([...new Set(page.errors)].slice(0, 8)));
  await closeChrome(br);
  for (const d of PROFILES) for (let i = 0; i < 5; i++) { try { fs.rmSync(d, { recursive: true, force: true }); break; } catch { await sleep(500); } }
  const bad = results.filter((r) => !r.ok);
  fs.writeFileSync(path.join(OUT, `${JOB}-${SIZE}.json`), JSON.stringify(results, null, 1));
  log(`จบ ${JOB} ${SIZE}: ผ่าน ${results.length - bad.length}/${results.length}${bad.length ? " · ไม่ผ่าน " + bad.map((r) => r.id).join(" ") : ""}`);
  process.exitCode = bad.length ? 1 : 0;
}
await main();
