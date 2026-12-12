// เทสต์ 2 หน้าต่างอัตโนมัติ (เกณฑ์ข้อ 5) · เจ้าของไฟล์: ลูกทีม ค (เพิ่ม 12 ธันวาคม 2026)
//
// เปิด Chrome ที่มีอยู่ในเครื่องแบบไม่มีหน้าจอ (headless) 2 ตัว แยกโปรไฟล์กัน = ผู้เล่น 2 คน
// คุมผ่าน DevTools protocol ด้วย fetch/WebSocket ของ Node 24 เท่านั้น · ไม่ติดตั้งแพ็กเกจ ไม่ดาวน์โหลด Chrome
// อ่านสถานะเกมจาก window.__upclass (มีเฉพาะตอนรันแบบพัฒนา npm run dev:client) แล้วตรวจ:
//   1. 2 คนเข้าแล้วเห็นกัน
//   2. คน 1 เดิน คน 2 เห็นตำแหน่งเปลี่ยน
//   3. ตีสไลม์โดน (มีดาเมจ) และคน 2 เห็นการโดนครั้งเดียวกัน
//   4. ฆ่าแล้วได้ EXP
//   5. ของตกและเก็บได้ (ของเข้ากระเป๋า)
//   6. คน 2 รีโหลดแล้วกลับเข้ามา ตัวเดิม ไม่ซ้ำตัว
// พร้อมวัด FPS เฉลี่ยและเวลาเฟรมช้าสุด 5% (p95) ของทั้งสองหน้าต่าง
// ผลเป็นตาราง ผ่าน/ไม่ผ่าน บนจอ + results.md/results.json และภาพหน้าจอ ในโฟลเดอร์ชั่วคราว (ไม่ commit)
//
// ต้องมีเซิร์ฟเวอร์ที่รันอยู่ก่อน (ค่าเริ่มต้น เกม 2567 และหน้าเว็บ 5173):
//   npm run dev:server        (เทอร์มินัลที่ 1 · ws://localhost:2567)
//   npm run dev:client        (เทอร์มินัลที่ 2 · http://localhost:5173)
// แล้วรัน:
//   node tools/e2e/two-players.mjs
// ตัวเลือก:
//   --client http://localhost:5174   หน้าเว็บที่อื่น (ต้องเป็น vite dev ไม่ใช่ไฟล์ build เพราะต้องมี __upclass)
//   --port 2667                      ให้หน้าเว็บต่อเซิร์ฟเวอร์เกมพอร์ตอื่น (ใส่ ?port= ให้)
//   --out <โฟลเดอร์>                  ที่เก็บภาพและผล (ค่าเริ่มต้น โฟลเดอร์ชั่วคราวของระบบ/upclass-e2e-<เวลา>)
//   --chrome <path>                  Chrome ที่จะใช้ (ค่าเริ่มต้น หาใน Program Files / LOCALAPPDATA / CHROME_PATH)
//   --size 1366x768                  ขนาดหน้าต่าง
//   --art 0                          ใช้ตัววาดชั่วคราวแทนภาพจริง
//   --minutes 3                      เวลาสูงสุดของช่วงล่า (ตี ฆ่า เก็บของ)
//   --gl d3d11 | swiftshader | auto  วิธีวาด WebGL ของ Chrome headless (ค่าเริ่มต้น Windows = d3d11 ใช้การ์ดจอจริง
//                                    อื่น ๆ = swiftshader วาดด้วย CPU ช้ามาก ทำให้ปิงและจังหวะเพี้ยน)
//   --keep                           ไม่ลบโปรไฟล์ Chrome ชั่วคราวหลังจบ
// หมายเหตุ FPS: headless ไม่ล็อกตามจอ (vsync) ค่าที่ได้จึงสูงกว่าจอจริงได้ ใช้ดูว่ามีเฟรมสะดุดหรือไม่ ไม่ใช่ค่าบนเครื่องเจ้าของ
// ผลออก: exit 0 = ผ่านทุกข้อ, 1 = มีข้อไม่ผ่าน, 2 = เตรียมไม่ได้ (ไม่มีเซิร์ฟเวอร์ ไม่มี Chrome)
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

// ---------- ตัวเลือก ----------
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5173").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2567"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const ART = opt("art", "1");
const HUNT_MS = Number(opt("minutes", "3")) * 60_000;
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-e2e-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `ทดสอบก-${RUN}`, b: `ทดสอบข-${RUN}` };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);
const T0 = Date.now();

function findChrome() {
  const given = opt("chrome", process.env.CHROME_PATH);
  const candidates = [
    given,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}

// ---------- Chrome + DevTools protocol ----------
class Page {
  constructor(label, ws) {
    this.label = label;
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") {
        this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      }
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

  /** สถานะเกมย่อ ๆ จาก __upclass.view() (undefined ถ้ายังโหลดไม่เสร็จ) */
  view() {
    return this.eval("globalThis.__upclass ? globalThis.__upclass.view() : undefined").catch(() => undefined);
  }

  async key(code, ms = 60) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  async hold(codes, ms) {
    for (const c of codes) await this.keyEvent("keyDown", c);
    await sleep(ms);
    for (const c of codes) await this.keyEvent("keyUp", c);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyQ: 81, KeyF: 70 };
    return this.send("Input.dispatchKeyEvent", { type, code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  async click(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }

  move(x, y) {
    return this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }

  async shot(name) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

async function launch(label, debugPort, chrome) {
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
      // วิธีวาด WebGL (ดู --gl) และไม่ให้หน้าที่ไม่ได้โฟกัสถูกลดความเร็ว
      ...GL_FLAGS,
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      target = list.find((t) => t.type === "page");
    } catch {
      /* Chrome ยังไม่พร้อม */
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
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { page, proc, profile, exited };
}

/** GPU ที่หน้านี้ใช้วาดจริง (ใส่ในผล) */
const GPU_NAME = `(() => { const gl = document.createElement("canvas").getContext("webgl");
  const d = gl && gl.getExtension("WEBGL_debug_renderer_info"); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?"; })()`;

function gameUrl(slot, name) {
  const q = new URLSearchParams({ slot, name, fps: "1" });
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
  if (ART === "0") q.set("art", "0");
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 200) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (last) return last;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const me = (v) => v?.players.find((p) => p.self);
const byName = (v, name) => v?.players.filter((p) => p.name === name) ?? [];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** เดินเข้าหาจุดในโลกด้วยปุ่ม WASD จริง ติดของกีดขวางแล้วเบี่ยงข้าง */
async function walkTo(page, goal, stopAt = 70, timeoutMs = 15_000) {
  const end = Date.now() + timeoutMs;
  let side = 1;
  while (Date.now() < end) {
    const v = await page.view();
    const self = me(v);
    if (!self?.drawn) return false;
    const dx = goal.x - self.drawn.x;
    const dy = goal.y - self.drawn.y;
    const d = Math.hypot(dx, dy);
    if (d <= stopAt) return true;
    const codes = [];
    if (Math.abs(dx) > 14) codes.push(dx > 0 ? "KeyD" : "KeyA");
    if (Math.abs(dy) > 14) codes.push(dy > 0 ? "KeyS" : "KeyW");
    const ms = Math.min(450, Math.max(90, ((d - stopAt) / 220) * 1000));
    await page.hold(codes, ms);
    const after = me(await page.view())?.drawn;
    if (after && Math.hypot(after.x - self.drawn.x, after.y - self.drawn.y) < 12) {
      // ไม่ขยับ = ติดอะไรอยู่: เบี่ยงตั้งฉากกับทางที่จะไป สลับซ้ายขวา
      const perp = Math.abs(dx) > Math.abs(dy) ? [side > 0 ? "KeyS" : "KeyW"] : [side > 0 ? "KeyD" : "KeyA"];
      await page.hold(perp, 350);
      side = -side;
    }
  }
  return false;
}

// ---------- ผลการตรวจ ----------
const results = [];
function record(no, name, pass, detail) {
  results.push({ no, name, pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} · ${no}. ${name} · ${detail}`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome ในเครื่อง ใส่ --chrome <path> หรือ CHROME_PATH");
    return 2;
  }
  const clientUp = await fetch(CLIENT).then((r) => r.ok).catch(() => false);
  const serverUp = await portOpen(GAME_PORT);
  if (!clientUp || !serverUp) {
    console.error(`ต้องรันเซิร์ฟเวอร์ก่อน: หน้าเว็บ ${CLIENT} ${clientUp ? "พร้อม" : "ไม่ตอบ"} · เกม พอร์ต ${GAME_PORT} ${serverUp ? "พร้อม" : "ไม่ตอบ"}`);
    console.error("  npm run dev:server   แล้ว   npm run dev:client   (ดูหัวไฟล์นี้)");
    return 2;
  }
  log(`Chrome: ${chrome}`);
  log(`หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ขนาด ${W}×${H} · ผลอยู่ที่ ${OUT}`);

  const A = await launch("a", 9341, chrome);
  const B = await launch("b", 9342, chrome);
  const browsers = [A, B];
  const a = A.page;
  const b = B.page;
  try {
    // ---------- 1. เข้าแล้วเห็นกัน ----------
    await a.send("Page.navigate", { url: gameUrl("e2e-a", NAMES.a) });
    await b.send("Page.navigate", { url: gameUrl("e2e-b", NAMES.b) });
    const ready = (p) => waitFor(`${p.label} เข้าห้อง`, async () => {
      const v = await p.view();
      return v?.status === "connected" && me(v)?.drawn ? v : undefined;
    }, 30_000);
    await ready(a);
    await ready(b);
    let seen = await waitFor("เห็นกัน", async () => {
      const va = await a.view();
      const vb = await b.view();
      const bInA = byName(va, NAMES.b).find((p) => p.drawn);
      const aInB = byName(vb, NAMES.a).find((p) => p.drawn);
      return bInA && aInB ? { va, vb, bInA, aInB } : undefined;
    }, 15_000).catch(() => undefined);
    await a.shot("01-joined");
    await b.shot("01-joined");
    record(1, "2 คนเข้าแล้วเห็นกัน", !!seen, seen
      ? `ก เห็น ${NAMES.b} ที่ (${seen.bInA.drawn.x.toFixed(0)}, ${seen.bInA.drawn.y.toFixed(0)}) · ข เห็น ${NAMES.a} · ผู้เล่นในห้อง ${seen.va.players.length} คน`
      : "ไม่เห็นกันภายใน 15 วินาที");

    // ---------- 2. คน 1 เดิน คน 2 เห็นตำแหน่งเปลี่ยน ----------
    {
      const before = byName(await b.view(), NAMES.a)[0]?.drawn;
      const startA = me(await a.view())?.drawn;
      let moved;
      for (const code of ["KeyD", "KeyA", "KeyS", "KeyW"]) {
        await a.hold([code], 700);
        const now = me(await a.view())?.drawn;
        if (startA && now && dist(now, startA) > 60) {
          moved = { code, now };
          break;
        }
      }
      await sleep(500); // ให้สถานะไปถึงอีกหน้าต่างและเลื่อนนุ่มจนถึงที่
      const va = await a.view();
      const after = byName(await b.view(), NAMES.a)[0]?.drawn;
      const serverA = me(va);
      await b.shot("02-walk");
      const shift = before && after ? dist(before, after) : 0;
      const gap = after && serverA ? dist(after, serverA) : Infinity;
      record(2, "คน 1 เดิน คน 2 เห็นตำแหน่งเปลี่ยน", !!moved && shift > 40 && gap < 60,
        moved
          ? `ก กด ${moved.code.slice(3)} · ข เห็น ก ขยับ ${shift.toFixed(0)} px · ห่างจากตำแหน่งที่เซิร์ฟเวอร์ยืนยัน ${gap.toFixed(1)} px`
          : "ก เดินไม่ออกทั้ง 4 ทิศ");
    }

    // ---------- 3–5. ตี ฆ่า เก็บของ ----------
    await a.eval("__upclass.resetFrames()");
    await b.eval("__upclass.resetFrames()");
    const start = me(await a.view());
    const startExp = { level: start.level, exp: start.exp };
    const bagCount = (v) => (v?.bag ?? []).reduce((n, s) => n + s.qty, 0);
    const bag0 = bagCount(await a.view());
    let firstHit; // { actionId, hitIndex, targetId, damage }
    let killed; // { targetId, exp } ตัวล่าสุดที่ยังรอเก็บของ
    let expAfterKill; // EXP หลังฆ่าตัวแรก
    let picked; // { itemTypeId, qty }
    let bSawHit = false;
    const pickTries = [];
    let kills = 0;
    const huntEnd = Date.now() + HUNT_MS;
    let target;
    while (Date.now() < huntEnd && !(firstHit && expAfterKill && picked)) {
      const v = await a.view();
      const self = me(v);
      if (!self?.drawn) {
        await sleep(300);
        continue;
      }
      if (self.hp <= 0 || v.pose.kind !== "alive") {
        await sleep(400);
        continue;
      }
      // ของตกของเรา: เดินไปเก็บก่อน
      if (killed && !picked) {
        const mine = v.drops
          .filter((d) => !d.owner || d.owner === self.id)
          .sort((p, q) => dist(p, self.drawn) - dist(q, self.drawn))[0];
        if (mine) {
          const reached = await walkTo(a, mine, 24, 8_000);
          const candidate = await a.eval("__upclass.pickupCandidate() ?? null");
          const answered = await a.eval("__upclass.pickups.length");
          const before = bagCount(await a.view());
          await a.key("KeyF", 80);
          const answers = await waitFor("คำตอบการเก็บของ", async () => {
            const list = await a.eval(`__upclass.pickups.slice(${answered})`);
            return list.length ? list : undefined;
          }, 3_000).catch(() => undefined);
          const after = bagCount(await a.view());
          const note = `${mine.itemTypeId} ×${mine.qty} · เดินถึง ${reached ? "ใช่" : "ไม่"} · ในระยะ ${candidate ?? "ไม่มี"} · เซิร์ฟเวอร์ตอบ ${answers ? answers.map((r) => (r.ok ? "สำเร็จ" : r.reason)).join(",") : "ไม่ตอบ"} · กระเป๋า ${before}→${after}`;
          pickTries.push(note);
          log(`เก็บของ: ${note}`);
          if (after > before) {
            picked = { itemTypeId: mine.itemTypeId, qty: after - before };
            await a.shot("05-pickup");
          } else if (pickTries.length >= 6) {
            killed = undefined; // ลองชิ้นนี้หลายครั้งไม่ได้ ล่าตัวใหม่
          }
          continue;
        }
      }
      if (killed && !picked && !v.drops.some((d) => !d.owner || d.owner === self.id)) {
        // ไม่มีของตก (ตามโอกาสดรอป) ล่าตัวต่อไป
        log("ฆ่าแล้วไม่มีของตกของเรา ล่าตัวต่อไป");
        killed = undefined;
      }
      // เลือกสไลม์ที่ยังอยู่ ใกล้สุด
      const alive = v.monsters.filter((m) => m.mode !== "dead" && m.hp > 0 && m.drawn);
      if (!target || !alive.find((m) => m.key === target)) {
        target = alive.sort((p, q) => dist(p.drawn, self.drawn) - dist(q.drawn, self.drawn))[0]?.key;
        if (!target) {
          await sleep(500);
          continue;
        }
      }
      const m = alive.find((x) => x.key === target);
      if (dist(m.drawn, self.drawn) > 85) {
        await walkTo(a, m.drawn, 70, 6_000);
        continue;
      }
      const hitsBefore = await a.eval("__upclass.hits.length");
      await a.move(m.screen.x, m.screen.y - 12);
      await a.key("KeyQ", 40);
      for (let i = 0; i < 4; i++) {
        await a.click(m.screen.x, m.screen.y - 12);
        await sleep(220);
      }
      const hits = await a.eval(`__upclass.hits.slice(${hitsBefore})`);
      const onMonsters = hits.filter((h) => h.targetId && h.damage > 0 && v.monsters.some((x) => x.key === h.targetId));
      if (!firstHit && onMonsters.length > 0) {
        firstHit = onMonsters[0];
        await a.shot("03-hit");
        // คน 2 เห็นการโดนครั้งเดียวกัน (รหัสท่า จังหวะ เป้า เดียวกัน)
        bSawHit = !!(await waitFor("ข เห็นการโดน", () =>
          b.eval(`__upclass.hits.some(h => h.actionId === ${JSON.stringify(firstHit.actionId)} && h.hitIndex === ${firstHit.hitIndex} && h.targetId === ${JSON.stringify(firstHit.targetId)})`), 3_000).catch(() => false));
      }
      const kill = hits.find((h) => h.killed && v.monsters.some((x) => x.key === h.targetId));
      if (kill && !killed) {
        kills++;
        const after = await waitFor("EXP เพิ่ม", async () => {
          const s = me(await a.view());
          return s && (s.level > startExp.level || s.exp > startExp.exp) ? s : undefined;
        }, 4_000).catch(() => undefined);
        killed = { targetId: kill.targetId, exp: after ? { level: after.level, exp: after.exp } : undefined };
        if (!expAfterKill && killed.exp) expAfterKill = killed.exp;
        await sleep(400); // ให้ของตกขึ้นจอ
        await a.shot("04-kill");
        const drops = (await a.view()).drops;
        log(`ฆ่า ${kill.targetId} · EXP ${after ? `Lv.${after.level} ${after.exp}` : "ไม่เพิ่ม"} · ของบนพื้น ${drops.length} ชิ้น (${drops.map((d) => `${d.itemTypeId}×${d.qty}`).join(", ")})`);
      }
    }
    record(3, "ตีสไลม์โดน (มีดาเมจ)", !!firstHit,
      firstHit ? `ดาเมจ ${firstHit.damage}${firstHit.critical ? " (คริ)" : ""} ใส่ ${firstHit.targetId} · HP เหลือ ${firstHit.hpAfter}` : "ไม่มีการโดนจากเซิร์ฟเวอร์");
    record("3b", "คน 2 เห็นการโดนครั้งเดียวกัน", bSawHit, bSawHit ? `รหัสท่า ${firstHit.actionId} จังหวะ ${firstHit.hitIndex}` : "ข ไม่ได้รับผลโดนเดียวกัน");
    record(4, "ฆ่าแล้วได้ EXP", !!expAfterKill,
      expAfterKill ? `Lv.${startExp.level} EXP ${startExp.exp} → Lv.${expAfterKill.level} EXP ${expAfterKill.exp} (ฆ่าทั้งหมด ${kills} ตัว)` : kills ? "ฆ่าได้ แต่ EXP ไม่เพิ่ม" : "ฆ่าไม่สำเร็จในเวลาที่ให้");
    record(5, "ของตกและเก็บได้", !!picked,
      picked
        ? `เก็บ ${picked.itemTypeId} ×${picked.qty} · ของในกระเป๋า ${bag0} → ${bagCount(await a.view())} · ลองเก็บ ${pickTries.length} ครั้ง`
        : `ไม่ได้ของเข้ากระเป๋า · ลองเก็บ ${pickTries.length} ครั้ง${pickTries.length ? `: ${pickTries.slice(-3).join(" / ")}` : ""}`);

    // ---------- วัดความลื่น: ช่วงล่า (มีถ่ายภาพแทรก) และช่วงเงียบ 5 วินาที ----------
    const huntFps = { a: await a.eval("__upclass.stats().frames"), b: await b.eval("__upclass.stats().frames") };
    await a.eval("__upclass.resetFrames()");
    await b.eval("__upclass.resetFrames()");
    await sleep(5_000);
    const quietFps = { a: await a.eval("__upclass.stats().frames"), b: await b.eval("__upclass.stats().frames") };
    const gpu = await a.eval(GPU_NAME);
    const fps = { hunt: huntFps, quiet: quietFps, gpu, gl: GL };

    // ---------- 6. คน 2 รีโหลด กลับมาตัวเดิม ไม่ซ้ำตัว ----------
    {
      const vb0 = await b.view();
      const self0 = me(vb0);
      await b.send("Page.reload", { ignoreCache: false });
      await sleep(500);
      const vb1 = await ready(b);
      // ดูจากหน้าต่าง ก ต่อเนื่อง 3 วินาที: ต้องเห็น ข ไม่เกิน 1 ตัวทุกครั้ง
      let maxInA = 0;
      let maxInB = 0;
      for (let i = 0; i < 15; i++) {
        const va = await a.view();
        const vb = await b.view();
        maxInA = Math.max(maxInA, byName(va, NAMES.b).length, va.players.filter((p) => p.id === self0.id).length);
        maxInB = Math.max(maxInB, vb.players.filter((p) => p.id === self0.id).length);
        await sleep(200);
      }
      const self1 = me(await b.view());
      const inA = byName(await a.view(), NAMES.b);
      await a.shot("06-reload");
      await b.shot("06-reload");
      const same = self1 && self1.id === self0.id && self1.level === self0.level && self1.exp === self0.exp;
      record(6, "คน 2 รีโหลดแล้วกลับเข้ามาไม่ซ้ำตัว", !!same && maxInA === 1 && maxInB === 1 && inA.length === 1,
        `ตัวเดิม ${same ? "ใช่" : "ไม่ใช่"} (${self0.id}${vb1 ? "" : ""}) · ก เห็น ข มากสุด ${maxInA} ตัว · ข เห็นตัวเอง มากสุด ${maxInB} ตัว ใน 3 วินาที`);
    }

    // ---------- สรุป ----------
    const fmt = (f) => (f && f.frames ? `${f.avgFps.toFixed(1)} FPS · p95 ${f.p95Ms.toFixed(1)} ms · ช้าสุด ${f.worstMs.toFixed(0)} ms (${f.frames} เฟรม)` : "ไม่มีข้อมูล");
    const errors = [...a.errors.map((e) => `ก: ${e}`), ...b.errors.map((e) => `ข: ${e}`)];
    const lines = [
      `# ผลเทสต์ 2 หน้าต่าง · ${new Date().toLocaleString("th-TH")}`,
      "",
      `หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ${W}×${H} · ภาพ ${ART === "0" ? "ชั่วคราว (?art=0)" : "จริง"} · Chrome headless (ไม่ใช่เครื่องเจ้าของ) · WebGL: ${gpu}`,
      "",
      "| ข้อ | ตรวจ | ผล | รายละเอียด |",
      "|---|---|---|---|",
      ...results.map((r) => `| ${r.no} | ${r.name} | ${r.pass ? "ผ่าน" : "**ไม่ผ่าน**"} | ${r.detail} |`),
      "",
      `ความลื่น (headless ไม่ล็อกตามจอ ใช้ดูเฟรมสะดุด ไม่ใช่ค่าบนเครื่องเจ้าของ):`,
      `- ช่วงล่า 10 วินาทีล่าสุด (มีถ่ายภาพแทรก): ก ${fmt(huntFps.a)} · ข ${fmt(huntFps.b)}`,
      `- ช่วงเงียบ 5 วินาที (สองหน้าต่างยืนเฉย): ก ${fmt(quietFps.a)} · ข ${fmt(quietFps.b)}`,
      "",
      errors.length ? `ข้อผิดพลาดในหน้าเว็บ ${errors.length} รายการ:\n${errors.slice(0, 10).map((e) => `- ${e}`).join("\n")}` : "ไม่มีข้อผิดพลาดในหน้าเว็บ",
      "",
      `ภาพหน้าจอ: ${OUT}`,
    ];
    const md = lines.join("\n");
    fs.writeFileSync(path.join(OUT, "results.md"), md);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ client: CLIENT, gamePort: GAME_PORT, size: [W, H], results, fps, errors }, null, 2));
    console.log(`\n${md}\n`);
    return results.every((r) => r.pass) ? 0 : 1;
  } finally {
    // ปิด Chrome ให้เรียบร้อย (ไฟล์โปรไฟล์จะได้ลบได้) ไม่ปิดเองภายใน 5 วินาทีค่อยสั่งจบ
    for (const br of browsers) {
      try {
        br.page.ws.send(JSON.stringify({ id: 999_999, method: "Browser.close" }));
      } catch {}
    }
    await Promise.race([Promise.all(browsers.map((br) => br.exited)), sleep(5_000)]);
    for (const br of browsers) if (br.proc.exitCode === null) br.proc.kill();
    if (!flag("keep")) {
      await sleep(500);
      for (const br of browsers) {
        try {
          fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
        } catch (err) {
          log(`ลบโปรไฟล์ชั่วคราวไม่ได้ (${br.profile}): ${err.message}`);
        }
      }
    }
  }
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error("เทสต์หยุดกลางทาง:", err?.stack ?? err);
    process.exit(2);
  },
);
