// เทสต์ AUTO ติ๊กมอนทุกชนิดและล่าต่อเมื่อกดเอง (G12.9 G12.10 · แชมป์ 19 ธ.ค.) · เจ้าของไฟล์: แชมป์
//
// เปิด Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบโหมดทดลองเล่น:
//   node --import tsx tools/e2e/test-server.mts --port 2801 --save <ไฟล์ทิ้งได้> --playtest
//   node tools/e2e/auto-keeps.mjs --client http://localhost:5301 --port 2801 --size 1366x768 --out <โฟลเดอร์> [--skip-mage] [--skip-archer]
// ตรวจ:
//   a1. ตัวละครใหม่ (ไม่มีค่าที่บันทึก) เปิดหน้า AUTO: มอน 6 ชนิดติ๊กครบ "เลือก 6 / 6" · ภาพ auto-targets-all.png
//   a2. เลิกติ๊กแล้วติ๊กกลับได้ทุกชนิด ไม่มีข้อความ "เลือกได้ไม่เกิน 4 ชนิด" · (G12.15) ไม่ต้องกดบันทึก: ค่าในเกมเปลี่ยนทันที ค่าในเครื่องมี 6 ชนิด
//   a3. ค่าเก่าในเครื่อง (4 ชนิด บันทึกก่อน G12.9 ไม่มีรุ่น) โหลดตามเดิม "เลือก 4 / 6" · ภาพ auto-targets-old4.png
//   a3b. ค่าเริ่มต้นเดิม (สไลม์ + เห็ด ไม่มีรุ่น) โหลดเป็นทุกตัว "เลือก 6 / 6"
//   a4. เริ่มล่า (ติ๊กสกิลช่อง 1 ปิดยามานา) AUTO ตีเอง
//   a4b. (G12.15) เปิดหน้าตั้งค่าระหว่างล่า: AUTO ไม่หยุดและตีต่อ · เลื่อนรัศมีมีผลทันที จุดเริ่มเดิม · ปุ่มท้ายมีแค่ "กลับ" กับ "หยุดล่า"
//   a4c. (G12.15) เลิกติ๊กมอนทุกตัวระหว่างล่า: AUTO พักพร้อมบอกเหตุผลในหน้าต่าง (ไม่หยุดเงียบ) · ติ๊กกลับแล้วล่าต่อ
//   a5. ระหว่าง AUTO กดเลข 1 2 3 และคลิกซ้าย: AUTO ไม่หยุด · กระแทกโล่ (ช่อง 2 ไม่ได้ติ๊กให้ AUTO) ออกท่าจริง · AUTO ตีต่อหลังจากนั้น
//   a6. มานาหมด (ไม่มียามานา): AUTO ไม่หยุด ตีธรรมดาต่ออีก 6 วินาที
//   a6n. (G12.15) มานาไม่พอแล้วกดเลข 2 (กระแทกโล่) เอง: ขึ้นคำบอกมานาไม่พอ AUTO ไม่หยุด
//   a7. ยังหยุดเมื่อเดินเอง: W · คลิกขวา   (Shift พุ่งแล้ว AUTO ไปต่อ เจ้าของสั่ง 26 ธ.ค. G2.16)
//   a8. (Mage ถ้าไม่ใส่ --skip-mage) กด Q และคลิกซ้ายระหว่าง AUTO ไม่หยุด · W หยุด
//   a8b. (Archer G5.31 ถ้าไม่ใส่ --skip-archer) เหมือน a8 และท่าที่ออกเป็นท่าของ Archer เท่านั้น (G12.14 AUTO ใช้สกิลบนแถบลัดด้วย ไม่ใช่แค่ archer.basic)
//   a9. ไม่มี error ในหน้าเว็บ
// ไม่ตรวจ: AUTO ในแท็บที่ซ่อน (tools/check-auto-tabs.cjs ของ Codex) · ยา HP หมดแล้วหยุด (เทสต์ client auto-keeps-hunting)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
// (G12.15) a2v เทียบกับรุ่นในโค้ดเกม ไม่ใช่ตัวเลขตายตัว
const SAVE_VERSION = Number(/export const AUTO_SAVE_VERSION = (\d+);/.exec(fs.readFileSync(new URL("../../packages/client/src/logic/auto-hunt.ts", import.meta.url), "utf8"))?.[1]);
if (!Number.isInteger(SAVE_VERSION)) throw new Error("อ่าน AUTO_SAVE_VERSION จาก auto-hunt.ts ไม่ได้");
const CLIENT = opt("client", "http://localhost:5173").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2567"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-auto-keeps-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
fs.mkdirSync(OUT, { recursive: true });

if (GAME_PORT === 2567 || GAME_PORT === 8080) {
  console.error("ห้ามใช้พอร์ต 2567 หรือ 8080 (เกมที่เจ้าของและเพื่อนเล่นอยู่) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok: !!ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title}${detail ? ` · ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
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
  /** ปุ่มจริงผ่าน CDP (Phaser ฟัง keydown ของหน้า) */
  async press(code, key, vk, holdMs = 60) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(holdMs);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async click(x, y, button = "left") {
    const buttons = button === "left" ? 1 : 2;
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, buttons, clickCount: 1 });
    await sleep(40);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, buttons: 0, clickCount: 1 });
  }
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }
}

/** (G1.2) ตัวละครใหม่เจอหน้าตั้งชื่อก่อน · เทสต์นี้ไม่ได้ทดสอบหน้านั้น: กดยืนยันชื่อจาก ?name= ทันที (แบบเดียวกับ social.mjs) */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const profile = path.join(OUT, "profile");
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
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
  } catch { /* ปิดแล้ว */ }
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

const SLOT = String(Date.now()).slice(-6);
const KEY = {
  // (G2.12) เลิกปุ่ม Q: สกิลช่อง 1 กดเลข 1
  ONE: ["Digit1", "1", 49], TWO: ["Digit2", "2", 50], W: ["KeyW", "w", 87], THREE: ["Digit3", "3", 51], SHIFT: ["ShiftLeft", "Shift", 16],
};
const OLD4 = ["slime.leaf", "bun.sprout", "crab.pebble", "beetle.acorn"];

async function join(page, who, extra = {}) {
  const q = new URLSearchParams({ mute: "1", slot: `ak${who}${SLOT}`, name: `Auto${who}${SLOT.slice(-3)}`, port: String(GAME_PORT), ...extra });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  const v = await waitFor(`${who} เข้าทุ่ง`, async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
  }, 60_000, 300);
  // จอโหลดกันปุ่มไว้จนฉากพร้อม: รอให้จอโหลดหายก่อนกดอะไร
  await waitFor(`${who} จอโหลดปิด`, () => page.eval('!document.querySelector("#arrival, .map-cover:not([hidden])")'), 60_000, 200);
  await waitFor(`${who} ผ่านหน้าตั้งชื่อ`, async () => (await page.read("__upclass.naming?.()?.open === true ? 0 : 1")) === 1, 20_000);
  // (G9.77) จอโหลดแมพ (.map-cover) บังจนภาพพร้อม และไม่รับปุ่มระหว่างนั้น: รอให้หายก่อนกดอะไร
  await waitFor(`${who} จอโหลดแมพหาย`, async () => (await page.read('document.querySelector(".map-cover:not([hidden])") === null')) === true, 60_000, 300);
  // swingLog เก็บแค่ 40 รายการล่าสุด: นับท่าของเราทั้งหมดจากการ push แทน
  await page.eval(`(() => { const log = __upclass.swings; if (log.__ak) return true; log.__ak = []; const push = log.push.bind(log);
    log.push = (...e) => { for (const s of e) if (s.own) log.__ak.push(s.moveId); return push(...e); }; return true; })()`);
  return v;
}

const autoOn = (page) => page.read("__upclass.scene.auto.active");
const ownSwings = (page) => page.read("__upclass.swings.__ak ?? []");
/** หน้า AUTO: ปุ่มมอนที่ติ๊ก ข้อความนับ ข้อความเตือน */
const panel = (page) => page.eval(`(() => {
  const d = document.querySelector("dialog.auto-window");
  if (!d?.open) return { open: false };
  const tiles = [...d.querySelectorAll(".au-targets button")];
  const foot = d.querySelector("footer span");
  return { open: true, tiles: tiles.length, pressed: tiles.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.title),
    count: d.querySelector(".au-count")?.textContent, note: foot?.textContent, error: foot?.classList.contains("au-error") };
})()`);
const clickIn = (page, selector, index = 0) => page.eval(`(() => { const el = document.querySelectorAll(${JSON.stringify(selector)})[${index}]; if (!el) return false; el.click(); return true; })()`);
const openSettings = async (page) => {
  await clickIn(page, '[data-hunt="settings"]');
  return waitFor("หน้า AUTO เปิด", async () => { const p = await panel(page); return p.open ? p : undefined; }, 10_000);
};
const savedKey = (page) => page.eval(`Object.keys(localStorage).find((k) => k.startsWith("upclass.auto.v2.")) ?? null`);
/** จุดบนพื้นห่างตัวละคร (ไม่ทับแถบ HUD) */
const ground = { x: Math.round(W * 0.62), y: Math.round(H * 0.42) };

async function warrior(page) {
  await join(page, "w");
  // (G5.92) สกิลอาชีพเริ่ม 0 และแถบลัดว่าง: ลง 3 จาก 5 แต้มตั้งต้น แล้ววางดาบกวาดช่อง 1 เอง (ระดับ 1 ทั้งสามท่า)
  const ranks = () => page.read("__upclass.hotbar.ranks()");
  await waitFor("รู้ระดับสกิลตั้งต้น", async () => { const r = await ranks(); return r && "warrior.skill1" in r ? r : undefined; }, 15_000);
  if (!((await ranks())["warrior.skill1"] > 0)) await page.eval(`__upclass.growth().requestLearn({ "warrior.thrust": 1, "warrior.bash": 1, "warrior.skill1": 1 })`);
  await waitFor("เรียนดาบกวาดและกระแทกโล่", async () => {
    const r = await ranks();
    return r && (r["warrior.skill1"] ?? 0) > 0 && (r["warrior.bash"] ?? 0) > 0 ? r : undefined;
  }, 15_000);
  await page.eval(`__upclass.hotbar.place("1", "warrior.skill1")`);

  // a1 ค่าเริ่มต้นติ๊กทุกตัว
  let p = await openSettings(page);
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 3, y: 3 });
  log("ภาพ", await page.shot("auto-targets-all.png"));
  check("a1", "ตัวละครใหม่ติ๊กมอนครบ 6 ชนิด", p.tiles === 6 && p.pressed.length === 6 && p.count === "เลือก 6 / 6", p);

  // a2 เลิกติ๊ก 2 ตัวแล้วติ๊กกลับ ไม่มีเพดาน 4
  await clickIn(page, ".au-targets button", 1);
  await clickIn(page, ".au-targets button", 4);
  const four = await panel(page);
  const liveFour = await page.eval("__upclass.scene.auto.config.targets.length");
  await clickIn(page, ".au-targets button", 1);
  await clickIn(page, ".au-targets button", 4);
  p = await panel(page);
  // (G12.15) ไม่มีปุ่มบันทึก: ค่าลงเครื่องเองหลังเลิกติ๊กราว 200 ms
  const key = await waitFor("บันทึกค่าในเครื่อง", async () => { const k = await savedKey(page);
    return k && JSON.parse(await page.eval(`localStorage.getItem(${JSON.stringify(k)})`)).targets["meadow-01"]?.length === 6 ? k : undefined; }, 5_000);
  const saved = JSON.parse(await page.eval(`localStorage.getItem(${JSON.stringify(key)})`));
  check("a2", "ติ๊กกลับได้ครบทุกชนิด มีผลทันที (ไม่ต้องกดบันทึก) และลงเครื่อง 6 ชนิด", four.count === "เลือก 4 / 6" && liveFour === 4 && p.count === "เลือก 6 / 6" && !p.error && saved.targets["meadow-01"].length === 6,
    { four: four.count, liveFour, back: p.count, note: p.note, saved: saved.targets["meadow-01"].length });
  await clickIn(page, ".au-close");

  // a3 ค่าเก่า 4 ชนิดโหลดตามเดิม (ค่าที่บันทึกก่อน G12.9 ไม่มี v)
  // (G12.24) ค่าเก่า = กุญแจแบบเดิมแยกตามแมพ และยังไม่มีชุดใหม่ของตัวละคร
  const base = saved;
  const legacy = (targets) => page.eval(`(() => { const k = ${JSON.stringify(key)}; const { v, ...rest } = ${JSON.stringify(base)};
    localStorage.removeItem(k); localStorage.setItem(k.replace("upclass.auto.v2.", "upclass.auto.v1.meadow-01."), JSON.stringify({ ...rest, targets: ${JSON.stringify(targets)} })); return v; })()`);
  // รุ่นที่บันทึกต้องตรงกับ AUTO_SAVE_VERSION ในโค้ดเกม (อ่านจากไฟล์) · ถ้าบันทึกรูปแบบเก่าจะจับได้
  check("a2v", "ค่าที่บันทึกมีรุ่นตรงกับโค้ดเกม (AUTO_SAVE_VERSION)", saved.v === SAVE_VERSION, { v: saved.v, game: SAVE_VERSION });
  await legacy(["slime.leaf", "puffcap.sleepy"]);
  await join(page, "w");
  p = await openSettings(page);
  check("a3b", "ค่าเริ่มต้นเดิม (สไลม์ + เห็ด) โหลดเป็นทุกตัว", p.count === "เลือก 6 / 6", { count: p.count });
  await legacy(OLD4);
  await join(page, "w");
  p = await openSettings(page);
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 3, y: 3 });
  log("ภาพ", await page.shot("auto-targets-old4.png"));
  // ลำดับในแมพ: สไลม์ 0 เห็ด 1 กระต่าย 2 ปู 3 ด้วง 4 ก็อบลิน 5
  const idx = await page.eval(`[...document.querySelectorAll(".au-targets button")].flatMap((b, i) => b.getAttribute("aria-pressed") === "true" ? [i] : [])`);
  check("a3", "ค่าเก่า 4 ชนิดในเครื่องยังโหลดได้ตามเดิม", p.count === "เลือก 4 / 6" && idx.join() === "0,2,3,4", { count: p.count, pressed: p.pressed });

  // a4 เริ่มล่า: ติ๊กกลับครบ ติ๊กสกิลช่อง 1 ปิดยามานา (มานาจะหมดจริง)
  for (let i = 0; i < 6; i++) {
    const pressed = await page.eval(`document.querySelectorAll(".au-targets button")[${i}].getAttribute("aria-pressed")`);
    if (pressed !== "true") await clickIn(page, ".au-targets button", i);
  }
  await page.eval(`(() => {
    const d = document.querySelector("dialog.auto-window");
    const slot = d.querySelector('input[aria-label^="ช่อง 1"]');
    if (slot && !slot.checked) { slot.checked = true; slot.dispatchEvent(new Event("change")); }
    const mp = d.querySelector('input[name="mp"]');
    mp.value = "0"; mp.dispatchEvent(new Event("input"));
    return true;
  })()`);
  await clickIn(page, ".au-go");
  await waitFor("AUTO เริ่ม", () => autoOn(page), 5_000);
  const first = await waitFor("AUTO ออกท่าเอง", async () => ((await ownSwings(page)) ?? []).length > 0, 40_000);
  log("ภาพ", await page.shot("auto-running.png"));
  check("a4", "เริ่มล่าและ AUTO ตีเอง", first);

  // a4b (G12.15) เปิดหน้าตั้งค่าระหว่างล่า: ไม่หยุด ตีต่อ · รัศมีใหม่มีผลทันที จุดเริ่มเดิม · ไม่มีปุ่มบันทึก/ตกลง/ยกเลิก
  const origin0 = await page.eval("JSON.stringify(__upclass.scene.auto.run?.origin ?? null)");
  const radius0 = await page.eval("__upclass.scene.auto.config.radius");
  const radius1 = radius0 === 10 ? 20 : 10;
  await openSettings(page);
  const swings0 = (await ownSwings(page)).length;
  await page.eval(`(() => { const d = document.querySelector("dialog.auto-window"); d.querySelector(".au-more").click(); d.querySelector(".au-range-row").click();
    const r = document.querySelector('.auto-range input'); r.value = "${radius1}"; r.dispatchEvent(new Event("input")); return true; })()`);
  await sleep(3000);
  // (G12.21) ระยะปรับที่แถบเล็กบนจอเกม แล้วกลับหน้าตั้งค่าเพิ่มเติมหน้าเดิม
  await clickIn(page, ".auto-range .ar-back");
  await sleep(200);
  const live = await page.eval(`({ on: __upclass.scene.auto.active, radius: __upclass.scene.auto.config.radius, origin: JSON.stringify(__upclass.scene.auto.run?.origin ?? null),
    buttons: [...document.querySelectorAll("dialog.auto-window footer button")].filter((b) => !b.hidden).map((b) => b.textContent.trim()) })`);
  const swings1 = (await ownSwings(page)).length;
  log("ภาพ", await page.shot("auto-live-settings.png"));
  check("a4b", "เปิดหน้าตั้งค่าระหว่างล่า: AUTO ไม่หยุด ตีต่อ รัศมีใหม่มีผลทันที จุดเริ่มเดิม ปุ่มท้ายมีแค่กลับกับหยุดล่า",
    live.on && live.radius === radius1 && live.origin === origin0 && swings1 > swings0 && live.buttons.join("|") === "‹ กลับ|■   หยุดล่า",
    { ...live, radius1, origin0, swings: [swings0, swings1] });

  // a4c (G12.15) เลิกติ๊กมอนทุกตัวระหว่างล่า: พักพร้อมเหตุผล ไม่หยุดเงียบ · ติ๊กกลับแล้วล่าต่อ
  await clickIn(page, ".au-back");
  const unpress = (want) => page.eval(`(() => { for (const b of document.querySelectorAll(".au-targets button")) if ((b.getAttribute("aria-pressed") === "true") === ${want}) b.click(); return true; })()`);
  await unpress(true);
  await sleep(800);
  const paused = await panel(page);
  const pausedOn = await autoOn(page);
  await unpress(false);
  await sleep(1500);
  const resumed = await panel(page);
  const resumedOn = await autoOn(page);
  await clickIn(page, ".au-close");
  await sleep(500);
  check("a4c", "เลิกติ๊กมอนทุกตัวระหว่างล่า: AUTO พักและบอกเหตุผลในหน้าต่าง · ติ๊กกลับแล้วล่าต่อ",
    pausedOn && paused.error && /AUTO พักอยู่/.test(paused.note ?? "") && resumedOn && !resumed.error && resumed.count === "เลือก 6 / 6" && await autoOn(page),
    { paused: paused.note, resumed: resumed.note });

  // a5 กดเองระหว่าง AUTO ไม่หยุด
  // a4 ปิดยามานาไว้ให้ a6 (มานาหมดจริง): กระแทกโล่ใช้ 10 MP · มานาไม่ถึงให้ดื่มยามานาจากกระเป๋า (โหมดทดลองให้มา 10 ขวด
  // เซิร์ฟเวอร์ตัดสินการดื่มตามปกติ) แล้วรอจนถึง ไม่งั้นเซิร์ฟเวอร์ไม่ให้ออกท่าเพราะมานาไม่พอ
  const manaBefore5 = await page.read("__upclass.mana()");
  const drank5 = manaBefore5 && manaBefore5.mp < 10 ? await page.eval(`__upclass.potion().useItem("potion.mp-m")`) : false;
  const manaAt5 = await waitFor("มานาพอกระแทกโล่", async () => { const m = await page.read("__upclass.mana()"); return m && m.mp >= 10 ? m : undefined; }, 20_000, 400)
    .catch(async () => ({ short: true, ...(await page.read("__upclass.mana()")) }));
  // (G5.92) สกิลใช้ด้วยเลขของช่องเท่านั้น: วางกระแทกโล่ที่ช่อง 2 ตอนนี้ (หลังตั้งค่า AUTO แล้ว จึงไม่ได้ติ๊กให้ AUTO ใช้)
  await page.eval(`__upclass.hotbar.place("2", "warrior.bash")`);
  const before = (await ownSwings(page)).length;
  const stayed = [];
  for (const k of ["ONE", "TWO", "THREE", "ONE", "TWO"]) {
    await page.press(...KEY[k]);
    await sleep(700);
    stayed.push(await autoOn(page));
  }
  await page.click(ground.x, ground.y, "left");
  await sleep(500);
  stayed.push(await autoOn(page));
  const bash = await waitFor("กระแทกโล่ที่กดเองออกท่า", async () => ((await ownSwings(page)) ?? []).includes("warrior.bash"), 8_000).catch(() => false);
  const mid = (await ownSwings(page)).length;
  await waitFor("AUTO ตีต่อหลังกดเอง", async () => ((await ownSwings(page)) ?? []).length > mid, 15_000).catch(() => false);
  const after = (await ownSwings(page)).length;
  check("a5", "กด 1 2 3 และคลิกซ้ายระหว่าง AUTO ไม่หยุด และท่าที่กดเองออกจริง", stayed.every(Boolean) && bash && after > mid,
    { stayed, bash, swings: [before, mid, after], mana: { before: manaBefore5?.mp, drank: drank5, at: manaAt5 } });

  // a6 มานาหมดแล้วยังล่าต่อ
  const drained = await waitFor("มานาเหลือไม่พอดาบกวาด", async () => {
    const m = await page.read("__upclass.mana()");
    if (m && m.mp !== undefined && m.mp < 8) return m;
    await page.press(...KEY.ONE);
    return undefined;
  }, 90_000, 450).catch(() => undefined);
  const swingsAtEmpty = (await ownSwings(page)).length;
  let on = true;
  for (let i = 0; i < 12 && on; i++) {
    await sleep(500);
    on = !!(await autoOn(page));
  }
  const tail = (await ownSwings(page)).slice(swingsAtEmpty);
  check("a6", "มานาหมดแล้ว AUTO ไม่หยุดและตีธรรมดาต่อ", drained && on && tail.includes("warrior.basic"), { mana: drained, on, tail: tail.slice(-6) });

  // a6n (G12.15) มานาไม่พอแล้วกดเลข 2 เองระหว่าง AUTO: ผู้เล่นเห็นคำบอกว่ามานาไม่พอ ไม่เงียบ · AUTO ไม่หยุด
  await page.eval(`(() => { const h = __upclass.scene.hud; if (h.__ak6) return true; h.__ak6 = []; const n = h.notice.bind(h);
    h.notice = (m, ...r) => { h.__ak6.push(String(m)); return n(m, ...r); }; return true; })()`);
  const mpAt6n = (await page.read("__upclass.mana()"))?.mp;
  await page.press(...KEY.TWO);
  const said = await waitFor("บอกมานาไม่พอ", async () => { const l = await page.read("__upclass.scene.hud.__ak6"); return l?.some((m) => /มานา/.test(m)) ? l : undefined; }, 3_000, 200)
    .catch(async () => (await page.read("__upclass.scene.hud.__ak6")) ?? []);
  const told = said.some((m) => /มานา/.test(m));
  if (!told) log("ภาพ", await page.shot("t-no-mana.png"));
  check("a6n", "มานาไม่พอแล้วกดเลข 2 ระหว่าง AUTO: ขึ้นคำบอกมานาไม่พอ และ AUTO ไม่หยุด", told && !!(await autoOn(page)), { mp: mpAt6n, notices: said.slice(-4) });

  // a7 เดินเองยังหยุด
  const stops = {};
  const restart = async () => {
    await clickIn(page, '[data-hunt="toggle"]');
    return waitFor("AUTO เริ่มอีกครั้ง", () => autoOn(page), 5_000).catch(() => false);
  };
  await page.press(...KEY.W, 250);
  await sleep(300);
  stops.w = !(await autoOn(page));
  stops.restart1 = await restart();
  await page.click(ground.x, ground.y, "right");
  await sleep(300);
  stops.right = !(await autoOn(page));
  stops.restart2 = await restart();
  await page.press(...KEY.SHIFT);
  await sleep(300);
  // เจ้าของสั่ง 26 ธ.ค. (G2.16): พุ่งแล้ว AUTO ไม่หยุด
  stops.dashKeeps = !!(await autoOn(page));
  check("a7", "หยุดเมื่อเดินเอง (W คลิกขวา) · พุ่ง (Shift) แล้วไม่หยุด", Object.values(stops).every(Boolean), stops);
}

/** (G5.32 แชมป์ 19 ธ.ค.) คลาสทดลองยิงไกล Mage (a8) และ Archer (a8b) ใช้ข้อตรวจเดียวกัน · Archer ตรวจด้วยว่าท่าที่ออกเป็นลูกศร */
async function ranged(page, kind) {
  const C = kind === "archer" ? { id: "a8b", who: "a", name: "Archer", move: "archer." } : { id: "a8", who: "m", name: "Mage", move: undefined };
  await join(page, C.who, { [kind]: "1" });
  await clickIn(page, '[data-hunt="toggle"]');
  await waitFor(`AUTO เริ่ม (${C.name})`, () => autoOn(page), 8_000);
  await waitFor(`${C.name} ยิงเอง`, async () => ((await ownSwings(page)) ?? []).length > 0, 40_000);
  const stayed = [];
  await page.press(...KEY.ONE);
  await sleep(600);
  stayed.push(await autoOn(page));
  await page.click(ground.x, ground.y, "left");
  await sleep(600);
  stayed.push(await autoOn(page));
  const mid = (await ownSwings(page)).length;
  const more = await waitFor(`${C.name} ยิงต่อ`, async () => ((await ownSwings(page)) ?? []).length > mid, 15_000).catch(() => false);
  await page.press(...KEY.W, 250);
  await sleep(300);
  const stopped = !(await autoOn(page));
  const moves = [...new Set(await ownSwings(page))];
  const rightMove = !C.move || (moves.length > 0 && moves.every((m) => m.startsWith(C.move)));
  check(C.id, `${C.name} กด Q และคลิกซ้ายระหว่าง AUTO ไม่หยุด · W หยุด${C.move ? " · ยิงเฉพาะท่าของ Archer" : ""}`,
    stayed.every(Boolean) && more && stopped && rightMove, { stayed, more, stopped, moves });
}

async function main() {
  log(`client ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${W}x${H} · ผล ${OUT}`);
  const br = await launch();
  try {
    await warrior(br.page);
    if (!flag("skip-mage")) await ranged(br.page, "mage");
    if (!flag("skip-archer")) await ranged(br.page, "archer");
  } catch (e) {
    check("x", "สคริปต์จบไม่ครบ", false, String(e?.message ?? e));
    await br.page.shot("failed.png").catch(() => undefined);
  } finally {
    check("a9", "ไม่มี error ในหน้าเว็บ", br.page.errors.length === 0, br.page.errors.slice(0, 3));
    await closeChrome(br);
    fs.rmSync(path.join(OUT, "profile"), { recursive: true, force: true });
  }
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  log(failed.length ? `ไม่ผ่าน ${failed.length} ข้อ: ${failed.map((r) => r.id).join(" ")}` : `ผ่านทั้งหมด ${results.length} ข้อ`);
  process.exitCode = failed.length ? 1 : 0;
}

main();
