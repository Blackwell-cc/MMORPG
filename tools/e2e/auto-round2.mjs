// AUTO รอบ 2 ในเกมจริง (G12.21 G12.22 G12.23 G12.24) · แชมป์ ทีม G 26 ธ.ค. 2026
//
// เซิร์ฟเวอร์ทดสอบไฟล์บันทึกทิ้งได้ 127.0.0.1 · Chrome ไม่มีหน้าจอ เงียบ (--mute-audio ?mute=1) · ห้ามใช้กับเกมที่มีคนเล่น
//   UPCLASS_HOLLOWWOOD=1 UPCLASS_NEAR_MONSTERS=1 node --import tsx tools/e2e/auto-round2-server.mts --port 2667 --control 2677 --save <ทิ้งได้> --playtest --job-level-for Rnd=40
//   (packages/client) UPCLASS_HOLLOWWOOD=1 node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort
//   node --import tsx tools/e2e/auto-round2.mjs --only ring,pile,keep,buff --size 1366x768 --out <โฟลเดอร์>
//   Novice: เซิร์ฟเวอร์ใส่ --novice-lab แทน --playtest แล้วใช้ --only novice
// ring   พับหน้าตั้งค่า เห็นวง · วงบนจอตรงพิกัดโลก (อ่านสีจากภาพ) ทุกซูมและริมแมพ · ตรงกับพื้นที่ที่ห้องรับไว้
// pile   ของ 10 ชิ้น: AUTO เทียบกับเดินเก็บเอง (ใส่ --label before กับโค้ดเดิมเพื่อเทียบ)
// keep   ค่าตั้งอยู่ครบหลังเปลี่ยนแมพและรีโหลด
// buff   ติ๊กบัฟแล้ว AUTO ร่ายเองทุกอาชีพ ไม่ร่ายซ้ำระหว่างมีผล
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const CLIENT = opt("client", "http://localhost:5174").replace(/\/$/, "");
const PORT = Number(opt("port", "2667")), CONTROL = Number(opt("control", "2677"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const ONLY = opt("only", "ring,pile,keep,buff").split(",");
const LABEL = opt("label", "now");
// --profile <โฟลเดอร์> = เก็บแคชภาพไว้ใช้รอบถัดไป (เข้าเกมเร็วขึ้น) · ไม่ใส่ = โปรไฟล์ใหม่ ลบเมื่อจบ
const PROFILE = opt("profile", "");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-auto-round2-${Date.now()}`)));
if ([2567, 5173, 8080, 8096, 8097].some((p) => p === PORT || CLIENT.endsWith(`:${p}`))) throw new Error("พอร์ตของเกมที่มีคนเล่น");
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const results = [];
const check = (id, title, ok, detail) => { results.push({ id, title, ok: !!ok, detail }); log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${JSON.stringify(detail ?? null)}`); };
const stage = async (cmd) => (await fetch(`http://127.0.0.1:${CONTROL}${cmd}`)).json();
async function waitFor(what, fn, ms = 20_000, every = 100) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) { const v = await fn(); if (v) return v; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}

/** PNG 8 บิตจาก Chrome → จุดสี */
function decodePng(buf) {
  let at = 8, w = 0, h = 0, n = 4;
  const data = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), type = buf.toString("latin1", at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + len);
    if (type === "IHDR") { w = body.readUInt32BE(0); h = body.readUInt32BE(4); n = body[9] === 6 ? 4 : 3; }
    if (type === "IDAT") data.push(body);
    at += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(data)), row = w * n, px = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], src = y * (row + 1) + 1, dst = y * row;
    for (let x = 0; x < row; x++) {
      const a = x >= n ? px[dst + x - n] : 0, b = y ? px[dst + x - row] : 0, c = x >= n && y ? px[dst + x - row - n] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      px[dst + x] = raw[src + x] + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0);
    }
  }
  return { w, h, at: (x, y) => { const i = y * row + x * n; return [px[i], px[i + 1], px[i + 2]]; } };
}

const NAME_JS = `(() => { setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150); })()`;
class Page {
  constructor(ws) {
    Object.assign(this, { ws, id: 0, pending: new Map(), errors: [] });
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      this.pending.get(msg.id)?.(msg);
      this.pending.delete(msg.id);
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id, timer = setTimeout(() => reject(new Error(`${method} ไม่ตอบ`)), 20_000);
      this.pending.set(i, (msg) => { clearTimeout(timer); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result); });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  }
  key(down, code, key, vk) { return this.send("Input.dispatchKeyEvent", { type: down ? "keyDown" : "keyUp", code, key, windowsVirtualKeyCode: vk }); }
  async hold(k, ms) { await this.key(true, ...k); await sleep(ms); await this.key(false, ...k); }
  mouse(type, x, y, extra = {}) { return this.send("Input.dispatchMouseEvent", { type, x, y, ...extra }); }
  async click(selector, index = 0) {
    const p = await this.eval(`(() => { const e = document.querySelectorAll(${JSON.stringify(selector)})[${index}]; if (!e || e.disabled) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (!p) throw new Error("ไม่มีปุ่ม " + selector);
    await this.mouse("mouseMoved", p.x, p.y);
    await this.mouse("mousePressed", p.x, p.y, { button: "left", buttons: 1, clickCount: 1 });
    await this.mouse("mouseReleased", p.x, p.y, { button: "left", clickCount: 1 });
  }
  async shot(name) {
    const buf = Buffer.from((await this.send("Page.captureScreenshot", { format: "png" })).data, "base64");
    if (name) fs.writeFileSync(path.join(OUT, name), buf);
    return buf;
  }
}
const freePort = () => new Promise((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
async function launch() {
  const exe = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
  const debug = await freePort();
  const proc = spawn(exe, ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${PROFILE || path.join(OUT, "profile")}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check",
    "--mute-audio", "--hide-scrollbars", ...(process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : []),
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const exited = new Promise((r) => proc.once("exit", r));
  const target = await waitFor("Chrome", async () => { try { return (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === "page"); } catch { return undefined; } }, 15_000, 200);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: NAME_JS });
  return { page, async close() { page.send("Browser.close").catch(() => undefined); await Promise.race([exited, sleep(6000)]); if (proc.exitCode === null) proc.kill(); if (!PROFILE) fs.rmSync(path.join(OUT, "profile"), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } };
}

const RUN = String(Date.now()).slice(-6);
const S = "__upclass.scene";
const ready = (page) => waitFor("เข้าเกม", () => page.eval(`(() => { const u = globalThis.__upclass; if (!u) return null; const v = u.view(); const open = document.querySelector("#arrival, .map-cover:not([hidden])");
  return v?.status === "connected" && v.players.some((p) => p.self) && !u.naming?.()?.open && !open ? v.mapId : null; })()`).catch(() => null), 100_000, 200);
async function join(page, who, extra = {}) {
  await page.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: `r2${who}${RUN}`, name: `Rnd${who}${RUN.slice(-3)}`, port: String(PORT), ...extra })}` });
  const map = await ready(page);
  await page.eval(`(() => { const l = __upclass.swings; l.__r2 = []; const push = l.push.bind(l); l.push = (...e) => { for (const s of e) if (s.own) l.__r2.push({ id: s.moveId, at: performance.now() }); return push(...e); }; return 1; })()`);
  return map;
}
const pos = (page) => page.eval(`(() => { const p = ${S}.selfPos(); return p && { x: p.x, y: p.y }; })()`);
const active = (page) => page.eval(`${S}.auto.active`);
async function tp(page, x, y) {
  await stage(`/tp?x=${x}&y=${y}`);
  await waitFor("ย้ายตัว", async () => { const p = await pos(page); return p && Math.hypot(p.x - x, p.y - y) < 60; }, 8_000);
  await sleep(500);
}
const settings = (page) => waitFor("หน้า AUTO", () => page.eval(`(() => { const open = () => !!document.querySelector("dialog.auto-window")?.open; if (!open()) document.querySelector('[data-hunt="settings"]').click(); return open(); })()`), 10_000, 400);
const toggle = async (page, on) => { if ((await active(page)) !== on) { await page.eval(`document.querySelector('[data-hunt="toggle"]').click()`); await waitFor("AUTO " + on, async () => (await active(page)) === on, 6_000); } };

// ---------- G12.21 ----------
/** เส้นวงบนภาพจริงห่างจากที่ควรอยู่กี่พิกเซล (อ่านสี #ffe9a8 ตามรัศมี จาก 72 มุมที่อยู่ในจอ) */
async function ringOnScreen(page, name) {
  const v = await page.eval(`(() => { const c = ${S}.cameras.main, w = c.worldView; return { ring: ${S}.huntRing ?? null, x: w.x, y: w.y, z: c.zoom, w: w.width, h: w.height }; })()`);
  const img = decodePng(await page.shot(name));
  const off = [];
  for (let i = 0; i < 72 && v.ring; i++) {
    const a = (i / 72) * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a);
    const at = (d) => ({ x: Math.round((v.ring.x + cos * v.ring.r - v.x) * (W / v.w) + cos * d), y: Math.round((v.ring.y + sin * v.ring.r - v.y) * (H / v.h) + sin * d) });
    const p = at(0);
    // เว้นขอบจอที่มี HUD: กลางจอ และแถบซ้ายขวาช่วงที่ไม่มีแผง
    const middle = p.x > W * 0.26 && p.x < W * 0.74 && p.y > H * 0.18 && p.y < H * 0.68, side = p.x > 20 && p.x < W - 20 && p.y > H * 0.46 && p.y < H * 0.67;
    if (!middle && !side) continue;
    let best;
    for (let d = -12; d <= 12; d++) { const q = at(d), c = img.at(q.x, q.y), e = Math.abs(c[0] - 255) + Math.abs(c[1] - 233) + Math.abs(c[2] - 168); if (!best || e < best.e) best = { e, d }; }
    off.push(best.e < 60 ? Math.abs(best.d) : null);
  }
  const seen = off.filter((d) => d !== null).sort((a, b) => a - b);
  return { ring: v.ring, scale: +(W / v.w).toFixed(3), angles: off.length, seen: seen.length, medianPx: seen[seen.length >> 1] ?? null, p90Px: seen[Math.floor(seen.length * 0.9)] ?? null };
}
// ที่เหลืออาจอยู่หลังต้นไม้ หิน มอนสเตอร์ (วงวาดบนพื้น)
const okRing = (r, min = 0.5) => r.angles > 4 && r.seen >= r.angles * min && r.p90Px <= 2;
const bar = (page) => page.eval(`(() => { const b = document.querySelector(".auto-range"), r = b.getBoundingClientRect(); return { open: !b.hidden, dialog: !!document.querySelector("dialog.auto-window")?.open, text: b.querySelector("strong").textContent, note: b.querySelector("small").textContent, box: [r.x, r.y, r.width, r.height].map(Math.round) }; })()`);
const setRange = (page, m) => page.eval(`(() => { const s = document.querySelector(".auto-range input"); s.value = "${m}"; s.dispatchEvent(new Event("input")); return 1; })()`);
async function ring(page) {
  await join(page, "r");
  await settings(page);
  await page.shot(`settings-${W}.png`);
  await page.click(".au-mode .au-range-open");
  await sleep(200);
  const b = await bar(page);
  check("r1", "กดระยะ: หน้าตั้งค่าพับ เหลือแถบเล็ก", b.open && !b.dialog && b.box[3] < 110, b);
  await setRange(page, 5);
  await sleep(250);
  const five = await ringOnScreen(page, `ring-5m-${W}.png`);
  check("r2", "วง 5 ม. บนจอตรงพิกัดโลก", okRing(five), five);
  const before = await pos(page);
  await page.hold(["KeyD", "d", 68], 700);
  await sleep(250);
  const after = await pos(page), moved = await ringOnScreen(page);
  check("r3", "แถบเปิดอยู่ยังเดินได้ วงตามตัว", after.x - before.x > 60 && Math.abs(moved.ring.x - after.x) < 3 && (await bar(page)).open && okRing(moved), { dx: Math.round(after.x - before.x), ...moved });
  const zooms = [];
  for (let i = 0; i < 3; i++) { await page.mouse("mouseWheel", W / 2, H * 0.4, { deltaX: 0, deltaY: -240 }); await sleep(500); zooms.push(await ringOnScreen(page)); }
  check("r4", "ซูมเข้า วงยังตรง", new Set(zooms.map((z) => z.scale)).size > 1 && zooms.filter((z) => z.angles > 4).every((z) => okRing(z)) && zooms.some((z) => z.angles > 4), zooms);
  for (let i = 0; i < 6; i++) { await page.mouse("mouseWheel", W / 2, H * 0.4, { deltaX: 0, deltaY: 240 }); await sleep(120); }
  await sleep(400);
  await setRange(page, 10);
  await sleep(250);
  const ten = await ringOnScreen(page, `ring-10m-${W}.png`);
  check("r5", "วง 10 ม. ที่ซูมปกติ", okRing(ten), ten);
  await setRange(page, 30);
  await sleep(200);
  const wide = await bar(page);
  await page.shot(`ring-30m-${W}.png`);
  check("r6", "ระยะกว้างกว่าจอ: แถบบอกให้ดูที่แผนที่มุมจอ", /แผนที่/.test(wide.note), wide.note);
  await setRange(page, 10);
  await page.hold(["Escape", "Escape", 27], 40);
  await sleep(200);
  const back = await bar(page);
  check("r7", "Esc กลับหน้าตั้งค่า แถบหาย ระยะที่ตั้งอยู่ครบ", !back.open && back.dialog && /10 ม/.test(await page.eval(`document.querySelector(".au-mode .au-range-open").textContent`)), back);
  await page.click(".au-close");
  await toggle(page, true);
  await sleep(900);
  const run = await page.eval(`${S}.huntRing`), room = await stage("/state");
  await page.shot(`ring-running-${W}.png`);
  check("r8", "กำลังล่า: วงจาง ตรงกับพื้นที่ที่ห้องรับไว้", run && !run.strong && room.area && run.x === room.area.x && run.y === room.area.y && run.r === room.area.r, { ring: run, room: room.area });
  await settings(page);
  await page.click(".au-mode .au-range-open");
  await setRange(page, 15);
  await sleep(1500);
  const live = await page.eval(`${S}.huntRing`), live2 = await stage("/state");
  check("r9", "ปรับระหว่างล่า: AUTO ไม่หยุด จุดเริ่มเดิม ห้องได้ระยะใหม่", (await active(page)) && live.strong && live.r === 960 && live.x === run.x && live2.area?.r === 960, { ring: live, room: live2.area });
  await page.click(".auto-range .ar-done");
  await toggle(page, false);
  check("r10", "หยุดล่าและปิดแถบ: ไม่มีวงค้าง", (await sleep(200), (await page.eval(`${S}.huntRing ?? null`)) === null), null);
  await tp(page, 7280, 3950);
  await settings(page);
  await page.click(".au-mode .au-range-open");
  await setRange(page, 10);
  await sleep(400);
  const edge = await ringOnScreen(page, `ring-edge-${W}.png`);
  check("r11", "มุมแมพ (กล้องหยุดที่ขอบ): วงยังตรง", okRing(edge), edge);
  await page.click(".auto-range .ar-done");
}

// ---------- G12.22 ----------
const HOME = { x: 3840, y: 2160 };
const LINE = Array.from({ length: 10 }, (_, i) => [HOME.x - 160 + i * 36, HOME.y + (i % 2 ? 16 : -16)]);
const HEAP = Array.from({ length: 10 }, (_, i) => [HOME.x + (i % 4) * 8, HOME.y + (i % 3) * 9]);
async function collect(page, at, hand) {
  await tp(page, HOME.x - 215, HOME.y);
  if (!hand) {
    await toggle(page, true);
    // ไม่มีมอนให้ล่า: วัดแค่การเก็บของ เริ่มจากจุดเดียวกับคนเดิน (กดเริ่มอ่านค่าที่บันทึกใหม่ จึงตั้งหลังเริ่ม)
    await page.eval(`(() => { const a = ${S}.auto; a.config = { ...a.config, targets: ["none"], back: false }; return 1; })()`);
    await tp(page, HOME.x - 215, HOME.y);
  }
  const timing = page.eval(`new Promise((done) => { const drops = ${S}.link.state.drops, base = drops.size; let t0, last = 0; const trace = []; const end = performance.now() + 15000;
    (function look() { const now = performance.now(), size = drops.size; if (t0 === undefined && size >= base + 10) t0 = now; if (t0 !== undefined && now - last >= 100) { last = now; const p = ${S}.selfPos(), r = ${S}.auto.run; trace.push([Math.round(now - t0), size - base, Math.round(p.x), Math.round(p.y), ${S}.swingLog.filter((s) => s.own).length, r?.focus ?? ""]); }
      if (t0 !== undefined && size <= base) return done({ ms: Math.round(now - t0), trace }); if (now > end) return done({ ms: -size, trace }); requestAnimationFrame(look); })(); })`);
  if (hand) setTimeout(() => page.key(true, "KeyD", "d", 68), 40);
  await stage(`/pile?at=${at.map((p) => p.join()).join(";")}`);
  // คนหยุดเดินเมื่อผ่านกองแล้ว
  const stopAt = Math.max(...at.map((p) => p[0]));
  if (hand) await waitFor("เดินผ่านกอง", async () => (await pos(page)).x >= stopAt, 6_000, 30).then(() => page.key(false, "KeyD", "d", 68));
  const { ms, trace } = await timing;
  if (!hand) await toggle(page, false);
  const { asks } = await stage("/state");
  return { ms, asks: asks.length, twice: asks.length - new Set(asks).size, trace };
}
async function pile(page) {
  await join(page, "p");
  // ระยะ 5 ม. และติ๊กเฉพาะมอนที่ไม่อยู่ตรงนี้: วัดแค่การเก็บของ
  await settings(page);
  await page.eval(`(() => { const b = [...document.querySelectorAll(".au-targets button")]; b.forEach((x, i) => { if ((x.getAttribute("aria-pressed") === "true") !== (i === 0)) x.click(); }); return 1; })()`);
  await page.click(".au-close");
  const out = {};
  for (const [shape, at] of [["line", LINE], ["heap", HEAP]]) {
    for (const who of ["auto", "hand"]) { out[`${shape}.${who}`] = []; for (let i = 0; i < Number(opt("rounds", "3")); i++) out[`${shape}.${who}`].push(await collect(page, at, who === "hand")); }
  }
  // คนเดิน (สคริปต์) เลยกองจนเก็บไม่ครบ = ไม่นับรอบนั้น
  const mid = (k) => { const v = out[k].map((r) => r.ms).filter((ms) => ms > 0 || k.endsWith("auto")).sort((a, b) => a - b); return v[v.length >> 1]; };
  const sum = Object.fromEntries(Object.keys(out).map((k) => [k, mid(k)]));
  fs.writeFileSync(path.join(OUT, `pile-${LABEL}.json`), JSON.stringify(out));
  const rows = Object.entries(out).filter(([k]) => k.endsWith("auto")).flatMap(([, v]) => v);
  check("p1", `ของ 10 ชิ้น (${LABEL}) มัธยฐาน ms`, rows.every((r) => r.ms > 0) && (LABEL === "before" || (sum["line.auto"] <= sum["line.hand"] * 1.15 && sum["heap.auto"] <= sum["heap.hand"] * 1.15)), sum);
  check("p2", "AUTO ขอครบ 10 ชิ้น ไม่ขอชิ้นเดิมซ้ำ", rows.every((r) => r.twice === 0 && r.asks === 10), rows.map((r) => `${r.asks}/${r.twice}`).join(" "));
}

// ---------- G12.24 ----------
const SAVED = `(() => { const c = ${S}.auto.config; return { skills: [...c.skills].sort(), hp: c.hp, mp: c.mp, radius: c.radius, loot: c.loot, gear: c.gear, targets: c.targets.length }; })()`;
async function keep(page) {
  await join(page, "k");
  await learn(page, "warrior", ["warrior.skill1", "warrior.guard"]);
  await page.eval(`(__upclass.hotbar.place("1", "warrior.skill1"), __upclass.hotbar.place("2", "warrior.guard"), 1)`);
  await settings(page);
  await page.click('.auto-window input[aria-label^="ช่อง 2"]');
  await page.eval(`(() => { for (const [n, v] of [["hp", "70"], ["mp", "45"]]) { const i = document.querySelector('.auto-window input[name="' + n + '"]'); i.value = v; i.dispatchEvent(new Event("input")); } return 1; })()`);
  await page.click(".au-targets button", 0);
  await page.shot(`skills-${W}.png`);
  await page.click(".au-mode .au-range-open");
  await setRange(page, 20);
  await page.click(".auto-range .ar-done");
  await sleep(500);
  const a = await page.eval(SAVED);
  await tp(page, 420, 2160);
  await page.key(true, "KeyA", "a", 65);
  await waitFor("เข้าป่า", () => page.eval(`${S}.mapId === "hollowwood-01"`).catch(() => false), 25_000).finally(() => page.key(false, "KeyA", "a", 65));
  await ready(page);
  await settings(page);
  const b = await page.eval(SAVED);
  await page.shot(`after-map-${W}.png`);
  await page.click(".au-close");
  const same = (x, y) => ["skills", "hp", "mp", "radius", "loot", "gear"].every((k) => JSON.stringify(x[k]) === JSON.stringify(y[k]));
  check("k1", "เปลี่ยนแมพ: สกิล ยา ระยะ อยู่ครบ (มอนเป็นของแมพใหม่)", a.skills.includes("warrior.guard") && a.hp === 70 && a.radius === 20 && same(a, b), { a, b });
  await page.send("Page.reload");
  await sleep(500);
  await ready(page);
  await settings(page);
  const c = await page.eval(SAVED);
  await page.click(".au-close");
  check("k2", "รีโหลดหน้า: อยู่ครบ", same(a, c), c);
}

// ---------- G12.23 ----------
const BOOKS = { warrior: SKILL_BY_ID, archer: ARCHER_SKILL_BOOK, roots: ARCHER_SKILL_BOOK, mage: MAGE_SKILL_BOOK, novice: NOVICE_SKILL_BOOK };
async function learn(page, job, ids) {
  const need = new Map();
  const add = (id, rank) => { const s = BOOKS[job].get(id); for (const n of [s?.needs, s?.alsoNeeds].flat().filter(Boolean)) add(n.skillId, n.rank); need.set(id, Math.max(need.get(id) ?? 0, rank)); };
  ids.forEach((id) => add(id, 1));
  for (const [id, rank] of need) {
    for (let r = 1; r <= rank; r++) {
      if (((await page.eval("__upclass.hotbar.ranks()")) ?? {})[id] >= r) continue;
      await page.eval(`__upclass.growth().requestLearn({ ${JSON.stringify(id)}: ${r} })`);
      await waitFor(`เรียน ${id} ${r}`, async () => ((await page.eval("__upclass.hotbar.ranks()")) ?? {})[id] >= r, 5_000).catch(async () => log("เรียนไม่ได้", id, r, JSON.stringify(await page.eval("__upclass.growth().log.slice(-2)")), JSON.stringify(await page.eval("__upclass.hotbar.ranks()"))));
    }
  }
}
async function buffs(page, job, ids, extra = {}, seconds = 13) {
  await join(page, job === "roots" ? "t" : job[0], extra);
  await learn(page, job, ids);
  // วางที่ช่องที่ไม่มีสกิลอื่นอยู่ (แถบไม่ให้ทับสกิล เช่น ฟันฉับของ Novice อยู่ช่อง 1)
  const keys = await page.eval(`${JSON.stringify(ids)}.map((id) => { const s = __upclass.hotbar.slots(); const k = "12345678".split("").find((k) => s[k]?.kind !== "skill" || s[k].id === id); __upclass.hotbar.place(k, id); return k; })`);
  await settings(page);
  const box = (k) => `document.querySelector('.auto-window input[aria-label^="ช่อง ${k} "]')`;
  const offered = [];
  for (const k of keys) offered.push(await page.eval(`(() => { const e = ${box(k)}; return !!e && !e.disabled && !e.checked; })()`));
  for (const k of keys) await page.eval(`(() => { const e = ${box(k)}; if (e && !e.checked) e.click(); return 1; })()`);
  await page.shot(`buffs-${job}-${W}.png`);
  await page.click(".au-close");
  if (job === "novice") log("เลือด", await stage("/hp?percent=65"));
  await toggle(page, true);
  const t0 = await page.eval("performance.now()");
  // บัฟ Archer และลมหายใจ Novice ไม่อยู่ในบันทึกท่าตี: จดทุกครั้งที่เวลาหมดบัฟ (ห้อง) หรือคูลดาวน์ลมหายใจ (คำตอบของห้อง) เปลี่ยน
  await page.eval(`(() => { const l = ${S}.link, log = __upclass.swings.__r2, was = {}; const t = setInterval(() => { const p = l.state.players.get(l.sessionId); if (!${S}.auto.active) return clearInterval(t);
    for (const [k, id] of [["wingUntil", "archer.wing"], ["burstUntil", "archer.burst"], ["rootShieldUntil", "archer.roots"], ["breathReadyAt", "novice.breath"]]) { const v = (k === "breathReadyAt" ? ${S}[k] : p?.[k]) ?? 0; if (v > (was[k] ?? 0)) log.push({ id, at: performance.now(), left: v - __upclass.serverNow() }); was[k] = v; } }, 40); return 1; })()`);
  await sleep(seconds * 1000);
  const casts = (await page.eval("__upclass.swings.__r2")).filter((s) => s.at >= t0).map((s) => ({ id: s.id, s: +((s.at - t0) / 1000).toFixed(1) }));
  const mana = await page.eval("__upclass.mana()");
  await page.shot(`buffs-${job}-hunting-${W}.png`);
  await toggle(page, false);
  const by = Object.fromEntries(ids.map((id) => [id, casts.filter((c) => c.id === id).map((c) => c.s)]));
  return { offered, by, others: casts.filter((c) => !ids.includes(c.id)).length, mp: mana?.mp };
}
async function buff(page) {
  const jobs = opt("jobs", "warrior,archer,roots,mage").split(",");
  for (const [job, ids, extra] of [["warrior", ["warrior.guard", "warrior.valor"], {}], ["archer", ["archer.wing", "archer.burst"], { archer: "1" }], ["roots", ["archer.roots"], { archer: "1" }], ["mage", ["mage541.shield", "mage541.haste", "mage541.power"], { mage: "1" }]].filter(([job]) => jobs.includes(job))) {
    const r = await buffs(page, job, ids, extra);
    check(`b-${job}`, `${job}: AUTO ร่ายบัฟที่ติ๊กเอง และยังตีต่อ`, r.offered.every(Boolean) && ids.every((id) => r.by[id].length >= 1 && r.by[id].length <= 3) && r.others > 0, r);
  }
}
async function novice(page) {
  const r = await buffs(page, "novice", ["novice.breath"], {}, 20);
  check("b-novice", "Novice: ลมหายใจ (ฟื้น) เลือกได้", r.offered.every(Boolean) && r.by["novice.breath"].length >= 1 && r.by["novice.breath"].every((s, i, a) => !i || s - a[i - 1] >= 14.5) && r.others > 0, r);
}

const br = await launch();
try {
  for (const part of ONLY) { log("—", part); await { ring, pile, keep, buff, novice }[part](br.page); }
} catch (e) {
  check("x", "สคริปต์จบไม่ครบ", false, String(e?.stack ?? e).slice(0, 500));
  await br.page.shot("failed.png").catch(() => undefined);
  log("หน้า", await br.page.eval(`(() => { const u = globalThis.__upclass, r = performance.getEntriesByType("resource"); return { url: location.pathname + location.search, ready: document.readyState, game: !!u, status: u?.view()?.status, map: u?.view()?.mapId,
    arrival: document.querySelector("#arrival")?.innerText.slice(0, 80), files: r.length, last: r.slice(-3).map((e) => e.name.slice(-60) + " " + Math.round(e.responseEnd)), now: Math.round(performance.now()) }; })()`).catch((err) => String(err)));
} finally {
  check("e", "ไม่มี error ในหน้าเว็บ", br.page.errors.length === 0, br.page.errors.slice(0, 3));
  await br.close();
}
fs.writeFileSync(path.join(OUT, `results-${ONLY.join("-")}-${W}-${LABEL}.json`), JSON.stringify(results, null, 2));
const bad = results.filter((r) => !r.ok);
log(bad.length ? `ไม่ผ่าน ${bad.map((r) => r.id).join(" ")}` : `ผ่านทั้งหมด ${results.length} ข้อ`);
process.exit(bad.length ? 1 : 0);
