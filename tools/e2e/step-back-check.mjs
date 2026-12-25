// (G6.85 แชมป์ D 23 ธ.ค.) ตรวจถอยของ AUTO ในเบราว์เซอร์ด้วยตัวละครที่ผ่าน Novice จริง (สวิตช์แบบออนไลน์ ไม่ใช้ --playtest)
// สมัครบัญชีในเซฟทดสอบ (หน้าและปุ่มจริง) → สร้าง Novice (เซิร์ฟเวอร์ทดสอบให้เริ่ม Lv 20 ด้วย --level-for ทด=20 และเริ่มที่บันไดป่า)
// → (G18.81) ปุ่มนำทางเควสพาไปคุยกับครูนาเดียในเมือง (เซิร์ฟเวอร์ล็อกเปลี่ยนอาชีพจนกว่าจะคุย) → เปลี่ยนอาชีพแล้วเดินกลับแมพเดิม
// → เปลี่ยนอาชีพด้วยข้อความจริง C2S.changeJob (ข้อความเดียวกับหน้าเลือกอาชีพ) → เดินไปกลุ่มมอนเลเวลสูงสุดที่แน่นสุด
// → เปิด AUTO (ยา HP เมื่อต่ำกว่า 20% ติ๊กมอนทุกชนิด ล่ารอบจุดยืน) จน HP ต่ำกว่าครึ่งในฝูง
// ตรวจ:
//   s1. Archer: ถอยครั้งแรกตอน HP ต่ำกว่า 50% และมอนไล่หรือง้างท่าใน 400 px อย่างน้อย 2 ตัว
//   s2. Archer: ถอยแล้วยิงต่อ (มีคำสั่งยิงภายใน 3 วินาทีหลังถอยจบ)
//   s3. Archer: ไม่เริ่มถอยครั้งใหม่ภายใน 4 วินาทีหลังเริ่มถอยครั้งก่อน
//   s4. Archer: จุดถอยและทุกตำแหน่งระหว่าง AUTO ไม่อยู่ในลำธารและห่างประตูย้ายแมพเกินวงประตู + 75 · AUTO ไม่หยุดเพราะใกล้ประตู
//   s5. Warrior (ผ่าน Novice เหมือนกัน จุดเดียวกัน): AUTO ไม่ถอยเลย ยังตีอยู่
//   s6. error ในหน้าเว็บ
// ใช้: node tools/e2e/step-back-check.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์> [--size 1366x768] [--archer-sec 75] [--warrior-sec 35]
// เซิร์ฟเวอร์ทดสอบ (D:/team-d-r17-out/g210/run-step-back.sh): สวิตช์แมพชุดออนไลน์ UPCLASS_COMBAT_STATS=0 UPCLASS_TRIAL_CLASSES=0
//   UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_ACCOUNT_ORIGIN=<client> · --start-map forest-stairs-01 --level-for ทด=20
//   --give potion.hp-s:20,potion.hp-m:20,potion.mp-m:20,weapon.training-bow:1,weapon.training-sword:1,hat.training-cap:1,top.training-shirt:1,bottom.training-pants:1
// บัญชีและรหัสผ่านสร้างใหม่ทุกรอบในเซฟทดสอบ (ทิ้งได้) · เงียบ (--mute-audio ?mute=1) · ห้ามพอร์ตเกมจริง
// ข้อจำกัด: แมพที่มอนแรงพอให้ HP ต่ำกว่าครึ่งไม่มีลำธาร ข้อลำธารจึงตรวจได้แค่ "ไม่อยู่ในลำธาร" ส่วนการเลี่ยงลำธารอยู่ในเทสต์หน่วย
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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-step-back-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8090, 8096, 8097, 2667, 5174];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")}`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const HTTP_ERRORS = false;
const ARCHER_MS = Number(opt("archer-sec", "75")) * 1000;
const WARRIOR_MS = Number(opt("warrior-sec", "35")) * 1000;
/** เส้นยา HP ของ AUTO (%) · ค่าเริ่มของเกม 55 · 20 = ให้ถอยมีโอกาสเกิดก่อนยา */
const HP_LINE = Number(opt("hp-line", "20"));
/** หลังถอยครั้งแรกดูต่ออีกกี่ ms (เกณฑ์หัวหน้า: รอด 10 วินาทีหลังถอย หรือล้มโดยยิงแล้วอย่างน้อย 3 ครั้ง) */
const AFTER_MS = 10_000;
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

/**
 * เปลี่ยนอาชีพด้วยข้อความจริง (หน้าเลือกอาชีพส่ง C2S.changeJob แบบเดียวกัน)
 * สำเร็จแล้วเกมโหลดหน้าใหม่เอง (FieldScene: changeJobResult ok → location.reload()) ค่าใน globalThis หายหมด
 * จึงรอ: เครื่องหมายก่อนส่งหายไป (โหลดใหม่แล้ว) → ฉากใหม่เข้าแมพเสร็จ → สถานะเป็นอาชีพใหม่ · ปฏิเสธ = ไม่โหลดใหม่ อ่านผลจากตัวฟัง
 */
async function changeJob(page, jobId) {
  const sent = await page.eval(`(() => { const l = __upclass.scene.link; globalThis.__sbBeforeReload = true; globalThis.__sbJob = null;
    l.on?.("changeJobResult", (e) => { globalThis.__sbJob = e; });
    return l.sendChangeJob({ requestId: "sb-job-${RUN}", jobId: ${JSON.stringify(jobId)} }); })()`);
  if (!sent) throw new Error("ส่งคำขอเปลี่ยนอาชีพไม่ได้");
  await waitFor("โหลดหน้าใหม่หลังเปลี่ยนอาชีพ", async () => {
    const v = await page.eval("({ before: globalThis.__sbBeforeReload === true, job: globalThis.__sbJob ?? null })");
    if (v.before && v.job && v.job.ok === false) throw Object.assign(new Error(`เปลี่ยนอาชีพไม่ได้ ${JSON.stringify(v.job)}`), { fatal: true });
    return v.before ? undefined : true;
  }, 30_000, 250, true);
  return waitFor("อาชีพใหม่ในฉากที่โหลดใหม่", async () => {
    const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    if (!clear) return undefined;
    return page.read(`(() => { const l = __upclass.scene.link; const p = l.state?.players.get(l.sessionId);
      return l.status === "connected" && p && !p.novice && ${jobId === "archer" ? "p.archerTrial" : "!p.archerTrial && !p.mageTrial"} ? { level: p.level, hp: p.hp, maxHp: p.maxHp, archer: !!p.archerTrial, map: l.state.mapId } : false; })()`);
  }, 90_000, 400);
}

/**
 * ของร้านแบบตัวจำลอง --load shop (tools/farm-fair-sim.mts loadouts): แต้ม 2/3 สเตตัสหลัก (dex/str) 1/3 vit · เรียนสกิลตามลำดับท่าของ AUTO จนแต้มหมด
 * · สวมอาวุธฝึกหัด หมวก เสื้อ กางเกง (ยาได้จาก --give ของเซิร์ฟเวอร์) · ส่งข้อความจริงชุดเดียวกับหน้าต่างสเตตัส สกิล กระเป๋า
 */
async function gearUp(page, jobId) {
  return page.eval(`(async () => { const sc = __upclass.scene, l = sc.link; const ah = await import("/src/logic/auto-hunt.ts");
    const gr = await import("/@fs/${ROOT}/packages/shared/src/data/growth.ts");
    const wait = (ev, n0, ms = 6000) => new Promise((res) => { const got = []; const off = l.on(ev, (e) => { got.push(e); off(); res(e); }); setTimeout(() => { off(); res(null); }, ms); });
    let n = 0; const rid = (k) => "sb-" + k + "-${RUN}-" + (n++);
    const lv = l.state.players.get(l.sessionId).level, stat = ${JSON.stringify(jobId === "archer" ? "dex" : "str")};
    // (G18.81) G4.29: สเตตัสสูงขึ้นใช้แต้มมากขึ้น · ลงแต้มที่มีทั้งหมด หลัก:VIT ราว 2:1 ด้วยสูตรเดียวกับเซิร์ฟเวอร์ (rules/novice.ts)
    const nv = await import("/@fs/${ROOT}/packages/shared/src/rules/novice.ts");
    const cur = { ...(sc.lastGrowth?.statsAdded ?? {}) }, plan = { [stat]: 0, vit: 0 };
    let left = nv.novicePointsLeft(lv, cur);
    const cost = (k) => nv.noviceRaiseCost(k, (cur[k] ?? 0) + plan[k], 1);
    for (let i = 0; i < 300; i++) { const want = plan[stat] < 2 * (plan.vit + 1) ? stat : "vit", other = want === stat ? "vit" : stat;
      const k = cost(want) <= left ? want : cost(other) <= left ? other : null; if (!k) break; left -= cost(k); plan[k]++; }
    const out = { points: plan, left };
    let w = wait("allocateStatsResult"); l.sendAllocateStats({ requestId: rid("stat"), add: out.points }); const al = await w; out.alloc = al ? al.ok : "no-answer";
    const list = ${jobId === "archer" ? "[...ah.ARCHER_HUNT_SKILLS]" : "ah.AUTO_DEFAULT_SKILLS.filter((id) => gr.SKILL_BY_ID.has(id) && ah.autoSkillOk(id))"};
    let ranks = { ...(sc.knownSkillRanks ?? {}) }; out.learned = [];
    for (let round = 0; round < 12; round++) { let any = false;
      for (const id of list) { w = wait("learnSkillsResult"); l.sendLearnSkills({ requestId: rid("learn"), ranks: { [id]: (ranks[id] ?? 0) + 1 } }); const r = await w;
        if (r && r.ok) { ranks = { ...r.growth.skillRanks }; any = true; out.learned.push(id); } }
      if (!any) break; }
    out.ranks = ranks;
    const gear = [${JSON.stringify(jobId === "archer" ? "weapon.training-bow" : "weapon.training-sword")}, "hat.training-cap", "top.training-shirt", "bottom.training-pants"]; out.equip = {};
    for (const g of gear) { const e = [...sc.bag.entries()].find(([, it]) => it.itemTypeId === g); if (!e) { out.equip[g] = "not-in-bag"; continue; }
      w = wait("equipResult"); l.sendEquip({ requestId: rid("equip"), stackId: e[0] }); const r = await w; out.equip[g] = r ? (r.ok ? "ok" : r.reason) : "no-answer"; }
    await new Promise((r) => setTimeout(r, 1500));
    const p = l.state.players.get(l.sessionId); out.after = { hp: p.hp, maxHp: p.maxHp, gear: [...(p.gear ?? [])] };
    out.bag = [...sc.bag.values()].filter((it) => /^potion\\./.test(it.itemTypeId)).map((it) => it.itemTypeId + ":" + it.qty);
    return out; })()`);
}

const pos = (p) => p.read("(() => { const q = __upclass.predicted(); return q ? { x: Math.round(q.x), y: Math.round(q.y) } : false; })()");
const walkTo = async (p, x, y, ms = 60_000) => {
  const at = await p.eval(`(() => { const t = performance.now(); return __upclass.scene.clickMove.start(__upclass.predicted(), { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : false; })()`);
  if (!at) return "no-route";
  return waitFor("เดินถึง", () => p.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${at}); return r && r.stop ? r.stop : false; })()`), ms, 200).catch(() => "timeout");
};
/** กลุ่มมอนเลเวลสูงสุด (ไม่เกิน 2 เลเวลจากสูงสุด) ที่มีเพื่อนใน 500 px มากสุด (แบบ spotsOf high ของ farm-fair-sim) · จุดยืนว่างห่างประตู */
const highSpot = (p) => p.eval(`(async () => { const sc = __upclass.scene, st = sc.link.state;
  const mc = await import("/src/logic/map-collision.ts"); const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const ms = []; st.monsters.forEach((m) => { if (m.hp > 0 && m.mode !== "dead") ms.push({ x: m.x, y: m.y, level: m.level ?? 0 }); });
  const top = Math.max(...ms.map((m) => m.level)); const hi = ms.filter((m) => m.level >= top - 2)
    .map((m) => ({ ...m, n: ms.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) <= 500).length - 1 })).sort((a, b) => b.n - a.n);
  const c = hi[0]; const id = sc.mapId, l = mc.layoutFor(id), w = mc.collisionFor(id, { width: l.width, height: l.height });
  for (let r = 90; r < 600; r += 30) for (let a = 0; a < 6.28; a += 0.4) { const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
    if (x < 120 || y < 120 || x > l.width - 120 || y > l.height - 120) continue;
    if ((l.links ?? []).some((g) => g.to && Math.hypot(g.x - x, g.y - y) < g.radius + 200)) continue;
    if (!col.isBlocked(w, x, y, 24)) return { x: Math.round(x), y: Math.round(y), centre: { x: Math.round(c.x), y: Math.round(c.y) }, level: c.level, top, n: c.n }; }
  return null; })()`);

/**
 * บันทึก: ทุกคำสั่งที่ AUTO ส่งให้ฉาก (huntInput) · ตอนเริ่มถอย: HP และมอนไล่/ง้างใน 400 px · ทุก 200 ms ตำแหน่ง HP และค่าถอยในรอบ AUTO
 * · ทุกครั้งที่ AUTO หยุด (เหตุผล)
 */
const TRACE_JS = `(() => { const sc = __upclass.scene; if (sc.__sb) return true; const sb = sc.__sb = { orders: [], steps: [], samples: [], stops: [] };
  const a = sc.auto, l = sc.link; const meOf = () => l.state?.players.get(l.sessionId);
  const hi0 = sc.huntInput.bind(sc);
  sc.huntInput = (order, now) => { try { const t = Math.round(performance.now()); const p = meOf();
      const last = sb.orders[sb.orders.length - 1]; const key = order.kind + "|" + (order.id ?? order.target?.id ?? "");
      if (!last || last.key !== key) sb.orders.push({ t, key, kind: order.kind, id: order.id ?? null, target: order.target?.id ?? null, skill: order.skill ?? null,
        point: order.point ? { x: Math.round(order.point.x), y: Math.round(order.point.y) } : null, drop: !!(order.id && l.state.drops?.get?.(order.id)), chased: (() => { let n = 0; if (p) l.state.monsters.forEach((m) => { if (m.hp > 0 && (m.mode === "chase" || m.mode === "windup") && Math.hypot(m.x - p.x, m.y - p.y) < 400) n++; }); return n; })(), hp: p?.hp, maxHp: p?.maxHp, x: Math.round(p?.x ?? -1), y: Math.round(p?.y ?? -1) });
      if (order.kind === "approach" && order.id === "step-back") { const g = order.point; const s = sb.steps[sb.steps.length - 1];
        if (!s || s.goal.x !== Math.round(g.x) || s.goal.y !== Math.round(g.y)) { const close = [];
          l.state.monsters.forEach((m, k) => { if (p && m.hp > 0 && (m.mode === "chase" || m.mode === "windup") && Math.hypot(m.x - p.x, m.y - p.y) < 400) close.push(k + ":" + m.mode + ":" + Math.round(Math.hypot(m.x - p.x, m.y - p.y))); });
          sb.steps.push({ t, goal: { x: Math.round(g.x), y: Math.round(g.y) }, from: { x: Math.round(p.x), y: Math.round(p.y) }, hp: p.hp, maxHp: p.maxHp, close, stepAt: a.run?.stepAt ?? null, stepUntil: a.run?.stepUntil ?? null }); } }
      if (sb.orders.length > 4000) sb.orders.shift(); } catch {} return hi0(order, now); };
  const stop0 = a.stop.bind(a);
  a.stop = (reason) => { if (a.active) { const p = meOf(); sb.stops.push({ t: Math.round(performance.now()), reason, hp: p?.hp, x: Math.round(p?.x ?? -1), y: Math.round(p?.y ?? -1) }); } return stop0(reason); };
  setInterval(() => { try { const p = meOf(); if (!p) return; const r = a.run;
    sb.samples.push({ t: Math.round(performance.now()), on: !!r, hp: p.hp, maxHp: p.maxHp, x: Math.round(p.x), y: Math.round(p.y), goal: r?.stepGoal ? { x: Math.round(r.stepGoal.x), y: Math.round(r.stepGoal.y) } : null, until: r?.stepUntil ?? null });
    if (sb.samples.length > 3000) sb.samples.shift(); } catch {} }, 200);
  return true; })()`;

/** หน้าต่าง AUTO: ยา HP เมื่อต่ำกว่า hpPct% · ติ๊กมอนทุกชนิด · ล่ารอบจุดยืน (ค่าเริ่ม 15 ม.) · เริ่ม */
async function startAuto(p, hpPct) {
  await p.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
  await waitFor("หน้า AUTO", () => p.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
  await p.eval(`(() => { const d = document.querySelector("dialog.auto-window"); const r = d.querySelector('input[name="hp"]'); r.value = "${hpPct}"; r.dispatchEvent(new Event("input"));
    for (const b of d.querySelectorAll(".au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click(); return true; })()`);
  await sleep(300);
  await p.eval(`document.querySelector(".auto-window .au-go")?.click()`);
  await waitFor("AUTO เริ่ม", () => p.eval("__upclass.scene.auto.active === true"), 8_000);
  return p.eval("({ hp: __upclass.scene.auto.config?.hp, radius: __upclass.scene.auto.config?.radius, roam: !!__upclass.scene.auto.config?.roam })");
}
const traceOf = (p) => p.eval("JSON.parse(JSON.stringify(__upclass.scene.__sb))");
/** ประตูย้ายแมพและลำธารของแมพนี้ (จากผังเดียวกับที่เกมใช้) · inStream: จุดอยู่ในลำธารไหม */
const mapFacts = (p, points) => p.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const aw = await import("/src/logic/auto-water.ts");
  const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts"); const id = __upclass.scene.mapId, l = mc.layoutFor(id);
  const streams = (l.props ?? []).filter((q) => /stream|river|water|brook/i.test(q.id)); const sw = streams.length ? col.compileCollision({ ...l, props: streams }) : null;
  const pts = ${JSON.stringify(points)}; const gates = (l.links ?? []).filter((g) => g.to).map((g) => ({ to: g.to, x: Math.round(g.x), y: Math.round(g.y), radius: g.radius }));
  return { map: id, width: l.width, height: l.height, gates, streams: streams.length, waterCheck: !!aw.waterBetween(id),
    inStream: sw ? pts.filter((q) => col.isBlocked(sw, q.x, q.y, 1)).length : 0,
    nearestGate: pts.length ? Math.round(Math.min(...pts.flatMap((q) => gates.map((g) => Math.hypot(g.x - q.x, g.y - q.y) - g.radius)))) : null }; })()`);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..").replace(/\\/g, "/");
const PASS = `e2e-sb-${RUN}-${Math.random().toString(36).slice(2, 8)}`;
const br = await launch();
const page = br.page;
const out = { run: RUN, client: CLIENT, port: GAME_PORT };
try {
  log(`step-back-check.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ผลที่ ${OUT}`);
  for (const job of ["archer", "warrior"]) {
    const tag = job === "archer" ? "a" : "w";
    try {
      if (job === "warrior") { await page.send("Network.clearBrowserCookies").catch(() => {}); await page.send("Page.navigate", { url: "about:blank" }); await sleep(500); }
      const entered = await newNovice(page, `sb${tag}${RUN}`, PASS, `ทด${job === "archer" ? "ธ" : "ด"}${RUN.slice(-3)}`);
      log(`${job}: เข้าแมพ ${JSON.stringify(entered)}`);
      if (!entered.novice) throw new Error("ตัวละครใหม่ไม่ใช่ Novice (เซิร์ฟเวอร์ไม่ได้เปิด UPCLASS_NOVICE_ENTRY?)");
      // (G18.81) เปลี่ยนอาชีพได้หลังคุยกับครูนาเดียในเมือง · เปลี่ยนแล้วโหลดใหม่ในเมือง จึงเดินกลับแมพเดิม
      const met = await meetTrainer(page);
      log(`${job}: คุยกับครูนาเดียแล้ว ${JSON.stringify(met)}`);
      const changed = await changeJob(page, job);
      log(`${job}: เปลี่ยนอาชีพ ${JSON.stringify(changed)}`);
      if (changed.map !== entered.map) {
        await travelTo(page, entered.map);
        log(`${job}: กลับถึง ${entered.map}`);
      }
      const kit = await gearUp(page, job);
      log(`${job}: ของร้าน ${JSON.stringify(kit)}`);
      const spot = await highSpot(page);
      if (!spot) throw new Error("ไม่พบจุดยืนใกล้กลุ่มมอนเลเวลสูงสุด");
      const walked = await walkTo(page, spot.x, spot.y, 70_000);
      log(`${job}: เดินไป ${JSON.stringify(spot)} · ${walked} · ถึง ${JSON.stringify(await pos(page))}`);
      await page.eval(TRACE_JS);
      const cfg = await startAuto(page, HP_LINE);
      const t0 = await page.eval("Math.round(performance.now())");
      const limit = job === "archer" ? ARCHER_MS : WARRIOR_MS;
      // Archer: รอจนถอยแล้วเลย 4.5 วินาทีและยิงต่อ (หรือหมดเวลา ล้ม AUTO หยุด) · Warrior: ครบเวลา
      await waitFor(`${job} AUTO`, async () => {
        const s = await page.eval(`(() => { const sb = __upclass.scene.__sb, l = __upclass.scene.link, p = l.state.players.get(l.sessionId), n = performance.now();
          const first = sb.steps[0]; return { on: __upclass.scene.auto.active, hp: p?.hp, first: first ? n - first.t : null, shotAfter: first ? sb.orders.some((o) => o.t > first.t && o.kind === "attack") : false }; })()`);
        if (!s.on || !(s.hp > 0)) return true;
        return job === "archer" && s.first !== null && s.first > AFTER_MS + 500 && s.shotAfter ? true : undefined;
      }, limit, 500).catch(() => true);
      const tr = await traceOf(page);
      await page.eval("(__upclass.scene.auto.stop?.('ทดสอบจบ'), true)").catch(() => {});
      await page.shot(`${job}-end`).catch(() => {});
      const pts = [...tr.samples.filter((s) => s.on).map((s) => ({ x: s.x, y: s.y })), ...tr.steps.map((s) => s.goal)];
      const facts = await mapFacts(page, pts);
      const hp = tr.samples.map((s) => s.hp / s.maxHp);
      out[job] = { entered, changed, kit, spot, walked, cfg, t0, facts, lowestPct: hp.length ? Math.round(100 * Math.min(...hp)) : null, ...tr };
      const attacks = tr.orders.filter((o) => o.kind === "attack").length;
      if (job === "archer") {
        const st = tr.steps, first = st[0];
        check("s1", "Archer ถอยครั้งแรกตอน HP < 50% และมอนไล่/ง้างใน 400 px ≥ 2 ตัว", !!first && first.hp * 100 < first.maxHp * 50 && first.close.length >= 2,
          first ? { hp: first.hp, maxHp: first.maxHp, close: first.close, from: first.from, goal: first.goal, dist: Math.round(Math.hypot(first.goal.x - first.from.x, first.goal.y - first.from.y)) }
            : { steps: 0, lowestPct: out.archer.lowestPct, stops: tr.stops, attacks });
        // ถอยจบ = คำสั่งแรกหลังถอยที่ไม่ใช่ถอย · ยิงต่อ = คำสั่ง attack ภายใน 3 วินาทีหลังจากนั้น
        const again = st.map((s) => { const end = tr.orders.find((o) => o.t > s.t && !(o.kind === "approach" && o.id === "step-back"));
          const shot = end && tr.orders.find((o) => o.t >= end.t && o.kind === "attack");
          return { at: s.t, endMs: end ? end.t - s.t : null, shotMs: shot && end ? shot.t - end.t : null }; });
        check("s2", "Archer ถอยแล้วยิงต่อภายใน 3 วินาที", st.length > 0 && again.every((g) => g.shotMs !== null && g.shotMs <= 3000), again);
        const gaps = st.slice(1).map((s, i) => s.t - st[i].t);
        check("s3", "ไม่เริ่มถอยครั้งใหม่ภายใน 4 วินาที", st.length > 0 && gaps.every((g) => g >= 4000), { steps: st.length, gapsMs: gaps });
        if (first) {
          const fell = tr.stops.find((x) => x.t > first.t && /ล้ม/.test(x.reason));
          const win = (o) => o.t > first.t && o.t <= first.t + AFTER_MS;
          const shots = tr.orders.filter((o) => win(o) && o.kind === "attack").length;
          const lootWalks = tr.orders.filter((o) => win(o) && o.kind === "approach" && o.drop);
          const lootWalksInPause = lootWalks.filter((o) => o.t <= first.t + 4000 && o.chased > 0);
          const aliveMs = fell ? fell.t - first.t : null;
          const ok = (aliveMs === null || aliveMs >= AFTER_MS) || shots >= 3;
          check("s7", `หลังถอย 10 วินาที (เส้นยา ${HP_LINE}%): รอด หรือล้มโดยยิงแล้ว ≥ 3 ครั้ง · ไม่เดินไปเก็บของในช่วงพักขณะยังถูกไล่`, ok && lootWalksInPause.length === 0,
            { aliveMs, fell: !!fell, shotsAfter: shots, lootWalks: lootWalks.map((o) => ({ at: o.t - first.t, hp: o.hp, chased: o.chased })), lootWalksInPause: lootWalksInPause.length,
              hpAfter: tr.samples.filter((x) => x.t >= first.t && x.t <= first.t + AFTER_MS).filter((_, i) => i % 5 === 0).map((x) => x.hp) });
        }
        const gateStop = tr.stops.some((s) => /ประตู/.test(s.reason));
        check("s4", "ไม่อยู่ในลำธาร และห่างประตูเกินวงประตู + 75 ทุกตำแหน่ง · AUTO ไม่หยุดเพราะใกล้ประตู",
          st.length > 0 && facts.inStream === 0 && (facts.nearestGate ?? Infinity) > 75 && !gateStop,
          { points: pts.length, inStream: facts.inStream, streamsOnMap: facts.streams, nearestGatePastRing: facts.nearestGate, stops: tr.stops });
      } else {
        check("s5", "Warrior ผ่าน Novice จุดเดียวกัน: AUTO ไม่ถอยเลย ยังตีอยู่", tr.steps.length === 0 && attacks > 0 &&
          !tr.orders.some((o) => o.id === "step-back"), { steps: tr.steps.length, attacks, lowestPct: out.warrior.lowestPct, stops: tr.stops });
      }
    } catch (err) {
      await page.shot(`${job}-fail`).catch(() => {});
      check(job === "archer" ? "s1" : "s5", `${job}: หยุดกลางทาง`, false, String(err.message ?? err).slice(0, 400));
    }
  }
} finally {
  check("s6", "error ในหน้าเว็บ", page.errors.length === 0, page.errors.slice(0, 8));
  fs.writeFileSync(path.join(OUT, "step-back.json"), JSON.stringify({ results, ...out }, null, 1));
  await closeChrome(br);
  log(`จบ · ผ่าน ${results.filter((r) => r.ok).length}/${results.length} · ${OUT}`);
}
