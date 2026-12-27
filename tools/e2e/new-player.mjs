// (G1 · G10.44 · แชมป์ ทีม G 22 ธ.ค. 2026) ผู้เล่นใหม่ทั้งเส้นบนทางเข้าบัญชีของ Codex (G1 Novice entry)
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบที่เปิดบัญชีและ Novice เหมือนเซิร์ฟเวอร์จริง:
//   UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_ACCOUNT_ORIGIN=http://localhost:5174 \
//     node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้>
//   node tools/e2e/new-player.mjs --client http://localhost:5174 --port 2667 --size 1366x768 --out <โฟลเดอร์>
// บัญชีและรหัสผ่านสร้างใหม่ทุกรอบในเซฟทดสอบ (ไม่ใช้บัญชีหรือรหัสเชิญของเบต้า) · ห้ามพอร์ต 2567 5173 8080 8096 8097
// ใช้ปุ่มและช่องจริง: หน้าบัญชี หน้าแท่นตัวละคร หน้าสร้างตัวละคร ปุ่มนำทางใต้ตัวติดตาม ปุ่มในกล่องบทพูด
// ตีปกติด้วยเมาส์ซ้ายค้างที่สไลม์ · เดินเข้าใกล้สไลม์และกองของด้วยตัวเดินตามคลิกของเกม
// ขายใช้ __upclass.town.sell (ข้อความ C2S.sell เดียวกับร้าน · หน้าร้าน D2 ตรวจแยกใน town.mjs ข้อ 8s)
// ตรวจ:
//   p1. สมัครบัญชี (รหัส 8 ตัวขึ้นไป) → หน้าเลือกตัวละคร
//   p2. หน้าแท่น: ช่องว่าง ปุ่มสร้างตัวละคร → หน้าสร้าง Novice → ตั้งชื่อ → เข้าเกม (entry=1)
//   p3. เข้าเมือง: ชื่อตรง อาชีพ Novice ไม่มีหน้าตั้งชื่อซ้ำ บทสอนขั้น 1/7 รับเควสกับมีนา ตัวติดตามไม่มี first-steps
//   p4–p10. บทสอนมีนา 7 ขั้น: รับเควส → ไปทุ่ง → ล่าสไลม์ใบไม้ 3 → เก็บเยลลี่ → กลับเมือง → ขาย 1 ให้โทบี้ → ส่งเควส
//           รางวัลตอนส่ง: อ่านจาก TUTORIAL_COMPLETION_REWARD (shared/data/tutorial.ts) ตอนเริ่มรัน ไม่เขียนเลขตายตัว
//           ส่งเควส: ปุ่ม "ส่งเควส" บรรทัดสุดท้ายของบทพูดเปิดการ์ดเควส แล้วกด "ส่งเควส" บนการ์ด (.qo-accept) เหมือนตอนรับเควส (G18.72)
//   p11. รางวัลครั้งเดียว: ยืนยันซ้ำส่งไม่ได้ คุยซ้ำไม่มีปุ่มส่ง ของไม่เพิ่ม
//   p12. กดปุ่ม "เปลี่ยนตัวละคร" ในหน้าตั้งค่า (G1.27 G15.50) → หน้าเลือกตัวละครเห็นตัวเดิม → ออกจากระบบ → เข้าสู่ระบบใหม่ → เข้าเกม:
//        ตัวเดิม ของเดิม บทสอนจบแล้ว
//   p12b. กดปุ่ม "ออกจากระบบ" ในหน้าตั้งค่า (G1.27) → หน้าบัญชี · เปิดลิงก์เกมตรงถูกส่งกลับหน้าบัญชี · เข้าสู่ระบบใหม่ไปหน้าเลือกเห็นตัวเดิม
//   p13. ไม่มี error ในหน้าเว็บ
//   p13h. (ใส่ --http-errors) ไม่มีไฟล์หาย: ทุกคำขอไปที่หน้าเว็บ (--client) ทั้งของหน้าและของ worker (ภาพแผนที่) ตอบไม่ต่ำกว่า 400
//         และไม่ล้มกลางทาง · คำขอไปเซิร์ฟเวอร์เกม (บัญชี 401 ตอนยังไม่เข้าสู่ระบบเป็นปกติ) แค่บันทึก ไม่นับ · ผลทั้งหมดใน http-errors.json
// ตัวเลือก: --http-errors · --chrome <path> · --gl d3d11|swiftshader · --size · --out
import { spawn, spawnSync } from "node:child_process";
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
const CLIENT = opt("client", "http://localhost:5174").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2667"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-new-player-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")} (เกมของเจ้าของและเบต้า) · ใส่พอร์ตของเซิร์ฟเวอร์ทดสอบ`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const JELLY = "mat.slime-jelly";
const POTION = "potion.hp-s";
const COIN = "currency.coin";
// (G18.72) รางวัลจบบทสอนจากข้อมูลเกม (owner อนุมัติ 3fa277e4: 60 เหรียญ ยา HP เล็ก 10 ยา MP เล็ก 10) · อ่านผ่าน tsx ครั้งเดียวตอนเริ่ม
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const rewardRun = spawnSync(process.execPath, ["--import", "tsx", "-e",
  "import('./packages/shared/src/data/tutorial.ts').then((m) => console.log(JSON.stringify(m.TUTORIAL_COMPLETION_REWARD)))"], { cwd: ROOT, encoding: "utf8" });
if (rewardRun.status !== 0) { console.error("อ่าน TUTORIAL_COMPLETION_REWARD ไม่ได้", rewardRun.stderr.slice(0, 300)); process.exit(2); }
const DATA_REWARD = JSON.parse(rewardRun.stdout.trim().split("\n").at(-1));
const REWARD = { coins: DATA_REWARD.coins, baseExp: DATA_REWARD.baseExp, jobExp: DATA_REWARD.jobExp, items: Object.fromEntries(DATA_REWARD.items.map((i) => [i.itemTypeId, i.qty])) };
const REWARD_ITEMS = Object.keys(REWARD.items);
const ITEM_NAMES = { "potion.hp-s": "ยา HP เล็ก", "potion.mp-s": "ยา MP เล็ก" };
const REWARD_TEXT = [`${REWARD.baseExp} EXP`, `${REWARD.jobExp} Job EXP`, `${REWARD.coins} เหรียญ`,
  ...REWARD_ITEMS.map((id) => `${ITEM_NAMES[id] ?? id} ${REWARD.items[id]} ขวด`)].join(" ");
const HTTP_ERRORS = args.includes("--http-errors");
const RUN = String(Date.now()).slice(-6);
// บัญชีทดสอบของรอบนี้เท่านั้น (เซฟทิ้งได้) · ไม่พิมพ์รหัสผ่านลงผล
const USER = `np_${RUN}`;
const PASS = `e2e-${RUN}-pass`;
const NAME = `มือใหม่${RUN.slice(-3)}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);

const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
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

async function waitFor(what, fn, timeoutMs = 30_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

// ---------- หน้าเว็บ (ปุ่มและช่องจริง) ----------
/** จุดกลางของปุ่ม/ช่องบนหน้า (ซ่อนหรือไม่มีขนาด = null) */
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
/** คลิกช่อง เลือกข้อความเดิมทั้งหมด แล้วพิมพ์แทน */
async function fill(page, selector, text) {
  await clickEl(page, selector);
  await page.eval(`document.querySelector(${JSON.stringify(selector)}).select()`);
  await page.type(text);
}
/** เปิดหน้าตั้งค่าจากปุ่มเฟืองบนแถบเมนู (G15.50 ปุ่มออกจากเกมอยู่บนการ์ดบัญชีใต้เมนูซ้าย เห็นทุกหมวด) */
async function openSettings(page) {
  if (!(await boxOf(page, "#set-tab-screen"))) await clickEl(page, '.ahud-hit[data-menu="settings"]', "ปุ่มตั้งค่าบนแถบเมนู");
  await sleep(300);
}
/** ปุ่มออกจากเกมบนการ์ดบัญชี: ขึ้นไหม และข้อความ (ซ่อนไว้จนถามเซิร์ฟเวอร์เสร็จ จึงรอให้ปุ่มกลับหน้าเลือกขึ้นก่อน) */
async function settingsExits(page) {
  await waitFor("ปุ่มกลับหน้าเลือกตัวละครขึ้น", () => boxOf(page, ".set-character"), 10_000).catch(() => undefined);
  return page.eval(`(() => { const r = (s) => { const b = document.querySelector(s); return b ? { shown: !b.hidden, text: (b.textContent ?? '').trim() } : null; };
    return { select: r('.set-character'), logout: r('.set-logout') }; })()`);
}
/** เลื่อนปุ่มในหน้าตั้งค่าให้อยู่ในจอ แล้วกดด้วยเมาส์จริง */
async function pressSettingsButton(page, selector, what) {
  await waitFor(`${what} ขึ้น`, () => boxOf(page, selector), 10_000);
  await page.eval(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: 'center' })`);
  await sleep(250);
  const label = await clickEl(page, selector, what);
  // (G15.50) หน้ายืนยันขึ้นก่อน แล้วจึงกดออกจริง
  await waitFor(`หน้ายืนยันของ${what}`, () => boxOf(page, ".set-leave-go"), 5_000);
  await sleep(250);
  await page.shot(selector === ".set-logout" ? "p12b-confirm" : "p12-confirm");
  await clickEl(page, ".set-leave-go", "ปุ่มยืนยัน");
  return label;
}
const untilPath = (page, what, re, timeoutMs = 30_000) => waitFor(what, async () => (re.test(await page.path()) ? await page.path() : undefined), timeoutMs, 200);
const pageText = (page, selector) => page.eval(`document.querySelector(${JSON.stringify(selector)})?.textContent?.trim() ?? ''`).catch(() => "");

async function login(page, mode) {
  await page.send("Page.navigate", { url: `${CLIENT}/account.html?port=${GAME_PORT}` });
  await waitFor("หน้าบัญชีพร้อม", () => boxOf(page, "#submit"), 30_000);
  /* สคริปต์หน้าบัญชีผูกปุ่มแล้ว (vite ตอนพัฒนาโหลดช้า) */
  await waitFor("สคริปต์หน้าบัญชีผูกปุ่ม", () => page.eval("typeof document.querySelector('#register').onclick === 'function'"), 90_000);
  await sleep(300);
  await waitFor(`แท็บ ${mode} ถูกเลือก`, async () => {
    if ((await page.eval(`document.querySelector('#${mode}').getAttribute('aria-selected')`)) === "true") return true;
    await clickEl(page, `#${mode}`);
    await sleep(300);
    return undefined;
  }, 15_000, 300);
  await fill(page, "#username", USER);
  await fill(page, "#password", PASS);
  if (mode === "register") await fill(page, "#confirm", PASS);
  await page.shot(`${mode}-form`);
  const label = await clickEl(page, "#submit");
  const to = await untilPath(page, "ไปหน้าเลือกตัวละคร", /^\/characters\.html/, 30_000).catch(async (err) => {
    throw new Error(`${err.message} · ข้อความหน้า: ${await pageText(page, "#message")}`);
  });
  return { label, to };
}
/** ช่องตัวละครบนหน้าแท่น (ชื่อบนแท่นและอาชีพ) */
const stageSlots = (page) =>
  page.eval(`[...document.querySelectorAll('.stage-slot')].map((b) => ({ slot: b.dataset.slot, name: b.querySelector('.stage-name')?.textContent ?? '', job: b.querySelector('.stage-job')?.textContent ?? '', pressed: b.getAttribute('aria-pressed') }))`).catch(() => []);

// ---------- ในเกม ----------
const me = (page) => page.read("__upclass.predicted() ?? false");
const mapOf = (page) => page.read("__upclass.scene.link?.state?.mapId ?? false");
const tut = (page) =>
  page.read("(() => { const r = __upclass.tutorial()?.read(); const e = r?.event; return e ? { step: e.step, i: e.stepIndex, n: e.totalSteps, p: e.progress, g: e.goal, line: r.line ?? '', guide: r.guide ?? '', mark: r.mark ?? '' } : false; })()");
const stepOf = async (page) => (await tut(page))?.step;
const untilStep = (page, what, steps, timeoutMs) => waitFor(what, async () => {
  const t = await tut(page);
  return t && steps.includes(t.step) ? t : undefined;
}, timeoutMs, 250);
const self = (page) =>
  page.read("(() => { const l = __upclass.scene.link; const p = l.state?.players.get(l.sessionId); return p ? { id: p.id, name: p.name, level: p.level, map: l.state.mapId } : false; })()");
const tracker = async (page) => (await page.read("__upclass.scene.questTrackerLines().map((q) => q.questId)")) ?? [];
/** กระเป๋า เหรียญ เลเวล EXP และ Job (S2C.growth ล่าสุด: ที่ฉากเก็บไว้ให้แผง Novice หรือที่ __npGrowth จับได้หลังเริ่มฟัง) */
const purse = (page) =>
  page.eval(`(() => { const s = [...__upclass.scene.bag.values()]; const sum = (id) => s.filter((x) => x.itemTypeId === id).reduce((n, x) => n + x.qty, 0);
    const l = __upclass.scene.link; const p = l.state?.players.get(l.sessionId); const g = __upclass.scene.noviceGrowth ?? globalThis.__npGrowth;
    return { coins: sum(${JSON.stringify(COIN)}), potions: sum(${JSON.stringify(POTION)}), jelly: sum(${JSON.stringify(JELLY)}), stacks: s.length,
      items: Object.fromEntries(${JSON.stringify(REWARD_ITEMS)}.map((id) => [id, sum(id)])),
      level: p?.level, exp: p?.exp, expToNext: p?.expToNext, jobId: g?.jobId, jobLevel: g?.jobLevel, jobExp: g?.jobExp, jobExpToNext: g?.jobExpToNext }; })()`);
const gained = (a, b, lv, xp, next) => (b[lv] === a[lv] ? b[xp] - a[xp] : b[lv] === a[lv] + 1 ? a[next] - a[xp] + b[xp] : NaN);
const watchGrowth = (page) => page.eval("__upclass.link.on('growth', (g) => { globalThis.__npGrowth = g; })");

async function enterGame(page, what) {
  const v = await waitFor(what, async () => {
    const x = await page.read("__upclass.view()");
    return x?.status === "connected" && x.mapId && x.players.some((p) => p.self) ? x : undefined;
  }, 90_000, 300);
  await watchGrowth(page);
  /* จอโหลด #arrival หายแล้ว (ตัวเกมเอาออกเมื่อพร้อม) */
  await waitFor("จอโหลดหาย", async () => ((await page.eval("!document.querySelector('#arrival')")) ? true : undefined), 60_000, 300).catch(() => undefined);
  await sleep(1500);
  return v;
}

/** ปุ่มนำทางใต้ตัวติดตาม (บทสอน) · คืนข้อความบนปุ่ม */
async function pressGuide(page) {
  const label = await waitFor("ปุ่มนำทางขึ้น", () => boxOf(page, ".ahud-quest-go"), 10_000);
  // เดินตามทางนำอยู่แล้ว (ต่อเนื่องข้ามแมพ) ปุ่มเป็น "หยุดนำทาง": กดซ้ำ = หยุดเดิน
  if (!label.text.includes("หยุด")) await page.click(label.x, label.y);
  return label.text;
}
const dialog = (page) => page.read("__upclass.town.dialog() ?? false");
/** ไปหามีนาจนกล่องบทพูดเปิด: ปุ่มนำทางเดินไปก่อน ถึงแล้วปุ่มเปลี่ยนเป็น "คุยกับมีนา" ให้กดอีกครั้ง (รุ่น G1 ของ Codex) · คืนข้อความปุ่มที่กดตามลำดับ */
async function meetMina(page, timeoutMs = 90_000) {
  const pressed = [];
  let lastPress = 0;
  await waitFor("กล่องบทพูดกับมีนาเปิด", async () => {
    if ((await dialog(page))?.open) return true;
    const b = await boxOf(page, ".ahud-quest-go");
    if (b && (b.text.includes("คุยกับ") || Date.now() - lastPress > 20_000)) {
      await page.click(b.x, b.y);
      pressed.push(b.text);
      lastPress = Date.now();
    }
    return undefined;
  }, timeoutMs, 1200);
  return pressed;
}
/** อ่านกล่องบทพูดจนบรรทัดสุดท้ายด้วยปุ่มถัดไปจริง แล้วกดปุ่มยืนยันที่ตรง expectAction */
async function talkThrough(page, shotName, expectAction, timeoutMs = 60_000) {
  const first = await waitFor("กล่องบทพูดเปิด", async () => {
    const d = await dialog(page);
    return d?.open ? d : undefined;
  }, timeoutMs);
  await sleep(700);
  await page.shot(`${shotName}-first`);
  const seen = { npcId: first.npcId, count: first.count, speakers: new Set(), portraitPaints: 0, action: "" };
  for (let i = 0; i < 40; i++) {
    const d = await dialog(page);
    if (!d?.open) break;
    if (d.speaker) seen.speakers.add(d.speaker);
    seen.portraitPaints = Math.max(seen.portraitPaints, d.portraitPaints ?? 0);
    if (d.index + 1 >= d.count) {
      seen.action = d.action ?? "";
      await sleep(300);
      await page.shot(`${shotName}-last`);
      if (expectAction && seen.action === expectAction) await clickEl(page, ".tdlg-act");
      else await clickEl(page, ".tdlg-next");
      break;
    }
    await clickEl(page, ".tdlg-next");
    await sleep(250);
  }
  return { ...seen, speakers: [...seen.speakers] };
}

/** เดิน (x, y) ด้วยตัวเดินตามคลิกของเกม (เหมือนคลิกขวาที่พื้น) · รอหยุด */
async function walk(page, x, y, timeoutMs = 30_000) {
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return "no-route";
  const rec = await waitFor(`เดินถึง (${Math.round(x)}, ${Math.round(y)})`, () =>
    page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 150).catch(() => ({ stop: "timeout" }));
  await sleep(200);
  return rec.stop;
}
const nearestSlime = (page) =>
  page.read(`(() => { const l = __upclass.scene.link; const me = __upclass.predicted(); if (!me) return false; let best = false;
    l.state.monsters.forEach((m, id) => { if (m.typeId !== "slime.leaf" || m.hp <= 0) return; const d = Math.hypot(m.x - me.x, m.y - me.y);
      if (!best || d < best.d) best = { id, x: m.x, y: m.y, d, hp: m.hp }; }); return best; })()`);
const screenOf = (page, x, y) =>
  page.eval(`(() => { const sc = __upclass.scene; const cam = sc.cameras.main; const cv = sc.game.canvas; const r = cv.getBoundingClientRect(); const k = r.width / cv.width;
    return { x: r.left + (${x} - cam.worldView.x) * cam.zoom * k, y: r.top + (${y} - cam.worldView.y) * cam.zoom * k }; })()`);
const monster = (page, id) => page.read(`(() => { const m = __upclass.scene.link.state.monsters.get(${JSON.stringify(id)}); return m ? { x: m.x, y: m.y, hp: m.hp } : false; })()`);

/** ตีสไลม์ 1 ตัวจนตาย: เดินเข้าใกล้ แล้วกดเมาส์ซ้ายค้างที่ตัวมัน (ตามตัวที่ขยับ) */
async function killOne(page) {
  const s = await waitFor("มีสไลม์ใบไม้ที่ยังไม่ตาย", () => nearestSlime(page), 30_000, 400);
  if (s.d > 70) await walk(page, s.x - 45, s.y + 10, 25_000);
  const attacks0 = (await page.read("__upclass.link.sentByType?.attack ?? 0")) ?? 0;
  let pressed = false;
  const end = Date.now() + 25_000;
  try {
    while (Date.now() < end) {
      const m = await monster(page, s.id);
      if (!m || m.hp <= 0) break;
      const mine = await me(page);
      if (mine && Math.hypot(m.x - mine.x, m.y - mine.y) > 110) {
        if (pressed) await page.mouse("mouseReleased", 0, 0), (pressed = false);
        await walk(page, m.x - 45, m.y + 10, 10_000);
        continue;
      }
      const at = await screenOf(page, m.x, m.y);
      if (!pressed) {
        await page.mouse("mouseMoved", at.x, at.y);
        await page.mouse("mousePressed", at.x, at.y, 1);
        pressed = true;
      } else await page.mouse("mouseMoved", at.x, at.y, 1);
      await sleep(150);
    }
  } finally {
    if (pressed) {
      const at = await screenOf(page, s.x, s.y).catch(() => ({ x: W / 2, y: H / 2 }));
      await page.mouse("mouseReleased", at.x, at.y);
    }
  }
  const m = await monster(page, s.id);
  return { id: s.id, dead: !m || m.hp <= 0, attacks: ((await page.read("__upclass.link.sentByType?.attack ?? 0")) ?? 0) - attacks0 };
}

const br = await launch();
const page = br.page;
try {
  log(`new-player.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · บัญชี ${USER} · ชื่อ ${NAME} · ผลที่ ${OUT}`);

  // p1 สมัครบัญชี
  try {
    const r = await login(page, "register");
    check("p1", "สมัครบัญชี (รหัส 8 ตัวขึ้นไป) → หน้าเลือกตัวละคร", r.to.startsWith("/characters.html") && r.to.includes(`port=${GAME_PORT}`), { submit: r.label, to: r.to });
  } catch (err) {
    await page.shot("p1-fail");
    check("p1", "สมัครบัญชี", false, err.message);
  }

  // p2 หน้าแท่น → สร้าง Novice → เข้าเกม
  try {
    /* vite ตอนพัฒนาแปลงโค้ดหน้าแท่นครั้งแรกช้า (เปิดใหม่หลังรวมโค้ด) จึงรอได้ถึง 90 วินาที */
    const slots0 = await waitFor("ช่องตัวละครบนแท่น", async () => {
      const s = await stageSlots(page);
      return s.length ? s : undefined;
    }, 90_000);
    await sleep(800);
    await page.shot("p2-stages");
    const enterLabel = await clickEl(page, ".stage-enter", "ปุ่มสร้างตัวละคร");
    await waitFor("หน้าสร้างตัวละคร", () => boxOf(page, ".nm-submit"), 15_000);
    await sleep(1500);
    await fill(page, "#nm-input", NAME);
    await sleep(400);
    await page.shot("p2-creator");
    await clickEl(page, ".nm-submit", "ปุ่มเริ่มผจญภัย");
    const to = await untilPath(page, "เข้าเกม", /^\/\?.*entry=1/, 30_000);
    check("p2", "หน้าแท่น: ช่องว่าง ปุ่มสร้างตัวละคร → สร้าง Novice ตั้งชื่อ → เข้าเกม (entry=1)",
      slots0.every((s) => !s.job) && enterLabel === "สร้างตัวละคร" && /slot=main/.test(to), { slots: slots0, enterLabel, to });
  } catch (err) {
    await page.shot("p2-fail");
    check("p2", "สร้าง Novice", false, err.message);
  }

  // p3 เข้าเมือง
  try {
    const v = await enterGame(page, "เข้าเกม");
    const naming = await boxOf(page, ".nm-submit");
    const t = await waitFor("บทสอนขั้นแรก", () => tut(page), 15_000).catch(() => false);
    const who = await self(page);
    const bag = await purse(page);
    const lines = await tracker(page);
    /* ป้ายอาชีพที่ฉากส่งให้กรอบ HUD (undefined = กรอบใช้คำตั้งต้น "Warrior")
       (G15.32 แชมป์ 23 ธ.ค.) แถบเขียว Novice ซ้ายจอถูกเอาออก: ไม่มี .novice-panel · ไม่มีปุ่มทดลอง (.novice-lab) ในลิงก์ผู้เล่น
       ปุ่ม "เลือกอาชีพ" ในหน้าตัวละครขึ้นเมื่อ Lv.10 เท่านั้น (Lv.1 = ซ่อน) · หน้าต่างเลือกอาชีพ (.ccw) ยังไม่เปิด */
    const hud = await page.eval("(() => { const sc = __upclass.scene; const btn = document.querySelector('.d2.v88 [data-novice=open]'); const ccw = document.querySelector('.ccw');" +
      " return { jobLabel: sc.noviceJobLabel ?? null, profile: sc.noviceGrowth?.combat?.profile ?? null, oldPanel: !!document.querySelector('.novice-panel')," +
      " lab: !!document.querySelector('.novice-lab'), classButton: !!btn && !btn.hidden, chooserOpen: !!ccw && !ccw.hidden }; })()");
    await page.shot("p3-town");
    check("p3", "เข้าเมือง: ชื่อตรง อาชีพ Novice ไม่มีแถบเขียว Novice ไม่มีปุ่มทดลอง ปุ่มเลือกอาชีพยังซ่อน (Lv.1) ไม่มีหน้าตั้งชื่อซ้ำ บทสอนขั้น 1/7 รับเควสกับมีนา ตัวติดตามไม่มี first-steps",
      v.mapId === "town-01" && who?.name === NAME && hud.jobLabel === "Novice" && !hud.oldPanel && !hud.lab && !hud.classButton && !hud.chooserOpen && !naming && t?.step === "join-guild" && t.i === 0 && t.n === 7 &&
        t.mark === "accept:guild-clerk" && !lines.includes("first-steps"),
      { map: v.mapId, who, job: bag.jobId, hud, namingShown: !!naming, tutorial: t, tracker: lines, starter: { coins: bag.coins, potions: bag.potions, stacks: bag.stacks } });
  } catch (err) {
    await page.shot("p3-fail");
    check("p3", "เข้าเมือง", false, err.message);
  }

  // p4 รับเควส
  try {
    const label = await meetMina(page);
    const talk = await talkThrough(page, "p4-accept", "เควส");
    /* ปุ่ม "เควส" เปิดการ์ดรายละเอียด (quest-offer) แล้วกด "รับเควส" */
    await waitFor("การ์ดเควสเปิด", () => boxOf(page, ".qo-accept"), 10_000);
    await sleep(600);
    const offer = await page.eval("[...document.querySelectorAll('.quest-offer .qo-tile')].map((t) => t.textContent.replace(/\\s+/g, ' ').trim())");
    await page.shot("p4-offer");
    const accept = await clickEl(page, ".qo-accept", "ปุ่มรับเควส");
    const t = await untilStep(page, "ขั้นไปทุ่ง", ["go-field"], 10_000).catch(() => false);
    check("p4", "รับเควส: ปุ่มนำทางพาไปหามีนา → คุยกับมีนา → ปุ่มเควส → การ์ดรายละเอียด → รับเควส → ขั้นไปทุ่ง",
      talk.npcId === "guild-clerk" && talk.action === "เควส" && talk.portraitPaints > 0 && accept.includes("รับเควส") && t?.step === "go-field" && t.i === 1,
      { guideLabels: label, talk, offer, accept, tutorial: t });
  } catch (err) {
    await page.shot("p4-fail");
    check("p4", "รับเควส", false, err.message);
  }

  // p5 ไปทุ่ง
  try {
    await sleep(600);
    const label = await pressGuide(page);
    const t = await untilStep(page, "ถึงทุ่ง ขั้นล่า", ["hunt-slime"], 150_000);
    await sleep(1200);
    await page.shot("p5-field");
    check("p5", "ไปทุ่ง: ปุ่มนำทางพาออกประตู → ทุ่ง ขั้นล่าสไลม์ใบไม้", (await mapOf(page)) === "meadow-01" && t.i === 2 && t.g === 3,
      { guideLabel: label, map: await mapOf(page), tutorial: t });
  } catch (err) {
    await page.shot("p5-fail");
    check("p5", "ไปทุ่ง", false, err.message);
  }

  // p6 ล่า 3 ตัว
  try {
    const kills = [];
    const end = Date.now() + 240_000;
    while (Date.now() < end && (await stepOf(page)) === "hunt-slime") {
      kills.push(await killOne(page));
      await sleep(700);
      if (kills.length > 8) break;
    }
    const t = await untilStep(page, "ล่าครบ 3", ["collect-loot", "return-town"], 15_000);
    await page.shot("p6-hunted");
    check("p6", "ล่าสไลม์ใบไม้ 3 ตัวด้วยตีปกติ → ขั้นเก็บเยลลี่", kills.filter((k) => k.dead).length >= 3, { kills, tutorial: t });
  } catch (err) {
    await page.shot("p6-fail");
    check("p6", "ล่าสไลม์ใบไม้ 3 ตัว", false, err.message);
  }

  // p7 เก็บเยลลี่
  try {
    const before = await purse(page);
    let how = "เก็บแล้วระหว่างล่า";
    if ((await stepOf(page)) === "collect-loot") {
      how = "ปุ่มนำทาง " + (await pressGuide(page));
      await untilStep(page, "เก็บเยลลี่", ["return-town"], 25_000).catch(async () => {
        const d = await page.read(`(() => { const me = __upclass.predicted(); let best = false; __upclass.scene.link.state.drops.forEach((d) => {
          if (d.itemTypeId !== ${JSON.stringify(JELLY)}) return; const k = Math.hypot(d.x - me.x, d.y - me.y); if (!best || k < best.k) best = { x: d.x, y: d.y, k }; }); return best; })()`);
        if (d) {
          how += " + เดินทับกอง";
          await walk(page, d.x, d.y, 20_000);
        }
        await untilStep(page, "เก็บเยลลี่", ["return-town"], 15_000);
      });
    }
    const t = await tut(page);
    const after = await purse(page);
    await page.shot("p7-collected");
    check("p7", "เก็บเยลลี่ → ขั้นกลับเมือง", t?.step === "return-town" && t.i === 4 && after.jelly >= 1, { how, jelly: [before.jelly, after.jelly], tutorial: t });
  } catch (err) {
    await page.shot("p7-fail");
    check("p7", "เก็บเยลลี่", false, err.message);
  }

  // p8 กลับเมือง
  try {
    const label = await pressGuide(page);
    const t = await untilStep(page, "ถึงเมือง ขั้นขาย", ["sell-loot"], 150_000);
    await sleep(1200);
    await page.shot("p8-town");
    check("p8", "กลับเมือง: ปุ่มนำทางพาเข้าประตู → เมือง ขั้นขายให้โทบี้", (await mapOf(page)) === "town-01" && t.i === 5, { guideLabel: label, map: await mapOf(page), tutorial: t });
  } catch (err) {
    await page.shot("p8-fail");
    check("p8", "กลับเมือง", false, err.message);
  }

  // p9 ขาย 1 ชิ้นให้โทบี้
  try {
    const label = await pressGuide(page);
    const shop = await waitFor("ถึงร้านรับซื้อ ร้านเปิด", async () => ((await page.read("__upclass.town.shopOpen() ?? false")) === "town-buyer" ? true : undefined), 90_000, 300)
      .catch(() => false);
    if (!shop) await page.key("KeyE", "e", 69);
    await sleep(800);
    await page.shot("p9-shop");
    const before = await purse(page);
    const id = `np-sell-${RUN}`;
    await page.eval(`__upclass.town.sell(${JSON.stringify(JELLY)}, 1, ${JSON.stringify(id)})`);
    const sold = await waitFor("ผลขาย", () => page.read(`(__upclass.town.sellLog() ?? []).find((e) => e.requestId === ${JSON.stringify(id)}) ?? false`), 10_000);
    const t = await untilStep(page, "ขั้นส่งเควส", ["report-guild"], 10_000);
    const after = await purse(page);
    await page.key("Escape", "Escape", 27);
    await sleep(500);
    check("p9", "ขายเยลลี่ 1 ชิ้นให้โทบี้ → ขั้นส่งเควสกับมีนา", sold.ok === true && after.jelly === before.jelly - 1 && t.i === 6 && t.mark === "report:guild-clerk",
      { guideLabel: label, shopOpened: shop, sold: { ok: sold.ok, reason: sold.reason }, jelly: [before.jelly, after.jelly], coins: [before.coins, after.coins], tutorial: t });
  } catch (err) {
    await page.shot("p9-fail");
    check("p9", "ขายเยลลี่ให้โทบี้", false, err.message);
  }

  // p10 ส่งเควส
  let afterReward;
  try {
    await sleep(600);
    const before = await purse(page);
    const label = await meetMina(page);
    const talk = await talkThrough(page, "p10-report", "ส่งเควส");
    // (G18.72) ปุ่มในบทพูดเปิดการ์ดเควส: ส่งจริงด้วยปุ่ม "ส่งเควส" บนการ์ด เหมือน p4 กด "รับเควส"
    await sleep(600);
    await page.shot("p10-card");
    const handIn = await clickEl(page, ".qo-accept", "ปุ่มส่งเควสบนการ์ด");
    await waitFor("บทสอนจบ", async () => {
      const t = await tut(page);
      return !t || t.step === "done" ? true : undefined;
    }, 15_000);
    await sleep(2000);
    afterReward = await purse(page);
    afterReward.tracker = await tracker(page);
    await page.shot("p10-done");
    const got = {
      coins: afterReward.coins - before.coins, baseExp: gained(before, afterReward, "level", "exp", "expToNext"),
      jobExp: gained(before, afterReward, "jobLevel", "jobExp", "jobExpToNext"),
      items: Object.fromEntries(REWARD_ITEMS.map((id) => [id, afterReward.items[id] - before.items[id]])),
    };
    check("p10", `ส่งเควสกับมีนา (ปุ่มบนการ์ด): ${REWARD_TEXT} · บทสอนจบ`,
      talk.action === "ส่งเควส" && handIn.includes("ส่งเควส") && got.coins === REWARD.coins && got.baseExp === REWARD.baseExp && got.jobExp === REWARD.jobExp &&
        REWARD_ITEMS.every((id) => got.items[id] === REWARD.items[id]),
      { guideLabel: label, talk, handIn, got, want: REWARD, before, after: afterReward });
  } catch (err) {
    await page.shot("p10-fail");
    check("p10", "ส่งเควสกับมีนา", false, err.message);
  }

  // p11 รางวัลครั้งเดียว
  try {
    const again = await page.eval("__upclass.tutorial().confirm('report-guild')");
    await page.key("KeyE", "e", 69);
    const d = await waitFor("คุยกับมีนาอีกครั้ง", async () => {
      const x = await dialog(page);
      return x?.open ? x : undefined;
    }, 8_000).catch(() => false);
    await sleep(2500);
    const later = await purse(page);
    if (d) await page.shot("p11-talk-again");
    await page.key("Escape", "Escape", 27);
    check("p11", "รางวัลครั้งเดียว: ยืนยันซ้ำส่งไม่ได้ คุยซ้ำไม่มีปุ่มส่ง ของไม่เพิ่ม",
      again === false && (!d || !d.action) && !!afterReward && later.coins === afterReward.coins && later.exp === afterReward.exp &&
        REWARD_ITEMS.every((id) => later.items[id] === afterReward.items[id]),
      { confirmAgain: again, talkAgain: d && { npcId: d.npcId, action: d.action }, coins: [afterReward?.coins, later.coins], items: [afterReward?.items, later.items] });
  } catch (err) {
    check("p11", "รางวัลครั้งเดียว", false, err.message);
  }

  // p12 ออกแล้วเข้าใหม่ ตัวเดิมอยู่ · ออกจากเกมด้วยปุ่มจริงในหน้าตั้งค่า (G1.27)
  try {
    await sleep(800);
    const before = { who: await self(page), bag: await purse(page) };
    await openSettings(page);
    const exits = await settingsExits(page);
    await page.shot("p12-settings-exits");
    const chooseLabel = await pressSettingsButton(page, ".set-character", "ปุ่มกลับหน้าเลือกตัวละคร");
    const back = await untilPath(page, "กดปุ่มแล้วไปหน้าเลือกตัวละคร", /^\/characters\.html/, 20_000);
    const slots1 = await waitFor("ตัวละครบนแท่น", async () => {
      const s = await stageSlots(page);
      return s.some((x) => x.job) ? s : undefined;
    }, 30_000);
    await sleep(1500);
    await page.shot("p12-stages-after");
    await clickEl(page, ".stage-logout", "ปุ่มออกจากระบบ");
    const out = await untilPath(page, "ออกจากระบบแล้วไปหน้าบัญชี", /^\/account\.html/, 20_000);
    const relog = await login(page, "login");
    const slots2 = await waitFor("ตัวละครบนแท่นหลังเข้าใหม่", async () => {
      const s = await stageSlots(page);
      return s.some((x) => x.job) ? s : undefined;
    }, 30_000);
    await sleep(800);
    const enterLabel = await clickEl(page, ".stage-enter", "ปุ่มเข้าเกม");
    await enterGame(page, "เข้าเกมอีกครั้ง");
    const after = { who: await self(page), bag: await purse(page), tutorial: await tut(page), tracker: await tracker(page) };
    await page.shot("p12-reentered");
    const same = after.who?.id === before.who?.id && after.who?.name === NAME && after.who?.level === before.who?.level &&
      after.bag.exp === before.bag.exp && after.bag.coins === before.bag.coins && after.bag.potions === before.bag.potions &&
      slots2.find((s) => s.slot === "main")?.job === "Novice";
    const tutorialDone = !after.tutorial || after.tutorial.step === "done";
    check("p12", "ออกจากเกม → หน้าเลือกเห็นตัวเดิม → ออกจากระบบ → เข้าสู่ระบบใหม่ → เข้าเกม: ตัวเดิม ของเดิม บทสอนจบแล้ว",
      exits?.select?.shown === true && exits?.logout?.shown === true && chooseLabel === "เปลี่ยนตัวละคร" &&
        slots1.find((s) => s.slot === "main")?.name.includes(NAME) && out.startsWith("/account.html") && relog.to.startsWith("/characters.html") &&
        enterLabel === "เข้าเกม" && same && tutorialDone,
      { exits, chooseLabel, backTo: back, slots: slots1, slotsAfterLogin: slots2, logoutTo: out, enterLabel, before: { ...before.who, ...before.bag }, after: { ...after.who, ...after.bag, tutorial: after.tutorial, tracker: after.tracker } });
  } catch (err) {
    await page.shot("p12-fail");
    check("p12", "ออกแล้วเข้าใหม่", false, err.message);
  }
  const tlog = await page.read("__upclass.tutorial()?.read().log ?? []");

  // p12b ออกจากระบบจากในเกมด้วยปุ่มในหน้าตั้งค่า (G1.27)
  try {
    await sleep(800);
    await openSettings(page);
    const logoutLabel = await pressSettingsButton(page, ".set-logout", "ปุ่มออกจากระบบในเกม");
    const out = await untilPath(page, "ออกจากระบบแล้วไปหน้าบัญชี", /^\/account\.html/, 20_000);
    const outUrl = await page.eval("location.pathname + location.search");
    await page.shot("p12b-logged-out");
    // ออกจริง: เปิดลิงก์เกมช่องเดิมตรง ๆ ต้องถูกส่งกลับหน้าบัญชี
    await page.send("Page.navigate", { url: `${CLIENT}/?port=${GAME_PORT}&entry=1&slot=main&mute=1` });
    await sleep(1500);
    const gate = await untilPath(page, "ลิงก์เกมส่งกลับหน้าบัญชี", /^\/account\.html/, 60_000);
    const relog = await login(page, "login");
    const slots = await waitFor("ตัวละครบนแท่นหลังออกจากระบบในเกม", async () => {
      const s = await stageSlots(page);
      return s.some((x) => x.job) ? s : undefined;
    }, 90_000);
    await sleep(800);
    await page.shot("p12b-relogin-stages");
    const main = slots.find((s) => s.slot === "main");
    check("p12b", "ปุ่มออกจากระบบในเกม → หน้าบัญชี · ลิงก์เกมตรงถูกส่งกลับหน้าบัญชี · เข้าสู่ระบบใหม่ไปหน้าเลือกเห็นตัวเดิม",
      logoutLabel === "ออกจากระบบ" && outUrl === `/account.html?port=${GAME_PORT}` && gate.startsWith("/account.html") &&
        relog.to.startsWith("/characters.html") && !!main?.name.includes(NAME) && main?.job === "Novice",
      { logoutLabel, logoutTo: outUrl, gameLinkAfterLogout: gate, relogTo: relog.to, slots });
  } catch (err) {
    await page.shot("p12b-fail");
    check("p12b", "ออกจากระบบจากในเกม", false, err.message);
  }

  check("p13", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
  if (HTTP_ERRORS) {
    const origin = new URL(CLIENT).origin;
    const files = page.http.filter((h) => { try { return new URL(h.url).origin === origin; } catch { return false; } });
    fs.writeFileSync(path.join(OUT, "http-errors.json"), JSON.stringify({ files, other: page.http.filter((h) => !files.includes(h)) }, null, 2));
    check("p13h", "ไม่มีไฟล์หาย (หน้าเว็บและ worker ตอบไม่ต่ำกว่า 400 ไม่ล้ม)", files.length === 0,
      files.length ? files.slice(0, 5).map((h) => `${h.status} ${h.where} ${h.url}`).join(" | ") : `ไม่มี · คำขอไปที่อื่นที่ตอบ ≥ 400: ${page.http.length - files.length}`);
  }
  fs.writeFileSync(path.join(OUT, "tutorial-log.json"), JSON.stringify(tlog ?? [], null, 2));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
