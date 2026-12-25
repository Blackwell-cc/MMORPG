// (G15.46 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) ภาพป้ายมอนในฝูงแรกจริง ดูแบบผู้เล่น: ตีตัวไหนอยู่ ฝูงนี้เลเวลประมาณเท่าไร
//   1-outside  ยืนนอกฝูงห่างตัวที่ใกล้สุด ~300 px
//   2-in-pack  ยืนกลางฝูง ตีหนึ่งครั้งให้ตัวอื่นมาช่วย รอจนมอน 5 ตัวรุมอยู่รอบตัว เมาส์ชี้ (= เล็ง) ตัวหนึ่ง
//   3-auto-1..3 แบบเดียวกับ 2 แต่เปิด AUTO ถ่ายห่างกัน 1 วินาที
// ผล: <out>/<ขนาดจอ>/*.png + <out>/report.json (ป้ายแต่ละตัว: เต็ม/สั้น/ซ่อน ตัวที่เล็ง ระยะจากผู้เล่น) + สรุปในคอนโซล
//
// เซิร์ฟเวอร์ทดสอบ (ฝูงตามเควสหลักแบบเซิร์ฟเวอร์จริง · เกิดห่าง p25 ไปทางตะวันตก ~300 px · ตัวละครใหม่ชื่อขึ้นต้น lp เริ่ม Lv 10 ทนการรุม):
//   node --import tsx tools/e2e/test-server.mts --port 2902 --save <ไฟล์ทิ้งได้.sqlite> --main-quest --meadow-spawn 5900,3800 --level-for lp=10
//   node tools/e2e/label-shots.mjs --client http://localhost:5301 --port 2902 --out D:/upclass-tmp/E/labels [--sizes 1366x768,1920x1080] [--pack 6333,3793]
// ไม่แตะพอร์ตของเจ้าของ เกมออนไลน์ หรือทีมอื่น (2567 5173 8080 8096 8097) · เสียงปิด (?mute=1 + --mute-audio) · โปรไฟล์ Chrome ใหม่ทุกขนาดจอ (ลบเมื่อจบ)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2902"));
const SIZES = opt("sizes", "1366x768,1920x1080").split(",").map((s) => s.split("x").map(Number));
/** กลางฝูง p25 (MEADOW_PACKS) · มอนในฝูง = ตัวที่อยู่ในระยะ PACK_R จากจุดนี้ตอนเริ่ม */
const [PACK_X, PACK_Y] = opt("pack", "6333,3793").split(",").map(Number);
const PACK_R = 260;
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-label-shots-${Date.now()}`)));
/** โปรไฟล์ Chrome ชั่วคราว (ลบเมื่อจบ) */
const PROFILES = path.resolve(opt("profiles", os.tmpdir()));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];

const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097]);
if (FORBIDDEN.has(GAME_PORT) || FORBIDDEN.has(Number(new URL(CLIENT).port || 80))) {
  console.error(`ห้ามใช้พอร์ต ${[...FORBIDDEN].join(" ")} (เจ้าของเล่นหรือเกมออนไลน์)`);
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const visibleJs = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); })`;

// ---------------------------------------------------------------------------------------------
// Chrome (แบบเดียวกับ tools/e2e/first-use.mjs)
class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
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
  async read(expr) {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval(`globalThis.__upclass ? (${expr}) : undefined`).catch(() => undefined);
      if (v !== undefined) return v;
      await sleep(100);
    }
    return undefined;
  }
  visible(sel) {
    return this.eval(visibleJs(sel)).catch(() => false);
  }
  /** ปุ่มบนแป้นพิมพ์จริง (code + key + windowsVirtualKeyCode: ปุ่มเมนูอ่าน e.code ปุ่ม Phaser อ่าน keyCode) */
  async press(code, vk) {
    const key = code === "Escape" ? "Escape" : code.replace(/^Key|^Digit/, "").toLowerCase();
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(50);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async click(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none" });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }
  /** คลิกกลางชิ้นแรกที่เห็นและตรง selector (และมีข้อความนี้ถ้าใส่) · คืน false ถ้าไม่เจอ */
  async clickEl(selector, text = "") {
    const at = await this.eval(`(() => { const els = [...document.querySelectorAll(${JSON.stringify(selector)})].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true })) && (e.innerText || "").includes(${JSON.stringify(text)}); });
      const e = els[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    if (!at) return false;
    await this.click(at.x, at.y);
    return true;
  }
  async shot(file) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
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

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน (แบบ first-use.mjs): ยืนยันชื่อจาก ?name= ทันที */
const AUTO_NAME = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

async function launch(label, w, h) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const profile = path.join(PROFILES, `upclass-label-shots-${label}-${process.pid}`);
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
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
  await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
  return { page, proc, debugPort, profile, exited: new Promise((r) => proc.once("exit", r)) };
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
  await sleep(500);
  fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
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

// ---------------------------------------------------------------------------------------------
// ---------------------------------------------------------------------------------------------
// เกม
const SLOT = String(Date.now()).slice(-6);
const gameUrl = (si) => `${CLIENT}/?${new URLSearchParams({ mute: "1", map: "meadow-01", slot: `lp${si}${SLOT}`, name: `lp${si}${SLOT.slice(-4)}`, port: String(GAME_PORT) })}`;
const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");
const self = (page) => page.read("__upclass.predicted()");
const mobs = (page) => page.read("__upclass.monsters()");
/** ป้ายที่ world.ts จัดไว้เฟรมล่าสุด (โหมดและที่วาด) */
const placesJs = "[...(__upclass.scene.world.labelPlaces ?? new Map())].map(([id, p]) => [id, p.mode, Math.round(p.y)])";
const canvasAt = (page) => page.eval(`(() => { const c = document.querySelector("#game canvas") ?? document.querySelector("canvas"); const r = c.getBoundingClientRect(); return { x: r.left, y: r.top }; })()`);
async function screenOf(page, x, y) {
  const at = await page.read(`__upclass.screenOf(${x}, ${y})`);
  const c = await canvasAt(page);
  return { x: Math.round(at.x + c.x), y: Math.round(at.y + c.y) };
}
const hover = async (page, p) => page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y, button: "none" });
/** เดินแบบคลิกขวา (ฉากหาทางเอง) แล้วรอถึง */
async function walkTo(page, x, y, near = 30, ms = 20_000) {
  await page.eval(`(() => { __upclass.scene.rightClick = { x: ${x}, y: ${y} }; return true; })()`);
  return waitFor(`เดินถึง ${x},${y}`, async () => {
    const me = await self(page);
    return me && Math.hypot(me.x - x, me.y - y) <= near ? me : undefined;
  }, ms, 150);
}
/** มอนในฝูง (ตอนเริ่ม: ในระยะ PACK_R จากกลางฝูง) */
let packIds = [];
async function snapshot(page, name, aim) {
  const me = await self(page);
  const all = (await mobs(page)) ?? [];
  const places = new Map(((await page.read(placesJs)) ?? []).map(([id, mode, y]) => [id, { mode, y }]));
  const targeted = await page.read("__upclass.targeted() ?? null");
  const hp = await page.read("(() => { const p = __upclass.view().players.find((q) => q.self); return p ? { hp: p.hp, maxHp: p.maxHp } : null; })()");
  const pack = all.filter((m) => packIds.includes(m.id)).map((m) => ({
    id: m.id, d: Math.round(Math.hypot(m.x - me.x, m.y - me.y)), mode: places.get(m.id)?.mode ?? "none", aimed: m.id === targeted,
  })).sort((a, b) => a.d - b.d);
  const count = (mode) => pack.filter((m) => m.mode === mode).length;
  const row = { name, me: { x: Math.round(me.x), y: Math.round(me.y) }, hp, targeted, aim: aim ?? null, near: pack.filter((m) => m.d <= 150).length,
    full: count("full"), short: count("short"), hidden: count("hidden"), none: count("none"), pack };
  log(`  ${name}: ฝูง ${pack.length} ตัว (ใกล้ ≤150 px ${row.near}) · เต็ม ${row.full} สั้น ${row.short} ซ่อน ${row.hidden}${row.none ? ` ไม่มีป้าย ${row.none}` : ""} · เล็ง ${targeted ?? "-"} ${pack.find((m) => m.aimed)?.mode ?? ""} · HP ${hp ? `${hp.hp}/${hp.maxHp}` : "?"}`);
  return row;
}

const results = [];
async function sizeRun(si, w, h) {
  const size = `${w}x${h}`;
  const dir = path.join(OUT, size);
  fs.mkdirSync(dir, { recursive: true });
  const br = await launch(`s${si}`, w, h);
  const page = br.page;
  const rows = [];
  const shot = async (name, aim) => {
    const row = await snapshot(page, name, aim);
    await page.shot(path.join(dir, `${name}.png`));
    row.shot = path.join(dir, `${name}.png`);
    rows.push(row);
    return row;
  };
  try {
    await page.send("Page.navigate", { url: gameUrl(si) });
    await waitFor("เข้าทุ่ง", async () => {
      const v = await page.read("__upclass.view()");
      return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
    }, 90_000, 300);
    await waitFor("จอโหลดหาย", async () => (await coverUp(page)) === false, 40_000, 100);
    // ตัวละครของรอบก่อนยังค้างในห้องช่วงรอต่อใหม่ (ยืนในฝูง กินที่ป้าย): รอจนเหลือเราคนเดียว
    const t0 = Date.now();
    await waitFor("เหลือผู้เล่นคนเดียวในห้อง", async () => (await page.read("__upclass.view().players.length")) === 1, 180_000, 1000);
    if (Date.now() - t0 > 1500) log(`${size}: รอตัวละครรอบก่อนออกจากห้อง ${((Date.now() - t0) / 1000).toFixed(0)} วิ`);
    // ฝูงจากรอบก่อนกลับบ้าน/เกิดใหม่ (4 วินาที) · ป้ายนิ่ง
    await sleep(6000);
    const job = await page.read("__upclass.scene.growthJob ?? 'unknown'");
    const level = await page.read("__upclass.scene.link.state?.players?.get(__upclass.scene.link.sessionId)?.level ?? null");
    const zoom = await page.read("__upclass.scene.cameras.main.zoom");
    const all = (await mobs(page)) ?? [];
    packIds = all.filter((m) => Math.hypot(m.x - PACK_X, m.y - PACK_Y) <= PACK_R).map((m) => m.id);
    log(`${size}: ${job} Lv ${level} · กล้อง ${zoom?.toFixed(3)} · ฝูง ${packIds.length} ตัว (${packIds.join(" ")})`);
    if (packIds.length < 4) throw new Error(`ไม่เจอฝูงที่ ${PACK_X},${PACK_Y} (เจอ ${packIds.length} ตัว) · เซิร์ฟเวอร์ต้องใช้ --main-quest`);

    // 1 นอกฝูง: ห่างตัวที่ใกล้สุด ~300 px (จุดเกิด 5900,3800) · เมาส์ไว้ที่ว่างข้างตัว ไม่ชี้มอน
    let me = await self(page);
    const nearest = () => all.filter((m) => packIds.includes(m.id)).reduce((b, m) => Math.min(b, Math.hypot(m.x - me.x, m.y - me.y)), Infinity);
    if (Math.abs(nearest() - 300) > 60) {
      const ang = Math.atan2(me.y - PACK_Y, me.x - PACK_X);
      const closest = Math.min(...all.filter((m) => packIds.includes(m.id)).map((m) => Math.hypot(m.x - PACK_X, m.y - PACK_Y)));
      me = await walkTo(page, Math.round(PACK_X + Math.cos(ang) * (300 + closest)), Math.round(PACK_Y + Math.sin(ang) * (300 + closest)), 40);
    }
    await hover(page, await screenOf(page, me.x, me.y - 260));
    await sleep(1500);
    await shot("1-outside");

    // 2 กลางฝูง: เดินเข้ากลางฝูง ตีตัวใกล้สุดหนึ่งครั้ง (ตัวอื่นมาช่วย) แล้วเมาส์ชี้ตัวนั้นค้างไว้จนรุม 5 ตัว
    // กลางฝูงมีมอนยืนบัง: ถึงในระยะ 90 px ก็พอ · เดินไม่ถึงใน 10 วินาทีก็ถ่ายจากตรงนั้น
    me = await walkTo(page, PACK_X, PACK_Y, 90, 10_000).catch(async () => { log("  เดินเข้ากลางฝูงไม่ถึงใน 10 วินาที"); return self(page); });
    const live = async () => ((await mobs(page)) ?? []).filter((m) => packIds.includes(m.id));
    const closestTo = (list, p) => list.reduce((b, m) => (!b || Math.hypot(m.x - p.x, m.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? m : b), undefined);
    let aim = closestTo(await live(), me)?.id;
    const point = async () => {
      const m = (await live()).find((q) => q.id === aim) ?? closestTo(await live(), await self(page));
      if (!m) return undefined;
      aim = m.id;
      const p = await screenOf(page, m.x, m.y - 20);
      await hover(page, p);
      return p;
    };
    const p = await point();
    if (p) await page.click(p.x, p.y);
    // ตีหนึ่งครั้งเรียกผู้ช่วยได้ไม่เกิน 3 ตัว (PACK_DEFAULT.maxHelpers) · ยังมาไม่ครบ 5 ตัวใน 6 วินาทีตีอีกครั้ง
    const start = Date.now();
    let near = 0, again = false;
    while (Date.now() - start < 20_000) {
      const q = await point();
      me = await self(page);
      near = (await live()).filter((m) => Math.hypot(m.x - me.x, m.y - me.y) <= 150).length;
      if (near >= 5) break;
      // เลือดเหลือไม่ถึง 40%: ถ่ายเลย (ไม่รอจนล้ม)
      const hp = await page.read("(() => { const p = __upclass.view().players.find((q) => q.self); return p ? p.hp / p.maxHp : 1; })()");
      if (hp < 0.4) { log(`  เลือดเหลือ ${Math.round(hp * 100)}% ถ่ายเลย`); break; }
      if (!again && Date.now() - start > 6_000 && q) { await page.click(q.x, q.y); again = true; }
      await sleep(200);
    }
    for (let i = 0; i < 6; i++) { await point(); await sleep(100); }
    await shot("2-in-pack", aim);

    // 3 AUTO: เปิดหน้า AUTO กดเริ่ม แล้วถ่ายห่างกัน 1 วินาที (AUTO เลือกเป้าเอง · เมาส์ไว้ที่ว่าง)
    await page.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
    await waitFor("หน้า AUTO เปิด", () => page.eval(`!!document.querySelector("dialog.auto-window")?.open`), 8_000);
    await page.eval(`document.querySelector("dialog.auto-window .au-go")?.click()`);
    await waitFor("AUTO เริ่ม", () => page.read("__upclass.scene.auto.active"), 8_000);
    if (await page.eval(`!!document.querySelector("dialog.auto-window")?.open`)) await page.eval(`document.querySelector("dialog.auto-window")?.close()`);
    me = await self(page);
    await hover(page, await screenOf(page, me.x, me.y - 300));
    await sleep(1000);
    for (let i = 1; i <= 3; i++) {
      await shot(`3-auto-${i}`);
      if (i < 3) await sleep(1000);
    }
  } catch (e) {
    rows.push({ error: e.message.slice(0, 300) });
    log(`  ${size}: ${e.message.slice(0, 200)}`);
  } finally {
    if (page.errors.length) rows.push({ pageErrors: page.errors.slice(0, 10) });
    await closeChrome(br);
  }
  results.push({ size, rows });
}

fs.mkdirSync(OUT, { recursive: true });
for (const [si, [w, h]] of SIZES.entries()) await sizeRun(si, w, h);
// รันทีละขนาดได้: เก็บผลขนาดอื่นที่มีอยู่แล้วในไฟล์ไว้
const reportFile = path.join(OUT, "report.json");
const before = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, "utf8")).filter((r) => !results.some((x) => x.size === r.size)) : [];
fs.writeFileSync(reportFile, JSON.stringify([...before, ...results], null, 2));
const bad = results.some((r) => r.rows.some((x) => x.error || x.pageErrors));
log(`จบ · ${reportFile}${bad ? " · มีข้อผิดพลาด" : ""}`);
process.exit(bad ? 1 : 0);
