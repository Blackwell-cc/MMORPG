// (G4.28 แชมป์ ทีม H 23 ธ.ค. 2026) วัดตีไวในเบราว์เซอร์จริง: Warrior Archer Mage สาย Novice ที่ AGI ตั้งต้น และ +40% (AGI 72)
// เจ้าของไฟล์: แชมป์ · เปิด Chrome แบบไม่มีหน้าจอ เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบบนไฟล์บันทึกทิ้งได้
//
//   node --import tsx tools/e2e/test-server.mts --port 2871 --save <ไฟล์ทิ้งได้ ใหม่ทุกรอบ> --start-map meadow-01 --novice-lab
//   cd packages/client && npx vite --port 5371 --strictPort
//   node --import tsx tools/e2e/attack-speed.mjs --client http://localhost:5371 --port 2871 --save <ไฟล์เดียวกัน> --out <โฟลเดอร์> [--jobs warrior,archer,mage] [--seconds 30]
//
// ต่ออาชีพ: ตัวละครใหม่ → ปุ่มทดลอง "ถึง Lv.10" → เลือกอาชีพ → ตีปกติค้าง N วินาที (AGI ตั้งต้น)
//   → ออกจากเกม เขียน agi_added = 67 ลงไฟล์บันทึกทิ้งได้ (ตัวละครออฟไลน์) → เข้าใหม่ (หน้าตัวละครต้องบอกตีไว 140%) → ตีค้างอีก N วินาที
// วัดจากเหตุการณ์ที่เซิร์ฟเวอร์ยืนยัน (S2C.action ของเรา): ช่วงห่างระหว่างท่าตีปกติที่ต่อกัน เทียบสูตร (ตาราง ÷ attackSpeedPct/100)
//   และนับคำปฏิเสธ (S2C.rejected) ระหว่างตี · ถ่ายภาพท่าตีตัวละครเราเป็นชุดเฟรม
// ไม่ใช่การวัดโหลด · ไม่แตะพอร์ตเกมจริง
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { DatabaseSync } from "node:sqlite";

const { WARRIOR_BASIC_COMBO } = await import("@upclass/shared/data/warrior.ts");
const { ARCHER_BASIC } = await import("@upclass/shared/data/archer.ts");
const { MAGE_BASIC, MAGE_PERIOD_MS } = await import("@upclass/shared/data/mage.ts");
const { RECONNECT_WINDOW_SECONDS } = await import("@upclass/shared/constants.ts");
/** Rejects that would mean the client sent an attack before the server accepts it. */
const EARLY_REJECTS = new Set(["busy", "cooldown"]);

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5371").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2871"));
const SAVE = opt("save", "");
const SECONDS = Number(opt("seconds", "30"));
const JOBS = opt("jobs", "warrior,archer,mage").split(",");
const [W, H] = [1366, 768];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-attack-speed-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if ([2567, 5173, 8080, 8096, 8097, 20249].includes(GAME_PORT)) {
  console.error("ห้ามใช้พอร์ตเกมของเจ้าของหรือเบต้า");
  process.exit(2);
}
if (!SAVE || !fs.existsSync(SAVE)) {
  console.error("--save ต้องเป็นไฟล์บันทึกทิ้งได้ของเซิร์ฟเวอร์ทดสอบรอบนี้ (ใช้เขียน AGI ตอนตัวละครออฟไลน์)");
  process.exit(2);
}
if (!JOBS.every((j) => ["warrior", "archer", "mage"].includes(j))) {
  console.error("--jobs ใช้ warrior archer mage");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s]`, ...a);
const results = [];
const check = (id, title, ok, detail) => {
  results.push({ id, title, ok, detail });
  log(ok ? "ผ่าน" : "ไม่ผ่าน", `· ${id}. ${title}`, detail === undefined ? "" : `· ${JSON.stringify(detail)}`);
};

function findChrome() {
  return [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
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
  async press(code, key, vk) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(50);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async move(x, y, buttons = 0) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, buttons, ...(buttons ? { button: "left" } : {}) });
  }
  async down(x, y) {
    await this.move(x, y);
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  }
  async up(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }
  async click(x, y) {
    await this.down(x, y);
    await sleep(40);
    await this.up(x, y);
  }
  async shot(file) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT, file), Buffer.from(data, "base64"));
    return file;
  }
}

/** New characters meet the naming page first; confirm the ?name= at once (bag-hover.mjs). */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch { /* not ready */ }
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  return { page, proc, debugPort, exited: new Promise((r) => proc.once("exit", r)) };
}

async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch { /* closed */ }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
}

async function waitFor(what, fn, timeoutMs = 30_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const center = (b) => ({ x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) });
const hud = (page, expr) => page.eval(`globalThis.__upclassHud ? __upclassHud.${expr} : undefined`).catch(() => undefined);
const v88 = (page) => hud(page, "v88()");
const rectOf = (page, sel) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; })()`);
const visible = (page, sel) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`).catch(() => false);
const level = (page) => page.read("(() => { const s = __upclass.scene; return s.link.state?.players.get(s.link.sessionId)?.level ?? 0; })()");
const jobId = (page) => page.read("__upclass.scene.noviceGrowth?.jobId ?? ''");
const combat = (page) => page.read("__upclass.scene.noviceGrowth?.combat ?? null");
const myName = (page) => page.read("(() => { const s = __upclass.scene; return s.link.state?.players.get(s.link.sessionId)?.name ?? ''; })()");
const KEY_C = ["KeyC", "c", 67];
const ESC = ["Escape", "Escape", 27];

async function closeAll(page) {
  for (let i = 0; i < 6; i++) {
    const s = (await v88(page))?.shown ?? { character: false, bag: false };
    if (!s.character && !s.bag && !(await visible(page, ".ccw"))) return;
    await page.press(...ESC);
    await sleep(250);
  }
}

async function enter(page, query) {
  await page.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams(query)}` });
  await waitFor("เข้าเกม", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.players.some((p) => p.self);
  }, 120_000, 300);
  await waitFor("ผ่านหน้าตั้งชื่อ", async () => (await page.read("__upclass.naming?.()?.open === true ? 0 : 1")) === 1, 20_000);
  await waitFor("จอโหลดหาย", async () => ((await page.eval('!document.querySelector("#arrival") && document.querySelector(".map-cover:not([hidden])") === null').catch(() => false)) ? true : undefined), 180_000, 300);
  await waitFor("หน้าต่าง V88 พร้อม", async () => !!(await v88(page)), 20_000);
  await page.eval("(() => { document.body.focus(); return true; })()");
  await page.move(Math.round(W * 0.5), Math.round(H * 0.45));
  await sleep(1500);
}

/** Lv.10 with the lab button, then the real class window (as bag-hover.mjs c2/c3). The page reloads on success. */
async function becomeJob(page, job) {
  await closeAll(page);
  const to10 = await waitFor("ปุ่มทดลอง ถึง Lv.10", () => rectOf(page, '.novice-lab [data-novice="to10"]'), 10_000);
  await page.click(center(to10).x, center(to10).y);
  await waitFor("Lv.10", async () => ((await level(page)) >= 10 ? true : undefined), 10_000);
  await sleep(600);
  await page.press(...KEY_C);
  const r = await waitFor("ปุ่มเลือกอาชีพ", async () => { const x = await v88(page); return x?.shown?.character && x.character?.classButton ? x : undefined; }, 5_000);
  await page.click(center(r.character.classButton).x, center(r.character.classButton).y);
  await waitFor("หน้าต่างเลือกอาชีพ", () => visible(page, ".ccw"), 5_000);
  const pick = await rectOf(page, `.ccw [data-novice-job="${job}"]`);
  await page.click(center(pick).x, center(pick).y);
  await sleep(250);
  const choose = await rectOf(page, '.ccw [data-novice="choose"]');
  await page.click(center(choose).x, center(choose).y);
  await waitFor(`อาชีพ ${job}`, async () => ((await jobId(page)) === job ? true : undefined), 30_000, 300);
  await waitFor("จอโหลดหาย", async () => ((await page.eval('!document.querySelector("#arrival") && document.querySelector(".map-cover:not([hidden])") === null').catch(() => false)) ? true : undefined), 180_000, 300);
  await waitFor("หน้าต่าง V88 พร้อม", async () => !!(await v88(page)), 20_000);
  await sleep(1200);
  await closeAll(page);
}

/** Record our own confirmed actions and every rejection from now on (page side, server clock times). */
const RECORD_JS = `(() => {
  const link = __upclass.link, sid = link.sessionId;
  const r = globalThis.__g428 = { acts: [], rej: [], sends: [], kills: [], sent0: link.sentByType.attack ?? 0, off: [] };
  const mine = new Set();
  r.off.push(link.on("action", (e) => { if (e.actorId === sid) { mine.add(e.actionId); r.acts.push({ moveId: e.moveId, startedAt: e.startedAt, resolvesAt: e.resolvesAt, rate: e.rate, comboIndex: e.comboIndex, kind: e.kind, targetId: e.targetId, requestId: e.requestId }); } }));
  r.onMe = { hits: 0, dodged: 0 };
  r.off.push(link.on("hit", (h) => {
    if (h.killed && h.targetKind === "monster") r.kills.push({ at: Math.round(performance.now()), targetId: h.targetId, mine: mine.has(h.actionId) });
    if (h.targetKind === "player" && h.targetId === sid) { r.onMe.hits++; if (h.dodged) r.onMe.dodged++; }
  }));
  const send = link.sendAttack;
  link.sendAttack = (m) => { r.sends.push({ at: Math.round(performance.now()), requestId: m.requestId, targetId: m.targetId, kind: m.kind }); return send.call(link, m); };
  r.off.push(() => { link.sendAttack = send; });
  r.off.push(link.on("rejected", (e) => r.rej.push({ reason: e.reason, requestId: e.requestId, at: Math.round(performance.now()) })));
  return true; })()`;

/** Nearest live monster to us: world and screen position. */
const NEAREST_JS = `(() => { const sc = __upclass.scene, st = sc.link.state, me = __upclass.predicted(); if (!st || !me) return null;
  const cam = sc.cameras.main, cv = sc.game.canvas, r = cv.getBoundingClientRect(), k = r.width / cv.width; let best = null;
  st.monsters.forEach((m, id) => { if (m.hp <= 0 || m.mode === "dead") return;
    const x = r.left + (m.x - cam.worldView.x) * cam.zoom * k, y = r.top + (m.y - cam.worldView.y) * cam.zoom * k;
    const d = Math.hypot(m.x - me.x, m.y - me.y);
    if (!best || d < best.d) best = { id, wx: m.x, wy: m.y, x: Math.round(x), y: Math.round(y), d: Math.round(d), onScreen: x > 40 && y > 40 && x < innerWidth - 40 && y < innerHeight - 40 }; });
  return best ? { ...best, me: { x: Math.round(me.x), y: Math.round(me.y) } } : null; })()`;

async function walkNear(page, mob, keep) {
  const dx = mob.me.x - mob.wx, dy = mob.me.y - mob.wy, d = Math.hypot(dx, dy) || 1;
  const x = Math.round(mob.wx + (dx / d) * keep), y = Math.round(mob.wy + (dy / d) * keep);
  await page.eval(`(() => { __upclass.scene.rightClick = { x: ${x}, y: ${y} }; return true; })()`);
}

/** Hold normal attacks for SECONDS. Melee holds the left button on the nearest monster; ranged clicks a target and keeps shooting. */
async function attackFor(page, job, label) {
  await page.eval(RECORD_JS);
  const ranged = job !== "warrior";
  // Ranged stands close (170): further away, trees and rocks block the line of sight and the server answers "mage-no-target".
  const keep = ranged ? 170 : 60;
  const frames = [];
  let holding = null;
  let lastActs = 0, lastActAt = Date.now(), lastWalk = 0, lastRej = 0;
  const end = Date.now() + SECONDS * 1000;
  // Pictures right after a confirmed attack starts (twice: after 6 s and after half the time), so they show the swing itself.
  const shotAt = [Date.now() + 5000, Date.now() + SECONDS * 400, Date.now() + SECONDS * 700];
  let shotFrom = 0;
  while (Date.now() < end) {
    const mob = await page.eval(NEAREST_JS).catch(() => null);
    const acts = (await page.eval("globalThis.__g428?.acts.length ?? 0").catch(() => 0)) ?? 0;
    // A ranged shot the server refused (no line of sight past a tree or rock): step right up to the target, then lock it again.
    const rej = (await page.eval("globalThis.__g428?.rej.length ?? 0").catch(() => 0)) ?? 0;
    if (ranged && rej > lastRej && mob && Date.now() - lastWalk > 800) {
      lastRej = rej;
      await walkNear(page, mob, 60);
      lastWalk = Date.now();
      await sleep(700);
      const again = await page.eval(NEAREST_JS).catch(() => null);
      if (again?.onScreen) { await page.click(again.x, again.y - 20); lastActAt = Date.now(); }
      continue;
    }
    const fresh = acts > lastActs;
    if (fresh) { lastActs = acts; lastActAt = Date.now(); }
    if (mob) {
      const far = mob.d > (ranged ? keep + 100 : 95);
      if (far && Date.now() - lastWalk > 1500) {
        if (holding) { await page.up(holding.x, holding.y); holding = null; }
        await walkNear(page, mob, keep);
        lastWalk = Date.now();
      } else if (!far && mob.onScreen) {
        if (!ranged) {
          if (!holding) { await page.down(mob.x, mob.y); holding = { x: mob.x, y: mob.y }; }
          else { await page.move(mob.x, mob.y, 1); holding = { x: mob.x, y: mob.y }; }
        } else if (Date.now() - lastActAt > 1500) {
          await page.click(mob.x, mob.y - 20);
          lastActAt = Date.now();
        }
      }
    }
    if (shotAt.length && Date.now() >= shotAt[0] && fresh && Date.now() > shotFrom) {
      shotAt.shift();
      shotFrom = Date.now() + 1000;
      const set = frames.length / 4 | 0;
      for (let i = 0; i < 4; i++) {
        frames.push(await page.shot(`${job}-${label}-swing-${set}-${i}.png`));
        await sleep(30);
      }
    }
    await sleep(120);
  }
  if (holding) await page.up(holding.x, holding.y);
  await sleep(1500);
  const rec = await page.eval("(() => { const r = globalThis.__g428; r.off.forEach((f) => f()); return { acts: r.acts, rej: r.rej, sends: r.sends, kills: r.kills, onMe: r.onMe, sent: (__upclass.link.sentByType.attack ?? 0) - r.sent0 }; })()");
  return { ...rec, frames };
}

/** The table duration of one normal attack (before any speed), by the action's move. */
function baseMs(job, a) {
  if (job === "warrior") return WARRIOR_BASIC_COMBO[a.comboIndex ?? 0].durationMs;
  return job === "archer" ? ARCHER_BASIC.durationMs : MAGE_PERIOD_MS;
}
const BASIC_IDS = { warrior: "warrior.basic", archer: ARCHER_BASIC.moveId, mage: MAGE_BASIC.moveId };
/** Same-target intervals needed: a Lv.10 Mage kills meadow monsters in one or two casts, so it has few. */
const MIN_STREAK = { warrior: 10, archer: 10, mage: 3 };

/** Back-to-back normal attacks: interval vs the formula, streaks only (a gap of more than 1.6× the expected time = the target died / walking). */
function analyse(job, rec, pct) {
  const rate = pct / 100;
  const basic = rec.acts.filter((a) => a.moveId === BASIC_IDS[job]).sort((a, b) => a.startedAt - b.startedAt);
  const gaps = [];
  for (let i = 1; i < basic.length; i++) {
    const want = baseMs(job, basic[i - 1]) / rate, got = basic[i].startedAt - basic[i - 1].startedAt;
    // Same target and no longer than 1.6× the expected time: a gap to pick a new target (the last one died) is not cadence.
    if (got <= want * 1.6 && (job === "warrior" || basic[i].targetId === basic[i - 1].targetId)) gaps.push({ want, got });
  }
  const sumWant = gaps.reduce((n, g) => n + g.want, 0), sumGot = gaps.reduce((n, g) => n + g.got, 0);
  const exact = gaps.filter((g) => Math.abs(g.got - g.want) < 1).length;
  const span = basic.length > 1 ? (basic.at(-1).startedAt - basic[0].startedAt) / 1000 : 0;
  const rates = [...new Set(basic.map((a) => a.rate ?? 1))];
  return {
    attacks: basic.length,
    streakIntervals: gaps.length,
    measuredPerSec: gaps.length ? +(1000 * gaps.length / sumGot).toFixed(4) : 0,
    expectedPerSec: gaps.length ? +(1000 * gaps.length / sumWant).toFixed(4) : 0,
    exactIntervals: exact,
    worstLateMs: gaps.length ? +Math.max(...gaps.map((g) => g.got - g.want)).toFixed(2) : 0,
    earliestMs: gaps.length ? +Math.min(...gaps.map((g) => g.got - g.want)).toFixed(2) : 0,
    overallPerSec: span ? +((basic.length - 1) / span).toFixed(3) : 0,
    eventRates: rates,
    sent: rec.sent,
    rejects: rec.rej.length,
    earlyRejects: rec.rej.filter((r) => EARLY_REJECTS.has(r.reason)).length,
    noTarget: (() => {
      const out = { targetDiedFirst: 0, targetAlive: 0, noTargetSent: 0, samples: [] };
      for (const r of rec.rej.filter((x) => x.reason === "mage-no-target")) {
        const s = (rec.sends ?? []).find((x) => x.requestId === r.requestId);
        if (!s?.targetId) { out.noTargetSent++; continue; }
        const kill = (rec.kills ?? []).find((k) => k.targetId === s.targetId && k.at <= r.at);
        if (kill) out.targetDiedFirst++; else out.targetAlive++;
        if (out.samples.length < 6) out.samples.push({ sendToReject: r.at - s.at, killBeforeSend: kill ? s.at - kill.at : null, target: s.targetId });
      }
      return out;
    })(),
    rejectReasons: Object.fromEntries([...new Set(rec.rej.map((r) => r.reason))].map((k) => [k, rec.rej.filter((r) => r.reason === k).length])),
    otherMoves: rec.acts.filter((a) => a.moveId !== BASIC_IDS[job]).map((a) => a.moveId),
    monsterHitsOnMe: rec.onMe?.hits ?? 0,
    dodgedOnMe: rec.onMe?.dodged ?? 0,
  };
}

function setAgi(name, agi) {
  const db = new DatabaseSync(SAVE);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    const row = db.prepare("SELECT player_id, agi_added FROM players WHERE name = ?").get(name);
    if (!row) throw new Error(`ไม่พบ ${name} ในไฟล์บันทึก`);
    db.prepare("UPDATE players SET agi_added = ? WHERE player_id = ?").run(agi, row.player_id);
    return { before: row.agi_added, after: agi };
  } finally {
    db.close();
  }
}

const br = await launch();
const page = br.page;
const STAMP = String(Date.now()).slice(-5);
try {
  log("หน้าเว็บ", CLIENT, "เกม พอร์ต", GAME_PORT, "วินาที", SECONDS, "ภาพ", OUT);
  for (const job of JOBS) {
    const query = { mute: "1", slot: `as${job}${STAMP}`, name: `Spd${job[0].toUpperCase()}${STAMP.slice(-4)}`, port: String(GAME_PORT), novicelab: "1" };
    const detail = { job };
    try {
      await enter(page, query);
      await becomeJob(page, job);
      detail.name = await myName(page);
      detail.map = await page.read("__upclass.scene.mapId");
      const c0 = await combat(page);
      detail.base = { attackSpeedPct: c0?.attackSpeedPct, castSpeedPct: c0?.castSpeedPct, dodgePct: c0?.dodgePct, ...analyse(job, await attackFor(page, job, "base"), c0?.attackSpeedPct ?? 100) };
      check(`${job}-base`, `${job} AGI ตั้งต้น: ตีต่อเนื่องเท่าสูตร ไม่มีคำปฏิเสธเพราะส่งเร็วไป (busy cooldown)`, detail.base.earlyRejects === 0 && detail.base.streakIntervals >= MIN_STREAK[job]
        && Math.abs(detail.base.measuredPerSec / detail.base.expectedPerSec - 1) < 0.02, detail.base);

      // Leaving keeps the character in the room for the reconnect window; wait it out so the next join reads the save again.
      await page.send("Page.navigate", { url: "about:blank" });
      await sleep((RECONNECT_WINDOW_SECONDS + 5) * 1000);
      detail.agi = setAgi(detail.name, 67);
      await enter(page, query);
      await closeAll(page);
      const c1 = await combat(page);
      detail.fast = { attackSpeedPct: c1?.attackSpeedPct, dodgePct: c1?.dodgePct, ...analyse(job, await attackFor(page, job, "fast"), c1?.attackSpeedPct ?? 100) };
      check(`${job}-fast`, `${job} AGI 72 (+40%): หน้าตัวละครบอก 140% · ตีต่อเนื่องเท่าสูตร · rate 1.4 ในเหตุการณ์ · ไม่มีคำปฏิเสธเพราะส่งเร็วไป`,
        c1?.attackSpeedPct === 140 && detail.fast.earlyRejects === 0 && detail.fast.streakIntervals >= MIN_STREAK[job]
        && Math.abs(detail.fast.measuredPerSec / detail.fast.expectedPerSec - 1) < 0.02 && detail.fast.eventRates.every((r) => r === 1.4), detail.fast);
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot(`${job}-fail.png`).catch(() => undefined);
      check(`${job}`, `${job} หยุดกลางคัน`, false, detail);
    }
    fs.writeFileSync(path.join(OUT, `${job}.json`), JSON.stringify(detail, null, 2));
  }
  check("x9", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, { errors: page.errors.slice(0, 5) });
} catch (err) {
  await page.shot("fail.png").catch(() => undefined);
  check("x", "หยุดกลางคัน", false, String(err?.message ?? err));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ผ่าน ${pass}/${results.length} · ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
