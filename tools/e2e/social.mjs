// เทสต์เพื่อน คำขอ และโปรไฟล์ 2 หน้าต่าง (G11.16 G11.17 G11.19 G11.20 G11.21) · เจ้าของไฟล์: แชมป์ ทีม E (17 ธ.ค. 2026)
//
// เปิด Chrome headless 2 ตัว (ก ข แยกโปรไฟล์ ปิดเสียง --mute-audio และ ?mute=1) คุมผ่าน DevTools protocol แบบ party.mjs (ส่วนตัวช่วยคัดมาจากไฟล์นั้น)
// กดปุ่มและพิมพ์ด้วยเมาส์/คีย์บอร์ดจริง (ข้อ 13 ส่งคำขอรหัสเดิมซ้ำผ่าน link โดยตั้งใจ)
//   1. สองคนเข้าทุ่งเห็นกัน                     8. ข เดินเข้าเมือง ก เห็นพื้นที่เปลี่ยน ไม่หลุดออฟไลน์ระหว่างข้ามแมพ
//   2. ก กด O เปิดแผง แผงอยู่ในจอ                 9. ข ปิดหน้า ก เห็นออฟไลน์+เห็นล่าสุด · ข เปิดใหม่ ออนไลน์
//   3. ก ส่งคำขอจากช่องค้นหา ข เห็นป้าย 1        10. ลบเพื่อนพร้อมกล่องยืนยันชื่อ ลบสองฝั่ง
//   4. ข ตอบรับ เพื่อนสองฝั่ง เห็นพื้นที่          11. ส่งใหม่แล้วยกเลิก
//   5. ดาวคนโปรดแยกรายคน                        12. ส่งใหม่ ข ปฏิเสธ
//   6. ดูโปรไฟล์จากเมนู Esc ปิด                   13. รหัสเดิมส่งซ้ำได้ผลเดียว
//   7. ชวนเข้าปาร์ตี้จากแถวเพื่อน ข เข้าร่วม        14. ชื่อที่ไม่มีจริง = ไม่พบ · Esc ปิดแผง
//  (G11.39 G11.31) 15. เมนูชื่อในแชต: ดูโปรไฟล์ (ไม่มีเพิ่มเพื่อนเพราะคำขอค้าง) → กระซิบจากโปรไฟล์ ข ได้รับ
//   16. ก บล็อก ข จากเมนูชื่อ · แท็บบล็อกมี ข · ข้อความโลกของ ข ไม่ถึง ก · ข เพิ่มเพื่อนจากเมนูชื่อ = ไม่สำเร็จ
//   17. ก เปิดหน้าใหม่ แท็บบล็อกยังมี ข (จากเซิร์ฟเวอร์) · ปลดจากแท็บบล็อก · ข เพิ่มเพื่อน = เป็นเพื่อน
//       · ก บล็อกจาก ··· เพื่อนยังเป็นเพื่อน ข ไม่เห็นพื้นที่ ก · ปลดแล้วเห็นอีก
//   บล็อกอยู่หลังเซิร์ฟเวอร์เริ่มใหม่ ตรวจในเทสต์ packages/server/test/chat/chat-blocks-saved.test.ts
//   (G11.40) ข้อ 15–16 ตรวจเมนูชื่ออยู่ในจอและอยู่ชั้นบนสุด ทั้งกลางเมนูและตรงที่ทับบรรทัดคำแนะนำปุ่ม (elementFromPoint)
//  (G18.26) 18. ข ปิดหน้าแล้วเปิดใหม่ทันที (ไม่รอออฟไลน์) เข้าเกมได้ภายใน 15 วินาที
//   19. ข เปิดแท็บที่สองตัวละครเดิม (Chrome เดียวกัน = playerKey เดียวกัน) แท็บใหม่เข้าเกม แท็บเก่าหยุดที่ moved ไม่แย่งคืน
//
// ต้องมีเซิร์ฟเวอร์ทดสอบและหน้าเว็บ vite dev รันอยู่ก่อน (ห้ามใช้พอร์ต 2567/5173 ของเจ้าของ):
//   node --import tsx tools/e2e/test-server.mts --port 2801 --save <ไฟล์ทิ้งได้.sqlite>
//   npm run dev -w @upclass/client -- --port 5301 --strictPort
//   node --import tsx tools/e2e/social.mjs --client http://localhost:5301 --port 2801 [--size 1366x768] [--out <โฟลเดอร์>]
// ผล: ตารางบนจอ + results.md/results.json + ภาพหน้าจอในโฟลเดอร์ผล · exit 0 = ผ่านทุกข้อ 1 = มีข้อไม่ผ่าน 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { MEADOW_01 } = await import("@upclass/shared/data/maps.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { compileCollision } = await import("@upclass/shared/rules/collision.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2801"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const BOOT_MS = Number(opt("boot-timeout", "150")) * 1000;
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], auto: [] }[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-social-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `เพื่อนก-${RUN}`, b: `เพื่อนข-${RUN}` };
if (GAME_PORT === 2567 || /:5173$/.test(CLIENT)) {
  console.error("พอร์ต 2567/5173 เป็นของเจ้าของ ใช้พอร์ตทดสอบอื่น");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ]
    .filter(Boolean)
    .find((p) => fs.existsSync(p));
}

/** vite บน Windows ฟังเฉพาะ [::1] (localhost แบบ IPv6) · เซิร์ฟเวอร์เกมฟังทุกที่อยู่ จึงลองทั้งสองแบบ */
async function portOpen(port) {
  return (await portOpenAt(port, "127.0.0.1")) || (await portOpenAt(port, "::1"));
}

function portOpenAt(port, host) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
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

// ---------- Chrome + DevTools protocol (แบบเดียวกับ two-players.mjs ย่อเหลือที่ใช้) ----------
class Page {
  constructor(label, ws) {
    this.label = label;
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

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 20_000);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${this.label}: ${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${this.label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result?.value;
  }

  async view() {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval("globalThis.__upclass ? globalThis.__upclass.view() : undefined").catch(() => undefined);
      if (v) return v;
      await sleep(100);
    }
    return undefined;
  }

  party() {
    return this.eval("globalThis.__upclass?.party?.debug() ?? null").catch(() => null);
  }

  social() {
    return this.eval("globalThis.__upclass?.social?.debug() ?? null").catch(() => null);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyO: 79, Escape: 27 };
    const key = code === "Escape" ? "Escape" : code.slice(3).toLowerCase();
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  async key(code, ms = 80) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  async click(x, y, button = "left") {
    const buttons = button === "left" ? 1 : 2;
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, buttons, clickCount: 1 });
    await sleep(40);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, buttons: 0, clickCount: 1 });
  }

  /** จุดกลางของปุ่มที่มองเห็น (selector + ข้อความที่มี) · ไม่พบ = undefined */
  where(selector, text) {
    return this.eval(`(() => {
      const want = ${JSON.stringify(text ?? "")};
      for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || el.closest("[hidden]")) continue;
        if (want && !(el.textContent || el.getAttribute("aria-label") || "").includes(want)) continue;
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      return null;
    })()`);
  }

  /** กดปุ่มจริงด้วยเมาส์ · รอปุ่มขึ้นจอสูงสุด timeoutMs */
  async press(selector, text, timeoutMs = 6_000) {
    const p = await waitFor(`${this.label} ปุ่ม ${selector} ${text ?? ""}`, () => this.where(selector, text), timeoutMs, 150);
    await this.click(p.x, p.y);
    return p;
  }

  async type(text) {
    await this.send("Input.insertText", { text });
  }

  async shot(name) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      shots.push(file);
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

async function launch(label, chrome) {
  const debugPort = await freePort();
  const profile = path.join(OUT, `profile-${label}`);
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${profile}`,
      `--window-size=${W},${H}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--hide-scrollbars",
      ...GL_FLAGS,
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch {
      /* ยังไม่พร้อม */
    }
  }
  if (!target) throw new Error(`เปิด Chrome (${label}) ไม่ได้`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  return { page, proc, debugPort, exited: new Promise((resolve) => proc.once("exit", resolve)) };
}

/** (G18.26) แท็บที่สองใน Chrome เดียวกัน: โปรไฟล์เดียวกันจึงได้ playerKey เดียวกัน (ป้าย label เดิม = slot และชื่อเดิม) · ปิดด้วย Page.close */
async function secondTab(browser, label) {
  const target = await (await fetch(`http://127.0.0.1:${browser.debugPort}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  return page;
}

/**
 * (G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก อยู่ใน main ตั้งแต่ 56ac56c) ตัวละครใหม่ทุกตัวเจอหน้าตั้งชื่อคลุมเกม
 * เทสต์นี้ไม่ได้ทดสอบหน้านั้น (ดู tools/e2e/name-first-login.mjs): กดยืนยันชื่อที่เติมไว้ (ชื่อจาก ?name=) ทันทีที่หน้าขึ้น แบบ town.mjs
 * ชื่อซ้ำ (ไม่ควรเกิด ชื่อมีเลขรอบ) = เติมเลขท้ายแล้วกดใหม่ · เซิร์ฟเวอร์ที่ยังไม่มี G1.2 ไม่ส่ง หน้าไม่ขึ้น ตัวนี้ไม่ทำอะไร
 */
const AUTO_NAME_JS = `(() => { globalThis.__e2eAutoNamed = 0; setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); globalThis.__e2eAutoNamed += 1; } catch {} }, 150); })()`;

function gameUrl(label, map) {
  const q = new URLSearchParams({ slot: `social-${label}-${RUN}`, name: NAMES[label], mute: "1", port: String(GAME_PORT) });
  if (map) q.set("map", map);
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 200) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

async function open(page, map) {
  await page.send("Page.navigate", { url: gameUrl(page.label, map) });
  await waitFor(`${page.label} หน้าเว็บโหลดเสร็จ`, () => page.eval("!!globalThis.__upclass?.link").catch(() => false), BOOT_MS, 300);
  await waitFor(`${page.label} เข้าห้อง`, async () => {
    const v = await page.view();
    return v?.status === "connected" && v.players.some((p) => p.self) && (!map || v.mapId === map);
  }, 45_000, 300);
  // หน้าตั้งชื่อ (G1.2) ปิดแล้ว: ไม่มีหน้า (hidden) หรือตั้งเสร็จ (done) · ระหว่างนั้นหน้าคลุมเกม กดอะไรไม่ได้
  await waitFor(`${page.label} ผ่านหน้าตั้งชื่อ`, async () => {
    const phase = await page.eval("globalThis.__upclass?.naming?.()?.flow.phase ?? 'hidden'").catch(() => "hidden");
    return phase === "hidden" || phase === "done";
  }, 20_000, 200);
  await waitFor(`${page.label} หน้าจอโหลดปิด`, () => page.eval("!document.querySelector('#arrival:not([hidden]),.map-cover:not([hidden])')"), BOOT_MS, 250);
}

const me = (v) => v?.players.find((p) => p.self);

// ---------- เดินตามทางด้วยปุ่มจริง (ย่อจาก walkTo ของ town.mjs) ----------
// เซิร์ฟเวอร์ให้เข้าได้เฉพาะแมพล่าสุดหรือผ่านประตู (world/entry.ts) เปิด ?map=town-01 เฉย ๆ จะถูกส่งกลับทุ่ง ค จึงเดินเข้าประตูเมืองจริง
const MEADOW = { world: compileCollision(MEADOW_01) };
MEADOW.grid = new RouteGrid(MEADOW.world, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
const snapMeadow = (p) => MEADOW.grid.centerOf(MEADOW.grid.nearestFree(p));
const DIR_KEYS = { x: { "-1": "KeyA", 1: "KeyD" }, y: { "-1": "KeyW", 1: "KeyS" } };
async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}
const predicted = (page) => page.eval("globalThis.__upclass?.predicted?.() ?? null").catch(() => null);

/** เดินในทุ่งไป goal ตามทาง A* · until() คืน true = หยุดทันที · ไม่เข้าใกล้ขึ้นเกิน timeoutMs = ไม่ถึง */
async function walkMeadow(page, goal, stopAt, timeoutMs, until) {
  const held = new Set();
  let follower;
  let progressAt = Date.now();
  let best = Infinity;
  let lastPos;
  let lastMoveAt = Date.now();
  let replans = 0;
  try {
    while (Date.now() - progressAt < timeoutMs) {
      if (until && (await until())) return true;
      const pos = await predicted(page);
      if (!pos) {
        await sleep(80);
        continue;
      }
      const left = dist(goal, pos);
      if (left <= stopAt) return true;
      if (!lastPos || dist(pos, lastPos) > 3) (lastPos = pos), (lastMoveAt = Date.now());
      if (left < best - 16) (best = left), (progressAt = Date.now()), (replans = 0);
      const stuck = Date.now() - lastMoveAt > 1_200;
      if (!follower || follower.done || stuck) {
        if (follower && ++replans > 3) return false;
        const route = findRoute(MEADOW.grid, pos, goal);
        if (!route) return false;
        follower = new RouteFollower(route, 12);
        lastMoveAt = Date.now();
      }
      await setKeys(page, held, follower.done ? eightWay(goal.x - pos.x, goal.y - pos.y) : follower.steer(pos));
      await sleep(30);
    }
    return false;
  } finally {
    await setKeys(page, held, { x: 0, y: 0 });
  }
}

/** เดินจากทุ่งเข้าประตูเมือง (town-gate) จนอยู่ในเมือง */
async function walkIntoTown(page) {
  const gate = MEADOW_01.links.find((l) => l.to === "town-01");
  // เข้าประตูจากฝั่งจุดมาถึง (arrive) · G9.30 ย้ายประตูเมืองไปขอบล่างทุ่ง เข้าจากด้านบน
  const side = Math.sign((gate.arrive?.y ?? gate.y + 1) - gate.y) || 1;
  const inTown = async () => (await page.view())?.mapId === "town-01";
  await walkMeadow(page, snapMeadow({ x: gate.x, y: gate.y + side * (gate.radius + 110) }), 24, 60_000, inTown);
  if (!(await inTown())) await walkMeadow(page, snapMeadow({ x: gate.x, y: gate.y + side * (gate.radius - 10) }), 6, 15_000, inTown);
  if (!(await inTown())) {
    const held = new Set();
    await setKeys(page, held, { x: 0, y: -side });
    await waitFor(`${page.label} เข้าวงประตูเมือง`, inTown, 4_000).catch(() => false);
    await setKeys(page, held, { x: 0, y: 0 });
  }
  return waitFor(`${page.label} ถึงเมือง`, async () => {
    const v = await page.view();
    return v?.status === "connected" && v.mapId === "town-01" && me(v) ? v : undefined;
  }, 30_000);
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- ผล ----------
const results = [];
const shots = [];
function record(no, name, pass, detail) {
  results.push({ no, name, pass: !!pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} ${no}. ${name} · ${detail}`);
}
async function check(no, name, fn) {
  try {
    const r = await fn();
    record(no, name, r.pass, r.detail);
  } catch (err) {
    record(no, name, false, `ผิดพลาด: ${err.message}`);
  }
}


const snapOf = async (page) => (await page.social())?.snapshot ?? null;
const friendOf = (snap, name) => snap?.friends.find((f) => f.name === name);
const has = (list, name) => (list ?? []).some((r) => r.name === name);
const panelRect = `(() => { const p = document.querySelector(".frd-panel"); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: innerWidth, h: innerHeight }; })()`;
const rowSel = (id) => `.frd-row[data-player-id="${id}"]`;
const lastResult = async (page, action) => ((await page.social())?.log ?? []).filter((l) => l.action === action && l.ok !== undefined).at(-1);

/** กด ··· ที่แถวเพื่อนแล้วเลือกเมนู */
async function rowMenu(page, playerId, id) {
  await page.press(`${rowSel(playerId)} .frd-dots`);
  await page.press(`.frd-pop-item[data-id="${id}"]`);
}

/** ส่งคำขอจากช่องค้นหา: พิมพ์ชื่อ → + เพิ่มเพื่อน → ส่งคำขอ */
async function requestByName(page, name) {
  await page.press('.frd-tab[data-tab="all"]');
  await page.eval(`(() => { const i = document.querySelector(".frd-find input"); i.value = ""; i.dispatchEvent(new Event("input")); })()`);
  await page.press(".frd-find input");
  await page.type(name);
  await page.press(".frd-add");
  await waitFor(`${page.label} กล่องเพิ่มเพื่อน`, async () => (await page.social())?.dialog === "add", 4_000);
  await page.press('.frd-dialog[data-kind="add"] .frd-gold');
}

// ---------- แชต (G11.39 G11.31) ตัวช่วยแบบ tools/e2e/chat.mjs ของทีม ค ----------
const chatRead = (page) => page.eval("globalThis.__upclassHud?.chat?.() ?? null");
const chatHas = async (page, text) => ((await chatRead(page))?.lines ?? []).some((l) => l.includes(text));
const enter = async (page) => {
  for (const type of ["keyDown", "keyUp"]) await page.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
};
/** พิมพ์ในช่องแชตแล้วกด Enter จริง (ส่งตามช่องที่เลือกอยู่) */
async function say(page, text) {
  await page.eval(`document.querySelector(".chat-a-input")?.focus()`);
  await page.type(text);
  await enter(page);
  await sleep(100);
}
/** กดชื่อผู้ส่งในบรรทัดล่าสุดที่มีข้อความนี้ → รอเมนูชื่อ · คืนรายการในเมนู */
async function nameMenu(page, text) {
  const p = await waitFor(`${page.label} ชื่อในบรรทัด "${text}"`, () => page.eval(`(() => { const row = [...document.querySelectorAll(".chat-a-row")].reverse().find((r) => r.textContent.includes(${JSON.stringify(text)})); const n = row?.querySelector(".chat-a-name"); if (!n) return null; n.scrollIntoView({ block: "nearest" }); const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`), 8_000);
  await page.click(p.x, p.y);
  await waitFor(`${page.label} เมนูชื่อ`, () => page.where('.chat-a-pop[data-kind="name"]'), 3_000);
  return page.eval(`[...document.querySelectorAll('.chat-a-pop[data-kind="name"] .chat-a-do')].map((b) => b.textContent.trim())`);
}
/** เมนูชื่อแชตอยู่ในจอทั้งเมนู (ไม่ล้นล่าง) */
const menuInside = (page) => page.eval(`(() => { const r = document.querySelector('.chat-a-pop[data-kind="name"]')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth })()`);
/**
 * (G11.40) เมนูชื่อแชตอยู่ชั้นบนสุด: ที่กลางเมนู และกลางส่วนที่ทับบรรทัดคำแนะนำปุ่ม (ถ้าทับ)
 * คำแนะนำไม่รับเมาส์ (pointer-events none) elementFromPoint จึงมองข้าม ตอนตรวจเปิดให้รับชั่วคราวแล้วคืนค่า
 */
const menuOnTop = (page) => page.eval(`(() => {
  const pop = document.querySelector('.chat-a-pop[data-kind="name"]');
  if (!pop) return { ok: false, overlap: false, hits: [] };
  const help = document.querySelector(".ahud-help");
  const r = pop.getBoundingClientRect();
  const pts = [[r.left + r.width / 2, r.top + r.height / 2]];
  const h = help && !help.hidden && help.textContent ? help.getBoundingClientRect() : null;
  const x0 = h ? Math.max(r.left, h.left) : 0, x1 = h ? Math.min(r.right, h.right) : 0;
  const y0 = h ? Math.max(r.top, h.top) : 0, y1 = h ? Math.min(r.bottom, h.bottom) : 0;
  const overlap = x1 - x0 > 2 && y1 - y0 > 2;
  if (overlap) pts.push([(x0 + x1) / 2, (y0 + y1) / 2]);
  const old = help ? help.style.pointerEvents : "";
  if (help) help.style.pointerEvents = "auto";
  try {
    const hits = pts.map(([x, y]) => pop.contains(document.elementFromPoint(x, y)));
    return { ok: hits.every(Boolean), overlap, hits };
  } finally {
    if (help) help.style.pointerEvents = old;
  }
})()`);
const onTopText = (t) => `บนสุด ${t.ok ? "ใช่" : "ไม่"} (ทับคำแนะนำ ${t.overlap ? "ใช่" : "ไม่"})`;
/** เปิดแผงเพื่อน (ถ้ายังปิด) ไปแท็บบล็อก · คืนชื่อในแท็บ */
async function blockedTab(page) {
  if (!(await page.social())?.panelOpen) await page.key("KeyO");
  await page.press('.frd-tab[data-tab="blocked"]');
  await sleep(300);
  return page.eval(`[...document.querySelectorAll(".frd-blocked .frd-muted strong")].map((n) => n.textContent)`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome");
    process.exit(2);
  }
  const clientPort = Number(new URL(CLIENT).port || 80);
  if (!(await portOpen(GAME_PORT)) || !(await portOpen(clientPort))) {
    console.error(`ไม่มีเซิร์ฟเวอร์ทดสอบที่ ${GAME_PORT} หรือหน้าเว็บที่ ${CLIENT}`);
    process.exit(2);
  }
  log(`ผลและภาพ: ${OUT} · ขนาด ${W}x${H} · ชื่อ ${Object.values(NAMES).join(" / ")}`);
  const browsers = [];
  let idA, idB;
  try {
    for (const label of ["a", "b"]) browsers.push(await launch(label, chrome));
    const [a, b] = browsers.map((x) => x.page);

    // ---------- 1 ----------
    await check(1, "สองคนเข้าทุ่งเห็นกัน", async () => {
      await Promise.all([open(a), open(b)]);
      const ok = await waitFor("เห็นกันครบ", async () => {
        const vs = await Promise.all([a.view(), b.view()]);
        return vs.every((v) => Object.values(NAMES).every((n) => v?.players.some((p) => p.name === n && !p.disconnected))) ? vs : undefined;
      }, 20_000).catch(() => undefined);
      idA = me(ok?.[0])?.id;
      idB = me(ok?.[1])?.id;
      return { pass: !!ok && !!idA && !!idB, detail: ok ? `แมพ ${ok.map((v) => v.mapId).join("/")}` : "ไม่เห็นกันครบ" };
    });

    // ---------- 2 ----------
    await check(2, "ก กดปุ่ม O เปิดรายชื่อเพื่อน · แผงอยู่ในจอ ยังไม่มีเพื่อน", async () => {
      await a.key("KeyO");
      const open1 = await waitFor("ก แผงเพื่อนเปิด", async () => (await a.social())?.panelOpen, 4_000).catch(() => false);
      const rect = await a.eval(panelRect);
      const inside = rect && rect.left >= 0 && rect.top >= 0 && rect.right <= rect.w + 0.5 && rect.bottom <= rect.h + 0.5;
      const empty = await a.where(".frd-empty");
      // ปุ่ม + เพิ่มเพื่อน อยู่ในแผงทั้งปุ่ม (เคยล้นขอบขวา 17 ธ.ค.)
      const addInside = await a.eval(`(() => { const p = document.querySelector(".frd-panel").getBoundingClientRect(); const b = document.querySelector(".frd-add").getBoundingClientRect(); return b.width > 0 && b.left >= p.left && b.right <= p.right - 4; })()`);
      await a.shot("02-panel-empty");
      return { pass: open1 && inside && !!empty && addInside, detail: `ปุ่มเพิ่มเพื่อนอยู่ในแผง ${addInside ? "ใช่" : "ไม่"} · เปิด ${open1 ? "ใช่" : "ไม่"} · กล่อง ${rect ? `${Math.round(rect.left)},${Math.round(rect.top)}–${Math.round(rect.right)},${Math.round(rect.bottom)} ในจอ ${rect.w}x${rect.h}` : "ไม่เห็น"}` };
    });

    // ---------- 3 ----------
    await check(3, "ก พิมพ์ชื่อ ข → เพิ่มเพื่อน → ยืนยันส่งคำขอ · ข เห็นคำขอเข้า (ป้ายแท็บ 1)", async () => {
      await requestByName(a, NAMES.b);
      const addTyped = await a.eval(`(() => { const p = document.querySelector(".frd-panel").getBoundingClientRect(); const b = document.querySelector(".frd-add").getBoundingClientRect(); return b.right <= p.right - 4; })()`);
      const sa = await waitFor("ก เห็นคำขอที่ส่ง", async () => {
        const s = await snapOf(a);
        return has(s?.outgoing, NAMES.b) ? s : undefined;
      }, 6_000);
      const sb = await waitFor("ข เห็นคำขอเข้า", async () => {
        const s = await snapOf(b);
        return has(s?.incoming, NAMES.a) ? s : undefined;
      }, 6_000);
      const r = await lastResult(a, "request");
      const event = ((await b.social())?.events ?? []).some((e) => e.kind === "request-in" && e.name === NAMES.a);
      await b.key("KeyO");
      await waitFor("ข แผงเพื่อนเปิด", async () => (await b.social())?.panelOpen, 4_000);
      const badge = await b.eval(`document.querySelector(".frd-tab[data-tab=requests] .frd-badge")?.textContent ?? ""`);
      await b.shot("03-badge");
      return { pass: !!sa && !!sb && r?.ok && event && badge === "1" && addTyped, detail: `ปุ่มเพิ่มเพื่อนในแผงหลังพิมพ์ ${addTyped ? "ใช่" : "ไม่"} · ผล ${r?.ok ? "สำเร็จ" : r?.reason} · ข ได้แจ้ง ${event ? "ใช่" : "ไม่"} · ป้าย "${badge}"` };
    });

    // ---------- 4 ----------
    await check(4, "ข เปิดแท็บคำขอ กดตอบรับ · เป็นเพื่อนสองฝั่ง ออนไลน์ เห็นพื้นที่ ไม่แสดงเซิร์ฟ/CH", async () => {
      await b.press('.frd-tab[data-tab="requests"]');
      await b.shot("04a-requests");
      await b.press('.frd-request[data-dir="in"] .frd-gold');
      const both = await waitFor("เพื่อนสองฝั่ง", async () => {
        const [sa, sb] = await Promise.all([snapOf(a), snapOf(b)]);
        return friendOf(sa, NAMES.b)?.online && friendOf(sb, NAMES.a)?.online ? [sa, sb] : undefined;
      }, 6_000);
      await b.press('.frd-tab[data-tab="all"]');
      await sleep(400);
      const area = await a.eval(`document.querySelector('${rowSel(idB)} .frd-area')?.textContent ?? ""`);
      const realm = await a.eval(`!!document.querySelector('${rowSel(idB)} .frd-realm')`);
      const badge = await b.eval(`document.querySelector(".frd-tab[data-tab=requests] .frd-badge")?.hidden ?? true`);
      await a.shot("04b-friends");
      await b.key("KeyO"); // ข ปิดแผง (การ์ดเชิญปาร์ตี้ข้อ 7 อยู่กลางบน ไม่ให้แผงบัง)
      const fb = friendOf(both[0], NAMES.b);
      return { pass: !!both && !!area && fb.mapId === "meadow-01" && !realm && badge, detail: `ก เห็น ข ที่ ${fb.mapId} ("${area}") · เซิร์ฟ/CH ${realm ? "แสดง" : "ซ่อน"} · ป้ายคำขอหาย ${badge ? "ใช่" : "ไม่"}` };
    });

    // ---------- 5 ----------
    await check(5, "ก ··· → เพิ่มในคนโปรด · ดาวของ ก เท่านั้น · แท็บคนโปรดมี ข", async () => {
      await rowMenu(a, idB, "star");
      const starred = await waitFor("ก ดาว ข", async () => friendOf(await snapOf(a), NAMES.b)?.favorite, 6_000).catch(() => false);
      const other = friendOf(await snapOf(b), NAMES.a)?.favorite;
      await a.press('.frd-tab[data-tab="favorite"]');
      await sleep(300);
      const inFav = await a.where(rowSel(idB));
      await a.shot("05-favorite");
      await a.press('.frd-tab[data-tab="all"]');
      return { pass: starred && other === false && !!inFav, detail: `ก ดาว ${starred ? "ใช่" : "ไม่"} · ข ดาว ก ${other ? "ใช่ (ผิด)" : "ไม่"} · แท็บคนโปรด ${inFav ? "มี ข" : "ไม่มี"}` };
    });

    // ---------- 6 ----------
    await check(6, "ก ··· → ดูโปรไฟล์ ข · ชื่อ ออนไลน์ เป็นเพื่อนแล้ว · Esc ปิด", async () => {
      await rowMenu(a, idB, "profile");
      const p = await waitFor("ก โปรไฟล์ ข", async () => {
        const s = await a.social();
        return s?.profile && s.profile !== "loading" ? s.profile : undefined;
      }, 6_000);
      const pill = await a.eval(`document.querySelector(".frd-profile .frd-pill")?.textContent ?? ""`);
      const btn = await a.eval(`[...document.querySelectorAll(".frd-profile-foot button")].map((b) => b.textContent + (b.disabled ? "(ปิด)" : "")).join(" / ")`);
      await a.shot("06-profile");
      await a.key("Escape");
      const closed = await waitFor("ก ปิดโปรไฟล์", async () => (await a.social())?.profile === null, 3_000).catch(() => false);
      const panelStill = (await a.social())?.panelOpen;
      return { pass: p.name === NAMES.b && p.relation === "friend" && p.online === true && pill.includes("ออนไลน์") && closed && panelStill, detail: `${p.name} · ${p.relation} · "${pill}" · ปุ่ม ${btn} · Esc ปิดโปรไฟล์ ${closed ? "ใช่" : "ไม่"} แผงยังเปิด ${panelStill ? "ใช่" : "ไม่"}` };
    });

    // ---------- 7 ----------
    await check(7, "ก กดปุ่มชวนที่แถว ข → ยืนยัน · ข เห็นการ์ดเชิญ กดเข้าร่วม · ปุ่มชวนที่แถวปิด", async () => {
      await a.press(`${rowSel(idB)} .frd-em`, "เชิญเข้าปาร์ตี้");
      await waitFor("ก กล่องเชิญ", async () => (await a.social())?.dialog === "invite", 4_000);
      await a.shot("07a-invite-confirm");
      await a.press('.frd-dialog[data-kind="invite"] .frd-gold');
      await waitFor("ข เห็นการ์ดเชิญ", () => b.where(".pty-invite-card .pty-gold"), 8_000);
      await b.press(".pty-invite-card .pty-gold");
      const party = await waitFor("ปาร์ตี้ 2 คน", async () => {
        const v = (await a.party())?.view;
        return v?.members.length === 2 ? v : undefined;
      }, 8_000);
      await sleep(400);
      const disabled = await a.eval(`[...document.querySelectorAll('${rowSel(idB)} .frd-em')].find((b) => (b.getAttribute("aria-label") || "").includes("เชิญ"))?.disabled ?? false`);
      return { pass: !!party && disabled, detail: `สมาชิก ${party.members.map((m) => m.name).join(", ")} · ปุ่มชวนปิด ${disabled ? "ใช่" : "ไม่"}` };
    });

    // ---------- 8 ----------
    await check(8, "ข เดินเข้าประตูเมือง · ก เห็นพื้นที่ ข เปลี่ยนเป็นเมือง ไม่หลุดเป็นออฟไลน์ระหว่างข้ามแมพ", async () => {
      let walking = true;
      const seen = new Set();
      const sampler = (async () => {
        while (walking) {
          const f = friendOf(await snapOf(a), NAMES.b);
          if (f) seen.add(f.online ? `on:${f.mapId ?? "-"}` : "off");
          await sleep(250);
        }
      })();
      await walkIntoTown(b);
      const town = await waitFor("ก เห็น ข ในเมือง", async () => {
        const f = friendOf(await snapOf(a), NAMES.b);
        return f?.online && f.mapId === "town-01" ? f : undefined;
      }, 12_000).catch(() => undefined);
      walking = false;
      await sampler;
      const area = await a.eval(`document.querySelector('${rowSel(idB)} .frd-area')?.textContent ?? ""`);
      await a.shot("08-moved");
      return { pass: !!town && !seen.has("off"), detail: `สถานะที่ ก เห็นระหว่างทาง ${[...seen].join(" → ")} · แถว "${area}"` };
    });

    // ---------- 9 ----------
    await check(9, "ข ปิดหน้าเกม · ก เห็น ข ออฟไลน์พร้อมเวลาเห็นล่าสุด · ข เปิดใหม่ ออนไลน์ รายชื่อกลับมาครบ", async () => {
      await b.send("Page.navigate", { url: "about:blank" });
      // (G18.22) งบ 30 วินาที: ปิดหน้าตอนเครื่องหนักซ็อกเก็ตอาจไม่ปิดเรียบร้อย เซิร์ฟเวอร์รู้จากปิงไม่ตอบ (3 วินาที × 2 ≈ 6–9 วินาที)
      // + เผื่อย้ายแมพ FRIENDS.travelGraceMs 8 วินาที + รอบส่ง syncMs 1 วินาที ≈ 15–18 วินาทีก่อนเครื่องช้า · 20 วินาทีเดิมตึงเกิน
      const off = await waitFor("ก เห็น ข ออฟไลน์", async () => {
        const f = friendOf(await snapOf(a), NAMES.b);
        return f && !f.online ? f : undefined;
      }, 30_000).catch(() => undefined);
      await sleep(400);
      const ago = await a.eval(`document.querySelector('${rowSel(idB)} .frd-ago')?.textContent ?? ""`);
      await a.shot("09a-offline");
      await open(b);
      const back = await waitFor("ก เห็น ข ออนไลน์อีกครั้ง", async () => friendOf(await snapOf(a), NAMES.b)?.online, 15_000).catch(() => false);
      const mine = await waitFor("ข ได้รายชื่อหลังเปิดใหม่", async () => friendOf(await snapOf(b), NAMES.a), 8_000).catch(() => undefined);
      return {
        pass: !!off && !!off.lastSeenAt && off.mapId === undefined && !!ago && back && !!mine,
        detail: `ออฟไลน์ ${off ? "ใช่" : "ไม่"} เห็นล่าสุด "${ago}" ซ่อนพื้นที่ ${off?.mapId === undefined ? "ใช่" : "ไม่"} · กลับมาออนไลน์ ${back ? "ใช่" : "ไม่"} · ข เห็น ก ${mine ? `ใช่ (ออนไลน์ ${mine.online})` : "ไม่"}`,
      };
    });

    // ---------- 10 ----------
    await check(10, "ก ··· → ลบเพื่อน → ยืนยันชื่อ · ลบสองฝั่งพร้อมดาว", async () => {
      await rowMenu(a, idB, "remove");
      await waitFor("ก กล่องลบ", async () => (await a.social())?.dialog === "remove", 4_000);
      const ask = await a.eval(`document.querySelector(".frd-dialog .frd-ask")?.textContent ?? ""`);
      await a.shot("10-remove-confirm");
      await a.press('.frd-dialog[data-kind="remove"] .frd-red');
      const gone = await waitFor("ลบสองฝั่ง", async () => {
        const [sa, sb] = await Promise.all([snapOf(a), snapOf(b)]);
        return !friendOf(sa, NAMES.b) && !friendOf(sb, NAMES.a) ? true : undefined;
      }, 6_000).catch(() => false);
      return { pass: gone && ask.includes(NAMES.b), detail: `กล่องถาม "${ask}" · ลบสองฝั่ง ${gone ? "ใช่" : "ไม่"}` };
    });

    // ---------- 11 ----------
    await check(11, "ก ส่งคำขอใหม่ แล้วกดยกเลิกในแท็บคำขอ · ข ไม่มีคำขอค้าง", async () => {
      await requestByName(a, NAMES.b);
      await waitFor("ข เห็นคำขอเข้า", async () => has((await snapOf(b))?.incoming, NAMES.a), 6_000);
      await a.press('.frd-tab[data-tab="requests"]');
      await a.press('.frd-request[data-dir="out"] .frd-light');
      const clear = await waitFor("คำขอหายสองฝั่ง", async () => {
        const [sa, sb] = await Promise.all([snapOf(a), snapOf(b)]);
        return !has(sa?.outgoing, NAMES.b) && !has(sb?.incoming, NAMES.a) ? true : undefined;
      }, 6_000).catch(() => false);
      return { pass: clear, detail: `ยกเลิกแล้วหายสองฝั่ง ${clear ? "ใช่" : "ไม่"} · ผล ${(await lastResult(a, "cancel"))?.ok ? "สำเร็จ" : "ไม่"}` };
    });

    // ---------- 12 ----------
    await check(12, "ก ส่งคำขอ ข กดปฏิเสธ · ไม่เป็นเพื่อน คำขอหาย", async () => {
      await requestByName(a, NAMES.b);
      await waitFor("ข เห็นคำขอเข้า", async () => has((await snapOf(b))?.incoming, NAMES.a), 6_000);
      if (!(await b.social())?.panelOpen) await b.key("KeyO");
      await waitFor("ข แผงเพื่อนเปิด", async () => (await b.social())?.panelOpen, 4_000);
      await b.press('.frd-tab[data-tab="requests"]');
      await b.press('.frd-request[data-dir="in"] .frd-light');
      const clear = await waitFor("ปฏิเสธแล้ว", async () => {
        const [sa, sb] = await Promise.all([snapOf(a), snapOf(b)]);
        return !has(sa?.outgoing, NAMES.b) && !has(sb?.incoming, NAMES.a) && !friendOf(sa, NAMES.b) ? true : undefined;
      }, 6_000).catch(() => false);
      await b.shot("12-declined");
      return { pass: clear, detail: `คำขอหายและไม่เป็นเพื่อน ${clear ? "ใช่" : "ไม่"} · ผล ${(await lastResult(b, "decline"))?.ok ? "สำเร็จ" : "ไม่"}` };
    });

    // ---------- 13 ----------
    await check(13, "คำขอรหัสเดิมส่งซ้ำ 2 ครั้ง · ได้ผลเดียวกัน คำขอไม่ซ้อน", async () => {
      const body = JSON.stringify({ requestId: `dup-${RUN}`, action: "request", targetId: idB });
      await a.eval(`__upclass.link.sendFriend(${body})`);
      await a.eval(`__upclass.link.sendFriend(${body})`);
      const got = await waitFor("ผลสองครั้ง", async () => {
        const l = ((await a.social())?.log ?? []).filter((x) => x.requestId === `dup-${RUN}` && x.ok !== undefined);
        return l.length >= 2 ? l : undefined;
      }, 6_000).catch(() => []);
      await sleep(600);
      const count = ((await snapOf(b))?.incoming ?? []).filter((r) => r.name === NAMES.a).length;
      return { pass: got.length === 2 && got.every((x) => x.ok) && count === 1, detail: `ผล ${got.map((x) => (x.ok ? "สำเร็จ" : x.reason)).join(" / ")} · คำขอที่ ข ${count}` };
    });

    // ---------- 14 ----------
    await check(14, "ชื่อที่ไม่มีจริง · แจ้งไม่พบ ไม่สร้างคำขอ", async () => {
      await requestByName(a, `ไม่มีชื่อนี้-${RUN}`);
      const r = await waitFor("ผลไม่พบ", async () => {
        const x = await lastResult(a, "request");
        return x?.reason === "not-found" ? x : undefined;
      }, 6_000).catch(() => undefined);
      const out = ((await snapOf(a))?.outgoing ?? []).length;
      await a.shot("14-not-found");
      await a.key("Escape");
      const closed = !(await a.social())?.panelOpen;
      return { pass: !!r && out === 1 && closed, detail: `ผล ${r?.reason ?? "ไม่มี"} · คำขอค้างของ ก ${out} (จากข้อ 13) · Esc ปิดแผง ${closed ? "ใช่" : "ไม่"}` };
    });

    // ---------- 15 ----------
    const HELLO = `ทักจาก ข ${RUN}`;
    const SECRET = `กระซิบจากโปรไฟล์ ${RUN}`;
    await check(15, "ก กดชื่อ ข ในแชต · เมนูมีดูโปรไฟล์ ไม่มีเพิ่มเพื่อน (คำขอค้าง) · ดูโปรไฟล์ → กระซิบ · ข ได้รับในแท็บส่วนตัว", async () => {
      await say(b, HELLO);
      await waitFor("ก เห็นข้อความ ข", () => chatHas(a, HELLO), 8_000);
      const items = await nameMenu(a, HELLO);
      const inside = await menuInside(a);
      const top = await menuOnTop(a);
      const inParty = !!(await a.party())?.view?.members.some((m) => m.playerId === idB);
      await a.shot("15a-chat-name-menu");
      await a.press('.chat-a-pop[data-kind="name"] .chat-a-do', "ดูโปรไฟล์");
      const p = await waitFor("ก โปรไฟล์ ข จากแชต", async () => {
        const s = await a.social();
        return s?.profile && s.profile !== "loading" ? s.profile : undefined;
      }, 6_000);
      await a.press(".frd-profile-foot button", "กระซิบ");
      const w = await waitFor("ก แท็บส่วนตัวถึง ข", async () => {
        const c = await chatRead(a);
        return c?.tab === "whisper" && c.peer === NAMES.b ? c : undefined;
      }, 4_000).catch(() => undefined);
      await say(a, SECRET);
      await b.press(".chat-a-tab", "ส่วนตัว");
      const got = await waitFor("ข ได้กระซิบ", () => chatHas(b, SECRET), 8_000).catch(() => false);
      await a.shot("15b-whisper-from-profile");
      await b.shot("15c-whisper-received");
      await a.key("Escape");
      await a.key("Escape");
      const want = ["ดูโปรไฟล์", ...(inParty ? [] : ["เชิญเข้าปาร์ตี้"])];
      const menuOk = want.every((x) => items.includes(x)) && !items.includes("เพิ่มเพื่อน") && (inParty ? !items.includes("เชิญเข้าปาร์ตี้") : true);
      return { pass: menuOk && inside && top.ok && p.name === NAMES.b && !!w && got, detail: `เมนู [${items.join(", ")}] (ปาร์ตี้เดียวกัน ${inParty ? "ใช่" : "ไม่"}) อยู่ในจอ ${inside ? "ใช่" : "ไม่"} ${onTopText(top)} · โปรไฟล์ ${p.name} · แท็บ ${w?.tab ?? "ไม่เปลี่ยน"} ถึง ${w?.peer ?? "-"} · ข ได้รับ ${got ? "ใช่" : "ไม่"}` };
    });

    // ---------- 16 ----------
    const AFTER_BLOCK = `หลังบล็อก ${RUN}`;
    await check(16, "ก บล็อก ข จากเมนูชื่อ (ยืนยัน) · แท็บบล็อกมี ข · ข้อความโลก ข ไม่ถึง ก · ข เพิ่มเพื่อนจากเมนูชื่อ = ไม่สำเร็จ", async () => {
      await a.press(".chat-a-tab", "ทั้งหมด"); // ข้อ 15 กระซิบแล้วแชต ก อยู่แท็บส่วนตัว
      await nameMenu(a, HELLO);
      await a.press('.chat-a-pop[data-kind="name"] .chat-a-do', "บล็อก");
      await waitFor("ก กล่องยืนยันบล็อก", () => a.where('.chat-a-layer[data-kind="block"]'), 3_000);
      await a.press(".chat-a-btn.red", `บล็อก ${NAMES.b}`);
      const saved = await waitFor("ก รายชื่อบล็อกจากเซิร์ฟเวอร์", async () => ((await chatRead(a))?.blocked ?? []).includes(NAMES.b), 6_000).catch(() => false);
      const tab = await blockedTab(a);
      await a.shot("16a-blocked-tab");
      await a.key("Escape");
      await b.press(".chat-a-tab", "ทั้งหมด");
      await say(b, AFTER_BLOCK);
      await sleep(1_200);
      const leaked = await chatHas(a, AFTER_BLOCK);
      await b.press(".chat-a-tab", "ส่วนตัว");
      const items = await nameMenu(b, SECRET);
      const inside = await menuInside(b);
      const top = await menuOnTop(b);
      await b.shot("16c-name-menu-b");
      await b.press('.chat-a-pop[data-kind="name"] .chat-a-do', "เพิ่มเพื่อน");
      await waitFor("ข กล่องเพิ่มเพื่อน", async () => (await b.social())?.dialog === "add", 4_000);
      await b.press('.frd-dialog[data-kind="add"] .frd-gold');
      const r = await waitFor("ข ผลคำขอ", () => lastResult(b, "request"), 6_000).catch(() => undefined);
      await b.shot("16b-request-blocked");
      return { pass: saved && inside && top.ok && tab.includes(NAMES.b) && !leaked && items.includes("เพิ่มเพื่อน") && r?.ok === false && r.reason === "unavailable", detail: `รายชื่อบล็อก ${saved ? "มี ข" : "ไม่มี"} · แท็บบล็อก [${tab.join(", ")}] · ข้อความหลังบล็อกถึง ก ${leaked ? "ใช่ (ผิด)" : "ไม่"} · เมนู ข [${items.join(", ")}] อยู่ในจอ ${inside ? "ใช่" : "ไม่"} ${onTopText(top)} · คำขอ ${r ? (r.ok ? "สำเร็จ (ผิด)" : r.reason) : "ไม่มีผล"}` };
    });

    // ---------- 17 ----------
    const AFTER_UNBLOCK = `หลังปลด ${RUN}`;
    await check(17, "ก เปิดหน้าใหม่ แท็บบล็อกยังมี ข · ปลดจากแท็บ · ข เพิ่มเพื่อน = เป็นเพื่อน · บล็อกจาก ··· ยังเป็นเพื่อนแต่ ข ไม่เห็นพื้นที่ · ปลดแล้วเห็นอีก", async () => {
      await open(a);
      await waitFor("ก รายชื่อบล็อกหลังเปิดใหม่", async () => ((await chatRead(a))?.blocked ?? []).includes(NAMES.b), 8_000);
      const tab = await blockedTab(a);
      await a.shot("17a-blocked-after-reload");
      await a.press(".frd-blocked .frd-light", "ปลดบล็อก");
      const cleared = await waitFor("ก ปลดแล้ว", async () => ((await chatRead(a))?.blocked ?? []).length === 0, 6_000).catch(() => false);
      await b.press(".chat-a-tab", "ทั้งหมด");
      await say(b, AFTER_UNBLOCK);
      const back = await waitFor("ก เห็นข้อความหลังปลด", () => chatHas(a, AFTER_UNBLOCK), 8_000).catch(() => false);
      await b.press(".chat-a-tab", "ส่วนตัว");
      await nameMenu(b, SECRET);
      await b.press('.chat-a-pop[data-kind="name"] .chat-a-do', "เพิ่มเพื่อน");
      await waitFor("ข กล่องเพิ่มเพื่อน", async () => (await b.social())?.dialog === "add", 4_000);
      await b.press('.frd-dialog[data-kind="add"] .frd-gold');
      const friends = await waitFor("เป็นเพื่อนกัน", async () => friendOf(await snapOf(b), NAMES.a)?.mapId && friendOf(await snapOf(a), NAMES.b), 8_000).catch(() => undefined);
      await b.press(".chat-a-tab", "ทั้งหมด");
      await a.press('.frd-tab[data-tab="all"]');
      await rowMenu(a, idB, "block");
      const hidden = await waitFor("ข ไม่เห็นพื้นที่ ก", async () => {
        const f = friendOf(await snapOf(b), NAMES.a);
        return f && f.online && f.mapId === undefined ? f : undefined;
      }, 8_000).catch(() => undefined);
      await a.shot("17b-friend-blocked");
      await rowMenu(a, idB, "unblock");
      const seen = await waitFor("ข เห็นพื้นที่ ก อีก", async () => friendOf(await snapOf(b), NAMES.a)?.mapId, 8_000).catch(() => undefined);
      await a.key("Escape");
      return { pass: tab.includes(NAMES.b) && cleared && back && !!friends && !!hidden && !!seen, detail: `แท็บบล็อกหลังเปิดใหม่ [${tab.join(", ")}] · ปลด ${cleared ? "ใช่" : "ไม่"} · ข้อความกลับมา ${back ? "ใช่" : "ไม่"} · เป็นเพื่อน ${friends ? "ใช่" : "ไม่"} · บล็อกแล้วยังเป็นเพื่อนและซ่อนพื้นที่ ${hidden ? "ใช่" : "ไม่"} · ปลดแล้วเห็น ${seen ?? "ไม่"}` };
    });

    // ---------- 18 ----------
    // (G18.26) เซิร์ฟเวอร์ให้หน้าใหม่รับช่วงทันทีแม้ซ็อกเก็ตเก่ายังไม่หลุด (เดิมได้ already-playing จนซ็อกเก็ตเก่าหลุด บางครั้งเกิน 2 นาที)
    await check(18, "ข ปิดหน้าแล้วเปิดใหม่ทันที (ไม่รอออฟไลน์) · เข้าเกมได้ภายใน 15 วินาที · ก เห็น ข ออนไลน์", async () => {
      await b.send("Page.navigate", { url: "about:blank" });
      const t0 = Date.now();
      await open(b);
      const took = (Date.now() - t0) / 1000;
      const online = await waitFor("ก เห็น ข ออนไลน์", async () => friendOf(await snapOf(a), NAMES.b)?.online, 15_000).catch(() => false);
      await b.shot("18-quick-reopen");
      return { pass: took <= 15 && !!online, detail: `เข้าเกมใหม่ใน ${took.toFixed(1)} วินาที (ไม่เกิน 15) · ก เห็น ข ออนไลน์ ${online ? "ใช่" : "ไม่"}` };
    });

    // ---------- 19 ----------
    // (G18.26) แท็บที่เปิดทีหลังได้ตัวละคร แท็บเก่าถูกตัดด้วย 4311 ขึ้น moved และไม่ต่อใหม่เอง (สองแท็บไม่แย่งกันไปมา)
    await check(19, "ข เปิดแท็บที่สองตัวละครเดิม · แท็บใหม่เข้าเกม แท็บเก่าหยุดที่ moved ไม่แย่งคืน · ไม่มีตัวซ้ำ · ก เห็น ข ออนไลน์", async () => {
      const b2 = await secondTab(browsers[1], "b");
      try {
        const t0 = Date.now();
        await open(b2);
        const took = (Date.now() - t0) / 1000;
        const moved = await waitFor("แท็บเก่าหยุด", async () => (await b.view())?.status === "moved", 10_000).catch(() => false);
        await sleep(3_000); // ให้เวลาแท็บเก่าลองต่อใหม่ถ้ามันจะลอง (ไม่ควร)
        const [oldView, newView] = await Promise.all([b.view(), b2.view()]);
        const copies = newView?.players.filter((p) => p.id === idB).length ?? 0;
        const online = await waitFor("ก เห็น ข ออนไลน์", async () => friendOf(await snapOf(a), NAMES.b)?.online, 8_000).catch(() => false);
        await b.shot("19a-old-tab-moved");
        await b2.shot("19b-new-tab");
        const errs = b2.errors.filter((e) => !/favicon|net::ERR_ABORTED/.test(e));
        return {
          pass: !!moved && oldView?.status === "moved" && newView?.status === "connected" && copies === 1 && !!online && errs.length === 0,
          detail: `แท็บใหม่เข้าเกมใน ${took.toFixed(1)} วินาที · แท็บเก่า ${oldView?.status ?? "?"} · แท็บใหม่ ${newView?.status ?? "?"} เห็น ข ${copies} ตัว · ก เห็น ข ออนไลน์ ${online ? "ใช่" : "ไม่"}${errs.length ? ` · ข้อผิดพลาดแท็บใหม่ ${errs.slice(0, 2).join(" | ")}` : ""}`,
        };
      } finally {
        await b2.send("Page.close").catch(() => {});
      }
    });

    const errors = browsers.flatMap((x) => x.page.errors.map((e) => `${x.page.label}: ${e}`)).filter((e) => !/favicon|net::ERR_ABORTED/.test(e));
    record("x", "ไม่มีข้อผิดพลาดในหน้าเว็บ", errors.length === 0, errors.length ? errors.slice(0, 5).join(" | ") : "ไม่มี");
  } finally {
    for (const x of browsers) {
      try {
        x.proc.kill();
      } catch {
        /* ปิดแล้ว */
      }
    }
    await Promise.race([Promise.all(browsers.map((x) => x.exited)), sleep(8000)]);
    const passed = results.filter((r) => r.pass).length;
    const md = [`# Social e2e ${STAMP} · ${W}x${H} · ${passed}/${results.length}`, "", "| ข้อ | ตรวจ | ผล | รายละเอียด |", "|---|---|---|---|", ...results.map((r) => `| ${r.no} | ${r.name} | ${r.pass ? "ผ่าน" : "ไม่ผ่าน"} | ${String(r.detail).replace(/\|/g, "/")} |`), "", "ภาพ:", ...shots.map((s) => `- ${s}`)].join("\n");
    fs.writeFileSync(path.join(OUT, "results.md"), md);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ size: `${W}x${H}`, results, shots }, null, 2));
    console.log(`\n${md}`);
    for (const x of ["a", "b"]) {
      try {
        fs.rmSync(path.join(OUT, `profile-${x}`), { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
      } catch (err) {
        log(`ลบโปรไฟล์ ${x} ไม่ได้ (${err.code}) ปล่อยไว้ใน ${OUT}`);
      }
    }
    process.exitCode = passed === results.length && results.length > 0 ? 0 : 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 2;
});
