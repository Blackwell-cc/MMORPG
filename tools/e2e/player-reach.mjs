// (G18.86 · แชมป์ ทีม H 25 ธ.ค. 2026) ผู้เล่นนอกกล้องไม่วาด: ตรวจในหน้าเกมจริง (Vite + เซิร์ฟเวอร์ทดสอบของตัวเอง ทุ่ง ตัวละครใหม่)
//
// reach: ภาพของผู้เล่นหนึ่งคนไปไกลจากเท้าแค่ไหน · ผู้เล่นทดลองวาดด้วย drawWarrior จริง ลง canvas ที่จดกรอบ
//   (การแปลงพิกัด กรอบตัดภาพ Path2D ตัวอักษร ความหนาเส้น เงา) · นักรบ/มือใหม่ ทุกบิตชุดและทรงผม ทุกท่า ทุกสกิล · นักธนู · นักเวท
//   ผล: กรอบมากสุดต่อหมวด (หน่วยเดโมและพิกเซลโลก) เทียบ BODY_REACH ใน player-reach.ts
// twins: มือใหม่ นักรบ นักธนู นักเวท · แต่ละอาชีพมีแฝดสี่ตัวรับคำสั่งเดียวกันในนาฬิกาเดียวกัน 300 เฟรม (เดิน ตี สกิล โดนตี ล้ม ลุก พุ่ง)
//   A และ D วาดจริงทุกเฟรม · B วาดลง canvas เปล่า (NULL_CTX) ยกเว้นเฟรมที่เดินเข้ากล้อง · C ไม่วาดจริงเลย
//   แฝดทุกตัววาดลง canvas เดียวที่วาดทุกเฟรมแบบเกม คนละช่อง เลื่อนกันเป็นพิกเซลเต็ม (--canvas own = canvas ใครของมัน: ใช้ไม่ได้
//   เพราะ Chrome วาด canvas ที่เว้นไปหลายเฟรมออกมาต่างเล็กน้อยเอง แม้ภาพที่สั่งวาดเหมือนกัน)
//   วิ่งสามรอบจากเวลาเดิม: รอบ 1 B วาดทุกเฟรม (เหมือนไม่มีการข้าม) · รอบ 2 B ข้ามการวาด · รอบ 3 B วาดทุกเฟรมซ้ำ (วัดความต่างที่เกิดเอง)
//   ผ่าน = ไม่มีข้อผิดพลาดหรือ console.error · สถานะ A B C หลัง 300 เฟรมเท่ากัน · ภาพ B เฟรมแรกที่เห็นในรอบ 2 เท่ารอบ 1 ช่องเดิม:
//   ต่างเกิน 1/255 ไม่เกิน 16 px ต่อเฟรม และต่างไม่เกิน 16/255 (ท่าผิดจะต่างเป็นพัน px) · มือใหม่กับนักรบได้ 0 px ทุกรอบ
//   นักธนูกับนักเวทมีจุดต่างเองไม่กี่ px แม้วาดทุกเฟรม (รอบ 3 และ A ก็ต่าง ขึ้นลงเองแต่ละรอบ: นักธนูถึง 7 px, นักเวท 5 px สูงสุด 9/255)
// crowd: ผู้เล่น 8 และ 30 คน ส่วนใหญ่นอกกล้อง วิ่งและตี · CPU ช้าลง --rate เท่า · สลับปิด/เปิด (world.cullPlayers) ตาม --order (ค่าตั้งต้น ปิด เปิด เปิด ปิด)
//   ผล: ช่วงห่างเฟรม (เฉลี่ย p95) เวลางาน Chrome ต่อเฟรม และจำนวนตัวที่วาดต่อเฟรม
// edge (G18.92): ทุกอาชีพ ยืนเลยระยะเอื้อมที่ขอบกล้องทดลองทั้งสี่ด้านแล้วตีเข้าหากล้องทุกท่า · แสงเลเวลอัป · เดินข้ามขอบขณะตี (จากซ้าย จากล่าง)
//   A วาดทุกเฟรม · B ใช้กฎคัดของเกม (playersOutside) · B ถูกข้าม = ภาพ A ในกล้องต้องว่าง · B วาด = ภาพช่อง B ตรงรอบอ้างอิง (B วาดทุกเฟรม เวลาเดิม) ทุก px
// profile (G18.92): ตัวอย่าง CPU ของ V8 ระหว่าง 30 คน (ในกล้อง 5) CPU ×--rate ข้ามการวาดเปิดและปิด · กลุ่มของ frame-groups.mjs และเวลารวมของฟังก์ชันหลักต่อเฟรม
// reach วัด Archer/Mage หลังภาพโหลดครบ · สกิล 8 ทิศ · แสงเลเวลอัปด้วยตัววาดชุด loot ที่ผูกกับตัวจด · แต่ละหมวดเทียบระยะที่เกมใช้ (สกิล = STRIKE เลเวลอัป = LEVEL_UP)
// ใช้: node tools/e2e/player-reach.mjs --out <โฟลเดอร์> [--only reach,twins,edge,crowd,profile] [--classes novice,warrior,archer,mage] [--rate 4] [--seconds 6] [--order off,on,on,off] [--profile-seconds 15] [--profile-cull on,off] [--size 1366x768] [--dpr 1] [--headed]
// ไม่แตะเกมจริง · exit 0 = ผ่านทุกข้อที่ตรวจ · 1 = มีกรอบเกินระยะที่เกมใช้ ภาพโผล่ที่ขอบกล้อง หรือแฝดไม่เท่ากัน · 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const DPR = Number(opt("dpr", "1"));




const HEADED = flag("headed");
const LEVEL = Number(opt("level", "1"));
const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097, 20249]);
const REPO = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const CLIENT_DIR = path.join(REPO, "packages", "client");
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-player-reach-${STAMP}`)));
const TMP = path.join(os.tmpdir(), `upclass-player-reach-tmp-${STAMP}`);
const PREFIX = "pr";
const SOUND_LOG = "0";
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const r1 = (v) => Math.round(v * 10) / 10;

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
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}
const CHILDREN = [];
const own = (proc) => (CHILDREN.push(proc), proc);
async function stopChildren() {
  for (const proc of CHILDREN.splice(0).reverse()) {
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

async function startServers() {
  const viteBin = path.join(REPO, "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(viteBin)) throw new Error(`ไม่พบ Vite ที่ ${viteBin}`);
  fs.mkdirSync(TMP, { recursive: true });
  const env = { ...process.env, UPCLASS_NEAR_MONSTERS: "1", UPCLASS_AREA_EVENTS: "1", UPCLASS_COMPACT_STATE: "1", UPCLASS_OWNER_FIELDS: "1" };
  for (const k of ["UPCLASS_ACCOUNTS", "UPCLASS_NOVICE_ENTRY", "UPCLASS_ACCOUNT_ORIGIN", "UPCLASS_ENV"]) delete env[k];
  const spawnLogged = (label, argv, cwd) => {
    const fd = fs.openSync(path.join(TMP, `${label}.log`), "w");
    return own(spawn(process.execPath, argv, { cwd, env, stdio: ["ignore", fd, fd], windowsHide: true }));
  };
  const vitePort = await freePort();
  spawnLogged("vite", [viteBin, "--port", String(vitePort), "--strictPort"], CLIENT_DIR);
  const port = await freePort();
  spawnLogged("server", ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(port), "--save", path.join(TMP, "warrior.sqlite"), "--playtest", "--level-for", `${PREFIX}=${LEVEL}`], REPO);
  const client = `http://localhost:${vitePort}`;
  await waitFor("Vite ตอบ", async () => (await fetch(client).then((r) => r.ok, () => false)) || undefined, 60_000, 300);
  await waitFor(`เซิร์ฟเวอร์พอร์ต ${port}`, () => portOpen(port), 90_000, 300);
  return { client, port };
}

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
  async eval(expression, timeoutMs = 30_000) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, timeoutMs);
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
}

async function launch(chrome) {
  const debugPort = await freePort();
  const profile = path.join(TMP, "chrome");
  const proc = own(spawn(chrome, [
    ...(HEADED ? ["--window-position=-2600,40"] : ["--headless=new"]),
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" }));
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
  if (!HEADED) await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: SOUND_LOG });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
  return { page, proc, debugPort, exited: new Promise((r) => proc.once("exit", r)) };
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
}

const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");
async function enter(page, ctx) {
  const id = `w${String(Date.now()).slice(-5)}`;
  const q = new URLSearchParams({ mute: "1", port: String(ctx.port), map: "meadow-01", slot: `${PREFIX}${id}`, name: `${PREFIX}${id}` });
  await page.send("Page.navigate", { url: `${ctx.client}/?${q}` });
  await waitFor("เข้าทุ่ง", async () => {
    const v = await page.read("(() => { const s = __upclass.scene; return { status: s.link.status, mapId: s.mapId, self: !!s.link.state?.players?.get(s.link.sessionId) }; })()");
    return v?.status === "connected" && v.mapId === "meadow-01" && v.self ? v : undefined;
  }, 90_000, 300);
  await waitFor("จอโหลดหาย", async () => (await coverUp(page)) === false, 60_000, 150);
  await sleep(1500);
}

/** ในหน้าเกม: โมดูลชุดเดียวกับที่เกมใช้ (Vite ที่อยู่เดียวกัน = โมดูลเดียวกัน) · ตัวละครของเรา ภาพของเกม */

/** ในหน้าเกม: canvas ที่จดกรอบของทุกอย่างที่วาด (หน่วยของ ctx ตอนเริ่ม = หน่วยเดโม) */
const TRACKER = `(() => {
  const real = document.createElement("canvas").getContext("2d");
  const B = () => ({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity, n: 0 });
  let box = B(), m = new DOMMatrix(), clip = null, stack = [], path = [];
  const st = { lineWidth: 1, font: "10px sans-serif", shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, textAlign: "start" };
  const P = (x, y) => { const p = m.transformPoint({ x, y }); return [p.x, p.y]; };
  const scaleOf = () => Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  function addBox(pts, pad = 0) {
    if (!pts.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { if (!Number.isFinite(x) || !Number.isFinite(y)) continue; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (!Number.isFinite(x0)) return;
    const blur = (ctx.shadowColor && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(String(ctx.shadowColor)) ? st.shadowBlur + Math.max(Math.abs(st.shadowOffsetX), Math.abs(st.shadowOffsetY)) : 0) * scaleOf();
    x0 -= pad + blur; y0 -= pad + blur; x1 += pad + blur; y1 += pad + blur;
    if (clip) { x0 = Math.max(x0, clip.minX); y0 = Math.max(y0, clip.minY); x1 = Math.min(x1, clip.maxX); y1 = Math.min(y1, clip.maxY); if (x0 > x1 || y0 > y1) return; }
    box.minX = Math.min(box.minX, x0); box.minY = Math.min(box.minY, y0); box.maxX = Math.max(box.maxX, x1); box.maxY = Math.max(box.maxY, y1); box.n++;
  }
  const rectPts = (x, y, w, h) => [P(x, y), P(x + w, y), P(x, y + h), P(x + w, y + h)];
  const pathPts = (p) => p instanceof globalThis.__TrackPath ? p.pts.map(([x, y]) => P(x, y)) : path;
  const ctx = {
    globalAlpha: 1, globalCompositeOperation: "source-over", filter: "none", imageSmoothingEnabled: true, imageSmoothingQuality: "low",
    fillStyle: "#000", strokeStyle: "#000", shadowColor: "rgba(0, 0, 0, 0)", lineCap: "butt", lineJoin: "miter", miterLimit: 10, lineDashOffset: 0,
    textBaseline: "alphabetic", direction: "inherit", letterSpacing: "0px", canvas: { width: 0, height: 0 },
    get lineWidth() { return st.lineWidth; }, set lineWidth(v) { st.lineWidth = v; },
    get font() { return st.font; }, set font(v) { st.font = v; },
    get textAlign() { return st.textAlign; }, set textAlign(v) { st.textAlign = v; },
    get shadowBlur() { return st.shadowBlur; }, set shadowBlur(v) { st.shadowBlur = v; },
    get shadowOffsetX() { return st.shadowOffsetX; }, set shadowOffsetX(v) { st.shadowOffsetX = v; },
    get shadowOffsetY() { return st.shadowOffsetY; }, set shadowOffsetY(v) { st.shadowOffsetY = v; },
    save() { stack.push({ m: DOMMatrix.fromMatrix(m), clip, st: { ...st }, shadowColor: ctx.shadowColor }); },
    restore() { const s = stack.pop(); if (s) { m = s.m; clip = s.clip; Object.assign(st, s.st); ctx.shadowColor = s.shadowColor; } },
    reset() { m = new DOMMatrix(); clip = null; stack = []; path = []; },
    translate(x, y) { m.translateSelf(x, y); }, scale(a, b) { m.scaleSelf(a, b); }, rotate(r) { m.rotateSelf((r * 180) / Math.PI); },
    transform(a, b, c, d, e, f) { m.multiplySelf(new DOMMatrix([a, b, c, d, e, f])); },
    setTransform(a, b, c, d, e, f) { m = typeof a === "object" && a ? DOMMatrix.fromMatrix(a) : new DOMMatrix([a, b, c, d, e, f]); },
    resetTransform() { m = new DOMMatrix(); }, getTransform() { return DOMMatrix.fromMatrix(m); },
    beginPath() { path = []; }, closePath() {}, moveTo(x, y) { path.push(P(x, y)); }, lineTo(x, y) { path.push(P(x, y)); },
    bezierCurveTo(a, b, c, d, x, y) { path.push(P(a, b), P(c, d), P(x, y)); }, quadraticCurveTo(a, b, x, y) { path.push(P(a, b), P(x, y)); },
    arc(x, y, r) { path.push(...rectPts(x - r, y - r, 2 * r, 2 * r)); }, arcTo(a, b, c, d) { path.push(P(a, b), P(c, d)); },
    ellipse(x, y, rx, ry) { const r = Math.max(rx, ry); path.push(...rectPts(x - r, y - r, 2 * r, 2 * r)); },
    rect(x, y, w, h) { path.push(...rectPts(x, y, w, h)); }, roundRect(x, y, w, h) { path.push(...rectPts(x, y, w, h)); },
    fill(p) { addBox(pathPts(p)); }, stroke(p) { addBox(pathPts(p), (st.lineWidth / 2) * scaleOf()); },
    clip(p) { const pts = pathPts(p); if (!pts.length) return; const c = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      for (const [x, y] of pts) { c.minX = Math.min(c.minX, x); c.minY = Math.min(c.minY, y); c.maxX = Math.max(c.maxX, x); c.maxY = Math.max(c.maxY, y); }
      clip = clip ? { minX: Math.max(clip.minX, c.minX), minY: Math.max(clip.minY, c.minY), maxX: Math.min(clip.maxX, c.maxX), maxY: Math.min(clip.maxY, c.maxY) } : c; },
    fillRect(x, y, w, h) { addBox(rectPts(x, y, w, h)); }, strokeRect(x, y, w, h) { addBox(rectPts(x, y, w, h), (st.lineWidth / 2) * scaleOf()); }, clearRect() {},
    fillText(t, x, y) { ctx._text(t, x, y, 0); }, strokeText(t, x, y) { ctx._text(t, x, y, st.lineWidth / 2); },
    _text(t, x, y, pad) { real.font = st.font; const w = real.measureText(String(t)).width; const size = Number(/([\\d.]+)px/.exec(st.font)?.[1] ?? 10);
      const x0 = st.textAlign === "center" ? x - w / 2 : st.textAlign === "right" || st.textAlign === "end" ? x - w : x;
      addBox(rectPts(x0 - pad, y - size * 1.2 - pad, w + 2 * pad, size * 2.4 + 2 * pad)); },
    drawImage(img, ...a) { const w = img?.naturalWidth || img?.width || 0, h = img?.naturalHeight || img?.height || 0;
      if (a.length === 2) addBox(rectPts(a[0], a[1], w, h)); else if (a.length === 4) addBox(rectPts(a[0], a[1], a[2], a[3])); else if (a.length >= 8) addBox(rectPts(a[4], a[5], a[6], a[7])); },
    measureText(t) { real.font = st.font; return real.measureText(String(t)); },
    createLinearGradient(...a) { return real.createLinearGradient(...a); }, createRadialGradient(...a) { return real.createRadialGradient(...a); },
    createConicGradient(...a) { return real.createConicGradient(...a); }, createPattern() { return null; },
    isPointInPath() { return false; }, isPointInStroke() { return false; }, setLineDash() {}, getLineDash() { return []; }, putImageData() {}, drawFocusIfNeeded() {},
    take() { const b = box; box = B(); m = new DOMMatrix(); clip = null; stack = []; path = []; return b; },
  };
  if (!globalThis.__TrackPath) {
    const Base = Path2D;
    globalThis.__TrackPath = class extends Base {
      constructor(src) { super(src); this.pts = [];
        if (typeof src === "string") { const n = src.match(/-?[\\d.]+(?:e-?\\d+)?/g)?.map(Number) ?? []; for (let i = 0; i + 1 < n.length; i += 2) this.pts.push([n[i], n[i + 1]]); }
        else if (src && src.pts) this.pts.push(...src.pts); }
      moveTo(x, y) { super.moveTo(x, y); this.pts.push([x, y]); } lineTo(x, y) { super.lineTo(x, y); this.pts.push([x, y]); }
      bezierCurveTo(a, b, c, d, x, y) { super.bezierCurveTo(a, b, c, d, x, y); this.pts.push([a, b], [c, d], [x, y]); }
      quadraticCurveTo(a, b, x, y) { super.quadraticCurveTo(a, b, x, y); this.pts.push([a, b], [x, y]); }
      arc(x, y, r, ...k) { super.arc(x, y, r, ...k); this.pts.push([x - r, y - r], [x + r, y + r]); }
      ellipse(x, y, rx, ry, ...k) { super.ellipse(x, y, rx, ry, ...k); const r = Math.max(rx, ry); this.pts.push([x - r, y - r], [x + r, y + r]); }
      rect(x, y, w, h) { super.rect(x, y, w, h); this.pts.push([x, y], [x + w, y + h]); }
      roundRect(x, y, w, h, r) { super.roundRect(x, y, w, h, r); this.pts.push([x, y], [x + w, y + h]); }
      addPath(p, t) { super.addPath(p, t); if (p?.pts) for (const [x, y] of p.pts) { const q = t ? new DOMMatrix([t.a, t.b, t.c, t.d, t.e, t.f]).transformPoint({ x, y }) : { x, y }; this.pts.push([q.x, q.y]); } }
    };
  }
  return ctx;
})()`;

/** ในหน้าเกม: ผู้เล่นทดลอง ทุกท่า ทุกชุด → กรอบมากสุดต่อหมวด (หน่วยเดโมจากเท้า) */
const MEASURE = `(async () => {
  const im = (p) => import(p);
  const [warriorMod, strikes, reach, units, novice] = await Promise.all([im("/src/art/world/warrior.ts"), im("/src/art/world/warrior-strikes.ts"), im("/src/art/world/player-reach.ts"), im("/src/art/world/units.ts"), im("/src/art/world/novice-fx.ts")]);
  const painters = await im("/src/art/world/codex/painters.js");
  const w = __upclass.scene.world, img = w.img;
  const me = [...w.players.values()].find((p) => p.isSelf);
  if (!img || !me) return { error: "ยังไม่มีภาพหรือตัวละคร" };
  const T = ${TRACKER};
  const OrigPath = Path2D;
  globalThis.Path2D = globalThis.__TrackPath;
  const out = {}, errors = [];
  const keep = (cat, b, p) => {
    if (!b || !Number.isFinite(b.minX)) return;
    const r = { left: p.x - b.minX, right: b.maxX - p.x, up: p.y - b.minY, down: b.maxY - p.y };
    const o = (out[cat] ??= { left: -Infinity, right: -Infinity, up: -Infinity, down: -Infinity, frames: 0 });
    for (const k of ["left", "right", "up", "down"]) o[k] = Math.max(o[k], r[k]);
    o.frames++;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const t0 = performance.now() / 1000 + 100;
  let n = 0;
  function probe(setup) {
    const id = "reach-" + (++n);
    const sprite = w.createPlayer({ id, isSelf: false });
    const p = w.players.get(id);
    p.moveTo(me.wx, me.wy, t0 - 5);
    setup?.(sprite, p);
    return { id, sprite, p };
  }
  function frames(cat, p, from, to, step, each) {
    for (let t = from; t <= to + 1e-9; t += step) {
      try {
        each?.(t);
        p.tick(t);
        w.drawWarrior(T, img, p, t, false);
        w.roots.player(T, p, t, false, false);
        w.roots.player(T, p, t, false, true);
        keep(cat, T.take(), p);
      } catch (e) { errors.push(cat + ": " + String(e?.message ?? e).slice(0, 160)); T.take(); }
    }
  }
  const ANGLES = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI, (-3 * Math.PI) / 4, -Math.PI / 2, -Math.PI / 4];
  const act = (p, moveId, start, extra = {}) => p.startAction(warriorMod.makeAction({ moveId, kind: moveId === "warrior.basic" ? "basic" : "skill", angle: extra.angle ?? 0, startAt: start, own: false, ...extra }));
  const BITS = [0, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65535, 4 | 8, 16 | 32 | 64 | 128, 1 | 2 | 4 | 8];
  const HAIR = [undefined, "M01:3:0", "M04:2:0", "M07:5:0", "M08:9:0", "F01:1:0", "F04:2:0", "F05:3:0", "F07:4:0", "F09:6:0"];
  // ภาพชุดโหลดตอนวาดครั้งแรก: วาดทุกชุดหนึ่งรอบ รอภาพ แล้วค่อยวัด
  const warm = probe();
  for (const bits of BITS) { warm.p.setGear(bits); for (const hair of HAIR) { warm.sprite.setAppearance(hair); w.drawWarrior(T, img, warm.p, t0, false); T.take(); } }
  await sleep(5000);
  for (const bits of BITS) { warm.p.setGear(bits); for (const hair of HAIR) { warm.sprite.setAppearance(hair); w.drawWarrior(T, img, warm.p, t0 + 1, false); T.take(); } }
  await sleep(2000);
  warm.sprite.destroy();
  // ท่าตัว: ทุกบิตชุด (ผมตั้งต้น) · ทรงผมทุกแบบกับชุดเต็มและหมวก (ยืน วิ่ง ล้ม) · สกิล: ไม่มีของ อาวุธคู่ ชุดเต็ม · มือใหม่ 3 ชุด
  const body = (p, sprite, full) => {
    frames("idle", p, t0, t0 + 4, 1 / 15);
    let x = p.wx;
    frames("jog", p, t0 + 5, t0 + 6.5, 1 / 30, (t) => { x += 6; p.moveTo(x, p.wy, t); });
    { const s = t0 + 18; sprite.setLifePose({ kind: "down", elapsedMs: 0 }); frames("down", p, s, s + 1.2, 1 / 20); sprite.setLifePose({ kind: "getUp", elapsedMs: 0 }); frames("down", p, s + 1.25, s + 2.2, 1 / 20); sprite.setLifePose({ kind: "alive" }); }
    if (!full) return;
    for (let c = 0; c < 3; c++) { const s = t0 + 8 + c; act(p, "warrior.basic", s, { comboIndex: c }); frames("basic", p, s, s + 0.6, 1 / 30); }
    { const s = t0 + 12; act(p, "warrior.skill1", s, { angle: 0.6 }); frames("sweep", p, s, s + 1.4, 1 / 30); }
    { const s = t0 + 14; p.rig.breathe(s); frames("breath", p, s, s + novice.NOVICE_BREATH_S, 1 / 20); }
    { const s = t0 + 17; p.dash = { startAt: s * 1000, moveS: 0.35, path: [{ x: p.wx, y: p.wy }, { x: p.wx + 140, y: p.wy }], town: false }; frames("roll", p, s, s + 0.4, 1 / 60); p.dash = undefined; }
    { const s = t0 + 21; p.hp = 50; p.hurt = { time: s, angle: 2.6, amount: 9, contactX: 0, contactY: 0, x: p.wx, y: p.wy }; frames("hurt", p, s, s + 0.25, 1 / 60); }
    { const s = t0 + 22; p.rig.setWard(3, 3, s); frames("ward", p, s, s + 2, 1 / 20); }
  };
  const make = (look) => probe((s, p) => { p.setGear(look.bits); s.setAppearance(look.hair); p.novice = !!look.novice; s.setNovice?.(!!look.novice); s.setForgeGlow(9); });
  const looks = [...BITS.map((bits) => ({ bits, full: true })), ...HAIR.flatMap((hair) => [65535, 16].map((bits) => ({ bits, hair, full: false }))), ...[0, 1 | 2, 65535].map((bits) => ({ bits, hair: "M01:3:0", novice: true, full: true }))];
  for (const look of looks) { const { p, sprite } = make(look); body(p, sprite, look.full); sprite.destroy(); }
  for (const look of [{ bits: 0 }, { bits: 4 | 8 }, { bits: 65535, hair: "M07:5:0" }, { bits: 1 | 2, novice: true }]) {
    for (const [moveId, def] of [...strikes.STRIKES, ...(look.novice ? strikes.NOVICE_STRIKES : [])]) {
      const { p, sprite } = make(look);
      // (G18.92) 8 ทิศ ทุก 1/60 วิ (ท่ายาวสุดของทุกอาชีพที่ใช้สกิลกับตัว: นักรบและมือใหม่)
      ANGLES.forEach((angle, i) => { const s = t0 + 30 + 2 * i; act(p, moveId, s, { angle }); frames("strike:" + def.id, p, s, s + def.durationS + 0.3, 1 / 60); });
      sprite.destroy();
    }
    if (look.novice) { const { p, sprite } = make(look); const s = t0 + 40; act(p, "warrior.skill1", s); frames("noviceSlash", p, s, s + 1.2, 1 / 30); sprite.destroy(); }
  }
  // แสงเลเวลอัป (วาดเสมอช่วงนี้: วัดไว้เป็นข้อมูล)
  // (G18.92) ตัววาดชุด loot ของโลกผูกกับ canvas จริง (แสง ประกาย เศษแสง ตัวอักษรไม่ผ่าน T): วัดด้วยชุดที่ผูกกับ T
  // เฉพาะส่วนหลังตัวที่ drawWarrior วาด (ส่วนหน้าวาดแยกให้ทุกคนเสมอ) · ทั้งแบบปกติและแบบสงบ ทุก 1/240 วิ ตลอดช่วงที่ยังวาด
  {
    const { p, sprite } = probe();
    for (const calm of [false, true]) {
      const loot = painters.makeLootPainters(T, { checked: calm });
      for (let t = painters.SKY_START; t <= reach.LEVEL_UP_PAINT_S + 1e-9; t += 1 / 240) {
        try { painters.paintAscension(T, { x: p.x, y: p.y }, t, false, calm, loot); keep("levelUp", T.take(), p); } catch (e) { errors.push("levelUp: " + String(e?.message ?? e).slice(0, 160)); T.take(); }
      }
    }
    sprite.destroy();
  }
  // นักธนู: ปีก วงไฟ ร่ายทุกท่า · นักเวท: ยืน วิ่ง ร่าย
  const monster = [...w.monsters.values()][0];
  const ranged = [];
  for (const job of ["archer", "mage"]) for (const bits of [0, 4 | 8, 65535]) ranged.push({ job, bits });
  // (G18.92) ชุดท่าและภาพของ Archer/Mage โหลดตอนตั้งอาชีพครั้งแรก: รอให้พร้อมก่อนวัด (รอบก่อนวัดได้ภาพว่าง ไม่มีหมวดนี้เลย)
  for (const r of ranged) {
    const { p, sprite } = probe((s, p) => { p.setGear(r.bits); if (r.job === "archer") s.setArcherTrial(true, 6000, 6000, 3); else s.setMageTrial(true); });
    w.drawWarrior(T, img, p, t0, false); T.take();
    sprite.destroy();
  }
  for (let i = 0; i < 150 && !(w.archer.ready() && w.mage.ready()); i++) await sleep(100);
  if (!(w.archer.ready() && w.mage.ready())) errors.push("ภาพ Archer/Mage ยังไม่พร้อม");
  await sleep(1500);
  for (const r of ranged) {
    const { p, sprite } = probe((s, p) => { p.setGear(r.bits); if (r.job === "archer") s.setArcherTrial(true, 6000, 6000, 3); else s.setMageTrial(true); s.setForgeGlow(9); s.setRootShield?.(6000, 40); });
    const cat = r.job;
    frames(cat + ":idle", p, t0, t0 + 3, 1 / 15);
    let x = p.wx;
    frames(cat + ":jog", p, t0 + 4, t0 + 5.5, 1 / 30, (t) => { x += 6; p.moveTo(x, p.wy, t); });
    const moves = r.job === "archer" ? ["archer.basic", "archer.volley", "archer.pierce", "archer.brand", "archer.seed", "archer.thorns", "archer.rain", "archer.tempest"] : ["mage.basic"];
    let k = 0;
    for (const moveId of moves) {
      const s = t0 + 8 + 2 * k++;
      try { w.rangedCast({ actorId: p.id, targetId: monster?.id, moveId, actionId: "reach-cast-" + k + "-" + n, startedAt: 0, resolvesAt: 450, kind: "skill" }, 0); } catch (e) { errors.push(cat + " cast " + moveId + ": " + String(e?.message ?? e).slice(0, 120)); }
      frames(cat + ":cast", p, s, s + 1.6, 1 / 30);
    }
    sprite.setLifePose({ kind: "down", elapsedMs: 0 });
    frames(cat + ":down", p, t0 + 30, t0 + 31.2, 1 / 20);
    sprite.setLifePose({ kind: "alive" });
    sprite.destroy();
  }
  globalThis.Path2D = OrigPath;
  const r1 = (v) => Math.round(v * 10) / 10;
  const result = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { left: r1(v.left), right: r1(v.right), up: r1(v.up), down: r1(v.down), frames: v.frames }]));
  return { result, body: reach.BODY_REACH, strike: reach.reachOf({ self: false, levelUpAge: 99, strike: true }), levelUp: reach.reachOf({ self: false, levelUpAge: 0, strike: false }), unit: units.UNIT, errors: [...new Set(errors)].slice(0, 20) };
})()`;


/** ในหน้าเกม: แฝด A B C ต่ออาชีพ (ดูหัวไฟล์) · นาฬิกาของหน้าหยุดไว้ (performance.now) ระหว่างวิ่ง ให้แฝดได้เวลาเดียวกันทุกคำสั่ง */
const TWINS = `(async () => {
  const [nullMod, painters] = await Promise.all([import("/src/art/world/null-canvas.ts"), import("/src/art/world/codex/painters.js")]);
  const NULL = nullMod.NULL_CTX;
  const w = __upclass.scene.world, img = w.img;
  const me = [...w.players.values()].find((p) => p.isSelf);
  const monster = [...w.monsters.values()].find((m) => m.alive) ?? [...w.monsters.values()][0];
  if (!img || !me) return { error: "ยังไม่มีภาพหรือตัวละคร" };
  const errors = [];
  const origError = console.error;
  console.error = (...a) => { errors.push("console.error: " + a.map((x) => String(x?.message ?? x)).join(" ").slice(0, 200)); origError.apply(console, a); };
  const onError = (e) => errors.push("error: " + String(e.message ?? e).slice(0, 200));
  window.addEventListener("error", onError);
  const realNow = performance.now;
  let clock = realNow.call(performance);
  const k = devicePixelRatio * __upclass.scene.cameras.main.zoom;
  // ช่องละ CW px ปัดขึ้นเป็นเท่าของ 16 ให้แฝดทุกช่องเลื่อนกันเป็นพิกเซลเต็ม (ลายสั่นสีของ gradient ตรงกันด้วย)
  const CW = Math.ceil((520 * k) / 16) * 16, CH = Math.ceil(520 * k);
  const mk = (wide = CW) => { const c = document.createElement("canvas"); c.width = wide; c.height = CH; return c.getContext("2d", { willReadFrequently: true }); };
  const ca = mk(), cb = mk(), cd = mk();
  // แบบเกม: แฝดทุกตัววาดลง canvas เดียวที่วาดทุกเฟรม (ค่าเริ่ม) · --canvas own = canvas ใครของมัน (ใช้เทียบเท่านั้น)
  const SHARED = ${JSON.stringify(opt("canvas", "shared") !== "own")};
  const cs = mk(CW * 4);
  const PROPS = ["globalAlpha", "globalCompositeOperation", "filter", "fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "miterLimit", "font", "textAlign", "textBaseline", "direction", "shadowBlur", "shadowColor", "shadowOffsetX", "shadowOffsetY", "imageSmoothingEnabled", "imageSmoothingQuality", "lineDashOffset", "letterSpacing", "wordSpacing", "fontKerning", "fontStretch", "fontVariantCaps", "textRendering"];
  const props = (c) => Object.fromEntries([...PROPS.map((k) => [k, String(c[k])]), ["lineDash", c.getLineDash().join(",")]]);
  const RESET = ${JSON.stringify(flag("reset"))};
  const PARTS = ${JSON.stringify(opt("parts", "all"))};
  const paint = (ctx, p, now, ox = 0, clear = true) => {
    if (RESET && clear) ctx.reset();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (clear) ctx.clearRect(0, 0, CW, CH);
    ctx.setTransform(k, 0, 0, k, ox + CW / 2 - p.x * k, CH * 0.72 - p.y * k);
    if (p.samples.length) painters.paintBlade(ctx, p.samples, now, p.action?.kind === "skill", false, p.action?.combo ?? 0);
    if (PARTS !== "body") w.roots.player(ctx, p, now, false, false);
    if (PARTS !== "roots") w.drawWarrior(ctx, img, p, now, false);
    else w.drawWarrior(NULL, img, p, now, false);
    if (PARTS !== "body") w.roots.player(ctx, p, now, false, true);
  };
  const CLASSES = {
    novice: { setup: (s) => { s.setNovice(true); s.setStarterOutfit(true); s.setGear(undefined); }, basic: "warrior.basic", skills: ["novice.slash", "novice.push"], ranged: false },
    warrior: { setup: (s) => { s.setNovice(false); s.setForgeGlow(9); }, basic: "warrior.basic", skills: ["warrior.storm", "warrior.bash", "warrior.thrust"], ranged: false },
    archer: { setup: (s) => { s.setNovice(false); s.setArcherTrial(true, 6000, 6000, 3); s.setRootShield(4000, 30); }, basic: "archer.basic", skills: ["archer.volley", "archer.rain"], ranged: true },
    mage: { setup: (s) => { s.setNovice(false); s.setMageTrial(true); }, basic: "mage.basic", skills: ["mage.basic"], ranged: true },
  };
  const REVEAL = [44, 80, 122, 165, 210, 250, 272, 299];
  const EVENTS = ${JSON.stringify(opt("events", "all"))};
  const ONLY = ${JSON.stringify(opt("classes", ""))};
  if (ONLY) for (const key of Object.keys(CLASSES)) if (!ONLY.split(",").includes(key)) delete CLASSES[key];
  // ค่าที่ไม่ใช่สถานะ (ภาพ canvas เสียง ฟังก์ชัน) ข้าม · ชื่อแฝดในข้อความแทนด้วย ID
  const snap = (root, id) => {
    const seen = new WeakSet();
    const walk = (v, depth) => {
      if (typeof v === "string") return v.split(id).join("ID");
      if (typeof v === "number") return Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : String(v);
      if (v === null || typeof v !== "object") return typeof v === "function" ? undefined : v;
      if (v instanceof HTMLCanvasElement || v instanceof HTMLImageElement || (typeof OffscreenCanvas !== "undefined" && v instanceof OffscreenCanvas) || (typeof ImageBitmap !== "undefined" && v instanceof ImageBitmap) || v instanceof CanvasRenderingContext2D || (typeof AudioNode !== "undefined" && v instanceof AudioNode) || (typeof Path2D !== "undefined" && v instanceof Path2D)) return "[" + v.constructor.name + "]";
      if (seen.has(v)) return "[seen]";
      seen.add(v);
      if (depth > 11) return "[deep]";
      if (v instanceof Map) return { map: [...v.entries()].map(([a, b]) => [walk(a, depth + 1), walk(b, depth + 1)]) };
      if (v instanceof Set) return { set: [...v].map((x) => walk(x, depth + 1)) };
      if (Array.isArray(v) || ArrayBuffer.isView(v)) return Array.from(v, (x) => walk(x, depth + 1));
      const out = {};
      for (const key of Object.keys(v).sort()) { if (key === "id") continue; const x = walk(v[key], depth + 1); if (x !== undefined) out[key] = x; }
      return out;
    };
    return walk(root, 0);
  };
  // สถานะต่อผู้เล่นในตัวจัดการนักธนู/นักเวท (ตัว ลูกศร เวท ตามรหัสท่าที่มีชื่อแฝด) · โล่รากไม้
  const mine = (map, id) => (map ? [...map.entries()].filter(([key]) => String(key).includes(id)) : []);
  const extra = (p) => ({
    archer: w.archer?.bodies?.get?.(p.id),
    archerFx: ["shots", "wind", "rains", "storms"].map((k) => mine(w.archer?.[k], p.id)),
    mage: w.mage?.bodies?.get?.(p.id),
    mageFx: mine(w.mage?.shots, p.id),
    guard: w.roots?.guards?.get?.(p),
    dash: w.dashFx?.get?.(p.id),
    fx541: [...(w.mage541Fx?.values?.() ?? [])].filter((fx) => fx.action.actorId === p.id),
  });
  const diffKeys = (x, y, path = "", out = []) => {
    if (out.length > 8) return out;
    if (JSON.stringify(x) === JSON.stringify(y)) return out;
    if (x && y && typeof x === "object" && typeof y === "object") { for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) diffKeys(x[key], y[key], path + "." + key, out); return out; }
    out.push(path + ": " + JSON.stringify(x)?.slice(0, 80) + " ≠ " + JSON.stringify(y)?.slice(0, 80));
    return out;
  };
  const results = {};
  // อุ่นภาพ (ชุด ปีก เวท) ด้วยแฝดชั่วคราว แล้วรอให้ภาพโหลด
  for (const [name, cls] of Object.entries(CLASSES)) {
    const s = w.createPlayer({ id: "warm-" + name, isSelf: false });
    cls.setup(s); s.setPosition(me.wx + 40, me.wy);
    const p = w.players.get("warm-" + name);
    paint(ca, p, clock / 1000);
    s.destroy();
  }
  await new Promise((r) => setTimeout(r, 4000));
  try {
    performance.now = () => clock;
    for (const [name, cls] of Object.entries(CLASSES)) {
      // รอบ 1 "always": B วาดทุกเฟรม (เหมือนไม่มีการข้าม) เก็บภาพช่อง B · รอบ 2 "reveal": B วาดเฉพาะเฟรมที่เห็น เทียบกับรอบ 1 ช่องเดิม เวลาเดิม
      // A วาดทุกเฟรมทั้งสองรอบ ใช้ดูว่าสองรอบได้ภาพเดียวกันจริง (ตัวควบคุม)
      const refA = {}, refB = {}, start0 = clock;
      // รอบ 3 "again": B วาดทุกเฟรมซ้ำอีกรอบ เทียบกับรอบ 1 = ความต่างที่เกิดเองเมื่อไม่ข้ามอะไรเลย (ตัวควบคุมของช่อง B)
      for (const pass of ["always", "reveal", "again"]) {
      clock = start0;
      const ids = ["A", "B", "C", "D"].map((t) => "twin" + t + { always: "1", reveal: "2", again: "3" }[pass] + "-" + name);
      const sprites = ids.map((id) => w.createPlayer({ id, isSelf: false }));
      const views = ids.map((id) => w.players.get(id));
      const x0 = me.wx + 3000, y0 = me.wy;
      sprites.forEach((s) => { cls.setup(s); s.setLabel("Twin", 5); s.setHp(100, 100); s.setPosition(x0, y0); });
      const start = clock;
      const pixels = [];
      let n = 0;
      const all = (fn) => sprites.forEach((s, i) => { try { fn(s, views[i], ids[i]); } catch (e) { errors.push(name + " event: " + String(e?.message ?? e).slice(0, 160)); } });
      const swing = (moveId, comboIndex) => all((s, p, id) => w.playSwing({ actorId: id, moveId, kind: moveId.endsWith(".basic") ? "basic" : "skill", angle: 0.4, own: false, from: { x: p.wx, y: p.wy }, durationMs: 500, reach: 80, arc: 1, ...(comboIndex !== undefined ? { comboIndex } : {}) }));
      const cast = (moveId) => all((s, p, id) => w.rangedCast({ actorId: id, targetId: monster?.id, moveId, actionId: id + "-cast-" + (++n), startedAt: 0, resolvesAt: 450, kind: moveId.endsWith(".basic") ? "basic" : "skill", mageRank: 3, angle: 0.4 }, 0));
      for (let f = 0; f < 300; f++) {
        clock = start + (f * 1000) / 60;
        const now = clock / 1000;
        if (EVENTS === "none") { /* ยืนเฉย ๆ */ } else {
        if (f >= 10 && f < 40) all((s) => s.setPosition(x0 + (f - 10) * 4, y0 - (f - 10)));
        if (f === 45) cls.ranged ? cast(cls.basic) : swing(cls.basic, 0);
        if (f === 58 && !cls.ranged) swing(cls.basic, 1);
        cls.skills.forEach((m, i) => { if (f === 82 + i * 12) cls.ranged ? cast(m) : swing(m); });
        if (f === 124) all((s, p, id) => w.showDamage({ at: { x: p.wx, y: p.wy }, amount: 12, critical: true, targetKind: "player", onSelf: false, targetId: id, attackerId: monster?.id }));
        if (f === 140) all((s) => s.setHp(0, 100));
        if (f === 141) all((s) => s.setLifePose({ kind: "down", elapsedMs: 0 }));
        if (f === 200) all((s) => { s.setHp(60, 100); s.setLifePose({ kind: "getUp", elapsedMs: 0 }); });
        if (f === 236) all((s) => s.setLifePose({ kind: "alive" }));
        if (f === 255) all((s, p) => s.setDash({ startAt: clock, moveS: 0.3, path: [{ x: p.wx, y: p.wy }, { x: p.wx + 160, y: p.wy + 20 }], town: false }));
        if (f > 262 && f < 290) all((s, p) => s.setPosition(p.wx - 5, p.wy));
        }
        const shown = REVEAL.includes(f);
        let leak, before;
        if (shown) before = diffKeys(snap({ view: views[0], world: extra(views[0]) }, ids[0]), snap({ view: views[1], world: extra(views[1]) }, ids[1]));
        if (shown && !SHARED) { const pa = props(ca), pb = props(cb); leak = Object.keys(pa).filter((key) => pa[key] !== pb[key]).map((key) => key + " A=" + pa[key] + " B=" + pb[key]); }
        if (SHARED) { if (RESET) cs.reset(); cs.setTransform(1, 0, 0, 1, 0, 0); cs.clearRect(0, 0, CW * 4, CH); }
        views.forEach((p, i) => {
          try {
            const draw = i === 0 || i === 3 || (i === 1 && (shown || pass !== "reveal"));
            if (!draw) w.drawWarrior(NULL, img, p, now, false);
            else if (SHARED) { cs.save(); paint(cs, p, now, i * CW, false); cs.restore(); }
            else paint([ca, cb, null, cd][i], p, now);
          } catch (e) { errors.push(name + " frame " + f + " twin " + "ABC"[i] + ": " + String(e?.message ?? e).slice(0, 160)); }
        });
        if (shown) {
          const grab = (i) => (SHARED ? cs.getImageData(i * CW, 0, CW, CH) : [ca, cb, null, cd][i].getImageData(0, 0, CW, CH)).data;
          const da = grab(0), db = grab(1);
          if (pass === "always") { refA[f] = da; refB[f] = db; continue; }
          const ra = refA[f], rb = refB[f];
          let overRef = 0, maxRef = 0, exactRef = 0, overA = 0;
          for (let i = 0; i < db.length; i++) { const d = Math.abs(db[i] - rb[i]); if (d) exactRef++; if (d > 1) overRef++; if (d > maxRef) maxRef = d; if (Math.abs(da[i] - ra[i]) > 1) overA++; }
          let over = 0, max = 0, painted = 0;
          for (let i = 0; i < da.length; i++) { const d = Math.abs(da[i] - db[i]); if (d > 1) over++; if (d > max) max = d; if ((i & 3) === 3 && da[i]) painted++; }
          const dd = grab(3);
          let overD = 0;
          for (let i = 0; i < da.length; i++) if (Math.abs(da[i] - dd[i]) > 1) overD++;
          pixels.push({ frame: f, overRef, maxRef, exactRef, overA, over, overD, max, painted, leak, before, after: diffKeys(snap({ view: views[0], world: extra(views[0]) }, ids[0]), snap({ view: views[1], world: extra(views[1]) }, ids[1])) });
          if (overRef && pass === "reveal" && !results.__img?.[name]) {
            const z = document.createElement("canvas"); z.width = CW * 3; z.height = CH; const zc = z.getContext("2d");
            zc.putImageData(new ImageData(new Uint8ClampedArray(rb), CW, CH), 0, 0); zc.putImageData(new ImageData(new Uint8ClampedArray(db), CW, CH), CW, 0);
            const d = zc.createImageData(CW, CH);
            for (let i = 0; i < db.length; i += 4) { const m = Math.max(Math.abs(rb[i] - db[i]), Math.abs(rb[i + 1] - db[i + 1]), Math.abs(rb[i + 2] - db[i + 2]), Math.abs(rb[i + 3] - db[i + 3])); d.data[i] = m > 1 ? 255 : 0; d.data[i + 1] = m > 1 ? Math.min(255, m * 4) : 0; d.data[i + 3] = 255; }
            zc.putImageData(d, CW * 2, 0);
            (results.__img ??= {})[name] = { frame: f, url: z.toDataURL("image/png") };
          }
        }
      }
      const states = views.map((p, i) => snap({ view: p, world: extra(p) }, ids[i]));
      const sameB = diffKeys(states[0], states[1]), sameC = diffKeys(states[0], states[2]);
      if (pass === "reveal") results[name] = { pixels, pixelsOk: pixels.every((x) => x.overRef === 0 && x.painted > 0), stateB: sameB, stateC: sameC, stateOk: !sameB.length && !sameC.length };
      if (pass === "again") {
        const res = results[name];
        res.noise = pixels.map((x) => ({ frame: x.frame, over: x.overRef, exact: x.exactRef, max: x.maxRef }));
        res.limitPx = 16;
        res.pixelsOk = res.pixels.every((x) => x.painted > 0 && x.overRef <= res.limitPx && x.maxRef <= 16);
      }
      sprites.forEach((s) => s.destroy());
      }
    }
  } finally {
    performance.now = realNow;
    console.error = origError;
    window.removeEventListener("error", onError);
  }
  return { results, errors: [...new Set(errors)].slice(0, 30) };
})()`;

/**
 * (G18.92) ในหน้าเกม: ผู้เล่นยืนหรือเดินตีที่ขอบกล้องทดลอง ทุกอาชีพ ทุกท่า ทุกขอบ (ซ้าย ขวา บน ล่าง) แสงเลเวลอัป และเดินข้ามขอบขณะตี
 * แฝด A วาดทุกเฟรม · แฝด B ใช้กฎคัดของเกมเอง (world.playersOutside กับกล้องทดลอง) · ทั้งคู่วาดลง canvas เดียว คนละช่อง ตัดภาพที่ขอบกล้อง
 * เฟรมที่ B ถูกข้าม: ภาพของ A ในกล้องต้องว่าง (ถ้าระยะเอื้อมสั้นไป ภาพจะโผล่เข้ามาตรงนี้) · เฟรมที่ B วาด: ภาพ B เท่ากับ A
 * ผ่าน = ต่างเกิน 1/255 ไม่เกิน 16 px ต่อเฟรม และไม่เกิน 16/255 (กฎเดียวกับแฝด)
 */
const EDGE = `(async () => {
  const [nullMod, painters, reach, units, strikes] = await Promise.all([import("/src/art/world/null-canvas.ts"), import("/src/art/world/codex/painters.js"), import("/src/art/world/player-reach.ts"), import("/src/art/world/units.ts"), import("/src/art/world/warrior-strikes.ts")]);
  const NULL = nullMod.NULL_CTX, U = units.UNIT, D = units.toDemo;
  const w = __upclass.scene.world, img = w.img;
  const me = [...w.players.values()].find((p) => p.isSelf);
  const real = [...w.monsters.values()][0];
  if (!img || !me) return { error: "ยังไม่มีภาพหรือตัวละคร" };
  const errors = [];
  const origError = console.error;
  console.error = (...a) => { errors.push("console.error: " + a.map((x) => String(x?.message ?? x)).join(" ").slice(0, 200)); origError.apply(console, a); };
  const onError = (e) => errors.push("error: " + String(e.message ?? e).slice(0, 200));
  window.addEventListener("error", onError);
  const realNow = performance.now;
  let clock = realNow.call(performance);
  const k = devicePixelRatio * __upclass.scene.cameras.main.zoom;
  // กล้องทดลอง (พิกเซลโลก) ห่างจากกล้องจริงและผู้เล่นจริง · ช่องละขนาดกล้องบนจอ
  const view = { x: Math.round(me.wx + 5000), y: Math.round(me.wy - 200), width: 640, height: 400 };
  // ช่องห่างกัน GAP px: ขอบภาพที่ฟุ้งข้ามรอยต่อ (ลายเส้นขอบนุ่ม) ไม่ตกลงช่องข้าง
  const RW = Math.ceil(view.width * k), RH = Math.ceil(view.height * k), GAP = 24, OX = RW + GAP;
  const cv = document.createElement("canvas"); cv.width = RW + OX; cv.height = RH;
  const cs = cv.getContext("2d", { willReadFrequently: true });
  const L = D(view.x), R = D(view.x + view.width), T = D(view.y), B = D(view.y + view.height), MX = (L + R) / 2, MY = (T + B) / 2;
  // ช่อง i: พิกัดเดโม → พิกเซลแบบจอเกม (1 เดโม = UNIT พิกเซลโลก) · ตัดภาพที่ขอบกล้อง · ลำดับวาดเหมือน world.render (รอยดาบ รากไม้ ตัว รากไม้ด้านหน้า)
  const paintAt = (p, now, i) => {
    cs.save();
    cs.setTransform(1, 0, 0, 1, 0, 0);
    cs.beginPath(); cs.rect(i * OX, 0, RW, RH); cs.clip();
    cs.setTransform(k * U, 0, 0, k * U, i * OX - view.x * k, -view.y * k);
    if (p.samples.length) painters.paintBlade(cs, p.samples, now, p.action?.kind === "skill", false, p.action?.combo ?? 0);
    w.roots.player(cs, p, now, false, false);
    w.drawWarrior(cs, img, p, now, false);
    w.roots.player(cs, p, now, false, true);
    cs.restore();
  };
  const STRIKE_IDS = [...strikes.STRIKES.keys()], NOVICE_IDS = [...strikes.NOVICE_STRIKES.keys()];
  const isStrike = (moveId, novice) => STRIKE_IDS.includes(moveId) || (novice && NOVICE_IDS.includes(moveId));
  const CLASSES = {
    novice: { setup: (s) => { s.setNovice(true); s.setStarterOutfit(true); s.setGear(undefined); }, novice: true, moves: ["warrior.basic", "novice.slash", ...NOVICE_IDS], cross: NOVICE_IDS[0] ?? "novice.slash", ranged: false },
    warrior: { setup: (s) => { s.setNovice(false); s.setForgeGlow(9); }, moves: ["warrior.basic", ...STRIKE_IDS], cross: "warrior.storm", ranged: false },
    archer: { setup: (s) => { s.setNovice(false); s.setArcherTrial(true, 6000, 6000, 3); s.setRootShield(4000, 30); s.setForgeGlow(9); }, moves: ["archer.basic", "archer.volley", "archer.pierce", "archer.brand", "archer.seed", "archer.thorns", "archer.rain", "archer.tempest"], cross: "archer.pierce", ranged: true },
    mage: { setup: (s) => { s.setNovice(false); s.setMageTrial(true); s.setForgeGlow(9); }, moves: ["mage.basic"], cross: "mage.basic", ranged: true },
  };
  const ONLY = ${JSON.stringify(opt("classes", ""))};
  if (ONLY) for (const key of Object.keys(CLASSES)) if (!ONLY.split(",").includes(key)) delete CLASSES[key];
  const body = reach.BODY_REACH;
  const strikeReach = reach.reachOf({ self: false, levelUpAge: 99, strike: true });
  const lightReach = reach.reachOf({ self: false, levelUpAge: 0, strike: false });
  // เท้า (เดโม) ห่างขอบ gap เลยระยะเอื้อม r · ท่าหันเข้าหากล้อง
  const EDGES = {
    left: (r, gap) => ({ x: L - r.side - gap, y: MY, angle: 0 }),
    right: (r, gap) => ({ x: R + r.side + gap, y: MY, angle: Math.PI }),
    top: (r, gap) => ({ x: MX, y: T - r.down - gap, angle: Math.PI / 2 }),
    bottom: (r, gap) => ({ x: MX, y: B + r.up + gap, angle: -Math.PI / 2 }),
  };
  // เป้าของ Archer/Mage กลางกล้องทดลอง (มอนในเครื่อง ไม่ผ่านเซิร์ฟเวอร์)
  // แสงเลเวลอัปวาดส่วนหนึ่ง (แสงฟุ้ง ดาว เศษแสง ตัวอักษร) ผ่านชุด loot ที่ผูกกับ canvas ของโลก: ระหว่างตรวจผูกชุดใหม่กับ canvas ทดลอง
  const lootBefore = w.loot;
  w.loot = painters.makeLootPainters(cs, { checked: matchMedia("(prefers-reduced-motion: reduce)").matches });
  const mob = w.createMonster({ id: "edge-mob", typeId: real?.typeId ?? "leaf-slime" });
  mob.setPosition(MX * U, MY * U); mob.setHp?.(100, 100);
  let n = 0;
  const act = (cls, sprites, views, ids, moveId, angle) => sprites.forEach((s, i) => {
    const p = views[i], id = ids[i];
    try {
      if (cls.ranged) w.rangedCast({ actorId: id, targetId: "edge-mob", moveId, actionId: id + "-cast-" + (++n), startedAt: 0, resolvesAt: 450, kind: moveId.endsWith(".basic") ? "basic" : "skill", mageRank: 3, angle }, 0);
      else w.playSwing({ actorId: id, moveId, kind: moveId.endsWith(".basic") ? "basic" : "skill", angle, own: false, from: { x: p.wx, y: p.wy }, durationMs: 500, reach: 80, arc: 1, ...(moveId.endsWith(".basic") ? { comboIndex: 0 } : {}) });
    } catch (e) { errors.push(moveId + ": " + String(e?.message ?? e).slice(0, 160)); }
  });
  const results = {}, images = {};
  // ภาพทั้งช่องเป็นเลขย่อ (FNV-1a 32 บิตทุกไบต์): เทียบรอบอ้างอิงกับรอบจริงแบบตรงทุก px
  const hashOf = (d) => { let h = 2166136261; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619); return h >>> 0; };
  // ต่างแบบที่เห็นบนจอ (สีคูณความทึบแล้ว 0–255) · b ไม่มี = เทียบกับว่าง · getImageData คืนสีหารความทึบ เศษปัดที่ความทึบต่ำจึงดูใหญ่เกินจริง
  const seen = (a, b) => {
    let over = 0, max = 0;
    for (let i = 0; i < a.length; i += 4) {
      const aa = a[i + 3], ba = b ? b[i + 3] : 0;
      let m = Math.abs(aa - ba);
      for (let j = 0; j < 3; j++) { const d = Math.abs((a[i + j] * aa - (b ? b[i + j] * ba : 0)) / 255); if (d > m) m = d; }
      if (m > 1) over++;
      if (m > max) max = m;
    }
    return { over, max: Math.round(max) };
  };
  // หนึ่งรอบของหนึ่งแบบ: ref ไม่มี = รอบอ้างอิง (B วาดทุกเฟรม เก็บเลขย่อของช่อง B ในเฟรมที่เกมจะวาด) · ref มี = รอบจริง (B ใช้กฎคัดของเกม)
  // --edge-self: รอบจริงก็วาด B ทุกเฟรม (ตรวจตัวเทสต์เอง: ต้องตรงรอบอ้างอิงทุกเฟรม)
  const SELF = ${JSON.stringify(flag("edge-self"))};
  const pass = (cname, cls, sname, sc, start, ref, tag) => {
    const ids = ["A", "B"].map((t) => "edge" + t + "-" + tag + "-" + cname + "-" + sname);
    const sprites = ids.map((id) => w.createPlayer({ id, isSelf: false }));
    const views = ids.map((id) => w.players.get(id));
    // ยืนที่จุดเริ่มก่อน 2 วิ (ไม่นับเป็นกำลังเดิน)
    clock = start - 2000;
    const p0 = sc.pos(0);
    sprites.forEach((s) => { cls.setup(s); s.setLabel("Edge", 5); s.setHp(100, 100); s.setPosition(p0.x * U, p0.y * U); });
    const out = { frames: sc.frames, hidden: 0, shown: 0, leakPx: 0, leakMax: 0, mismatch: 0, missPx: 0, missMax: 0, overPx: 0, overMax: 0, worst: -1, ok: true };
    const hashes = [];
    for (let f = 0; f < sc.frames; f++) {
      clock = start + (f * 1000) / 60;
      const now = clock / 1000;
      const pos = sc.pos(f);
      if (f > 0 && sc.moving) sprites.forEach((s) => s.setPosition(pos.x * U, pos.y * U));
      sc.events?.(f, sprites, views, ids, now);
      let hidden = false;
      try {
        hidden = w.playersOutside(view, now).has(views[1]);
        cs.setTransform(1, 0, 0, 1, 0, 0);
        cs.clearRect(0, 0, cv.width, RH);
        paintAt(views[0], now, 0);
        if (hidden && ref && !SELF) w.drawWarrior(NULL, img, views[1], now, false);
        else paintAt(views[1], now, 1);
      } catch (e) { errors.push(cname + " " + sname + " f" + f + ": " + String(e?.message ?? e).slice(0, 160)); }
      if (!ref) {
        if (!hidden) { const data = cs.getImageData(OX, 0, RW, RH).data; hashes[f] = { hash: hashOf(data), data }; }
        continue;
      }
      const da = cs.getImageData(0, 0, RW, RH).data;
      let bad = false;
      if (hidden) {
        // เกมข้าม B: ภาพของ A ในกล้องต้องว่าง (ถ้าระยะเอื้อมสั้นไป ภาพจะโผล่ตรงนี้)
        const leak = seen(da);
        out.hidden++; out.leakPx = Math.max(out.leakPx, leak.over); out.leakMax = Math.max(out.leakMax, leak.max);
        bad = leak.over > 0;
      } else {
        // เกมวาด B: ภาพช่อง B ต้องตรงกับรอบอ้างอิงที่ B วาดทุกเฟรมทุก px (ตำแหน่งเดียวกัน เวลาเดียวกัน)
        const db = cs.getImageData(OX, 0, RW, RH).data;
        out.shown++;
        // ไม่ตรงทุก px: วัดว่าต่างจากรอบอ้างอิงที่ตำแหน่งเดียวกันแค่ไหนบนจอ (สองรอบที่วาดเหมือนกันทุกอย่างก็ต่างกันได้ไม่กี่ px: ดู --edge-self)
        if (!ref[f]) { out.mismatch++; bad = true; }
        else if (hashOf(db) !== ref[f].hash) {
          const miss = seen(db, ref[f].data);
          out.mismatch++; out.missPx = Math.max(out.missPx, miss.over); out.missMax = Math.max(out.missMax, miss.max);
          bad = miss.over > 16 || miss.max > 16;
        }
        const vsA = seen(da, db);
        out.overPx = Math.max(out.overPx, vsA.over); out.overMax = Math.max(out.overMax, vsA.max);
      }
      if (bad && out.ok) {
        out.ok = false; out.worst = f;
        if (Object.keys(images).filter((key) => key.startsWith(cname + ":")).length < 12) images[cname + ":" + sname] = { name: cname, scenario: sname, frame: f, hidden, url: cv.toDataURL("image/png") };
      }
    }
    sprites.forEach((s) => s.destroy());
    return { out, hashes };
  };
  const run = (cname, cls, sname, sc) => {
    const start = clock;
    // รอบอุ่น (ภาพที่อบหรือเก็บไว้ตอนใช้ครั้งแรก) → รอบอ้างอิง → รอบจริง · ทั้งสามรอบเริ่มจากเวลาเดียวกัน
    pass(cname, cls, sname, sc, start, null, "warm");
    const { hashes } = pass(cname, cls, sname, sc, start, null, "ref");
    const { out } = pass(cname, cls, sname, sc, start, hashes, "run");
    hashes.length = 0;
    clock = start + (sc.frames * 1000) / 60 + 3000;
    return out;
  };
  // อุ่นภาพทุกอาชีพ (ชุด ปีก เวท) แล้วรอโหลด
  for (const [name, cls] of Object.entries(CLASSES)) {
    const s = w.createPlayer({ id: "edge-warm-" + name, isSelf: false });
    cls.setup(s); s.setPosition(me.wx + 40, me.wy);
    const p = w.players.get("edge-warm-" + name);
    paintAt(p, clock / 1000, 0);
    s.destroy();
  }
  for (let i = 0; i < 150 && !(w.archer.ready() && w.mage.ready()); i++) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 3000));
  clock = realNow.call(performance);
  try {
    performance.now = () => clock;
    for (const [cname, cls] of Object.entries(CLASSES)) {
      const list = (results[cname] = {});
      // 1) ยืนนิ่ง เลยระยะตัว 2 หน่วย ทุกขอบ
      for (const [e, at] of Object.entries(EDGES)) list["idle:" + e] = run(cname, cls, "idle-" + e, { frames: 40, pos: () => at(body, 2) });
      // 2) ทุกท่า ทุกขอบ: ยืนเลยระยะที่เกมใช้ระหว่างท่านั้น 2 หน่วย ตีเข้าหากล้อง
      for (const moveId of cls.moves) {
        const strike = !cls.ranged && isStrike(moveId, cls.novice);
        const r = strike ? strikeReach : body;
        const dur = strike ? (strikes.STRIKES.get(moveId) ?? strikes.NOVICE_STRIKES.get(moveId))?.durationS ?? 1.2 : 1.4;
        for (const [e, at] of Object.entries(EDGES)) {
          const pos = at(r, 2);
          list[moveId + ":" + e] = run(cname, cls, moveId + "-" + e, { frames: Math.ceil((dur + 0.4) * 60), pos: () => pos, events: (f, s, v, ids) => { if (f === 2) act(cls, s, v, ids, moveId, pos.angle); } });
        }
      }
      // 3) แสงเลเวลอัป ทุกขอบ
      for (const [e, at] of Object.entries(EDGES)) {
        const pos = at(lightReach, 2);
        list["levelUp:" + e] = run(cname, cls, "levelUp-" + e, { frames: 100, pos: () => pos, events: (f, s, v) => { if (f === 2) v.forEach((p) => (p.levelUpAt = clock / 1000)); } });
      }
      // 4) เดินข้ามขอบขณะตี: จากซ้ายเข้ากล้อง และจากล่างขึ้นมา (ท่าที่เอื้อมไกลสุดของอาชีพ ซ้ำทุก 40 เฟรม) · จากล่างมีเลเวลอัปกลางทาง
      const sx = L - strikeReach.side - 260, ex = L + 40;
      list["cross:left"] = run(cname, cls, "cross-left", { frames: 160, moving: true, pos: (f) => ({ x: sx + ((ex - sx) * f) / 159, y: MY }), events: (f, s, v, ids) => { if (f % 40 === 2) act(cls, s, v, ids, cls.cross, 0); } });
      const sy = B + lightReach.up + 80, ey = B - 30;
      list["cross:bottom"] = run(cname, cls, "cross-bottom", { frames: 200, moving: true, pos: (f) => ({ x: MX, y: sy + ((ey - sy) * f) / 199 }), events: (f, s, v, ids) => { if (f % 40 === 2) act(cls, s, v, ids, cls.cross, -Math.PI / 2); if (f === 120) v.forEach((p) => (p.levelUpAt = clock / 1000)); } });
    }
  } finally {
    performance.now = realNow;
    console.error = origError;
    window.removeEventListener("error", onError);
    mob.destroy();
    w.loot = lootBefore;
  }
  return { results, images, view, self: SELF, reach: { body, strike: strikeReach, levelUp: lightReach }, errors: [...new Set(errors)].slice(0, 30) };
})()`;

/** ในหน้าเกม: ผู้เล่นทดลอง n คน (inside คนในกล้อง ที่เหลือนอกกล้อง) วิ่งไปมาและตีทุก 1.5 วิ · ตัวขับวิ่งทุกเฟรม */
const CROWD_SETUP = (n, inside) => `(() => {
  const w = __upclass.scene.world, view = __upclass.scene.cameras.main.worldView;
  const me = [...w.players.values()].find((p) => p.isSelf);
  (globalThis.__crowd?.stop ?? (() => {}))();
  const list = [];
  for (let i = 0; i < ${n}; i++) {
    const id = "crowd-" + i, s = w.createPlayer({ id, isSelf: false });
    s.setNovice(i % 4 === 0); s.setStarterOutfit(i % 4 === 0);
    if (i % 4 === 2) s.setArcherTrial(true, 0, 0, 1);
    if (i % 4 === 3) s.setMageTrial(true);
    s.setLabel("Crowd " + i, 3 + (i % 9)); s.setHp(100, 100);
    const ring = 1 + (i % 3) * 0.6, side = i % 2 ? 1 : -1;
    const ax = i < ${inside} ? me.wx + ((i % 5) - 2) * 120 : (side > 0 ? view.right : view.x) + side * (450 + ring * 300 + (i % 7) * 40);
    const ay = i < ${inside} ? me.wy + ((i % 3) - 1) * 90 : view.centerY + ((i % 5) - 2) * 160;
    s.setPosition(ax, ay);
    list.push({ id, s, ax, ay, phase: i * 0.7, kind: i % 4 });
  }
  let stop = false, frame = 0;
  const tick = () => {
    if (stop) return;
    const t = performance.now() / 1000;
    frame++;
    for (const c of list) {
      c.s.setPosition(c.ax + Math.sin(t * 1.3 + c.phase) * 140, c.ay + Math.cos(t * 0.9 + c.phase) * 30);
      if ((frame + c.phase * 10) % 90 < 1) {
        const p = w.players.get(c.id);
        if (c.kind < 2) w.playSwing({ actorId: c.id, moveId: c.kind === 0 ? "warrior.basic" : frame % 360 < 90 ? "warrior.storm" : "warrior.basic", kind: "basic", angle: 0, own: false, from: { x: p.wx, y: p.wy }, durationMs: 500, reach: 80, arc: 1, comboIndex: frame % 3 });
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  globalThis.__crowd = { stop: () => { stop = true; for (const c of list) c.s.destroy(); } };
  return list.length;
})()`;

/** ในหน้าเกม: วัดช่วงห่างเฟรมและตัวที่วาด เป็นเวลา ms */
const CROWD_MEASURE = (ms) => `(async () => {
  const w = __upclass.scene.world;
  const gaps = [], painted = [];
  let last = 0, done = false;
  const step = (t) => { if (last) gaps.push(t - last); last = t; painted.push(w.playerPaint.painted); if (!done) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  await new Promise((r) => setTimeout(r, ${ms}));
  done = true;
  gaps.sort((a, b) => a - b);
  const mean = gaps.reduce((s, x) => s + x, 0) / Math.max(1, gaps.length);
  return { frames: gaps.length, gapMean: Math.round(mean * 100) / 100, gapP95: Math.round((gaps[Math.floor(gaps.length * 0.95)] ?? 0) * 100) / 100,
    paintedMean: Math.round((painted.reduce((s, x) => s + x, 0) / Math.max(1, painted.length)) * 10) / 10, players: w.players.size };
})()`;

async function main() {
  const only = new Set(opt("only", "reach,twins,edge,crowd,profile").split(","));
  const RATE = Number(opt("rate", "4")), SECONDS = Number(opt("seconds", "6"));
  const ORDER = opt("order", "off,on,on,off").split(",").map((x) => x === "on");
  const health = await fetch("http://127.0.0.1:8097/health").then((r) => r.status, () => "ไม่ตอบ");
  log(`เกมจริง /health: ${health} (อ่านอย่างเดียว)`);
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const ctx = await startServers();
  log(`Vite ${ctx.client} · เซิร์ฟเวอร์ ${ctx.port}`);
  const br = await launch(chrome);
  const result = { stamp: STAMP, size: `${W}x${H}`, dpr: DPR };
  let failed = 0;
  try {
    await enter(br.page, ctx);
    if (only.has("reach")) {
      const m = await br.page.send("Runtime.evaluate", { expression: MEASURE, returnByValue: true, awaitPromise: true }, 600_000);
      if (m.exceptionDetails) throw new Error(m.exceptionDetails.exception?.description ?? m.exceptionDetails.text);
      const r = m.result?.value;
      if (r?.error) throw new Error(r.error);
      result.reach = r;
      // (G18.92) สกิลที่วาดกับตัวเทียบ STRIKE_REACH รวมตัว · แสงเลเวลอัปเทียบ LEVEL_UP_REACH รวมตัว · ที่เหลือเทียบ BODY_REACH
      const limitOf = (cat) => (cat.startsWith("strike:") ? r.strike : cat === "levelUp" ? r.levelUp : r.body);
      const limitName = (cat) => (cat.startsWith("strike:") ? "STRIKE" : cat === "levelUp" ? "LEVEL_UP" : "BODY");
      const side = (v) => Math.max(v.left, v.right);
      for (const [cat, v] of Object.entries(r.result).sort()) {
        const lim = limitOf(cat);
        const fits = side(v) <= lim.side && v.up <= lim.up && v.down <= lim.down;
        if (!fits) failed++;
        const world = (d) => Math.round(d * r.unit);
        const room = Math.min(lim.side - side(v), lim.up - v.up, lim.down - v.down);
        log(`${cat.padEnd(18)} ซ้าย ${v.left} ขวา ${v.right} บน ${v.up} ล่าง ${v.down} (เดโม) = ข้าง ${world(side(v))} บน ${world(v.up)} ล่าง ${world(v.down)} px โลก · ${v.frames} เฟรม · ${fits ? `อยู่ใน ${limitName(cat)} (เหลือ ${r1(room)})` : `เกิน ${limitName(cat)} ${r1(-room)}`}`);
      }
      for (const [name, lim] of [["BODY_REACH", r.body], ["STRIKE (รวมตัว)", r.strike], ["LEVEL_UP (รวมตัว)", r.levelUp]]) log(`${name} ข้าง ${lim.side} บน ${lim.up} ล่าง ${lim.down} (เดโม) = ${Math.round(lim.side * r.unit)} / ${Math.round(lim.up * r.unit)} / ${Math.round(lim.down * r.unit)} px โลก`);
      const missing = ["archer:idle", "archer:cast", "mage:idle", "mage:cast", "levelUp"].filter((cat) => !r.result[cat]);
      if (missing.length) { failed++; log(`ไม่ได้วัด: ${missing.join(" ")}`); }
      if (r.errors.length) log(`ข้อผิดพลาดระหว่างวัด: ${r.errors.join(" | ")}`);
    }
    if (only.has("twins")) {
      const m = await br.page.send("Runtime.evaluate", { expression: TWINS, returnByValue: true, awaitPromise: true }, 600_000);
      if (m.exceptionDetails) throw new Error(m.exceptionDetails.exception?.description ?? m.exceptionDetails.text);
      const r = m.result?.value;
      if (r?.error) throw new Error(r.error);
      result.twins = r;
      for (const [name, im] of Object.entries(r.results.__img ?? {})) {
        const file = path.join(OUT, `twins-${name}-f${im.frame}.png`);
        fs.writeFileSync(file, Buffer.from(String(im.url).replace(/^data:image\/png;base64,/, ""), "base64"));
        log(`ภาพแฝด ${name} เฟรม ${im.frame} (A | B | จุดต่าง) ${file}`);
      }
      delete r.results.__img;
      for (const [name, v] of Object.entries(r.results)) {
        if (!v.pixelsOk || !v.stateOk) failed++;
        const leaks = [...new Set(v.pixels.flatMap((x) => x.leak ?? []))];
        for (const x of v.pixels) if (x.before?.length || x.after?.length) log(`${name.padEnd(8)} f${x.frame} สถานะ A≠B ก่อนวาด: ${(x.before ?? []).slice(0, 6).join(" | ") || "-"} · หลังวาด: ${(x.after ?? []).slice(0, 6).join(" | ") || "-"}`);
        if (leaks.length) log(`${name.padEnd(8)} ค่าของ canvas ที่ค้างจากการวาดก่อนหน้า (A วาดทุกเฟรม · B วาดเฉพาะเฟรมที่เห็น): ${leaks.slice(0, 12).join(" | ")}`);
        const top = (key) => Math.max(0, ...v.pixels.map((x) => x[key] ?? 0));
        log(`${name.padEnd(8)} ภาพเฟรมแรกที่เห็น (B ข้ามการวาด เทียบกับ B วาดทุกเฟรม ช่องเดิม เวลาเดิม) ${v.pixels.map((x) => `f${x.frame}:${x.overRef}`).join(" ")} px ต่างเกิน 1/255 · ต่างสูงสุด ${top("maxRef")}/255 · ต่างแม้ 1/255 รวม ${v.pixels.reduce((s, x) => s + (x.exactRef ?? 0), 0)} px · ${v.pixelsOk ? "ผ่าน" : "ไม่ผ่าน"} (เกณฑ์ ${v.limitPx} px ต่อเฟรม และ 16/255) · ตัวควบคุม: B วาดทุกเฟรมซ้ำ (รอบ 3↔1) ${(v.noise ?? []).map((x) => `f${x.frame}:${x.over}`).join(" ")} px ต่างสูงสุด ${Math.max(0, ...(v.noise ?? []).map((x) => x.max))}/255, A รอบ 1↔2 สูงสุด ${top("overA")} px, ช่อง A↔D สูงสุด ${top("overD")} px · สถานะหลัง 300 เฟรม ${v.stateOk ? "เท่ากัน" : "ต่าง: " + [...v.stateB, ...v.stateC].join(" | ")}`);
      }
      if (r.errors.length) { failed++; log(`ข้อผิดพลาด: ${r.errors.join(" | ")}`); } else log("ไม่มีข้อผิดพลาดหรือ console.error");
    }
    if (only.has("edge")) {
      const m = await br.page.send("Runtime.evaluate", { expression: EDGE, returnByValue: true, awaitPromise: true }, 900_000);
      if (m.exceptionDetails) throw new Error(m.exceptionDetails.exception?.description ?? m.exceptionDetails.text);
      const r = m.result?.value;
      if (r?.error) throw new Error(r.error);
      for (const im of Object.values(r.images ?? {})) {
        const name = im.name;
        const file = path.join(OUT, `edge-${name}-${im.scenario}-f${im.frame}.png`);
        fs.writeFileSync(file, Buffer.from(String(im.url).replace(/^data:image\/png;base64,/, ""), "base64"));
        log(`ภาพขอบกล้อง ${name} ${im.scenario} เฟรม ${im.frame} (${im.hidden ? "B ถูกข้าม: ช่อง A ต้องว่าง" : "B วาด: ช่อง A | ช่อง B"}) ${file}`);
      }
      delete r.images;
      result.edge = r;
      log(`ขอบกล้อง${r.self ? " (ตรวจตัวเทสต์: B วาดทุกเฟรมทั้งสองรอบ)" : ""}: กล้องทดลอง ${r.view.width}x${r.view.height} px โลก · ระยะ (เดโม) ตัว ${JSON.stringify(r.reach.body)} สกิล ${JSON.stringify(r.reach.strike)} เลเวลอัป ${JSON.stringify(r.reach.levelUp)}`);
      for (const [name, list] of Object.entries(r.results)) {
        const all = Object.entries(list);
        const bad = all.filter(([, v]) => !v.ok);
        const top = (key) => Math.max(0, ...all.map(([, v]) => v[key]));
        const sum = (key) => all.reduce((s, [, v]) => s + v[key], 0);
        const crossed = all.filter(([k]) => k.startsWith("cross:")).every(([, v]) => v.hidden > 0 && v.shown > 0);
        if (bad.length || !crossed) failed++;
        log(`${name.padEnd(8)} ${all.length} แบบ · เฟรมที่ B ถูกข้าม ${sum("hidden")} (ภาพ A โผล่ในกล้องมากสุด ${top("leakPx")} px ${top("leakMax")}/255) · เฟรมที่ B วาด ${sum("shown")} ภาพ B ตรงรอบอ้างอิงทุก px ${sum("shown") - sum("mismatch")}/${sum("shown")} ที่เหลือต่างมากสุด ${top("missPx")} px ${top("missMax")}/255 (ข้อมูล: B เทียบ A คนละช่อง มากสุด ${top("overPx")} px ${top("overMax")}/255) · เดินข้ามขอบ ${crossed ? "มีทั้งข้ามและวาด" : "ไม่ครบ"} · ${bad.length ? "ไม่ผ่าน " + bad.map(([k, v]) => `${k} f${v.worst}`).join(" ") : "ผ่าน"}`);
        for (const [k, v] of all.filter(([key]) => key.startsWith("cross:"))) log(`${name.padEnd(8)}   ${k} ข้าม ${v.hidden} วาด ${v.shown} · โผล่ ${v.leakPx} px · ตรงรอบอ้างอิง ${v.shown - v.mismatch}/${v.shown} (ที่เหลือ ${v.missPx} px ${v.missMax}/255) · B เทียบ A ${v.overPx} px ${v.overMax}/255`);
      }
      if (r.errors.length) { failed++; log(`ข้อผิดพลาด: ${r.errors.join(" | ")}`); } else log("ไม่มีข้อผิดพลาดหรือ console.error");
    }
    if (only.has("crowd")) {
      result.crowd = [];
      await br.page.send("Performance.enable");
      for (const [n, inside] of [[8, 2], [30, 5]]) {
        await br.page.eval(CROWD_SETUP(n, inside));
        await sleep(3000);
        await br.page.send("Emulation.setCPUThrottlingRate", { rate: RATE });
        // (G18.92) ลำดับสลับ ปิด เปิด เปิด ปิด (ABBA): ค่าที่ไหลตามเวลาหักล้างกัน · --order เปลี่ยนได้
        for (const cull of ORDER) {
          await br.page.eval(`(__upclass.scene.world.cullPlayers = ${cull}, true)`);
          await sleep(1000);
          const before = await br.page.send("Performance.getMetrics");
          const r = await br.page.eval(CROWD_MEASURE(SECONDS * 1000), SECONDS * 1000 + 60_000);
          const after = await br.page.send("Performance.getMetrics");
          const metric = (m, name) => m.metrics.find((x) => x.name === name)?.value ?? 0;
          const taskMs = ((metric(after, "TaskDuration") - metric(before, "TaskDuration")) * 1000) / Math.max(1, r.frames);
          const row = { players: n, inside, cull, rate: RATE, ...r, taskMsPerFrame: Math.round(taskMs * 100) / 100 };
          result.crowd.push(row);
          log(`${n} คน (ในกล้อง ${inside}) ข้ามการวาด ${cull ? "เปิด" : "ปิด"} · CPU ×${RATE}: ${r.frames} เฟรม ช่วงห่าง เฉลี่ย ${r.gapMean} p95 ${r.gapP95} ms · งาน Chrome ${row.taskMsPerFrame} ms/เฟรม · วาดตัว ${r.paintedMean}/${r.players}`);
        }
        await br.page.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        await br.page.eval("(globalThis.__crowd?.stop(), true)");
      }
    }
    if (only.has("profile")) {
      // (G18.92) ตัวอย่าง CPU ของ V8 ระหว่างผู้เล่น 30 คน (ในกล้อง 5) CPU ×RATE: จัดกลุ่มด้วย frame-groups.mjs (กลุ่มเดียวกับ slow-laptop.mjs)
      // และเวลารวมของฟังก์ชันหลักต่อเฟรม (รวมทุกอย่างที่มันเรียก) · ไฟล์ .cpuprofile เก็บไว้ใน --out
      const { groupProfile, codePath } = await import("./frame-groups.mjs");
      const KEYS = [
        ["drawWarrior (ทุกผู้เล่น ทางวาดตัว)", /art\/world\/world\.ts$/, "drawWarrior"],
        ["ArcherArt.draw", /art\/world\/archer-art\.ts$/, "draw"],
        ["MageArt.draw", /art\/world\/mage-art\.ts$/, "draw"],
        ["warrior-rig draw", /art\/world\/warrior-rig\.ts$/, "draw"],
        ["ป้ายชื่อ drawNameplates", /art\/world\/world\.ts$/, "drawNameplates"],
        ["การหลบกันของป้าย stackPlates", /logic\/nameplates\.ts$/, "stackPlates"],
        ["ป้ายมอน layoutMonsterLabels", /art\/world\/world\.ts$/, "layoutMonsterLabels"],
        ["คัดผู้เล่น playersOutside", /art\/world\/world\.ts$/, "playersOutside"],
        ["แสงเลเวลอัป drawLevelUp", /art\/world\/world\.ts$/, "drawLevelUp"],
        ["เวลาท่า emitActionEffects", /art\/world\/world\.ts$/, "emitActionEffects"],
        ["WarriorView.tick", /art\/world\/warrior\.ts$/, "tick"],
        ["world.render ทั้งหมด", /art\/world\/world\.ts$/, "render"],
      ].map(([label, re, fn]) => ({ label, re, fn }));
      const inclusive = (profile, frames) => {
        const nodes = new Map(profile.nodes.map((x) => [x.id, x]));
        const parent = new Map();
        for (const x of profile.nodes) for (const c of x.children ?? []) parent.set(c, x.id);
        const memo = new Map();
        const labelsOf = (id) => {
          let hit = memo.get(id);
          if (hit) return hit;
          const set = new Set();
          for (let cur = id; cur !== undefined; cur = parent.get(cur)) {
            const f = nodes.get(cur).callFrame, p = codePath(f.url);
            for (const key of KEYS) if (key.fn === f.functionName && key.re.test(p)) set.add(key.label);
          }
          memo.set(id, (hit = [...set]));
          return hit;
        };
        const deltas = profile.timeDeltas ?? [];
        const typical = [...deltas].filter((d) => d > 0).sort((a, b) => a - b)[Math.floor(deltas.length / 2)] ?? 500;
        const sum = new Map(KEYS.map((key) => [key.label, 0]));
        for (let i = 0; i < profile.samples.length; i++) {
          const us = deltas[i + 1] > 0 ? deltas[i + 1] : typical;
          for (const label of labelsOf(profile.samples[i])) sum.set(label, sum.get(label) + us);
        }
        return [...sum].map(([label, us]) => ({ label, msPerFrame: Math.round((us / 1000 / Math.max(1, frames)) * 100) / 100 }));
      };
      result.profile = [];
      await br.page.send("Performance.enable");
      await br.page.send("Profiler.enable");
      const PS = Number(opt("profile-seconds", "15"));
      const CULLS = opt("profile-cull", "on,off").split(",").map((x) => x === "on");
      await br.page.eval(CROWD_SETUP(30, 5));
      await sleep(3000);
      await br.page.send("Emulation.setCPUThrottlingRate", { rate: RATE });
      for (const cull of CULLS) {
        await br.page.eval(`(__upclass.scene.world.cullPlayers = ${cull}, true)`);
        await sleep(1500);
        await br.page.send("Profiler.setSamplingInterval", { interval: 500 });
        await br.page.send("Profiler.start");
        const before = await br.page.send("Performance.getMetrics");
        const r = await br.page.eval(CROWD_MEASURE(PS * 1000), PS * 1000 + 60_000);
        const after = await br.page.send("Performance.getMetrics");
        const prof = (await br.page.send("Profiler.stop", {}, 120_000)).profile;
        const metric = (mm, name) => mm.metrics.find((x) => x.name === name)?.value ?? 0;
        const taskMs = ((metric(after, "TaskDuration") - metric(before, "TaskDuration")) * 1000) / Math.max(1, r.frames);
        const g = groupProfile(prof, { frames: Math.max(1, r.frames), top: 25 });
        const keys = inclusive(prof, r.frames);
        fs.writeFileSync(path.join(OUT, `crowd-30-${cull ? "on" : "off"}.cpuprofile`), JSON.stringify(prof));
        result.profile.push({ players: 30, inside: 5, cull, rate: RATE, ...r, taskMsPerFrame: Math.round(taskMs * 100) / 100, busyMsPerFrame: g.busyMsPerFrame, idleMsPerFrame: g.idleMsPerFrame, groups: g.groups, keys, topFns: g.topFns, nativeTop: g.nativeTop, worldLines: g.worldLines, samples: g.samples, intervalUs: g.intervalUs });
        log(`โปรไฟล์ 30 คน ข้ามการวาด ${cull ? "เปิด" : "ปิด"} · CPU ×${RATE}: ${r.frames} เฟรม · งาน Chrome ${Math.round(taskMs * 100) / 100} ms/เฟรม · เธรดหลักไม่ว่าง ${g.busyMsPerFrame} ms/เฟรม · ตัวที่วาด ${r.paintedMean}`);
        log(`  กลุ่ม (ms/เฟรม): ${g.groups.map((x) => `${x.group} ${x.msPerFrame}`).join(" · ")}`);
        log(`  ฟังก์ชันหลัก (รวมที่เรียกต่อ): ${keys.map((x) => `${x.label} ${x.msPerFrame}`).join(" · ")}`);
        log(`  อันดับฟังก์ชัน: ${g.topFns.slice(0, 12).map((x) => `${x.fn} ${x.path.split("/").pop()}:${x.line} ${x.msPerFrame}`).join(" · ")}`);
      }
      await br.page.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await br.page.eval("(globalThis.__crowd?.stop(), true)");
    }
    result.pageErrors = br.page.errors.slice(0, 10);
    if (result.pageErrors.length) log(`ข้อผิดพลาดของหน้า: ${result.pageErrors.join(" | ")}`);
  } finally {
    fs.writeFileSync(path.join(OUT, "player-reach.json"), JSON.stringify(result, null, 1));
    await closeChrome(br);
    await stopChildren();
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* ยังล็อก */ }
  }
  log(`ผล ${path.join(OUT, "player-reach.json")}`);
  return failed;
}

main().then((over) => process.exit(over ? 1 : 0), async (e) => {
  console.error(e);
  await stopChildren();
  process.exit(2);
});
