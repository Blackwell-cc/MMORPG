// เทสต์เลือก Warrior Mage Archer (ทดลอง) บนเบต้า (G18.29 · แชมป์ ทีม H 19 ธ.ค. 2026) · เจ้าของไฟล์: แชมป์ ทีม H
//
// ใช้กับเซิร์ฟเวอร์โหมดจริง (ไฟล์ build ไม่มี window.__upclass) จึงตรวจผ่านหน้าเว็บจริง /health และไฟล์เซฟทิ้งได้ (อ่านอย่างเดียว)
// เปิด Chrome แบบไม่มีหน้าจอ เงียบ (--mute-audio) · ห้ามใช้พอร์ต 2567 5173 8080
//   node tools/beta-start.mjs --no-build      (UPCLASS_ENV_FILE = ไฟล์ค่าตั้งทิ้งได้: เซฟ พอร์ต รหัสเชิญทดสอบ สวิตช์)
//   node tools/e2e/beta-classes.mjs --base http://127.0.0.1:2837 --save <ไฟล์เซฟ> --invite <รหัสทดสอบ> --mode on|off --out <โฟลเดอร์>
// --mode on (UPCLASS_TRIAL_CLASSES=1):
//   b1. /health และ /beta บอก trialClasses true
//   b2–b4. ทีละอาชีพ (Warrior Mage Archer) ในเบราว์เซอร์เดียว: เปิด / แล้วไปหน้าเลือก · ปุ่ม Lv.10 ซ่อน · กดการ์ด → หน้าเกมพร้อมอาชีพ
//          → ใส่รหัสเชิญ (ครั้งแรก) → ตั้งชื่อ → เซฟมีตัวละครรหัสของอาชีพนั้น ("mage:" / "archer:" + sha256) เลเวล 1 ไม่มีเหรียญโหมดทดลอง
//          → เปิด AUTO ตีมอนจนได้ EXP ลงเซฟ → รีโหลด: ตัวละครเดิม ไม่สร้างตัวใหม่ EXP ไม่หาย
//   b5. ผู้เล่นคนที่สอง (เบราว์เซอร์ใหม่) เลือก Mage ขณะคนแรกเป็น Archer: ห้องเดียวกัน และต่างฝ่ายได้ชื่อของอีกคนจากเซิร์ฟเวอร์
//   b6. ไม่มี error ในหน้าเว็บ
// --mode off (ไม่ตั้งสวิตช์): o1 /health false · o2 เปิด / ไม่ไปหน้าเลือก · o3 /characters.html พากลับ / · o4 ?archer=1 เข้าเป็น Warrior (ไม่มีรหัส archer:)
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const BASE = opt("base", "").replace(/\/$/, "");
const SAVE = opt("save", "");
const INVITE = opt("invite", "");
const MODE = opt("mode", "on");
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-beta-classes-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const port = Number(new URL(BASE || "http://x").port);
if (!BASE || !SAVE || [2567, 5173, 8080].includes(port) || !["on", "off"].includes(MODE)) {
  console.error("ใช้: --base http://127.0.0.1:<พอร์ตทดสอบ> --save <ไฟล์เซฟทิ้งได้> --invite <รหัสทดสอบ> --mode on|off · ห้ามพอร์ต 2567 5173 8080");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok: !!ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title}${detail ? ` · ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
}
async function waitFor(what, fn, timeoutMs = 30_000, every = 250) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}
const json = async (p) => (await fetch(BASE + p, { cache: "no-store" })).json();

/** อ่านเซฟ (อ่านอย่างเดียว เซิร์ฟเวอร์ยังเขียนอยู่ได้) */
function db(sql, ...params) {
  const d = new DatabaseSync(SAVE, { readOnly: true });
  try { return d.prepare(sql).all(...params); } finally { d.close(); }
}
const player = (key) => db("SELECT player_id, name, level, exp FROM players WHERE player_key = ?", key)[0];
const playerCount = () => db("SELECT COUNT(*) AS n FROM players")[0].n;
const coins = (id) => db("SELECT COALESCE(SUM(qty), 0) AS n FROM item_stacks WHERE player_id = ? AND item_type_id = 'currency.coin'", id)[0]?.n ?? 0;
const sha = (s) => createHash("sha256").update(s).digest("hex");

function findChrome() {
  return [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
}
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => { const { port: p } = srv.address(); srv.close(() => resolve(p)); });
  });
}

class Page {
  constructor(ws, who) {
    this.ws = ws; this.who = who; this.id = 0; this.pending = new Map(); this.errors = []; this.frames = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      if (msg.method === "Network.webSocketFrameReceived") {
        const r = msg.params.response;
        this.frames.push(r.opcode === 2 ? Buffer.from(r.payloadData, "base64") : Buffer.from(r.payloadData, "utf8"));
      }
      if (msg.id && this.pending.has(msg.id)) { this.pending.get(msg.id)(msg); this.pending.delete(msg.id); }
    });
  }
  send(method, params = {}, timeoutMs = 20_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => { clearTimeout(timer); if (msg.error) reject(new Error(`${method}: ${msg.error.message}`)); else resolve(msg.result); });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  }
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }
  /** เซิร์ฟเวอร์ส่งข้อความนี้ (UTF-8) มาทาง WebSocket แล้วไหม */
  received(text) {
    const needle = Buffer.from(text, "utf8");
    return this.frames.some((f) => f.includes(needle));
  }
}

/** กรอกรหัสเชิญทดสอบ และกดยืนยันชื่อตัวละครใหม่ (ชื่อซ้ำ = สุ่มชื่อใหม่) · ทุก 0.4 วินาที กดยืนยันไม่ถี่กว่า 1.5 วินาที */
const FILL_JS = `(() => { let last = 0; setInterval(() => { try {
  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
  const gate = document.querySelector(".bg-root");
  if (shown(gate)) { const input = gate.querySelector("#bg-input");
    if (input && !input.value) { input.value = ${JSON.stringify(INVITE)}; input.dispatchEvent(new Event("input", { bubbles: true })); gate.querySelector(".bg-submit")?.click(); } return; }
  const name = document.querySelector(".nm-root");
  if (shown(name) && Date.now() - last > 1500) { last = Date.now();
    if (document.querySelector("#nm-error")?.textContent) name.querySelector(".nm-roll")?.click();
    name.querySelector(".nm-submit")?.click(); }
} catch {} }, 400); })()`;
async function launch(who) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const profile = path.join(OUT, `profile-${who}`);
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try { target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page"); } catch { /* ยังไม่พร้อม */ }
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws, who);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Network.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: FILL_JS });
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
  fs.rmSync(br.profile, { recursive: true, force: true });
}

const go = (page, p) => page.send("Page.navigate", { url: BASE + p });
/** ที่อยู่หน้าปัจจุบันจากเบราว์เซอร์ (ไม่รันโค้ดในหน้า: ตอนหน้าเกมกำลังโหลดไฟล์ใหญ่ หน้าตอบช้า) */
const where = async (page) => {
  const h = await page.send("Page.getNavigationHistory", {}, 5000);
  const u = new URL(h.entries[h.currentIndex].url);
  return u.pathname + u.search;
};
/** หน้าใส่รหัสเชิญ (ถ้าขึ้น) และหน้าตั้งชื่อตัวละครใหม่ (ถ้าขึ้น) · คืนเมื่อเข้าเกมแล้ว (ไม่มีทั้งสองหน้า และมีปุ่ม AUTO) */
async function enterGame(page) {
  // หน้าตั้งชื่ออาจขึ้นหลังจากเห็นปุ่ม AUTO แล้ว (รอเซิร์ฟเวอร์ตอบ) · ตัวช่วยในหน้า (FILL_JS) กรอกให้ตลอด · ถือว่าเข้าเกมเมื่อไม่มีทั้งสองหน้าติดกัน 3 วินาที
  let calm = 0;
  await waitFor("เข้าเกม", async () => {
    const s = await page.eval(`(() => {
      const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0;
      if (shown(document.querySelector(".bg-root"))) return "gate";
      if (shown(document.querySelector(".nm-root"))) return "name";
      return document.querySelector('[data-hunt="toggle"]') ? "game" : "wait";
    })()`);
    calm = s === "game" ? calm + 1 : 0;
    return calm >= 6;
  }, 90_000, 500);
}
/** รหัสตัวละครในเซฟที่ควรได้ จากรหัสผู้เล่นในเบราว์เซอร์ (ช่องตามอาชีพของ player-slot.ts) */
async function expectedKey(page, job, trial = true) {
  const slot = job === "warrior" ? "" : `${job}.main.default`;
  const raw = await page.eval(`localStorage.getItem(${JSON.stringify(slot ? `upclass.playerKey.${slot}` : "upclass.playerKey")})`);
  if (!raw) throw new Error(`ไม่มีรหัสผู้เล่นช่อง ${slot || "หลัก"}`);
  return job === "warrior" || !trial ? raw : `${job}:${sha(raw)}`;
}
/** หน้าเลือกพร้อมกด: สคริปต์หน้าเลือกทำงานแล้ว (ใส่ภาพ Mage) และถาม /beta เสร็จ (ปุ่มเข้าเกมไม่ถูกปิด) · HTML ดิบปุ่มยังไม่ถูกปิดก่อนสคริปต์โหลด */
const pickerReady = (page) => page.eval(`!!document.querySelector("#mage")?.getAttribute("src") && !document.querySelector("#enter").disabled`);
const PARAM = { warrior: "play=warrior", mage: "mage=1", archer: "archer=1" };

async function pickAndPlay(page, job, tag) {
  await go(page, "/");
  const picker = await waitFor("หน้าเลือก", async () => ((await where(page)).startsWith("/characters.html") ? true : undefined), 20_000);
  await waitFor("ปุ่มเข้าเกมพร้อม", async () => pickerReady(page), 10_000);
  const ui = await page.eval(`({ cards: document.querySelectorAll('[data-card]').length, lab: document.querySelector('#lab').hidden,
    jobs: [...document.querySelectorAll('[data-card]')].map((c) => c.dataset.card),
    trial: [...document.querySelectorAll('[data-card] small')].map((s) => s.textContent) })`);
  await page.eval(`(() => { document.querySelector('[data-card="${job}"]').click(); document.querySelector('#enter').click(); return true; })()`);
  const url = await waitFor("หน้าเกมพร้อมอาชีพ", async () => { const u = await where(page); return u.includes(PARAM[job]) ? u : undefined; }, 15_000);
  await enterGame(page);
  const key = await expectedKey(page, job);
  const row = await waitFor("ตัวละครในเซฟ", async () => player(key), 20_000);
  // (G18.29 แชมป์ 23 ธ.ค.) หน้าเลือกวันนี้มีป้าย "ทดลอง" เฉพาะการ์ด Archer · ตรวจว่ามีการ์ด 3 อาชีพและทุกการ์ดมีคำอธิบาย แทนการนับคำ "ทดลอง"
  check(`${tag}a`, `${job}: / ไปหน้าเลือก (ปุ่ม Lv.10 ซ่อน) → ${url} → รหัสเชิญ ตั้งชื่อ → ตัวละครรหัส${job === "warrior" ? "เดิม" : ` ${job}:`} เลเวล 1 ไม่มีเหรียญโหมดทดลอง`,
    picker && ui.cards === 4 && ui.lab === true && ["warrior", "mage", "archer"].every((j) => ui.jobs.includes(j)) && ui.trial.length === 4 && ui.trial.every((t) => t.trim()) && row.level === 1 && coins(row.player_id) < 1000,
    { url, ui, level: row.level, coins: coins(row.player_id), key: key.slice(0, 8) });

  // ตีมอนด้วย AUTO จนได้ EXP ลงเซฟ (เซิร์ฟเวอร์ตัดสินการโดน ฆ่า และรางวัล)
  // AUTO ไม่เริ่มถ้าตัวละครยังไม่พร้อม (เพิ่งปิดหน้าตั้งชื่อ ยังไม่ได้สถานะจากเซิร์ฟเวอร์) · กดซ้ำทุก 2 วินาทีจนปุ่มบอกว่าเปิด
  const started = await waitFor("AUTO เปิด", async () => page.eval(`(() => { const b = document.querySelector('[data-hunt="toggle"]');
    if (b.getAttribute("aria-pressed") === "true") return true; b.click(); return false; })()`), 30_000, 2000).catch(() => false);
  if (!started) log("AUTO ไม่เปิดใน 30 วินาที");
  const hunted = await waitFor("EXP ลงเซฟ", async () => { const r = player(key); return r.exp > 0 || r.level > 1 ? r : undefined; }, 150_000, 1000).catch(() => undefined);
  log("ภาพ", await page.shot(`${job}-hunt.png`));
  await page.eval(`(() => { const b = document.querySelector('[data-hunt="toggle"]'); if (b?.getAttribute("aria-pressed") === "true") b.click(); return true; })()`);
  check(`${tag}b`, `${job}: AUTO ตีมอน ได้ EXP ลงเซฟ`, !!hunted, hunted ? { level: hunted.level, exp: hunted.exp } : "ไม่ได้ EXP ใน 150 วินาที");

  // รีโหลด: ตัวละครเดิม ไม่สร้างตัวใหม่
  const before = { count: playerCount(), row: player(key) };
  await page.send("Page.reload");
  await sleep(1500);
  await enterGame(page);
  await sleep(2500);
  const after = { count: playerCount(), row: player(key), url: await where(page) };
  log("ภาพ", await page.shot(`${job}-reload.png`));
  check(`${tag}c`, `${job}: รีโหลดแล้วได้ตัวเดิม (ลิงก์อาชีพอยู่ ไม่มีตัวละครใหม่ EXP ไม่หาย)`,
    after.url.includes(PARAM[job]) && after.count === before.count && after.row.player_id === before.row.player_id && after.row.exp + after.row.level * 1e6 >= before.row.exp + before.row.level * 1e6,
    { url: after.url, players: [before.count, after.count], exp: [before.row.exp, after.row.exp] });
  return row;
}

async function runOn() {
  const [h, b] = [await json("/health"), await json("/beta")];
  check("b1", "/health และ /beta บอก trialClasses true", h.trialClasses === true && b.trialClasses === true, { health: h.trialClasses, beta: b.trialClasses });
  const A = await launch("a");
  let B;
  try {
    for (const [job, tag] of [["warrior", "b2"], ["mage", "b3"], ["archer", "b4"]]) await pickAndPlay(A.page, job, tag);
    const archer = player(await expectedKey(A.page, "archer"));
    // ตัวละครเก่าของเบราว์เซอร์ A (Warrior Mage ก่อนเปลี่ยนหน้า) อาจค้างในห้องจนเซิร์ฟเวอร์ตัดสาย (G18.26) · รอให้เหลือ Archer คนเดียวก่อน
    const t = Date.now();
    const alone = await waitFor("เหลือผู้เล่นคนเดียว", async () => (await json("/health")).players === 1, 150_000, 2000).catch(() => false);
    log(alone ? `ตัวละครเก่าออกจากห้องแล้ว (รอ ${((Date.now() - t) / 1000).toFixed(0)} วินาที)` : "ตัวละครเก่ายังค้างเกิน 150 วินาที");
    B = await launch("b");
    await go(B.page, "/");
    await waitFor("B หน้าเลือก", async () => ((await where(B.page)).startsWith("/characters.html") ? true : undefined), 20_000);
    await waitFor("B ปุ่มพร้อม", async () => pickerReady(B.page), 10_000);
    await B.page.eval(`(() => { document.querySelector('[data-card="mage"]').click(); document.querySelector('#enter').click(); return true; })()`);
    await enterGame(B.page);
    const mage = await waitFor("B ในเซฟ", async () => player(await expectedKey(B.page, "mage")), 20_000);
    const seen = await waitFor("เห็นกัน", async () => (A.page.received(mage.name) && B.page.received(archer.name) ? true : undefined), 20_000).catch(() => false);
    const health = await json("/health");
    const rooms = Object.entries(health.byRoom ?? {}).filter(([, r]) => r.players > 0);
    log("ภาพ", await A.page.shot("two-archer.png"), await B.page.shot("two-mage.png"));
    check("b5", "Archer กับ Mage คนละเบราว์เซอร์: ห้องเดียวกัน และต่างฝ่ายได้ชื่ออีกคนจากเซิร์ฟเวอร์",
      seen && health.players === 2 && rooms.length === 1, { players: health.players, rooms: rooms.map(([id, r]) => `${id.slice(0, 6)}:${r.players}`), names: [archer.name, mage.name] });
  } catch (e) {
    log("ภาพตอนพัง", await A.page.shot("fail-a.png").catch(() => "-"), await where(A.page).catch(() => "-"));
    if (B) log("ภาพตอนพัง", await B.page.shot("fail-b.png").catch(() => "-"), await where(B.page).catch(() => "-"));
    throw e;
  } finally {
    const errors = [...A.page.errors, ...(B?.page.errors ?? [])];
    check("b6", "ไม่มี error ในหน้าเว็บ", errors.length === 0, errors.slice(0, 3));
    await closeChrome(A);
    if (B) await closeChrome(B);
  }
}

async function runOff() {
  const [h, b] = [await json("/health"), await json("/beta")];
  check("o1", "/health trialClasses false และ /beta ไม่บอกคลาสทดลอง", h.trialClasses === false && b.trialClasses !== true, { health: h.trialClasses, beta: b.trialClasses });
  const C = await launch("c");
  try {
    await go(C.page, "/");
    await sleep(6000);
    const stay = await where(C.page);
    check("o2", "เปิด / ไม่ไปหน้าเลือก (เบต้าเดิม)", stay === "/", stay);
    await go(C.page, "/characters.html");
    const back = await waitFor("หน้าเลือกพากลับ", async () => { const u = await where(C.page); return u === "/" ? u : undefined; }, 15_000).catch(() => where(C.page));
    check("o3", "/characters.html พากลับหน้าเกม /", back === "/", back);
    const before = playerCount();
    await go(C.page, "/?archer=1");
    await enterGame(C.page);
    const raw = await expectedKey(C.page, "archer", false);
    const row = await waitFor("ตัวละครในเซฟ", async () => player(raw), 20_000).catch(() => undefined);
    log("ภาพ", await C.page.shot("off-archer-link.png"));
    check("o4", "?archer=1 ตอนปิดสวิตช์ = Warrior (รหัสผู้เล่นตรง ไม่มีรหัส archer:)", !!row && !player(`archer:${sha(raw)}`) && playerCount() === before + 1,
      { warriorRow: !!row, archerRow: !!player(`archer:${sha(raw)}`), players: [before, playerCount()] });
  } catch (e) {
    log("ภาพตอนพัง", await C.page.shot("fail-c.png").catch(() => "-"), await where(C.page).catch(() => "-"));
    throw e;
  } finally {
    check("o5", "ไม่มี error ในหน้าเว็บ", C.page.errors.length === 0, C.page.errors.slice(0, 3));
    await closeChrome(C);
  }
}

async function main() {
  log(`เซิร์ฟเวอร์ ${BASE} · โหมด ${MODE} · ${W}x${H} · ผล ${OUT}`);
  try {
    await (MODE === "on" ? runOn() : runOff());
  } catch (e) {
    check("x", "สคริปต์จบไม่ครบ", false, String(e?.message ?? e));
  }
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  log(failed.length ? `ไม่ผ่าน ${failed.length} ข้อ: ${failed.map((r) => r.id).join(" ")}` : `ผ่านทั้งหมด ${results.length} ข้อ`);
  process.exitCode = failed.length ? 1 : 0;
}

main();
