// (G5.91 แชมป์ 25 ธ.ค. 2026) เปลี่ยนอาชีพสดในเบราว์เซอร์ ด้วยตัวละครที่ผ่าน Novice จริง (สวิตช์แบบออนไลน์ ไม่ใช้ --playtest)
// ตัวทดสอบ 3 ตัว (นักดาบในเมือง · นักเวทในเมือง · นักธนูในแมพบันไดป่า) + ผู้สังเกต 1 ตัว (Novice อีกเครื่อง ยืนข้างกัน)
// สมัครบัญชีในเซฟทดสอบ (หน้าและปุ่มจริง) → ปุ่มนำทางเควสพาไปคุยกับครูนาเดีย → เดินไปแมพที่ทดสอบ → ผู้สังเกตเดินมาใกล้
// → ปุ่มจริงของหน้าเส้นทางอาชีพ (ในเมือง: ปุ่ม "ดูเส้นทางอาชีพ" ของกล่องคุยครู · ในแมพ: openClassPath ตัวเดียวกับปุ่มในหน้าสกิล)
//   การ์ดอาชีพ "ดูสายถัดไป" → "เลือกอาชีพนี้" → "ยืนยัน" → ถ่ายภาพ หน้าต่าง · ก่อน · แสงลง · สลับชุด · ข้อความ · หลัง (+ ภาพของผู้สังเกต)
// ตรวจ: a ไม่โหลดหน้าใหม่ · b สถานะอาชีพใหม่ในฉากเดิม · c แสง → สลับตอนภาพครบ → ข้อความชื่ออาชีพ · d จบแล้วหาย
//       e ผู้สังเกตเห็นแสง · f ส่งซ้ำ (repeated) ไม่เล่นซ้ำ · g (ตัวแรก) โหลดหน้าแล้วกลับเข้าไม่มีแสง · error ในหน้าเว็บ
// ใช้: node tools/e2e/class-change-live.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์>
// เซิร์ฟเวอร์ทดสอบชุดเดียวกับ step-back-check.mjs (--level-for ทด=20 --start-map forest-stairs-01 UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_TRIAL_CLASSES=0)
// บัญชีและรหัสผ่านสร้างใหม่ทุกรอบในเซฟทดสอบ (ทิ้งได้) · เงียบ (--mute-audio ?mute=1) · โปรไฟล์ Chrome ใน temp ของเครื่อง ลบเมื่อจบ · ห้ามพอร์ตเกมจริง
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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-class-change-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8090, 8096, 8097, 2667, 5174];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")}`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const HTTP_ERRORS = false;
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

async function waitFor(what, fn, timeoutMs = 30_000, every = 150, fatalErrors = false) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn().catch((err) => { if (fatalErrors && err?.fatal) throw err; return undefined; });
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}


// ---------- หน้าเว็บ (ปุ่มและช่องจริง แบบ new-player.mjs) ----------
const boxOf = (page, selector) =>
  page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || e.hidden || e.closest('[hidden]')) return null; const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, text: (e.textContent ?? '').trim(), disabled: !!e.disabled } : null; })()`).catch(() => null);
async function clickEl(page, selector, what = selector, timeoutMs = 10_000) {
  const b = await waitFor(`${what} ขึ้นและกดได้`, async () => {
    const x = await boxOf(page, selector);
    return x && !x.disabled ? x : undefined;
  }, timeoutMs);
  await page.click(b.x, b.y);
  return b.text;
}
async function fill(page, selector, text) {
  await clickEl(page, selector);
  await page.eval(`document.querySelector(${JSON.stringify(selector)}).select()`);
  await page.type(text);
}
const untilPath = (page, what, re, timeoutMs = 30_000) => waitFor(what, async () => (re.test(await page.path()) ? await page.path() : undefined), timeoutMs, 200);
const pageText = (page, selector) => page.eval(`document.querySelector(${JSON.stringify(selector)})?.textContent?.trim() ?? ''`).catch(() => "");

/** สมัครบัญชีใหม่ (ทิ้งได้) แล้วสร้าง Novice ชื่อ name → เข้าเกม */
async function newNovice(page, user, pass, name) {
  await page.send("Page.navigate", { url: `${CLIENT}/account.html?port=${GAME_PORT}&mute=1` });
  await waitFor("หน้าบัญชีพร้อม", () => boxOf(page, "#submit"), 60_000);
  await waitFor("สคริปต์หน้าบัญชีผูกปุ่ม", () => page.eval("typeof document.querySelector('#register').onclick === 'function'"), 120_000);
  await sleep(300);
  await waitFor("แท็บสมัคร", async () => {
    if ((await page.eval("document.querySelector('#register').getAttribute('aria-selected')")) === "true") return true;
    await clickEl(page, "#register");
    await sleep(300);
    return undefined;
  }, 15_000, 300);
  await fill(page, "#username", user);
  await fill(page, "#password", pass);
  await fill(page, "#confirm", pass);
  await clickEl(page, "#submit");
  await untilPath(page, "หน้าเลือกตัวละคร", /^\/characters\.html/, 30_000).catch(async (err) => { throw new Error(`${err.message} · ${await pageText(page, "#message")}`); });
  await waitFor("ช่องตัวละครบนแท่น", () => page.eval("document.querySelectorAll('.stage-slot').length || undefined"), 120_000);
  await sleep(800);
  await clickEl(page, ".stage-enter", "ปุ่มสร้างตัวละคร");
  await waitFor("หน้าสร้างตัวละคร", () => boxOf(page, ".nm-submit"), 15_000);
  await sleep(1200);
  await fill(page, "#nm-input", name);
  await sleep(300);
  await clickEl(page, ".nm-submit", "ปุ่มเริ่มผจญภัย");
  await untilPath(page, "เข้าเกม", /^\/\?.*entry=1/, 30_000);
  // ใส่ ?mute=1 ให้หน้าเกม (ลิงก์จากหน้าแท่นไม่มี) แล้วรอเข้าแมพ
  const to = await page.path();
  if (!/[?&]mute=1/.test(to)) await page.send("Page.navigate", { url: `${CLIENT}${to}&mute=1` });
  return waitFor("เข้าแมพ", async () => {
    const v = await page.read("(() => { const sc = __upclass?.scene; const l = sc?.link; const p = l?.state?.players.get(l.sessionId); return sc && l.status === 'connected' && sc.mapId && p ? { map: sc.mapId, level: p.level, novice: !!p.novice, hp: p.hp, maxHp: p.maxHp } : false; })()");
    const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    return v && clear ? v : undefined;
  }, 180_000, 500);
}

/**
 * (G18.81 แชมป์ 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพ (G10.65): เซิร์ฟเวอร์ไม่ให้เปลี่ยนอาชีพจนกว่าจะคุยกับครูนาเดียในเมือง
 * ใช้ปุ่มนำทางของเควสเอง (classPath.press: เดินข้ามแมพไปหาครู · ถึงแล้วกดอีกครั้ง = คุย) จนเซิร์ฟเวอร์บอกว่าคุยแล้ว
 */
async function meetTrainer(page) {
  return waitFor("คุยกับครูนาเดีย", async () => {
    const v = await page.eval(`(() => { const sc = __upclass.scene, c = sc.classPath;
      if (c?.talked === true) return { done: true, map: sc.mapId };
      if (!c?.open || sc.transferTo !== undefined || sc.link.status !== "connected") return null;
      const walking = !!c.guide?.walking || sc.autoWalk?.autoWalking;
      if (!walking && !sc.talk?.isOpen) c.press();
      return null; })()`).catch(() => null);
    return v?.done ? v : undefined;
  }, 300_000, 1_000);
}

/** (G18.81) กลับไปแมพที่ทดสอบหลังเปลี่ยนอาชีพในเมือง: เดินเข้าประตูของแมพถัดไปในเส้นทาง (ตัวเดียวกับปุ่มนำทางเควส) จนถึง */
async function travelTo(page, mapId) {
  return waitFor(`เดินไป ${mapId}`, async () => {
    const v = await page.eval(`(async () => { const sc = __upclass.scene, to = ${JSON.stringify(mapId)};
      const clear = document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival");
      if (sc.mapId === to && sc.transferTo === undefined && clear) return { done: true };
      if (sc.mapId === to || !clear || sc.transferTo !== undefined || sc.link.status !== "connected" || sc.autoWalk.autoWalking) return null;
      const ng = await import("/src/logic/next-goal.ts"); const hop = ng.nextHop(sc.mapId, to);
      if (!hop) return { fatal: "ไม่มีทางจาก " + sc.mapId + " ไป " + to };
      sc.autoWalk.startAutoWalk({ kind: "gate", mapId: sc.mapId, toMapId: hop }); return null; })()`);
    if (v?.fatal) throw Object.assign(new Error(v.fatal), { fatal: true });
    return v?.done ? true : undefined;
  }, 300_000, 1_000, true);
}

const pos = (p) => p.read("(() => { const q = __upclass.predicted(); return q ? { x: Math.round(q.x), y: Math.round(q.y) } : false; })()");
const walkTo = async (p, x, y, ms = 60_000) => {
  const at = await p.eval(`(() => { const t = performance.now(); return __upclass.scene.clickMove.start(__upclass.predicted(), { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : false; })()`);
  if (!at) return "no-route";
  return waitFor("เดินถึง", () => p.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${at}); return r && r.stop ? r.stop : false; })()`), ms, 200).catch(() => "timeout");
};

/** โปรไฟล์ Chrome ใน temp ของระบบ (ไม่ใช่โฟลเดอร์ผล) · ลบเมื่อจบ */
const PROFILES = [];
function profileDir(name) {
  const base = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Temp") : os.tmpdir();
  const dir = path.join(base, `upclass-cc-${RUN}-${name}`);
  PROFILES.push(dir);
  return dir;
}

// ---------- (G5.91) เปลี่ยนอาชีพสด ----------
const PASS = `e2e-cc-${RUN}-${Math.random().toString(36).slice(2, 8)}`;
// ชื่อจากข้อมูลหน้าเส้นทางอาชีพ (WARRIOR_PATH นักรบ · ARCHER_PATH นักธนู) · Mage ยังไม่มีข้อมูลสาย = ชื่อไทยสำรอง
const NAMES = { warrior: "นักรบ", archer: "นักธนู", mage: "นักเวท" };
const mineJs = `(() => { const l = __upclass.scene.link; return l.state?.players.get(l.sessionId); })()`;
const readyJs = `(() => { const sc = __upclass.scene, l = sc.link, p = l.state?.players.get(l.sessionId);
  const clear = document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival");
  return clear && l.status === "connected" && p ? { map: sc.mapId, key: l.sessionId, id: p.id, x: Math.round(p.x), y: Math.round(p.y), novice: !!p.novice, archer: !!p.archerTrial, mage: !!p.mageTrial } : false; })()`;
const until = (page, what, ms = 90_000) => waitFor(what, () => page.read(readyJs), ms, 400);

/** ตัวเฝ้าการโหลดหน้าใหม่: นับ Page.frameNavigated ของเฟรมหลัก + เครื่องหมายใน globalThis + performance.timeOrigin */
function watchNav(page) {
  page.navs = 0;
  page.ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Page.frameNavigated" && !msg.params.frame.parentId) page.navs++;
  });
}

/**
 * เปิดหน้าเส้นทางอาชีพด้วยปุ่มจริงจนถึงปุ่ม "ยืนยัน": ในเมืองกดปุ่ม "ดูเส้นทางอาชีพ" ของกล่องคุยครู (ถ้ากล่องคุยเปิดอยู่)
 * ไม่มีกล่องคุย = openClassPath ของฉาก (ตัวเดียวกับปุ่มเส้นทางอาชีพในหน้าสกิล) · การ์ดตามลำดับ Warrior Archer Mage
 */
async function openChoose(page, jobId) {
  const via = await page.eval(`(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "ดูเส้นทางอาชีพ" && x.offsetParent);
    if (b) { const r = b.getBoundingClientRect(); return { talk: true, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    __upclass.scene.openClassPath(); return { talk: false }; })()`);
  if (via.talk) await page.click(via.x, via.y);
  const idx = ["warrior", "archer", "mage"].indexOf(jobId);
  await waitFor("การ์ดอาชีพ", () => page.eval(`document.querySelectorAll("dialog[open] .cp-class").length >= 3 || undefined`), 15_000);
  await sleep(500);
  const at = await page.eval(`(() => { const b = document.querySelectorAll("dialog[open] .cp-class")[${idx}].querySelector("button"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await page.click(at.x, at.y);
  await sleep(500);
  const pick = await clickEl(page, ".cp-choose button.cp-go", "ปุ่มเลือกอาชีพนี้");
  if (pick !== "เลือกอาชีพนี้") throw new Error(`ปุ่มไม่ใช่เลือกอาชีพนี้: ${pick}`);
  await sleep(400);
  return { viaTalk: via.talk };
}

/**
 * เปลี่ยนอาชีพด้วยข้อความจริง (ข้อความเดียวกับหน้าเส้นทางอาชีพ) แล้วถ่ายภาพตามจังหวะ: ก่อน · แสงลง · สลับ · ข้อความ · หลัง
 * ดูฝั่งผู้สังเกต (ถ้ามี) ว่าเห็นแสงที่ตัวเรา · ไม่มีการโหลดหน้าใหม่ · ภาพอาชีพครบตอนสลับ
 */
async function liveChange(page, obs, jobId, tag) {
  const me = await page.read(readyJs);
  const navs0 = page.navs;
  const origin0 = await page.eval("(globalThis.__ccMark = 'mark-" + RUN + "', performance.timeOrigin)");
  await page.eval(`(() => { const l = __upclass.scene.link; globalThis.__ccJob = null; globalThis.__ccJobs = [];
    l.on?.("changeJobResult", (e) => { globalThis.__ccJob = e; globalThis.__ccJobs.push({ ok: e.ok, repeated: !!e.repeated, reason: e.reason }); }); return true; })()`);
  const files = {};
  const ui = await openChoose(page, jobId);
  files.window = await page.shot(`${tag}-0-window`);
  if (obs) files.obsBefore = await obs.shot(`${tag}-obs-1-before`);
  const confirmText = await clickEl(page, ".cp-choose button.cp-go", "ปุ่มยืนยัน");
  if (confirmText !== "ยืนยัน") throw new Error(`ปุ่มสุดท้ายไม่ใช่ยืนยัน: ${confirmText}`);
  files.before = await page.shot(`${tag}-1-sent`);
  const runJs = `(() => { const sc = __upclass.scene, k = sc.link.sessionId, r = sc.classWatch.run(k), n = performance.now() / 1000, v = sc.classWatch.view(k, n);
    const t = document.querySelector(".cct-host"); const job = globalThis.__ccJob;
    return { job: job && { ok: job.ok, repeated: !!job.repeated, reason: job.reason }, run: r ? { to: r.to, startAt: r.startAt, swapAt: r.swapAt ?? null } : null, view: v ?? null, now: n,
      title: t && !t.hidden ? { text: t.textContent, opacity: Number(t.style.opacity) } : null, art: sc.world.jobArtReady?.(${JSON.stringify(jobId)}) ?? null }; })()`;
  const seen = { light: null, swap: null, text: null };
  const end = Date.now() + 15_000;
  let s;
  while (Date.now() < end) {
    s = await page.eval(runJs).catch(() => null);
    if (s?.job && s.job.ok === false) throw Object.assign(new Error(`เปลี่ยนอาชีพไม่ได้ ${JSON.stringify(s.job)}`), { fatal: true });
    if (s?.run && !seen.light && s.view && s.view.rise >= 0.45 && s.run.swapAt === null) {
      seen.light = s; files.light = await page.shot(`${tag}-2-light`);
      if (obs) files.obsLight = await obs.shot(`${tag}-obs-2-light`);
    }
    if (s?.run?.swapAt != null && !seen.swap) { seen.swap = s; files.swap = await page.shot(`${tag}-3-swap`); }
    if (s?.run?.swapAt != null && !seen.text && s.now - s.run.swapAt >= 0.55) { seen.text = s; files.text = await page.shot(`${tag}-4-text`); break; }
    await sleep(25);
  }
  await sleep(3200);
  files.after = await page.shot(`${tag}-5-after`);
  if (obs) files.obsAfter = await obs.shot(`${tag}-obs-5-after`);
  const after = await page.eval(runJs);
  const origin1 = await page.eval("performance.timeOrigin");
  const mark = await page.eval("globalThis.__ccMark ?? null");
  const p = await page.read(readyJs);
  const hud = await page.eval(`(() => { const sc = __upclass.scene; return { growthJob: sc.growthJob, ranged: sc.isRanged(), town: !!sc.town,
    help: (document.querySelector(".hud-help, [data-help]")?.textContent ?? "").slice(0, 60) }; })()`).catch((e) => String(e));
  // ผู้สังเกต: เห็นรอบแสงของตัวเรา (key ของเราในห้องเดียวกัน)
  let observer = null;
  if (obs) observer = await obs.eval(`(() => { const sc = __upclass.scene; const r = sc.classWatch.run(${JSON.stringify(me.key)});
    return { sawRunAtEnd: !!r, seen: globalThis.__ccObs?.[${JSON.stringify(me.key)}] ?? null }; })()`);
  const windowOpen = await page.eval("!!document.querySelector('.cp-host dialog[open], dialog[open] .cp-map, dialog[open] .cp-detail')");
  return { me, ui, windowOpenAfter: windowOpen, seen: { light: seen.light && { view: seen.light.view, art: seen.light.art }, swap: seen.swap && { held: seen.swap.run.swapAt - seen.swap.run.startAt, art: seen.swap.art, view: seen.swap.view },
      text: seen.text && { title: seen.text.title } }, after: { run: after.run, view: after.view, title: after.title, job: after.job },
    reload: { navs: page.navs - navs0, sameOrigin: origin0 === origin1, mark }, state: p, hud, observer, files };
}

/** ผู้สังเกตจดทุกรอบแสงที่เห็นของคนอื่น (ดูต่อเนื่อง ไม่พลาดรอบสั้น) */
const OBS_WATCH = `(() => { if (globalThis.__ccObsOn) return true; globalThis.__ccObsOn = true; globalThis.__ccObs = {};
  const tick = () => { const sc = globalThis.__upclass?.scene; if (sc?.link?.state) sc.link.state.players.forEach((p, k) => { if (k === sc.link.sessionId) return;
    const r = sc.classWatch.run(k); if (r) { const o = (globalThis.__ccObs[k] ??= { to: r.to, frames: 0, swapped: false, maxRise: 0 }); o.frames++; o.swapped ||= r.swapAt !== undefined;
      const v = sc.classWatch.view(k, performance.now() / 1000); if (v) o.maxRise = Math.max(o.maxRise, v.rise); } }); requestAnimationFrame(tick); };
  requestAnimationFrame(tick); return true; })()`;

/** ผู้สังเกตเดินไปใกล้ตัวทดสอบ (ในห้องเดียวกัน) */
async function meetUp(obs, page) {
  const a = await page.read(readyJs), b = await obs.read(readyJs);
  if (!a || !b || a.map !== b.map) throw new Error(`ผู้สังเกตไม่อยู่แมพเดียวกัน ${a?.map} / ${b?.map}`);
  const r = await walkTo(obs, a.x + 140, a.y + 20, 90_000);
  await sleep(800);
  return { walked: r, obs: await pos(obs), actor: { x: a.x, y: a.y } };
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..").replace(/\\/g, "/");
const actorBr = await launch("actor");
const obsBr = await launch("observer");
const page = actorBr.page, obs = obsBr.page;
watchNav(page);
const out = { run: RUN, client: CLIENT, port: GAME_PORT };
try {
  log(`class-change-live.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ผลที่ ${OUT}`);
  // ผู้สังเกต: Novice อีกตัว ยืนในเมืองก่อน
  out.observer = await newNovice(obs, `cco${RUN}`, PASS, `ทดดู${RUN.slice(-3)}`);
  await travelTo(obs, "town-01");
  await obs.eval(OBS_WATCH);
  log(`ผู้สังเกตถึงเมือง ${JSON.stringify(await obs.read(readyJs))}`);
  const plan = [
    { job: "warrior", where: "town-01" },
    { job: "mage", where: "town-01" },
    { job: "archer", where: "forest-stairs-01" },
  ];
  for (const [i, { job, where }] of plan.entries()) {
    const tag = `${job}-${where === "town-01" ? "town" : "field"}`;
    try {
      if (i > 0) { await page.send("Network.clearBrowserCookies").catch(() => {}); await page.send("Page.navigate", { url: "about:blank" }); await sleep(500); }
      const entered = await newNovice(page, `cc${job[0]}${RUN}`, PASS, `ทด${job[0]}${RUN.slice(-3)}`);
      if (!entered.novice) throw new Error("ตัวละครใหม่ไม่ใช่ Novice");
      await meetTrainer(page);
      if (where !== "town-01") { await page.key("Escape", "Escape", 27); await sleep(500); await page.eval("(__upclass.scene.talk?.close?.(), true)"); }
      await travelTo(page, where);
      if ((await obs.read(readyJs))?.map !== where) { await travelTo(obs, where); await obs.eval(OBS_WATCH); }
      await until(page, "ตัวทดสอบพร้อม");
      const met = await meetUp(obs, page);
      // ภาพอาชีพโหลดไว้ก่อนแล้วหรือยัง (Novice Lv 20 · เควสเปิด): ก่อนส่ง
      const pre = await page.eval(`({ asked: __upclass.scene.jobArtAsked, art: __upclass.scene.world.jobArtReady?.(${JSON.stringify(job)}) ?? null })`);
      const r = await liveChange(page, obs, job, tag);
      // ส่งซ้ำ requestId เดิม (repeated) → ไม่มีรอบแสงใหม่
      await page.eval(`__upclass.scene.link.sendChangeJob({ requestId: "cc-again-${tag}-${RUN}", jobId: ${JSON.stringify(job)} })`);
      await sleep(1500);
      const repeat = await page.eval(`({ answers: globalThis.__ccJobs, run: !!__upclass.scene.classWatch.run(__upclass.scene.link.sessionId) })`);
      out[tag] = { entered, met, pre, ...r, repeat };
      const want = job === "archer" ? r.state.archer && !r.state.mage : job === "mage" ? r.state.mage && !r.state.archer : !r.state.archer && !r.state.mage;
      check(`${tag}-a`, `${job} (${where}): ไม่โหลดหน้าใหม่ (frameNavigated 0 · timeOrigin เดิม · เครื่องหมายยังอยู่)`, r.reload.navs === 0 && r.reload.sameOrigin && r.reload.mark === `mark-${RUN}`, r.reload);
      check(`${tag}-b`, `${job}: สถานะเป็นอาชีพใหม่ในฉากเดิม`, !r.state.novice && want && r.state.map === where, r.state);
      check(`${tag}-c`, `${job}: แสงลง → สลับตอนภาพครบ (ค้างอย่างน้อย ${0.6} วินาที) → ข้อความ "เปลี่ยนอาชีพสำเร็จ ${NAMES[job]}"`,
        !!r.seen.light && !!r.seen.swap && r.seen.swap.held >= 0.6 && r.seen.swap.art !== false && !!r.seen.text?.title && r.seen.text.title.text.includes("เปลี่ยนอาชีพสำเร็จ") && r.seen.text.title.text.includes(NAMES[job]),
        r.seen);
      check(`${tag}-d`, `${job}: จบแล้วแสงและข้อความหาย · หน้าต่างเลือกอาชีพปิดแล้ว`, !r.after.run && !r.after.view && !r.after.title && !r.windowOpenAfter, { ...r.after, windowOpenAfter: r.windowOpenAfter, ui: r.ui });
      check(`${tag}-e`, `${job}: ผู้สังเกตเห็นแสงที่ตัวนี้ (สลับครบ)`, !!r.observer?.seen && r.observer.seen.swapped && r.observer.seen.to === job, r.observer);
      check(`${tag}-f`, `${job}: ส่งซ้ำ = repeated ไม่มีรอบแสงใหม่`, repeat.answers.length >= 2 && repeat.answers.at(-1).repeated === true && !repeat.run, repeat);
      if (i === 0) {
        // ต่อใหม่หลังเปลี่ยน: โหลดหน้า (ผู้เล่นกด F5) → เข้าเป็นอาชีพใหม่ ไม่มีแสง · ผู้สังเกตไม่เห็นแสงซ้ำ
        const before = await obs.eval("JSON.stringify(globalThis.__ccObs)");
        await page.send("Page.reload");
        await sleep(1500);
        const back = await until(page, "กลับเข้าหลังโหลดหน้า");
        const self = await page.eval(`({ run: !!__upclass.scene.classWatch.run(__upclass.scene.link.sessionId) })`);
        await sleep(2500);
        const self2 = await page.eval(`({ run: !!__upclass.scene.classWatch.run(__upclass.scene.link.sessionId), view: !!__upclass.scene.classWatch.view(__upclass.scene.link.sessionId, performance.now()/1000) })`);
        const obsNew = await obs.eval(`(() => { const o = globalThis.__ccObs, b = ${before}; return Object.keys(o).filter((k) => !(k in b)); })()`);
        out[`${tag}-reconnect`] = { back, self, self2, obsNew };
        check(`${tag}-g`, `${job}: ต่อใหม่ (โหลดหน้า) เป็นอาชีพเดิม ไม่มีแสงทั้งตัวเราและผู้สังเกต`, !back.novice && !self.run && !self2.run && obsNew.length === 0, out[`${tag}-reconnect`]);
      }
      // หน้าสกิล K และหน้าตัวละคร C หลังเปลี่ยน (ภาพไว้ดูด้วยตา)
      await page.key("KeyK", "k", 75); await sleep(900); out[tag].skillShot = await page.shot(`${tag}-6-skills`); await page.key("Escape", "Escape", 27); await sleep(400);
      await page.key("KeyC", "c", 67); await sleep(900); out[tag].charShot = await page.shot(`${tag}-7-char`); await page.key("Escape", "Escape", 27); await sleep(400);
    } catch (err) {
      await page.shot(`${tag}-fail`).catch(() => {});
      check(`${tag}-a`, `${job}: หยุดกลางทาง`, false, String(err.message ?? err).slice(0, 400));
    }
  }
} finally {
  check("errors", "error ในหน้าเว็บ (ตัวทดสอบ + ผู้สังเกต)", page.errors.length === 0 && obs.errors.length === 0, { actor: page.errors.slice(0, 8), observer: obs.errors.slice(0, 8) });
  fs.writeFileSync(path.join(OUT, "class-change.json"), JSON.stringify({ results, ...out }, null, 1));
  await closeChrome(actorBr);
  await closeChrome(obsBr);
  for (const p of PROFILES) fs.rmSync(p, { recursive: true, force: true });
  log(`จบ · ผ่าน ${results.filter((r) => r.ok).length}/${results.length} · ${OUT}`);
}
