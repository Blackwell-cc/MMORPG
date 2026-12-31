// (G5.91 แชมป์ 25 ธ.ค. 2026) เปลี่ยนอาชีพสดในเบราว์เซอร์ ด้วยตัวละครที่ผ่าน Novice จริง (สวิตช์แบบออนไลน์ ไม่ใช้ --playtest)
// ตัวทดสอบ 3 ตัว (นักดาบในเมือง · นักเวทในเมือง · นักธนูในแมพบันไดป่า) + ผู้สังเกต 1 ตัว (Novice อีกเครื่อง ยืนข้างกัน)
// สมัครบัญชีในเซฟทดสอบ (หน้าและปุ่มจริง) → ปุ่มนำทางเควสพาไปคุยกับครูนาเดีย → เดินไปแมพที่ทดสอบ → ผู้สังเกตเดินมาใกล้
// → ปุ่มจริงของหน้าเส้นทางอาชีพ (ในเมือง: ปุ่ม "ดูเส้นทางอาชีพ" ของกล่องคุยครู · ในแมพ: openClassPath ตัวเดียวกับปุ่มในหน้าสกิล)
//   การ์ดอาชีพ "ดูสายถัดไป" (แผนผังภาพ · Mage หน้าข้อความ) → "เลือกอาชีพนี้" → "ยืนยัน"
// → อัดจอทั้งสองเครื่อง (Page.startScreencast) แล้วเลือกเฟรมตามเวลาจริงของแสง: ก่อน · แสงลง · ก่อนสลับ · สลับ · ข้อความ · จาง · หลัง
// ตรวจ: a ไม่โหลดหน้าใหม่ · b สถานะอาชีพใหม่ในฉากเดิม · c แสง → สลับตอนภาพครบ → ข้อความชื่ออาชีพ · d จบแล้วหาย
//       e ผู้สังเกตเห็นแสง · f ส่งซ้ำ (repeated) ไม่เล่นซ้ำ · g (ตัวแรก) โหลดหน้าแล้วกลับเข้าไม่มีแสง · error ในหน้าเว็บ
//       h ชุดและอาวุธบนตัวไม่เปลี่ยนก่อนจังหวะสลับ เปลี่ยนครั้งเดียวในเฟรมสลับ ตรงกับของที่สวมในกระเป๋า (บันทึกทุกเฟรม) · i เดินได้ระหว่างข้อความ
//       Mage: จำลองภาพยังไม่ครบ 1.5 วินาทีหลังแสงเริ่ม = แสงค้างรอ ชุดเดิม
// สองโหมด (หัวหน้าสั่ง 26 ธ.ค.): ปกติ = ตรวจ a–i พร้อมภาพและผู้สังเกต (อัดจออยู่ ตัวเลขเวลาเฟรมใช้ไม่ได้)
//       --profile = วัดอย่างเดียว เบราว์เซอร์เดียว ในทุ่ง (--map ค่าเริ่ม meadow-01) ไม่อัดจอ ไม่ถ่ายภาพ + <ชื่อ>.cpuprofile (ช่วงสลับ)
//         j เฟรมสลับ · k วาดตัวเตรียมก่อนสลับ · m เดินทันทีหลังข้อความจาง 3.6 วินาที (ต้องไม่เตรียมสกิลระหว่างเดิน)
//         l ยืนนิ่งจนเตรียมสกิลเสร็จ · n ลงแต้มท่าแรก วางช่อง 1 กดเลข 1 ใกล้มอน (ครั้งแรกเทียบครั้งที่สอง)
//         ในเมืองใช้สกิลไม่ได้ และจอโหลดตอนออกจากเมืองจะเตรียมภาพแทน จึงเปลี่ยนอาชีพในทุ่งให้ครบทุกช่วงในหน้าเดียวไม่มีจอโหลดคั่น
//         --map town-01 = วัดในเมือง (ข้าม n)
//       o (ทั้งสองโหมด) เริ่มอาชีพตาม G5.92/G7.120: สวมชุด 4 ชิ้น หมวกอยู่ในกระเป๋า ทุกสกิลระดับ 0 มี 9 แต้ม · โค้ดที่ยังไม่มี CLASS_KITS = ข้าม
//       อาชีพเดียวต่อครั้ง = --only warrior (หรือ mage archer) · เซิร์ฟเวอร์ --start-map town-01 ไม่ต้องเดินเข้าเมืองก่อน
// ใช้: node tools/e2e/class-change-live.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์> [--only mage,archer] [--profile]
// เซิร์ฟเวอร์ทดสอบชุดเดียวกับ step-back-check.mjs (--level-for ทด=20 --start-map town-01 UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_TRIAL_CLASSES=0)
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
  await waitFor("การ์ดอาชีพ", () => page.eval(`document.querySelectorAll("dialog[open] .cp-class").length === 5 || undefined`), 15_000);
  await sleep(500);
  if (args.includes("--showcase")) {
    for (const id of ["warrior", "archer", "mage", "assassin", "cleric"]) {
      await clickEl(page, `dialog[open] .cp-class[data-career="${id}"] button`, "การ์ดอาชีพ");
      await sleep(450);
      const visible = await page.eval(`(() => { const d=document.querySelector('dialog.cp-spotlight[open]'); const nodes=[...d.querySelectorAll('.cp-class button, .cp-choice-actions button')]; const fit=nodes.every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}); return {selected:d.querySelector('.cp-stage').dataset.career,fit,hero:d.querySelector('.cp-stage img').naturalWidth, strengths:d.querySelectorAll('.cp-strengths li').length}; })()`);
      check(`showcase-${id}`, `${id}: ภาพ จุดเด่น และปุ่มอยู่ในจอ`, visible.selected === id && visible.fit && visible.hero > 0 && visible.strengths === 3, visible);
      await page.shot(`showcase-${id}`);
      await clickEl(page, "dialog[open] .cp-detail-action", "ดูรายละเอียดอาชีพ");
      await waitFor("ผังเดิม", () => page.eval(`!!document.querySelector('dialog[open]:not(.cp-spotlight) .wc-map') || undefined`));
      await page.key("Escape", "Escape", 27);
      await waitFor("กลับหน้าหลัก", () => page.eval(`document.querySelector('dialog.cp-spotlight[open] .cp-stage')?.dataset.career === '${id}' || undefined`));
    }
    await page.key("Escape", "Escape", 27);
    await page.eval("(__upclass.scene.talk?.close?.(), true)");
    await sleep(300);
    await page.key("KeyC", "c", 67);
    await sleep(300);
    await clickEl(page, ".v88-class-btn", "ปุ่มเลือกอาชีพจากหน้าตัวละคร");
    await waitFor("หน้าเดียวกันจากตัวละคร", () => page.eval(`!!document.querySelector('dialog.cp-spotlight[open]') || undefined`));
    check("showcase-character-entry", "หน้าตัวละครเปิดหน้าเลือกอาชีพเดียวกัน", true, {});
  }
  await clickEl(page, `dialog[open] .cp-class[data-career="${jobId}"] button`, "การ์ดอาชีพ");
  await sleep(700);
  const pick = await clickEl(page, "dialog[open] button.cp-go", "ปุ่มยืนยันเปลี่ยนอาชีพ");
  if (pick !== "ยืนยันเปลี่ยนอาชีพ") throw new Error(`ปุ่มยืนยันเปลี่ยนอาชีพ: ${pick}`);
  await sleep(400);
  return { viaTalk: via.talk };
}

/** อัดจอด้วย screencast (JPEG ทุกเฟรมที่ Chrome ส่ง) · เวลาของเฟรม = เวลาจริง (วินาที) เทียบกับ performance.timeOrigin ของหน้าได้ */
async function startCast(page) {
  const frames = [];
  const on = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method !== "Page.screencastFrame") return;
    frames.push({ at: msg.params.metadata.timestamp, data: msg.params.data });
    page.send("Page.screencastFrameAck", { sessionId: msg.params.sessionId }).catch(() => {});
  };
  page.ws.addEventListener("message", on);
  await page.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 2 });
  return { frames, stop: async () => { await page.send("Page.stopScreencast").catch(() => {}); page.ws.removeEventListener("message", on); } };
}
/** เฟรมล่าสุดที่ไม่เกินเวลา at (วินาทีจริง) → ไฟล์ · เก็บว่าเฟรมห่างจากเวลาที่ขอเท่าไร */
function saveFrame(cast, at, name) {
  const f = cast.frames.filter((x) => x.at <= at).at(-1) ?? cast.frames[0];
  if (!f) return null;
  const file = path.join(OUT, `${name}-${SIZE}.jpg`);
  fs.writeFileSync(file, Buffer.from(f.data, "base64"));
  return { file, lateMs: Math.round((at - f.at) * 1000) };
}

/**
 * บันทึกทุกเฟรมของหน้าตัวทดสอบ: รอบแสง ชุดบนตัว (บิตของตัววาด) อาชีพที่วาด ข้อความกลางจอ · จดเฉพาะเมื่อค่าเปลี่ยน
 * holdMs > 0 = จำลองภาพของอาชีพยังไม่ครบอีกเท่านี้หลังแสงเริ่ม
 * นับจากคำถามแรกหลังแสงเริ่ม (ฉากถาม jobArtReady ล่วงหน้าเพื่อเตรียมตัวละครไว้ก่อนแสง)
 */
const traceJs = (holdMs) => `(() => { const sc = __upclass.scene, w = sc.world, k = sc.link.sessionId; const T = (globalThis.__ccTrace = { rows: [], run: null, on: true });
  if (${holdMs} > 0) { const real = w.jobArtReady.bind(w); let first; w.jobArtReady = (job, gear) => { const ok = real(job, gear); if (sc.classWatch.run(k)) first ??= performance.now(); return ok && first !== undefined && performance.now() - first >= ${holdMs}; };
    T.restore = () => { delete w.jobArtReady; }; }
  let last = "", seen = performance.now() / 1000;
  const tick = () => { if (!T.on) return; requestAnimationFrame(tick); const prevT = seen; seen = performance.now() / 1000;
    try { const v = w.players.get(k), r = sc.classWatch.run(k), me = sc.link.state?.players?.get(k), t = document.querySelector(".cct-host"); if (!v) return;
      if (r) T.run = { from: r.from, to: r.to, startAt: r.startAt, swapAt: r.swapAt ?? null, dressed: r.dressed };
      const row = { bits: v.rigBits, novice: !!v.novice, archer: w.archer.has(k), mage: w.mage.has(k), stateNovice: !!me?.novice, run: r ? (r.dressed ? "dressed" : r.swapAt === undefined ? "light" : "late") : "none",
        text: t && !t.hidden ? t.textContent : "", worn: sc.equipped.map((e) => e.slot + "=" + e.itemTypeId).sort().join(" ") };
      const key = JSON.stringify(row); if (key !== last) { last = key; T.rows.push({ t: seen, prevT, ...row }); } } catch (e) { T.error = String(e); } };
  requestAnimationFrame(tick); return true; })()`;

/**
 * เปลี่ยนอาชีพด้วยปุ่มจริง แล้วเลือกเฟรมตามเวลาของแสง (อ่านจากรอบแสงในหน้า) ทั้งตัวเราและผู้สังเกต
 * ไม่มีการโหลดหน้าใหม่ · ชุดบนตัวเปลี่ยนเฟรมเดียวกับจังหวะสลับ · เดินได้ระหว่างข้อความ
 */
async function liveChange(page, obs, jobId, tag, holdMs) {
  const me = await page.read(readyJs);
  const navs0 = page.navs;
  const origin0 = await page.eval("(globalThis.__ccMark = 'mark-" + RUN + "', performance.timeOrigin)");
  await page.eval(`(() => { const l = __upclass.scene.link; globalThis.__ccJob = null; globalThis.__ccJobs = [];
    l.on?.("changeJobResult", (e) => { globalThis.__ccJob = e; globalThis.__ccJobs.push({ ok: e.ok, repeated: !!e.repeated, reason: e.reason }); }); return true; })()`);
  const files = {};
  const ui = await openChoose(page, jobId);
  files.window = await page.shot(`${tag}-0-window`);
  await page.eval(traceJs(holdMs));
  const cast = await startCast(page), obsCast = await startCast(obs);
  await sleep(300);
  const confirmText = await clickEl(page, "dialog[open] button.cp-go", "ปุ่มยืนยัน");
  if (confirmText !== "ยืนยัน") throw new Error(`ปุ่มสุดท้ายไม่ใช่ยืนยัน: ${confirmText}`);
  const swapped = await waitFor("สลับชุด", async () => {
    const s = await page.eval("({ job: globalThis.__ccJob && { ok: __ccJob.ok, reason: __ccJob.reason }, run: globalThis.__ccTrace.run })");
    if (s.job && !s.job.ok) throw Object.assign(new Error(`เปลี่ยนอาชีพไม่ได้ ${JSON.stringify(s.job)}`), { fatal: true });
    return s.run?.swapAt ? s.run : undefined;
  }, 15_000, 50, true);
  // เดินได้ระหว่างข้อความ (ข้อความอยู่ 2.5 วินาที): กดค้างสั้น ๆ หลังภาพ 5-text
  await sleep(950);
  const p0 = await pos(page);
  await page.send("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyA", key: "a", windowsVirtualKeyCode: 65 });
  await sleep(250);
  // ข้อความยังอยู่ตอนอ่านตำแหน่ง (อ่านก่อนปล่อยปุ่ม)
  const walk = { from: p0, to: await pos(page), title: await page.eval("!document.querySelector('.cct-host')?.hidden") };
  await page.send("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyA", key: "a", windowsVirtualKeyCode: 65 });
  await sleep(2400);
  await cast.stop(); await obsCast.stop();
  const trace = await page.eval("(() => { const T = globalThis.__ccTrace; T.on = false; T.restore?.(); return { rows: T.rows, run: T.run, error: T.error ?? null }; })()");
  const at = (t) => origin0 / 1000 + t;
  const { startAt, swapAt } = trace.run;
  const moments = { "1-before": startAt - 0.03, "2-light": startAt + 0.3, "3-peak": swapAt - 0.02, "4-swap": swapAt + 0.12, "5-text": swapAt + 0.9, "6-fade": swapAt + 2.2, "7-after": swapAt + 3.2 };
  for (const [name, t] of Object.entries(moments)) {
    files[name] = saveFrame(cast, at(t), `${tag}-${name}`);
    files[`obs-${name}`] = saveFrame(obsCast, at(t), `${tag}-obs-${name}`);
  }
  // ทุกเฟรมรอบจังหวะสลับ (ชื่อไฟล์ = 1000 + มิลลิวินาทีหลังสลับ)
  const strip = path.join(OUT, `${tag}-strip`);
  fs.mkdirSync(strip, { recursive: true });
  for (const f of cast.frames.filter((x) => x.at >= at(swapAt - 0.1) && x.at <= at(swapAt + 0.6))) fs.writeFileSync(path.join(strip, `${String(Math.round((f.at - at(swapAt)) * 1000) + 1000).padStart(4, "0")}.jpg`), Buffer.from(f.data, "base64"));
  // ชุดบนตัว: แถวแรก = ก่อนกดยืนยัน · เปลี่ยนได้ครั้งเดียวที่ swapAt
  const first = trace.rows[0], body = (r) => [r.bits, r.novice, r.archer, r.mage].join("/");
  const changes = trace.rows.filter((r, i) => i > 0 && body(r) !== body(trace.rows[i - 1])).map((r) => ({ afterSwapMs: Math.round((r.t - swapAt) * 1000), firstFrame: r.prevT <= swapAt + 0.005, body: body(r), worn: r.worn }));
  const wornEarly = trace.rows.find((r) => r.worn !== first.worn);
  const drawnBits = await page.eval(`(async () => { const { lookBits } = await import("/src/logic/warrior-look.ts"); const sc = __upclass.scene; return { drawn: sc.world.players.get(sc.link.sessionId).rigBits, worn: lookBits(sc.activeGear()), equipped: sc.equipped.map((e) => e.slot + "=" + e.itemTypeId) }; })()`);
  const after = await page.eval(`(() => { const sc = __upclass.scene, k = sc.link.sessionId, t = document.querySelector(".cct-host");
    return { run: !!sc.classWatch.run(k), view: !!sc.classWatch.view(k, performance.now() / 1000), title: !!t && !t.hidden, windowOpen: !!document.querySelector("dialog[open]") || !!document.querySelector(".ccw:not([hidden])") }; })()`);
  const origin1 = await page.eval("performance.timeOrigin");
  const mark = await page.eval("globalThis.__ccMark ?? null");
  const p = await page.read(readyJs);
  const hud = await page.eval(`(() => { const sc = __upclass.scene; return { growthJob: sc.growthJob, ranged: sc.isRanged(), town: !!sc.town, slots: sc.potions.slots.slots ?? null,
    storage: Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("upclass.hotbar")).map((k) => [k, localStorage.getItem(k)])) }; })()`).catch((e) => String(e));
  const observer = await obs.eval(`({ seen: globalThis.__ccObs?.[${JSON.stringify(me.key)}] ?? null, trouble: globalThis.__ccObsTrouble ?? 0 })`);
  const texts = [...new Set(trace.rows.map((r) => r.text).filter(Boolean))];
  return { me, ui, swapped, heldS: swapAt - startAt, texts, body: { first: body(first), changes, wornChangedMs: wornEarly ? Math.round((wornEarly.t - swapAt) * 1000) : null, ...drawnBits, error: trace.error }, walk, after,
    job: await page.eval("globalThis.__ccJob && { ok: __ccJob.ok, repeated: !!__ccJob.repeated }"), reload: { navs: page.navs - navs0, sameOrigin: origin0 === origin1, mark }, state: p, hud, observer, files, castFrames: [cast.frames.length, obsCast.frames.length], trace: trace.rows };
}

/** (--profile) ความยาวทุกเฟรม + งานวาดเตรียมที่เพิ่งทำในเฟรมนั้น + ข้อความอยู่ไหม + จุดยืน + กำลังสู้ไหม · เบา ไม่อ่านกล่องข้อความ */
const FRAME_LOG = `(() => { const sc = __upclass.scene, k = sc.link.sessionId, runs = globalThis.__upclassFirstUse.runs; const L = (globalThis.__ccFrames = { rows: [], acts: [], run: null, on: true });
  sc.link.on("action", (e) => { if (L.on && e.actorId === k) L.acts.push({ t: performance.now(), moveId: e.moveId }); });
  let last = performance.now(), n = runs.length;
  const tick = () => { if (!L.on) return; requestAnimationFrame(tick); const t = performance.now(), r = sc.classWatch.run(k), p = __upclass.predicted();
    if (r) L.run = { startAt: r.startAt * 1000, swapAt: r.swapAt === undefined ? null : r.swapAt * 1000 };
    const row = { t, ms: t - last, text: !!sc.classTitle?.visible, x: p?.x ?? 0, y: p?.y ?? 0, fight: sc.lineCalm.fighting(t) }; if (runs.length > n) { row.jobs = runs.slice(n).map((x) => x.key); n = runs.length; } L.rows.push(row); last = t; };
  requestAnimationFrame(tick); return true; })()`;
const pageNow = (page) => page.eval("performance.now()");
const nearestMonster = (page) => page.read(`(() => { const l = __upclass.scene.link, me = __upclass.predicted(); if (!me) return false; let best = null;
  l.state.monsters.forEach((m, id) => { if (m.hp <= 0) return; const d = Math.hypot(m.x - me.x, m.y - me.y); if (!best || d < best.d) best = { id, typeId: m.typeId, x: m.x, y: m.y, d }; }); return best ?? false; })()`);

/** (--profile ในแมพ) จุดยืนห่างประตูที่เพิ่งเข้ามาและไกลมอนสุดในระยะเดินใกล้: เดินไปมาไม่ชนประตู มอนไม่มาขัดช่วงยืน */
async function quietSpot(page) {
  const from = await pos(page);
  const spots = await page.eval(`(() => { const me = __upclass.predicted(), ms = [...__upclass.scene.link.state.monsters.values()].filter((m) => m.hp > 0), out = [];
    for (const r of [280, 420]) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, x = Math.round(me.x + Math.cos(a) * r), y = Math.round(me.y + Math.sin(a) * r);
      out.push({ x, y, clear: Math.round(Math.min(2000, ...ms.map((m) => Math.hypot(m.x - x, m.y - y)))) }); }
    return out.sort((p, q) => q.clear - p.clear).slice(0, 6); })()`);
  for (const s of spots) {
    await walkTo(page, s.x, s.y, 15_000);
    const at = await pos(page);
    if (at && Math.hypot(at.x - s.x, at.y - s.y) < 40) return { ...at, clear: s.clear };
  }
  throw new Error(`หาจุดยืนไม่ได้ จาก ${JSON.stringify(from)} ลอง ${JSON.stringify(spots)}`);
}

/** เดินซ้ายขวาสลับกัน ms มิลลิวินาที ด้วยปุ่มจริง (อยู่แถวเดิม) */
async function paceAbout(page, ms) {
  const keys = [["KeyA", "a", 65], ["KeyD", "d", 68]];
  const send = (type, [code, key, vk]) => page.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: vk });
  const end = Date.now() + ms;
  for (let i = 0; Date.now() < end; i++) {
    await send("keyDown", keys[i % 2]);
    await sleep(Math.min(600, Math.max(0, end - Date.now())));
    await send("keyUp", keys[i % 2]);
  }
}

/** ท่าแรกของแต่ละอาชีพ (ไม่ต้องมีท่าอื่นก่อน ใช้ 1 แต้ม) */
const FIRST_SKILL = { warrior: "warrior.thrust", archer: "archer.volley", mage: "mage541.fire.1" };
/** ลงแต้มท่าแรก (ระดับ 0) วางช่อง 1 แล้วกดเลข 1 ใกล้มอน สองครั้ง · คืนเวลาที่กด */
async function firstSkill(page, jobId) {
  const id = FIRST_SKILL[jobId], rank = () => page.eval(`__upclass.hotbar.ranks()?.[${JSON.stringify(id)}] ?? 0`);
  const before = await rank();
  if (!before) await page.eval(`__upclass.growth().requestLearn({ ${JSON.stringify(id)}: 1 })`);
  await waitFor(`เรียน ${id}`, async () => ((await rank()) > 0 ? true : undefined), 10_000);
  await page.eval(`__upclass.hotbar.place("1", ${JSON.stringify(id)})`);
  const slot = await page.eval('JSON.stringify(Object.fromEntries(Object.entries(__upclass.hotbar.slots()))["1"] ?? null)');
  if (!String(slot).includes(id)) throw new Error(`ช่อง 1 ไม่ใช่ ${id}: ${slot}`);
  const presses = [];
  for (let i = 0; i < 2; i++) {
    let m;
    for (let tries = 0; tries < 6 && !(m?.d <= 90); tries++) {
      if (m) await walkTo(page, Math.round(m.x - 45), Math.round(m.y + 8), 12_000);
      m = await nearestMonster(page);
      if (!m) await sleep(1000);
    }
    if (!m) throw new Error("ไม่มีมอนให้ใช้สกิล");
    await sleep(500);
    const at = await pageNow(page);
    await page.key("Digit1", "1", 49);
    await sleep(1800);
    presses.push({ at, to: await pageNow(page), near: m.typeId, d: Math.round(m.d) });
    if (i === 0) await sleep(6000);
  }
  return { id, rankBefore: before, presses };
}

/** (--profile) เปลี่ยนอาชีพหนึ่งครั้งโดยไม่อัดจอ: สลับ → เดินทันทีหลังข้อความ → ยืนจนเตรียมสกิลเสร็จ → ใช้สกิลครั้งแรก */
async function timeChange(page, jobId, tag, town) {
  await openChoose(page, jobId);
  await page.eval(FRAME_LOG);
  await sleep(1500);
  await page.send("Profiler.enable");
  await page.send("Profiler.setSamplingInterval", { interval: 1000 });
  await page.send("Profiler.start");
  const profileAt = await pageNow(page);
  await clickEl(page, "dialog[open] button.cp-go", "ปุ่มยืนยัน");
  const swap = await waitFor("สลับชุด", () => page.eval("globalThis.__ccFrames.run?.swapAt || undefined"), 15_000, 100);
  await sleep(1000);
  const { profile } = await page.send("Profiler.stop", {}, 60_000);
  fs.writeFileSync(path.join(OUT, `${tag}.cpuprofile`), JSON.stringify({ profileAt, ...profile }));
  // (1) เดิน: ปุ่มลงก่อนข้อความหาย (2.5 วินาทีหลังสลับ) เล็กน้อย ตัวละครจึงไม่เคยยืนนิ่งหลังข้อความ
  await sleep(Math.max(0, swap + 2300 - (await pageNow(page))));
  const walkFrom = await pageNow(page);
  await paceAbout(page, 4200);
  const walkTo_ = await pageNow(page);
  // (2) ยืนนิ่งจนเตรียมครบ (มอนมาตี = พักเตรียม รอต่อ)
  const left = "globalThis.__upclassQuietWarm.skillsLeft()";
  const planned = await waitFor("เริ่มเตรียมสกิล", () => page.eval(`${left} || undefined`), 15_000, 100).catch(() => 0);
  let rest = planned, same = 0;
  for (let i = 0; i < 120 && rest > 0 && same < 12; i++) { await sleep(500); const now = await page.eval(left); same = now === rest ? same + 1 : 0; rest = now; }
  await sleep(500);
  const standTo = await pageNow(page);
  // (3) สกิลครั้งแรก
  const start = await classStart(page, jobId);
  const skill = town ? null : await firstSkill(page, jobId);
  const log = await page.eval("(() => { const L = globalThis.__ccFrames; L.on = false; return { rows: L.rows, acts: L.acts, run: L.run }; })()");
  fs.writeFileSync(path.join(OUT, `${tag}-frames.json`), JSON.stringify(log));
  return { ...sumChange(log, { walkFrom, walkTo: walkTo_, standTo }), skill: skill && sumSkill(log, skill), planned, left: rest, start };
}
/** เฟรมในช่วง [from, to] ของหน้า: ยาวสุด อันดับสอง จำนวนเกิน 50 ms และงานเตรียมที่ทำ */
function span(rows, from, to) {
  const some = rows.filter((r) => r.t >= from && r.t <= to), ms = some.map((r) => r.ms).sort((a, b) => b - a);
  return { seconds: Math.round((to - from) / 100) / 10, frames: some.length, longestMs: Math.round(ms[0] ?? 0), secondMs: Math.round(ms[1] ?? 0), over50: ms.filter((x) => x > 50).length,
    jobs: some.flatMap((r) => r.jobs ?? []).length, fightFrames: some.filter((r) => r.fight).length };
}
function sumChange({ rows, run }, { walkFrom, walkTo, standTo }) {
  const { startAt, swapAt } = run, longest = (some) => Math.round(Math.max(0, ...some.map((r) => r.ms)));
  const bodies = rows.filter((r) => r.jobs?.some((k) => k.startsWith("body:")));
  // เฟรมหลังงานหนึ่งชิ้นคือเฟรมที่การ์ดจออาจค้าง: ดูถัดไปอีก 5 เฟรม
  const near = (some) => longest(some.flatMap((x) => { const at = rows.indexOf(x); return rows.slice(at, at + 6); }));
  const textEnd = rows.filter((r) => r.text).at(-1)?.t ?? swapAt;
  const walked = rows.filter((r) => r.t >= textEnd && r.t <= walkTo);
  const path_ = walked.slice(1).reduce((d, r, i) => d + Math.hypot(r.x - walked[i].x, r.y - walked[i].y), 0);
  const slow = rows.filter((r) => r.t > walkTo && r.t <= standTo && r.jobs).map((r) => ({ jobs: r.jobs, ms: near([r]) })).sort((a, b) => b.ms - a.ms).slice(0, 5);
  return { heldMs: Math.round(swapAt - startAt), swapFrameMs: longest(rows.filter((r) => r.t >= swapAt - 5 && r.t <= swapAt + 400)),
    body: { keys: bodies.flatMap((r) => r.jobs), beforeSwapMs: bodies.map((r) => Math.round(swapAt - r.t)), longestFrameMs: near(bodies) },
    skillsUnderText: rows.filter((r) => r.t > swapAt && r.t <= textEnd && r.jobs).length,
    walk: { keyBeforeTextEndMs: Math.round(textEnd - walkFrom), pathPx: Math.round(path_), ...span(rows, textEnd, walkTo) },
    stand: { ...span(rows, walkTo, standTo), slowest: slow } };
}
function sumSkill({ rows, acts }, { id, rankBefore, presses }) {
  return { id, rankBefore, uses: presses.map((p) => ({ near: p.near, d: p.d, acts: acts.filter((a) => a.t >= p.at && a.t <= p.to).map((a) => a.moveId), ...span(rows, p.at, p.to) })) };
}

/** เริ่มอาชีพ (G5.92 G7.120): ของที่สวม หมวกในกระเป๋า ระดับสกิล แต้ม · kit null = โค้ดยังไม่มีตารางชุดอาชีพ */
async function classStart(page, jobId) {
  return page.eval(`(async () => { const items = await import("/@fs/${ROOT}/packages/shared/src/data/items.ts"); const sc = __upclass.scene, kit = items.CLASS_KITS?.[${JSON.stringify(jobId)}] ?? null;
    const prefix = ${JSON.stringify(jobId === "mage" ? "mage541." : jobId + ".")}, ranks = __upclass.hotbar.ranks() ?? {};
    return { kit, hat: items.CLASS_KIT_HATS?.[${JSON.stringify(jobId)}] ?? null, worn: Object.fromEntries(sc.equipped.map((e) => [e.slot, e.itemTypeId])), bag: [...sc.bag.values()].map((b) => b.itemTypeId),
      learned: Object.entries(ranks).filter(([k, v]) => k.startsWith(prefix) && v > 0), points: globalThis.__ccGrowth?.skillPoints ?? null }; })()`);
}
/** จดผลแต้มสกิลล่าสุดจากเซิร์ฟเวอร์ (เริ่มก่อนกดยืนยัน) */
const GROWTH_LOG = `(() => { __upclass.scene.link.on("changeJobResult", (e) => { if (e.ok) globalThis.__ccGrowth = { skillPoints: e.growth?.skillPoints }; }); return true; })()`;
function checkStart(tag, job, st) {
  if (!st.kit) return log(`ข้าม ${tag}-o: โค้ดชุดนี้ยังไม่มี CLASS_KITS (G7.120)`);
  check(`${tag}-o`, `${job}: สวมชุดอาชีพครบ หมวกอยู่ในกระเป๋า ทุกสกิลเริ่ม 0 มี 9 แต้ม`,
    st.kit.length === 4 && st.kit.every(([slot, id]) => st.worn[slot] === id) && st.bag.includes(st.hat) && !Object.values(st.worn).includes(st.hat) && st.learned.length === 0 && st.points === 9, st);
}

/**
 * ผู้สังเกตจดทุกรอบแสงที่เห็นของคนอื่น (ดูต่อเนื่อง ไม่พลาดรอบสั้น)
 * ระหว่างเปลี่ยนแมพ รายชื่อผู้เล่นของห้องใหม่ยังไม่มา: ข้ามเฟรมนั้น แล้วดูเฟรมถัดไปต่อ (จองเฟรมถัดไปก่อนเสมอ)
 */
const OBS_WATCH = `(() => { if (globalThis.__ccObsOn) return true; globalThis.__ccObsOn = true; globalThis.__ccObs = {}; globalThis.__ccObsTrouble = 0;
  const tick = () => { requestAnimationFrame(tick);
    try { const sc = globalThis.__upclass?.scene, players = sc?.link?.state?.players; if (!players) return;
      players.forEach((p, k) => { if (k === sc.link.sessionId) return;
        const r = sc.classWatch.run(k); if (!r) return;
        const o = (globalThis.__ccObs[k] ??= { to: r.to, frames: 0, swapped: false, maxRise: 0, runs: 0 }); if (o.startAt !== r.startAt) { o.startAt = r.startAt; o.runs++; }
        o.frames++; o.swapped ||= r.dressed; const v = sc.classWatch.view(k, performance.now() / 1000); if (v) o.maxRise = Math.max(o.maxRise, v.rise); });
    } catch { globalThis.__ccObsTrouble++; } };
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
const PROFILE = args.includes("--profile");
const PROFILE_MAP = opt("map", "meadow-01");
const actorBr = await launch("actor");
const obsBr = PROFILE ? undefined : await launch("observer");
const page = actorBr.page, obs = obsBr?.page;
watchNav(page);
const out = { run: RUN, client: CLIENT, port: GAME_PORT, mode: PROFILE ? "profile" : "check" };
/** ผู้สังเกต: Novice อีกตัว ยืนรอในแมพที่ทดสอบ (เข้าเกมครั้งแรกครั้งเดียว) */
async function observerAt(where) {
  if (!obs) return;
  out.observer ??= await newNovice(obs, `cco${RUN}`, PASS, `ทดดู${RUN.slice(-3)}`);
  await travelTo(obs, where);
  await obs.eval(OBS_WATCH);
  log(`ผู้สังเกตถึง ${where}`);
}
/** ตัวทดสอบ: บัญชีใหม่ → คุยกับครู → แมพที่ทดสอบ */
async function actorAt(job, where) {
  const entered = await newNovice(page, `cc${job[0]}${RUN}`, PASS, `ทด${job[0]}${RUN.slice(-3)}`);
  if (!entered.novice) throw new Error("ตัวละครใหม่ไม่ใช่ Novice");
  await meetTrainer(page);
  if (where !== "town-01") { await page.key("Escape", "Escape", 27); await sleep(500); await page.eval("(__upclass.scene.talk?.close?.(), true)"); }
  await travelTo(page, where);
  await until(page, "ตัวทดสอบพร้อม");
  log(`ตัวทดสอบ ${job} ถึง ${where}`);
  return entered;
}
try {
  log(`class-change-live.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ผลที่ ${OUT}`);
  const only = opt("only", "").split(",").filter(Boolean);
  const plan = [
    { job: "warrior", where: PROFILE ? PROFILE_MAP : "town-01" },
    { job: "mage", where: PROFILE ? PROFILE_MAP : "town-01", holdMs: 1500 },
    { job: "archer", where: PROFILE ? PROFILE_MAP : "forest-stairs-01" },
  ].filter((p) => !only.length || only.includes(p.job));
  for (const [i, { job, where, holdMs = 0 }] of plan.entries()) {
    const tag = `${job}-${where === "town-01" ? "town" : "field"}`;
    try {
      if (i > 0) { await page.send("Network.clearBrowserCookies").catch(() => {}); await page.send("Page.navigate", { url: "about:blank" }); await sleep(500); }
      const [entered] = await Promise.all([actorAt(job, where), observerAt(where)]);
      if (PROFILE) {
        const town = where === "town-01", spot = town ? null : await quietSpot(page);
        await page.eval(GROWTH_LOG);
        const m = (out[tag] = { spot, ...(await timeChange(page, job, tag, town)) });
        check(`${tag}-j`, `${job}: เฟรมสลับไม่ค้างเกิน 100 ms`, m.swapFrameMs <= 100, { swapFrameMs: m.swapFrameMs, heldMs: m.heldMs });
        check(`${tag}-k`, `${job}: ตัวของอาชีพนี้อาชีพเดียววาดเตรียมก่อนสลับ`, m.body.keys.length > 0 && m.body.keys.every((k) => k.startsWith(`body:${job}`)) && m.body.beforeSwapMs.every((ms) => ms > 0), m.body);
        check(`${tag}-m`, `${job}: เดินทันทีหลังข้อความจาง ไม่เตรียมสกิลระหว่างเดิน ไม่มีเฟรมเกิน 50 ms`, m.walk.keyBeforeTextEndMs > 0 && m.walk.seconds >= 3 && m.walk.pathPx >= 200 && m.walk.jobs === 0 && m.skillsUnderText === 0 && m.walk.over50 === 0, m.walk);
        check(`${tag}-l`, `${job}: ยืนนิ่งแล้วเตรียมสกิลจนครบ ไม่มีเฟรมเกิน 100 ms`, m.planned > 0 && m.left === 0 && m.stand.jobs > 0 && m.stand.longestMs <= 100, { planned: m.planned, left: m.left, ...m.stand });
        checkStart(tag, job, m.start);
        if (m.skill) check(`${tag}-n`, `${job}: กดเลข 1 ใช้ ${m.skill.id} ครั้งแรก ออกท่า ไม่มีเฟรมเกิน 100 ms`, m.skill.uses[0].acts.includes(m.skill.id) && m.skill.uses[0].longestMs <= 100, m.skill);
        continue;
      }
      const met = await meetUp(obs, page);
      // ภาพอาชีพโหลดไว้ก่อนแล้วหรือยัง (Novice Lv 20 · เควสเปิด): ก่อนส่ง
      const pre = await page.eval(`({ asked: __upclass.scene.jobArtAsked, art: __upclass.scene.world.jobArtReady?.(${JSON.stringify(job)}) ?? null })`);
      await page.eval(GROWTH_LOG);
      const r = await liveChange(page, obs, job, tag, holdMs);
      const start = await classStart(page, job);
      checkStart(tag, job, start);
      // ส่งซ้ำ requestId เดิม (repeated) → ไม่มีรอบแสงใหม่
      await page.eval(`__upclass.scene.link.sendChangeJob({ requestId: "cc-again-${tag}-${RUN}", jobId: ${JSON.stringify(job)} })`);
      await sleep(1500);
      const repeat = await page.eval(`({ answers: globalThis.__ccJobs, run: !!__upclass.scene.classWatch.run(__upclass.scene.link.sessionId) })`);
      out[tag] = { entered, met, pre, ...r, start, repeat };
      const want = job === "archer" ? r.state.archer && !r.state.mage : job === "mage" ? r.state.mage && !r.state.archer : !r.state.archer && !r.state.mage;
      check(`${tag}-a`, `${job} (${where}): ไม่โหลดหน้าใหม่ (frameNavigated 0 · timeOrigin เดิม · เครื่องหมายยังอยู่)`, r.reload.navs === 0 && r.reload.sameOrigin && r.reload.mark === `mark-${RUN}`, r.reload);
      check(`${tag}-b`, `${job}: สถานะเป็นอาชีพใหม่ในฉากเดิม`, !r.state.novice && want && r.state.map === where, r.state);
      check(`${tag}-c`, `${job}: แสงลง → สลับตอนภาพครบ (${holdMs ? "ค้างรอภาพ " + holdMs + " ms" : "ราว 0.62 วินาที"}) → ข้อความ "เปลี่ยนอาชีพสำเร็จ ${NAMES[job]}"`,
        r.heldS >= Math.max(0.6, holdMs / 1000 - 0.05) && r.heldS < holdMs / 1000 + 1.2 && r.texts.length === 1 && r.texts[0].startsWith("เปลี่ยนอาชีพสำเร็จ" + NAMES[job]), { heldS: r.heldS, texts: r.texts });
      check(`${tag}-d`, `${job}: จบแล้วแสงและข้อความหาย · หน้าต่างเลือกอาชีพปิดแล้ว`, !r.after.run && !r.after.view && !r.after.title && !r.after.windowOpen, { ...r.after, ui: r.ui });
      check(`${tag}-e`, `${job}: ผู้สังเกตเห็นแสงที่ตัวนี้ครั้งเดียว (สลับครบ)`, !!r.observer.seen && r.observer.seen.swapped && r.observer.seen.to === job && r.observer.seen.runs === 1, r.observer);
      const c0 = r.body.changes[0];
      check(`${tag}-h`, `${job}: ชุดบนตัวเปลี่ยนครั้งเดียวในเฟรมสลับ ตรงกับของที่สวม`,
        r.body.changes.length === 1 && c0.firstFrame && r.body.drawn === r.body.worn && !r.body.error, r.body);
      check(`${tag}-i`, `${job}: เดินได้ระหว่างข้อความ`, r.walk.title && r.walk.to.x < r.walk.from.x - 5, r.walk);
      check(`${tag}-f`, `${job}: ส่งซ้ำ = repeated ไม่มีรอบแสงใหม่`, repeat.answers.length >= 2 && repeat.answers.at(-1).repeated === true && !repeat.run, repeat);
      if (job === "warrior") {
        // ต่อใหม่หลังเปลี่ยน: โหลดหน้า (ผู้เล่นกด F5) → เข้าเป็นอาชีพใหม่ ไม่มีแสง · ผู้สังเกตไม่เห็นแสงซ้ำ
        const before = await obs.eval("JSON.stringify(globalThis.__ccObs)");
        await page.send("Page.reload");
        await sleep(1500);
        const back = await until(page, "กลับเข้าหลังโหลดหน้า");
        const self = await page.eval(`({ run: !!__upclass.scene.classWatch.run(__upclass.scene.link.sessionId) })`);
        await sleep(2500);
        const self2 = await page.eval(`({ run: !!__upclass.scene.classWatch.run(__upclass.scene.link.sessionId), view: !!__upclass.scene.classWatch.view(__upclass.scene.link.sessionId, performance.now()/1000) })`);
        const obsNew = await obs.eval(`(() => { const o = globalThis.__ccObs, b = ${before}; return Object.keys(o).filter((k) => o[k].runs !== (b[k]?.runs ?? 0)); })()`);
        out[`${tag}-reconnect`] = { back, self, self2, obsNew };
        check(`${tag}-g`, `${job}: ต่อใหม่ (โหลดหน้า) เป็นอาชีพเดิม ไม่มีแสงทั้งตัวเราและผู้สังเกต`, !back.novice && !self.run && !self2.run && obsNew.length === 0, out[`${tag}-reconnect`]);
      }
      // หน้าสกิล K และหน้าตัวละคร C หลังเปลี่ยน (ภาพไว้ดูด้วยตา)
      await page.key("KeyK", "k", 75); await sleep(900); out[tag].skillShot = await page.shot(`${tag}-8-skills`); await page.key("Escape", "Escape", 27); await sleep(400);
      await page.key("KeyC", "c", 67); await sleep(900); out[tag].charShot = await page.shot(`${tag}-9-char`); await page.key("Escape", "Escape", 27); await sleep(400);
    } catch (err) {
      await page.shot(`${tag}-fail`).catch(() => {});
      check(`${tag}-a`, `${job}: หยุดกลางทาง`, false, String(err.message ?? err).slice(0, 400));
    }
  }
} finally {
  check("errors", "error ในหน้าเว็บ (ตัวทดสอบ + ผู้สังเกต)", page.errors.length === 0 && !obs?.errors.length, { actor: page.errors.slice(0, 8), observer: obs?.errors.slice(0, 8) ?? null });
  fs.writeFileSync(path.join(OUT, "class-change.json"), JSON.stringify({ results, ...out }, null, 1));
  await closeChrome(actorBr);
  if (obsBr) await closeChrome(obsBr);
  for (const p of PROFILES) fs.rmSync(p, { recursive: true, force: true });
  log(`จบ · ผ่าน ${results.filter((r) => r.ok).length}/${results.length} · ${OUT}`);
}
