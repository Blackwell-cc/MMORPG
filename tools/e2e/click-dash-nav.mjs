// (G2.16 G2.17 G12.25 แชมป์ 26 ธ.ค. 2026) ลองในเบราว์เซอร์จริง: พุ่งแล้วนำทาง/AUTO ไปต่อ · คลิกซ้ายวิ่งไปตีมอน · นำทางกับ AUTO ไม่ทำงานพร้อมกัน
// อาชีพเดียวต่อครั้ง (--job novice|warrior|archer|mage) เมาส์และปุ่มจริง (คลิก Shift Z W) กับเซิร์ฟเวอร์ทดสอบและเซฟทิ้งได้
// q  นำทางเควสไปครูนาเดียในเมือง กด Shift ทุกครั้งที่พร้อม: ไม่หยุด ถึงแล้วเปิดคุย
// j  เดินทางเมือง → ทุ่งจากแผนที่โลก กด Shift ระหว่างทาง: ข้ามแมพสำเร็จ
// m  คลิกซ้ายมอนไกล: วิ่งไปเอง ตีซ้ำจนตาย · e คลิกพื้นว่าง: เหวี่ยง/ยิงหนึ่งครั้ง ไม่เดิน · w วิ่งอยู่กด W = เลิก
// r  คลิกมอนอีกฝั่งลำธาร: วิ่งอ้อมไปถึงแล้วตี · a AUTO + Shift: AUTO ไม่หยุด · n AUTO → เดินทาง: AUTO หยุดก่อน (หน้าต่าง AUTO เปิดอยู่ด้วย)
// z  เดินทางอยู่กด Z: หยุดเดินทาง AUTO เปิด · ทุกเฟรม: นำทางกับ AUTO ไม่เปิดพร้อมกัน · p หลังพุ่งไม่ถูกเซิร์ฟเวอร์ดึงกลับ
// เซิร์ฟเวอร์: node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --start-map town-01 --novice-lab
// ใช้: node tools/e2e/click-dash-nav.mjs --client http://127.0.0.1:5231 --port 2735 --out <โฟลเดอร์> --job archer [--steps qjmewranz]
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
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-click-dash-${Date.now()}`)));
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
  const dir = path.join(base, `upclass-cdn-${RUN}-${name}`);
  PROFILES.push(dir);
  return dir;
}

const JOB = opt("job", "warrior");
const STEPS = opt("steps", "qjmewranz");
const RANGED = JOB === "archer" || JOB === "mage";
const NAV = '(() => { const s = __upclass.scene; return !!(s.journey || s.autoWalk.autoWalking || s.mainWalkActive || s.questNav.isWalking("class") || s.questNav.isWalking("main")); })()';

/** บันทึกทุกเฟรม: ตำแหน่งที่วาด ค่าต่างกับเซิร์ฟเวอร์ และนำทาง/AUTO · บันทึกคำสั่งตีและผล */
const RECORD = `(() => { const s = __upclass.scene, r = globalThis.__cdn = { f: [], sends: [], hits: [], acts: [], notes: [], both: 0 };
  const mine = new Set(), sid = () => s.link.sessionId;
  s.link.on("action", (e) => { if (e.actorId === sid()) { mine.add(e.actionId); r.acts.push({ t: performance.now(), target: e.targetId, move: e.moveId }); } });
  s.link.on("hit", (h) => { if (mine.has(h.actionId)) r.hits.push({ t: performance.now(), target: h.targetId, killed: !!h.killed }); });
  const send = s.link.sendAttack; s.link.sendAttack = (m) => { const ok = send.call(s.link, m); if (ok) r.sends.push({ t: performance.now(), target: m.targetId, kind: m.kind }); return ok; };
  const note = s.hud.notice; s.hud.notice = function (m, ...a) { r.notes.push({ t: performance.now(), m }); return note.call(this, m, ...a); };
  const step = () => { requestAnimationFrame(step); const p = __upclass.predicted(); if (!p || s.transferTo) return;
    const now = performance.now(), nav = !!(s.journey || s.autoWalk.autoWalking), auto = s.auto.active;
    if (nav && auto) r.both++;
    const sv = s.roomSelf(); r.f.push({ t: now, x: p.x, y: p.y, sx: sv?.x, sy: sv?.y, err: s.lastReconcile.errPx, d: s.dash.dashing(now), map: s.mapId, walk: s.clickMove.active }); if (r.f.length > 60000) r.f.shift(); };
  requestAnimationFrame(step); return true; })()`;

const clearJs = 'document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")';
const inMap = (page, id, ms = 120_000) => waitFor("เข้าแมพ " + id, () => page.read(`(() => { const s = __upclass.scene; return s.mapId === "${id}" && s.transferTo === undefined && s.link.status === "connected" && !!__upclass.predicted() && ${clearJs}; })()`), ms, 200);
const shift = (page) => page.key("ShiftLeft", "Shift", 16);
const dashReady = "(() => { const s = __upclass.scene; return s.dash.ready(performance.now()) && !s.dash.dashing(performance.now()); })()";
const dashes = (page) => page.read("__upclass.scene.dashLog.filter((d) => d.sent && !d.rejected).length");
/** กด Shift ทุกครั้งที่พร้อมจน done จริง */
async function dashUntil(page, done, ms) {
  const end = Date.now() + ms;
  let n = 0, last = 0;
  while (Date.now() < end) {
    if (await page.eval(done).catch(() => false)) return { ok: true, dashes: n };
    if (Date.now() - last > 900 && (await page.eval(dashReady).catch(() => false))) { await shift(page); last = Date.now(); n++; }
    await sleep(120);
  }
  return { ok: false, dashes: n };
}
/** มอนที่ยังอยู่และเห็นบนจอ ไม่ถูกหน้าต่างบัง ห่าง min–max · river = ต้องมีลำธารคั่น */
const pick = (page, min, max, river = false) => page.eval(`(async () => { const { waterBetween } = await import("/src/logic/auto-water.ts"); const s = __upclass.scene, me = __upclass.predicted(), w = waterBetween(s.mapId);
  const cv = s.game.canvas.getBoundingClientRect(), k = cv.width / s.game.canvas.width; let best = null;
  for (const m of __upclass.monsters()) { if (!s.isAliveMonster(m.id)) continue; const d = Math.hypot(m.x - me.x, m.y - me.y); if (d < ${min} || d > ${max} || !!w?.(me, m) !== ${river}) continue;
    const c = __upclass.screenOf(m.x, m.y - 24), x = cv.left + c.x * k, y = cv.top + c.y * k; if (x < 220 || x > innerWidth - 220 || y < 110 || y > innerHeight - 190) continue;
    if (document.elementFromPoint(x, y) !== s.game.canvas) continue;
    if (!best || d < best.d) best = { id: m.id, d: Math.round(d), x, y }; } return best; })()`);
const state = (page) => page.eval("(() => { const s = __upclass.scene, p = __upclass.predicted(); return { x: Math.round(p.x), y: Math.round(p.y), map: s.mapId, auto: s.auto.active, journey: !!s.journey, quest: s.autoWalk.autoWalking, walk: s.clickMove.active, target: s.clickAttack.target ?? null, lock: s.rangedLock ?? null }; })()");
const since = (page, t) => page.eval(`(() => { const r = __cdn, t = ${t}, c = (a) => a.filter((e) => e.t >= t); return { sends: c(r.sends), acts: c(r.acts), hits: c(r.hits), notes: c(r.notes).map((n) => n.m) }; })()`);
const nowJs = (page) => page.eval("performance.now()");
const goNear = async (page, x, y) => { await page.eval(`(() => { __upclass.scene.rightClick = { x: ${x}, y: ${y} }; return true; })()`); await sleep(400); return waitFor("เดินถึง", async () => !(await state(page)).walk, 40_000, 200).catch(() => false); };
/** ขยับหามอนที่คลิกได้: ไม่มีบนจอ = เดินไปใกล้ตัวที่ใกล้สุด */
async function findMob(page, min, max) {
  for (let i = 0; i < 6; i++) {
    const m = await pick(page, min, max);
    if (m) return m;
    const to = await page.eval("(() => { const me = __upclass.predicted(), s = __upclass.scene; let b = null; for (const m of __upclass.monsters()) { if (!s.isAliveMonster(m.id)) continue; const d = Math.hypot(m.x - me.x, m.y - me.y); if (!b || Math.abs(d - 650) < Math.abs(b.d - 650)) b = { x: m.x, y: m.y, d }; } if (!b) return null; const k = (b.d - " + (RANGED ? 600 : 400) + ") / b.d; return { x: Math.round(me.x + (b.x - me.x) * k), y: Math.round(me.y + (b.y - me.y) * k) }; })()");
    if (to) await goNear(page, to.x, to.y); else await sleep(1000);
  }
  return undefined;
}

async function main() {
  const br = await launch(JOB);
  const { page } = br;
  try {
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: "(() => { setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== 'editing') return; if (n.flow.error === 'taken') n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150); })()" });
    await page.send("Page.navigate", { url: CLIENT + "/?" + new URLSearchParams({ mute: "1", novicelab: "1", port: String(GAME_PORT), slot: "cd" + JOB + RUN, name: "Cd" + JOB.slice(0, 3) + RUN.slice(-4) }) });
    await inMap(page, "town-01", 150_000);
    await sleep(800);
    await page.eval(RECORD);
    log("เข้าเมืองแล้ว", JSON.stringify(await state(page)));
    await page.eval('(() => { const s = __upclass.scene; s.link.sendNoviceLab({ requestId: s.newRequestId(), action: "to10" }); return true; })()');
    await waitFor("Lv.10", () => page.read("(() => { const s = __upclass.scene; return s.link.state.players.get(s.link.sessionId).level >= 10 && !!s.classPath?.open; })()"), 15_000);

    if (STEPS.includes("q")) {
      await page.eval("__upclass.scene.classPath.press()");
      await sleep(300);
      const a = await state(page);
      // ถึงตัวครูแล้วหยุดเดิน · ปุ่มเดิมกดอีกครั้ง = คุย (หยุดกลางทาง ปุ่มจะพาเดินต่อ ไม่เปิดคุย)
      const r = await dashUntil(page, "(() => { const s = __upclass.scene; return !s.clickMove.active && !s.autoWalk.autoWalking; })()", 45_000);
      await sleep(300);
      const now = await state(page);
      await page.eval("__upclass.scene.classPath.press()");
      const talk = await waitFor("เปิดคุยกับครู", () => page.read("(() => { const s = __upclass.scene; return !!s.talk?.isOpen || s.classPath?.talked === true; })()"), 3_000).catch(() => false);
      await page.shot(JOB + "-trainer");
      check("q", "นำทางเควสไปครู กดพุ่งระหว่างทาง ถึงและคุยได้", r.ok && r.dashes > 0 && talk && !now.walk, { from: [a.x, a.y], ...r, now });
      await page.key("Escape", "Escape", 27);
      await sleep(400);
    }
    if (JOB !== "novice") {
      await waitFor("คุยครูแล้ว", () => page.read("__upclass.scene.classPath?.talked === true"), 15_000).catch(() => log("ยังไม่ได้คุยครู"));
      await page.eval('(() => { const s = __upclass.scene; s.link.sendChangeJob({ requestId: s.newRequestId(), jobId: "' + JOB + '" }); return true; })()');
      await waitFor("เปลี่ยนเป็น " + JOB, () => page.read('__upclass.scene.noviceGrowth?.jobId === "' + JOB + '"'), 20_000);
      await sleep(3500);
      await page.key("Escape", "Escape", 27);
      log("อาชีพ", JOB, JSON.stringify(await page.eval("(() => { const s = __upclass.scene; return { gear: s.activeGear(), ranged: s.isRanged() }; })()")));
    }
    if (STEPS.includes("j")) {
      const ok = await page.eval('__upclass.scene.worldMap.onTravel(["town-01", "meadow-01"])');
      await sleep(250);
      const during = await state(page);
      const r = await dashUntil(page, '__upclass.scene.mapId === "meadow-01"', 60_000);
      check("j", "เดินทางเมือง → ทุ่ง กดพุ่งระหว่างทาง", r.ok && r.dashes > 0 && during.journey, { ok, ...r });
    }
    await inMap(page, "meadow-01", 60_000);
    await sleep(1500);

    if (STEPS.includes("m")) {
      const m = await findMob(page, RANGED ? 530 : 300, 800);
      if (!m) check("m", "คลิกมอนไกล วิ่งไปตีจนตาย", false, "ไม่พบมอนบนจอ");
      else {
        const t = await nowJs(page), a = await state(page);
        await page.click(m.x, m.y);
        await sleep(350);
        const b = await state(page);
        await page.shot(JOB + "-run");
        const first = await waitFor("ตีครั้งแรก", async () => (await since(page, t)).acts[0], 12_000, 60).catch(() => undefined);
        await sleep(180);
        await page.shot(JOB + "-hit");
        const at = await state(page);
        const dead = await waitFor("มอนตาย", async () => (await page.eval('__upclass.scene.isAliveMonster("' + m.id + '")')) ? undefined : true, 25_000, 150).catch(() => false);
        const s = await since(page, t);
        const others = s.sends.filter((x) => RANGED && x.target !== m.id).length;
        await sleep(900);
        const end = await state(page);
        check("m", "คลิกมอนไกลครั้งเดียว วิ่งไปตีจนตาย แล้วหยุด", !!first && dead && others === 0 && end.target === null && !end.walk, { dist: m.d, moved: [b.x - a.x, b.y - a.y], stopAt: [at.x, at.y], attacks: s.sends.length, hits: s.hits.length, dead, others, notes: s.notes });
      }
    }
    if (STEPS.includes("e")) {
      const empty = () => page.eval("(() => { const s = __upclass.scene, me = __upclass.predicted(), cv = s.game.canvas.getBoundingClientRect(), k = cv.width / s.game.canvas.width; for (let r = 260; r >= 180; r -= 40) for (let a = 0; a < 16; a++) { const p = { x: me.x + Math.cos(a * Math.PI / 8) * r, y: me.y + Math.sin(a * Math.PI / 8) * r }; const c = __upclass.screenOf(p.x, p.y), x = cv.left + c.x * k, y = cv.top + c.y * k; if (x < 220 || x > innerWidth - 220 || y < 110 || y > innerHeight - 190 || document.elementFromPoint(x, y) !== s.game.canvas) continue; if (__upclass.monsters().some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 130 || Math.hypot(m.x - me.x, m.y - me.y) < 190)) continue; return { x, y }; } return null; })()");
      let spot = await empty();
      for (let i = 0; i < 4 && !spot; i++) {
        const far = await page.eval("(() => { const me = __upclass.predicted(); let b = null; for (let a = 0; a < 16; a++) for (const r of [400, 700]) { const p = { x: Math.round(me.x + Math.cos(a * Math.PI / 8) * r), y: Math.round(me.y + Math.sin(a * Math.PI / 8) * r) }; const d = Math.min(...__upclass.monsters().map((m) => Math.hypot(m.x - p.x, m.y - p.y))); if (!b || d > b.d) b = { ...p, d }; } return b; })()");
        await goNear(page, far.x, far.y);
        spot = await empty();
      }
      if (!spot) check("e", "คลิกพื้นว่าง", false, "ไม่มีที่ว่าง");
      else {
        const t = await nowJs(page), a = await state(page);
        await page.click(spot.x, spot.y);
        await sleep(RANGED ? 480 : 120);
        await page.shot(JOB + "-air");
        await sleep(1700);
        const b = await state(page), s = await since(page, t);
        check("e", "คลิกพื้นว่าง: ตีลมหนึ่งครั้ง ไม่เดิน ไม่โดนใคร", s.sends.length === 1 && s.acts.length === 1 && s.hits.length === 0 && Math.hypot(a.x - b.x, a.y - b.y) < 40, { sends: s.sends.length, acts: s.acts, hits: s.hits.length, moved: Math.round(Math.hypot(a.x - b.x, a.y - b.y)), notes: s.notes });
      }
    }
    if (STEPS.includes("w")) {
      const m = await findMob(page, RANGED ? 560 : 330, 800);
      if (!m) log("w: ไม่พบมอนไกลพอบนจอ (ข้าม)");
      else {
        await page.click(m.x, m.y);
        await sleep(300);
        const run = await state(page);
        await page.key("KeyW", "w", 87);
        await sleep(300);
        const b = await state(page);
        check("w", "กำลังวิ่งไปหามอน กด W = เลิกวิ่ง", run.walk && !b.walk && b.target === null, { run: run.walk, after: b });
      }
    }
    if (STEPS.includes("r")) {
      const near = () => page.eval('(async () => { const { waterBetween } = await import("/src/logic/auto-water.ts"); const s = __upclass.scene, w = waterBetween(s.mapId), me = __upclass.predicted(); let b = null; for (const m of __upclass.monsters()) { if (!s.isAliveMonster(m.id)) continue; for (let a = 0; a < 16; a++) for (const r of [240, 300]) { const p = { x: m.x + Math.cos(a * Math.PI / 8) * r, y: m.y + Math.sin(a * Math.PI / 8) * r }; if (!w?.(p, m) || Math.hypot((s.clickMove.reachableNear(me, p) ?? { x: 1e9, y: 0 }).x - p.x, 0) > 40) continue; const d = Math.hypot(p.x - me.x, p.y - me.y); if (!b || d < b.d) b = { x: Math.round(p.x), y: Math.round(p.y), d }; } } return b; })()');
      let to, m = await pick(page, 100, 560, true);
      for (let i = 0; i < 4 && !m; i++) { to = await near(); if (!to) break; await goNear(page, to.x, to.y); m = await pick(page, 100, 560, true); }
      if (!m) check("r", "มอนอีกฝั่งลำธาร", false, { to, why: "ไม่มีมอนข้ามน้ำบนจอ" });
      else {
        const t = await nowJs(page);
        await page.click(m.x, m.y);
        const r = await dashUntil(page, "__cdn.acts.some((a) => a.t >= " + t + ")", 30_000);
        const wet = await page.eval('(async () => { const { waterBetween } = await import("/src/logic/auto-water.ts"); const p = __upclass.monsters().find((m) => m.id === "' + m.id + '"); return p ? !!waterBetween(__upclass.scene.mapId)(__upclass.predicted(), p) : null; })()');
        await page.shot(JOB + "-river");
        const s = await since(page, t);
        check("r", "มอนอีกฝั่งลำธาร: วิ่งอ้อมไปตี (พุ่งระหว่างทางด้วย) ไม่ตีข้ามน้ำ", r.ok && wet !== true, { ...r, dist: m.d, wet, notes: s.notes, end: await state(page) });
      }
    }
    if (STEPS.includes("a")) {
      await page.key("Escape", "Escape", 27);
      await page.key("KeyZ", "z", 90);
      const on = await waitFor("AUTO เปิด", async () => (await state(page)).auto, 4_000).catch(() => false);
      const n0 = await dashes(page);
      const end = Date.now() + 8000;
      let kept = true, n = 0, last = 0;
      while (Date.now() < end) {
        if (Date.now() - last > 900 && (await page.eval(dashReady))) { await shift(page); last = Date.now(); n++; }
        if (!(await state(page)).auto) kept = false;
        await sleep(200);
      }
      const t = await nowJs(page);
      const fights = await waitFor("AUTO ยังล่า", async () => { const s = await since(page, t); return s.sends.length > 0 || (await state(page)).walk; }, 15_000).catch(() => false);
      check("a", "AUTO เปิดอยู่กดพุ่ง: AUTO ไม่หยุดและล่าต่อ", !!on && kept && n > 0 && (await dashes(page)) >= n0 && !!fights, { on, kept, dashes: n, fights });
    }
    if (STEPS.includes("n")) {
      if (!(await state(page)).auto) { await page.key("KeyZ", "z", 90); await waitFor("AUTO เปิด", async () => (await state(page)).auto, 4_000).catch(() => false); }
      const t = await nowJs(page), a = await state(page);
      await page.eval('__upclass.scene.worldMap.onTravel(["meadow-01", "town-01"])');
      await sleep(500);
      const b = await state(page);
      await page.key("KeyZ", "z", 90);
      const on = await waitFor("AUTO เปิด", async () => (await state(page)).auto, 4_000).catch(() => false);
      const c = await state(page), s = await since(page, t);
      check("n", "AUTO อยู่ → เดินทาง: AUTO หยุด มีข้อความ · กด Z: เดินทางหยุด AUTO เปิด", a.auto && !b.auto && b.journey && !!on && !c.journey && !c.quest, { before: a.auto, travel: { auto: b.auto, journey: b.journey }, z: { auto: c.auto, journey: c.journey }, notes: s.notes });
      // คลิกจุดบนแผนที่ใหญ่ขณะ AUTO ทำงานและหน้าต่าง AUTO เปิด
      await page.eval("(() => { const p = __upclass.predicted(); __upclass.scene.worldMap.onWalk({ x: p.x + 260, y: p.y }); return true; })()");
      await sleep(350);
      const d = await state(page);
      check("n2", "AUTO อยู่ → คลิกแผนที่ใหญ่: AUTO หยุด เดินไปจุดนั้น", !d.auto && d.walk, d);
    }
    if (STEPS.includes("z")) {
      await page.eval('__upclass.scene.worldMap.onTravel(["meadow-01", "town-01"])');
      const r = await dashUntil(page, '__upclass.scene.mapId === "town-01"', 75_000);
      check("z", "เดินทางทุ่ง → เมือง ผ่านประตู กดพุ่งตลอดทาง", r.ok, r);
    }
    if (STEPS.includes("l")) {
      // เดินไกลหลายจุดในทุ่ง (ผ่านลำธาร สะพาน ต้นไม้ รั้ว) พุ่งทุกครั้งที่พร้อม
      for (const [x, y] of [[4700, 2100], [5900, 2500], [5200, 3300], [6400, 3500], [4300, 3300], [3300, 2300]]) {
        if ((await state(page)).map !== "meadow-01") break;
        await page.eval("(() => { __upclass.scene.worldMap.onWalk({ x: " + x + ", y: " + y + " }); return true; })()");
        await sleep(250);
        const r = await dashUntil(page, "!__upclass.scene.clickMove.active", 25_000);
        const s = await state(page);
        check("l", "เดินไป " + x + "," + y + " พร้อมพุ่ง", r.ok && Math.hypot(s.x - x, s.y - y) < 90, { ...r, at: [s.x, s.y] });
      }
    }
    // p: หลังพุ่งไม่กระโดดกลับ · ค่าต่างกับเซิร์ฟเวอร์ตอนตรวจตำแหน่ง · นำทางกับ AUTO ไม่พร้อมกัน
    const p = await page.eval("(() => { const f = __cdn.f; let dash = 0, back = [], errs = [], maxErr = 0, frames = 0; for (let i = 1; i < f.length; i++) { const a = f[i - 1], b = f[i]; if (a.map !== b.map || b.t - a.t > 400) continue; frames++; if (b.d && !a.d) dash++; let w = i - 1; while (w > 0 && b.t - f[w].t < 40 && f[w - 1].map === b.map) w--; const o = f[w], step = Math.hypot(b.x - o.x, b.y - o.y), cap = 1.15 * Math.min(b.t - o.t, 250) + 14; if (step > cap && !(back.length && b.t - back[back.length - 1].at < 60)) { const e = { at: Math.round(b.t), step: Math.round(step), dt: Math.round(b.t - o.t), d: b.d, map: b.map }; back.push(e); if (back.length <= 4) { e.near = f.filter((q) => q.t > b.t - 420 && q.t < b.t + 160).filter((q, k) => k % 6 === 0).map((q) => [Math.round(q.t - b.t), Math.round(q.x), Math.round(q.y), Math.round(q.sx), Math.round(q.sy), q.d ? 1 : 0, Math.round(q.err)]); e.dash = __upclass.scene.dashLog.filter((q) => Math.abs(q.at - b.t) < 1500).map((q) => ({ at: Math.round(q.at - b.t), dir: q.dir, from: q.from })); } } if (Number.isFinite(b.err)) maxErr = Math.max(maxErr, b.err); if (b.err > 12 && a.err <= 12) { const e = { err: Math.round(b.err), at: Math.round(b.t), map: b.map, near: f.filter((q) => q.t > b.t - 420 && q.t < b.t + 160).filter((q, k) => k % 6 === 0).map((q) => [Math.round(q.t - b.t), Math.round(q.x), Math.round(q.y), Math.round(q.sx), Math.round(q.sy), q.d ? 1 : 0, Math.round(q.err)]), dash: __upclass.scene.dashLog.filter((q) => Math.abs(q.at - b.t) < 1500).map((q) => ({ at: Math.round(q.at - b.t), dir: q.dir, from: q.from })) }; errs.push(e); } } return { frames, dash, jumps: back.slice(0, 8), nJumps: back.length, errs, maxErr: Math.round(maxErr * 10) / 10, both: __cdn.both, rejectedDash: __upclass.scene.dashLog.filter((d) => d.rejected).length }; })()");
    check("p", "ไม่ถูกดึงกลับหลังพุ่ง · นำทางกับ AUTO ไม่เคยเปิดพร้อมกัน", p.nJumps === 0 && p.both === 0 && p.rejectedDash === 0, { ...p, errs: p.errs.map((e) => ({ err: e.err, at: e.at, map: e.map, dash: e.dash.map((d) => d.at) })) });
    check("err", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.slice(0, 4));
    fs.writeFileSync(path.join(OUT, "jumps-" + JOB + ".json"), JSON.stringify(p));
  } catch (e) {
    check("x", "สคริปต์จบครบ", false, String(e.stack ?? e).slice(0, 500));
    await page.shot(JOB + "-fail").catch(() => {});
    log("state", JSON.stringify(await state(page).catch(() => null)), JSON.stringify(page.errors.slice(0, 4)));
  } finally {
    await closeChrome(br);
    await sleep(500);
    for (const d of PROFILES) fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
    fs.writeFileSync(path.join(OUT, "results-" + JOB + ".json"), JSON.stringify(results, null, 1));
    log("จบ", JOB, results.filter((r) => r.ok).length + "/" + results.length);
  }
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
await main();
