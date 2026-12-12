// เทสต์เมือง (หมู่บ้านนักผจญภัย v69 · 7680 × 4320) ฝั่งผู้เล่น 2 หน้าต่าง · เจ้าของไฟล์: ลูกทีม ค (เพิ่ม 12 ธ.ค. · ปรับเป็น v69 13 ธ.ค. 2026)
//
// เปิด Chrome headless 2 ตัว (ผู้เล่น ก และ ข) แบบเกมจริง ไม่มี ?map= : หน้าเว็บเข้าห้องทุ่งก่อน เซิร์ฟเวอร์ตอบ JOIN_REDIRECT_CODE
// พาไปห้องเมืองเอง (เซิร์ฟเวอร์ทดสอบรันด้วย --start-map town-01 ตัวละครใหม่จึงเริ่มที่เมือง)
// --new-player (13 ธ.ค.): เส้นทางจริงของผู้เล่นใหม่ เซิร์ฟเวอร์ทดสอบรัน *ไม่ใส่* --start-map ตัวละครใหม่เกิดในทุ่งตามกติกาจริง
//   0. ทั้งคู่เกิดในทุ่ง (ไม่มีการพาไปห้องอื่น มีช่องลัดโจมตี) → เดินด้วย A* ไปหน้าประตูเมือง (6620,560) → เดินเข้าประตู
//      → จอเปลี่ยนแมพ → ถึงลานกิลด์ที่จุดมาถึง (ไม่เดินต่อเองจากปุ่มที่ค้าง) แล้วทำข้อ 1-8 ตามปกติ
//      (ข้อ 1 ตรวจว่าเข้าเมืองโดยเดินผ่านประตู ไม่ใช่ 4310)
// คุมด้วยปุ่มและเมาส์จริงผ่าน DevTools protocol อ่านสถานะจาก window.__upclass แล้วตรวจ:
//   1. เข้าเมืองทั้งคู่ผ่านการพาไปห้องอื่น (4310 wrong-map) เห็นกัน ตัวติดตามภารกิจ 0/1 · ในเมืองไม่มีช่องลัดโจมตี คำแนะนำปุ่มของเมือง
//   2. ก เดินไปหาเจ้าหน้าที่กิลด์ (ทางหาด้วย A* ผังเมืองจริง) ขึ้นปุ่ม E · กด E → กล่องบทพูดจากเซิร์ฟเวอร์ · ภารกิจเป็น 1/1
//      กด E เลื่อนบรรทัดจนปิด · คุยซ้ำ ภารกิจไม่นับซ้ำ · ข ยัง 0/1 (ภารกิจแยกคน)
//   3. คลิกยามประตู = ไม่ส่งอะไร (ยามไม่มีเป้าคลิก) · คลิกกระดานจากไกล = ไม่ส่ง (บอกว่าไกลเกิน)
//   4. ก เดินไปหน้ากระดาน กด E เปิดแผงกระดาน (เห็นภารกิจ 1/1) Esc ปิด · คลิกกระดานด้วยเมาส์เปิดอีกครั้ง Esc ปิด
//   5. ก ดันกำแพงหน้าอาคารกิลด์ (กด W ค้าง 1.5 วินาที): ทุกจุดที่เซิร์ฟเวอร์ส่งและที่วาดไม่ทับขอบชน ไม่ทะลุ
//   5b. ก เดินไปหลังอาคารกิลด์ (3558,424): อาคารที่บังตัวเราจางลง (ภาพ 05b)
//   6. ข เห็น ก ที่ตำแหน่งเดียวกับที่เซิร์ฟเวอร์ยืนยัน
//   6b. แผนที่ใหญ่ในเมือง: M เปิด (ภาพ v71/map/town-01.webp ชื่อ "หมู่บ้านนักผจญภัย" จุดสำคัญ 11 จุด ประตูทุ่งเปิด) Esc ปิด
//   7. ย้ายแมพไปกลับ 3 รอบ (--rounds N): ก เดินเข้าประตูเมือง (6060,550) → จอเปลี่ยนแมพ (อย่างน้อย 400 ms) → ถึงทุ่งที่ (6620,720)
//      (มีช่องลัดโจมตี ไม่เดินต่อเองจากปุ่มที่ค้าง) → เดินเข้าประตูทุ่ง (6620,560) → กลับเมืองที่ (6060,785) · ภารกิจยัง 1/1
//      รอบ 1, 3: ข อยู่เมือง เห็น ก หายตอนออก และปรากฏที่จุดมาถึงตอนกลับ · รอบ 2: ข ไปรอที่ทุ่ง เห็น ก ปรากฏที่จุดมาถึงฝั่งทุ่งและหายตอนกลับ
//   7b. ก รีโหลดแท็บเดิม (ห้องที่จำไว้ในแท็บ) → กลับห้องเมือง ตัวเดิม ไม่ซ้ำตัว
//   7c. ก ออกเกมตอนอยู่เมือง (ปิดแท็บ) แล้วเปิดแท็บใหม่ไม่มี ?map= ทันที → เข้าทุ่งแล้วถูกพาไปเมือง
//       (4310 in-other-room ระหว่างที่นั่งยังรอต่อใหม่) ไม่ซ้ำตัว ภารกิจ 1/1
//   7d. ก ออกเกมอีกครั้ง รอจนหมดเวลารอต่อใหม่ (30 วินาที) แล้วเปิดใหม่ → ถูกพาไปเมืองตามแมพล่าสุด (4310 wrong-map)
//   9. ความลื่นและการโหลดภาพ: ลานกิลด์ ตลาด (6060,1740) ประตูเมือง (ฝั่งเมือง) ประตูฝั่งทุ่ง · FPS หน่วยความจำ จำนวนภาพที่ถอดรหัสอยู่
//   7e. ปิดแท็บระหว่างย้ายแมพ (หน่วงเน็ต 400 ms ให้ปิดทันก่อนถึง) แล้วเปิดใหม่ไม่มี ?map=: เข้าเกมได้ ตัวเดียว ภารกิจไม่หาย
//   8. ไม่มี error ในหน้าเว็บ
//   v71 (13 ธ.ค.): 2v ภาพผู้พูด = คนในฉากตรงจุด NPC (ภาพและทิศ) วาดครั้งเดียว · 4v แตะตัวติดตาม = รายการอ่านอย่างเดียว ไม่ส่งคำขอ
//      6c ป้ายชื่อคนยืนชิดไม่ทับ · 7 การ์ดย้ายพื้นที่มีป้ายแมพทั้งสองทาง · 9v ท่าพัก NPC (เฟรมเปลี่ยนตามเวลา ต่างกันตามจุด)
//      แผนที่ทุ่ง (ถ้ำยังไม่เปิด + กุญแจ) ตัวติดตามในทุ่ง · ข้อ 9 เพิ่มเฟรมช้า (long-animation-frame) และหน่วยความจำแผ่นท่าพัก
// ภาพหน้าจอทุกขั้นอยู่ในโฟลเดอร์ผล (ไม่ commit)
//
// ต้องมีเซิร์ฟเวอร์ก่อน:
//   node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้> --start-map town-01
//   (--new-player: ไม่ใส่ --start-map · ประตูเมืองเปิดในผังจริงแล้ว ไม่ต้องใส่ --open-links)
//   cd packages/client && npx vite --port 5174 --strictPort                                     (หน้าเว็บแบบพัฒนา)
// แล้วรัน:
//   node tools/e2e/town.mjs --client http://localhost:5174 --port 2667 --size 1366x768
// ตัวเลือก: --size 1920x1080 · --art 0 (ตัววาดชั่วคราว) · --collide (ใส่ ?debug=collide) · --out <โฟลเดอร์> · --chrome <path>
//           --gl d3d11|swiftshader|auto · --no-transfer (ข้ามข้อ 7 ถ้าเซิร์ฟเวอร์ไม่ได้เปิดจุดเชื่อม) · --no-wait (ข้ามข้อ 7d) · --keep
//           --new-player (เริ่มในทุ่ง เดินเข้าประตูเมืองเอง ดูข้อ 0)
//           --rounds 3 (จำนวนรอบไปกลับในข้อ 7)
//           --debug-port 9351 (พอร์ต DevTools ของ Chrome ก ใช้พอร์ตนี้ ข ใช้ +1 · ไม่ใส่ = เลือกพอร์ตว่างเอง)
// ผลออก: exit 0 = ผ่านทุกข้อ, 1 = มีข้อไม่ผ่าน, 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { MEADOW_01, propDefsOf } = await import("@upclass/shared/data/maps.ts");
const { TOWN_01, TOWN_01_SPOTS } = await import("@upclass/shared/data/town-01.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { TALK_RANGE, npcsOnMap } = await import("@upclass/shared/data/npcs.ts");
const { TOWN_V69_ACTORS } = await import("@upclass/shared/data/town-v69.generated.ts");
const { compileCollision, isBlocked } = await import("@upclass/shared/rules/collision.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute, routeLength } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);
const { worldMapMarkers } = await import(new URL("../../packages/client/src/logic/world-map.ts", import.meta.url).href);

// ---------- ตัวเลือก ----------
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5174").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2667"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const ART = opt("art", "1");
const COLLIDE = flag("collide");
const NEW_PLAYER = flag("new-player");
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-town-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `เมืองก-${RUN}`, b: `เมืองข-${RUN}` };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const msg0 = (m) => {
  try {
    return JSON.parse(m.data);
  } catch {
    return undefined;
  }
};
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);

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

// ---------- Chrome + DevTools protocol (แบบเดียวกับ two-players.mjs) ----------
class Page {
  constructor(label, ws) {
    this.label = label;
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    /** ข้อความ [link] ของหน้าเว็บ (ไว้ดูตอนไม่ผ่าน) */
    this.linkLog = [];
    ws.addEventListener("message", (m) => {
      if (msg0(m)?.method === "Runtime.consoleAPICalled") {
        const text = msg0(m).params.args.map((a) => a.value ?? a.description ?? "").join(" ");
        if (text.includes("[link]")) this.linkLog.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${text.split("\n")[0].slice(0, 160)}`);
      }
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

  /** อ่านค่าจาก __upclass (ลองใหม่สูงสุด 5 ครั้งระหว่างหน้าเพิ่งโหลด/ย้ายห้อง) */
  async read(expr) {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval(`globalThis.__upclass ? (${expr}) : undefined`).catch(() => undefined);
      if (v !== undefined) return v;
      await sleep(100);
    }
    return undefined;
  }

  view() {
    return this.read("__upclass.view()");
  }

  town(fn, ...a) {
    return this.read(`__upclass.town.${fn}(${a.map((x) => JSON.stringify(x)).join(",")})`);
  }

  async key(code, ms = 60) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyE: 69, KeyM: 77, Escape: 27 };
    const key = code === "Escape" ? "Escape" : code.slice(3).toLowerCase();
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  async click(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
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

  /** ภาพเฉพาะส่วนของจอ (พิกเซล CSS) */
  async shotClip(name, clip) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

/** พอร์ต DevTools ของ Chrome: --debug-port N ใช้ N และ N+1 · ไม่ใส่ = ให้ระบบเลือกพอร์ตว่าง (หลายเซสชันรันพร้อมกันไม่คุมเบราว์เซอร์กันเอง) */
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
async function debugPorts() {
  const fixed = Number(opt("debug-port", "0"));
  if (fixed > 0) return [fixed, fixed + 1];
  return [await freePort(), await freePort()];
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
  const page = await attachPage(label, target.webSocketDebuggerUrl);
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { label, page, proc, profile, exited, debugPort, targetId: target.id };
}

async function attachPage(label, wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  return page;
}

/**
 * ออกเกม = ปิดแท็บจริง (เปิดแท็บว่างใหม่ก่อน Chrome จะได้ไม่ปิดตัว) · แท็บใหม่ไม่มีความจำของแท็บเก่า (sessionStorage)
 * แต่โปรไฟล์เดิม (localStorage) จึงเป็นตัวละครเดิม · error ของแท็บเก่าย้ายมานับรวม
 */
async function closeGame(br) {
  const base = `http://127.0.0.1:${br.debugPort}`;
  const fresh = await (await fetch(`${base}/json/new?about:blank`, { method: "PUT" })).json();
  const old = br.page;
  const oldId = br.targetId;
  br.page = await attachPage(br.label, fresh.webSocketDebuggerUrl);
  br.page.errors.push(...old.errors);
  br.targetId = fresh.id;
  await fetch(`${base}/json/close/${oldId}`).catch(() => undefined);
  try {
    old.ws.close();
  } catch {}
  await sleep(500);
  return br.page;
}

function gameUrl(slot, name) {
  // ไม่มี ?map= แบบเกมจริง: เซิร์ฟเวอร์เลือกแมพให้ (แมพล่าสุด) ผ่าน JOIN_REDIRECT_CODE
  const q = new URLSearchParams({ slot, name, fps: "1" });
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
  if (ART === "0") q.set("art", "0");
  if (COLLIDE) q.set("debug", "collide");
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 150) {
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
/** ประตูเมืองฝั่งเมือง (v69 meadow-gate (6060,550) มาถึง (6060,785)) และฝั่งทุ่ง (town-gate (6620,560) มาถึง (6620,720)) */
const TOWN_GATE = TOWN_01.links.find((l) => l.to === "meadow-01");
const MEADOW_GATE = MEADOW_01.links.find((l) => l.to === "town-01");
/** ความลื่นและการโหลดภาพ (กล่อง ?fps=1 · performance.memory ของ Chrome · ตัวนับของ MapArt) */
const PERF_JS = `(() => {
  const t = document.querySelector(".upclass-fps")?.textContent ?? "";
  const m = performance.memory;
  // เฟรมช้า >= 50 ms ตั้งแต่อ่านครั้งก่อน พร้อมสคริปต์ที่กินเวลามากสุด (long-animation-frame ของ Chrome)
  const loaf = (globalThis.__e2eLoaf ?? []).splice(0).filter((e) => e.duration >= 50).sort((x, y) => y.duration - x.duration).slice(0, 3)
    .map((e) => ({ ms: Math.round(e.duration), block: Math.round(e.blockingDuration), script: Math.round(e.scripts.reduce((s, x) => s + x.duration, 0)),
      top: [...e.scripts].sort((x, y) => y.duration - x.duration).slice(0, 2).map((s) => Math.round(s.duration) + "ms " + String(s.invoker).slice(0, 50) + " @" + String(s.sourceURL).split("/").pop().split("?")[0] + ":" + s.sourceFunctionName) }));
  return { fps: t, heapMB: m ? Math.round(m.usedJSHeapSize / 1048576) : null, art: globalThis.__upclassMapArt?.() ?? null, loaf };
})()`;
/** เริ่มเก็บเฟรมช้า (ครั้งเดียวต่อหน้า) */
const LOAF_JS = `(() => { if (globalThis.__e2eLoaf) return true; globalThis.__e2eLoaf = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__e2eLoaf.push(e.toJSON()); }).observe({ type: "long-animation-frame", buffered: true }); } catch {} return true; })()`;
/** กล่องตัวติดตามภารกิจบนจอ (v71) */
const TRACKER_JS = `(() => { const b = document.querySelector(".ahud-tracker"); if (!b || b.hidden) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: Math.round(r.width), h: Math.round(r.height), text: b.textContent }; })()`;
/** ช่องลัดโจมตีกับคำแนะนำปุ่มที่แสดงจริงบนจอ (HUD ภาพ = DOM · ตัววาดชั่วคราว = ข้อความ Phaser) */
const HUD_JS = `(() => {
  const hud = __upclass.scene.hud;
  const hit = document.querySelector(".ahud-hit");
  if (hit) return { hotbar: hit.offsetParent !== null, help: document.querySelector(".ahud-help")?.textContent ?? "" };
  return { hotbar: !!hud.skill?.visible, help: hud.help?.text ?? "" };
})()`;
const redirects = (page) => page.read("__upclass.link.redirectLog ?? []");
const byName = (v, name) => v?.players.filter((p) => p.name === name && !p.disconnected) ?? [];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const round = (p) => (p ? { x: Math.round(p.x), y: Math.round(p.y) } : p);

// ---------- เดินตามทางด้วยปุ่มจริง ----------
const MAPS = {
  "town-01": { world: compileCollision(TOWN_01) },
  "meadow-01": { world: compileCollision(MEADOW_01) },
};
for (const m of Object.values(MAPS)) m.grid = new RouteGrid(m.world, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
const DIR_KEYS = { x: { "-1": "KeyA", 1: "KeyD" }, y: { "-1": "KeyW", 1: "KeyS" } };
const snap = (mapId, p) => MAPS[mapId].grid.centerOf(MAPS[mapId].grid.nearestFree(p));
const isFree = (mapId, p) => !isBlocked(MAPS[mapId].world, p.x, p.y, PLAYER.bodyRadius - 0.5);

async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}

const predicted = (page) => page.eval("__upclass.predicted() ?? null").catch(() => null);

/** เดินไป goal ตามทาง A* ของแมพ mapId · until() คืน true = หยุดทันที (เช่น ได้ตั๋วย้ายแมพแล้ว) */
async function walkTo(page, mapId, goal, stopAt = 16, timeoutMs = 20_000, until) {
  const end = Date.now() + timeoutMs;
  const held = new Set();
  let replans = 0;
  let follower;
  let lastMoveAt = Date.now();
  let lastPos;
  try {
    while (Date.now() < end) {
      if (until && (await until())) return true;
      const pos = await predicted(page);
      if (!pos) {
        await sleep(80);
        continue;
      }
      const left = dist(goal, pos);
      if (left <= stopAt) return true;
      if (!lastPos || dist(pos, lastPos) > 3) {
        lastPos = pos;
        lastMoveAt = Date.now();
      }
      const stuck = Date.now() - lastMoveAt > 1_200;
      if (follower?.done && !stuck && left <= stopAt + 24) {
        await setKeys(page, held, eightWay(goal.x - pos.x, goal.y - pos.y));
        await sleep(30);
        continue;
      }
      if (!follower || follower.done || stuck) {
        if (follower && (stuck || follower.done)) replans++;
        if (replans > 3) return false;
        const route = findRoute(MAPS[mapId].grid, pos, goal);
        if (!route) return false;
        follower = new RouteFollower(route, 12);
        lastMoveAt = Date.now();
      }
      await setKeys(page, held, follower.steer(pos));
      await sleep(30);
    }
    return false;
  } finally {
    await setKeys(page, held, { x: 0, y: 0 });
  }
}

/** บันทึกตำแหน่งตัวเองทุกเฟรม (x, y จากเซิร์ฟเวอร์ · dx, dy ที่วาด) */
const trackStart = (page, name) =>
  page.eval(`(() => {
    const t = (globalThis.__e2eTrack = { samples: [], on: true });
    const loop = () => {
      if (!t.on) return;
      const p = globalThis.__upclass?.playerByName?.(${JSON.stringify(name)});
      if (p) {
        const last = t.samples[t.samples.length - 1];
        const dx = p.drawn ? p.drawn.x : null;
        const dy = p.drawn ? p.drawn.y : null;
        if (!last || last.x !== p.x || last.y !== p.y || last.dx !== dx || last.dy !== dy) t.samples.push({ x: p.x, y: p.y, dx, dy });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return true;
  })()`);
const trackStop = (page) => page.eval("(() => { const t = globalThis.__e2eTrack; if (!t) return []; t.on = false; return t.samples; })()").catch(() => []);

/** ข้อความแจ้งเตือนบนจอ (HUD แบบ A เป็น DOM · ตัววาดชั่วคราวเป็น Phaser อ่านไม่ได้ คืน []) */
const notices = (page) => page.eval(`[...document.querySelectorAll(".ahud-notice")].map((n) => n.textContent)`).catch(() => []);

// ---------- ผล ----------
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
    return 2;
  }
  log(`Chrome: ${chrome}`);
  log(`หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ขนาด ${W}×${H} · art=${ART}${COLLIDE ? " · debug=collide" : ""} · ผลอยู่ที่ ${OUT}`);

  const [portA, portB] = await debugPorts();
  log(`พอร์ต DevTools ของ Chrome: ก ${portA} · ข ${portB}`);
  const A = await launch("a", portA, chrome);
  const B = await launch("b", portB, chrome);
  const browsers = [A, B];
  let a = A.page;
  const b = B.page;
  try {
    await a.send("Page.navigate", { url: gameUrl("a", NAMES.a) });
    await b.send("Page.navigate", { url: gameUrl("b", NAMES.b) });

    // 0. ผู้เล่นใหม่: เกิดในทุ่ง เดินด้วย A* ไปประตูเมือง แล้วเดินเข้าลานกิลด์
    if (NEW_PLAYER) {
      const STEP0 = "ผู้เล่นใหม่เกิดในทุ่ง เดิน A* ไปประตูเมือง เข้าลานกิลด์ (ถึงตรงจุดมาถึง)";
      try {
        const gate = MEADOW_GATE;
        const townArrive = TOWN_GATE.arrive;
        const inMap = (p, mapId) => async () => {
          const v = await p.view();
          return v?.status === "connected" && v.mapId === mapId && me(v) ? v : undefined;
        };
        const [va0, vb0] = await Promise.all([waitFor("ก เกิดในทุ่ง", inMap(a, "meadow-01"), 30_000), waitFor("ข เกิดในทุ่ง", inMap(b, "meadow-01"), 30_000)]);
        await sleep(800);
        const spawnA = round(me(va0));
        const spawnB = round(me(vb0));
        const r0 = [await redirects(a), await redirects(b)];
        const hud0 = await a.eval(HUD_JS);
        await a.shot("00a-meadow-spawn");
        await b.shot("00a-meadow-spawn");
        // เดินพร้อมกันไปหน้าประตู (ใต้วงประตู) คนละข้างเล็กน้อย
        const nearA = snap("meadow-01", { x: gate.x - 36, y: gate.y + gate.radius + 110 });
        const nearB = snap("meadow-01", { x: gate.x + 36, y: gate.y + gate.radius + 110 });
        const routeLen = Math.round(routeLength(findRoute(MAPS["meadow-01"].grid, spawnA, nearA) ?? []));
        const w0 = Date.now();
        const [okA, okB] = await Promise.all([walkTo(a, "meadow-01", nearA, 24, 60_000), walkTo(b, "meadow-01", nearB, 24, 60_000)]);
        const walkMs = Date.now() - w0;
        await sleep(300);
        await a.shot("00b-gate-front");
        await b.shot("00b-gate-front");
        // เดินเข้าวงประตูจนได้ตั๋ว (ตัวละ 1 คน ก ก่อน)
        const enter = async (p, tag) => {
          const before = (await p.town("transferLog"))?.length ?? 0;
          let shot;
          const ticket = async () => {
            if (((await p.town("transferLog"))?.length ?? 0) > before) {
              if (!shot) shot = await p.shot(`00c-transfer-screen`);
              return true;
            }
            return false;
          };
          await walkTo(p, "meadow-01", snap("meadow-01", { x: gate.x, y: gate.y + gate.radius - 10 }), 6, 15_000, ticket);
          if (!(await ticket())) {
            const held = new Set();
            await setKeys(p, held, { x: 0, y: -1 });
            await waitFor(`${tag} ได้ตั๋วเข้าประตูเมือง`, ticket, 4_000).catch(() => false);
            await setKeys(p, held, { x: 0, y: 0 });
          }
          const v = await waitFor(`${tag} ถึงลานกิลด์`, inMap(p, "town-01"), 20_000);
          await sleep(700);
          const at = me(v);
          const log1 = (await p.town("transferLog")) ?? [];
          const t = log1[log1.length - 1];
          await p.shot("00d-town-arrive");
          return { at: round(at), off: Math.round(dist(at, townArrive)), ms: t?.arrivedAt ? Math.round(t.arrivedAt - t.at) : undefined, link: t?.linkId, heldBlocked: t?.heldBlocked, shot: !!shot };
        };
        const ea = await enter(a, "ก");
        const eb = await enter(b, "ข");
        record(
          0,
          STEP0,
          r0[0].length === 0 && r0[1].length === 0 && hud0.hotbar && hud0.help.includes("ตี") && okA && okB && ea.link === "town-gate" && eb.link === "town-gate" && ea.off < 60 && eb.off < 60,
          `เกิดที่ ก ${JSON.stringify(spawnA)} ข ${JSON.stringify(spawnB)} (จุดเกิดผัง ${JSON.stringify({ x: MEADOW_01.spawn.x, y: MEADOW_01.spawn.y })}) · การพาไปห้องอื่น ก ${r0[0].length} ข ${r0[1].length} · ช่องลัดโจมตีในทุ่ง ${hud0.hotbar} · เดิน A* ถึงหน้าประตู ก ${okA} ข ${okB} ใน ${(walkMs / 1000).toFixed(1)} วินาที (ทาง ~${routeLen} px) · เข้าประตู ก ถึงเมืองที่ ${JSON.stringify(ea.at)} ห่างจุดมาถึง ${JSON.stringify(townArrive)} ${ea.off} px ตั๋ว ${ea.ms} ms ปุ่มค้างถูกกัน ${ea.heldBlocked} · ข ที่ ${JSON.stringify(eb.at)} ห่าง ${eb.off} px ตั๋ว ${eb.ms} ms ปุ่มค้างถูกกัน ${eb.heldBlocked} · ภาพจอเปลี่ยนแมพ ก ${ea.shot ? "เก็บได้" : "ไม่ทัน"}`,
        );
      } catch (err) {
        await a.shot("00-fail");
        await b.shot("00-fail");
        record(0, STEP0, false, err.message);
        throw err;
      }
    }

    // 1. เข้าเมือง เห็นกัน ภารกิจ 0/1
    const STEP1 = NEW_PLAYER
      ? "เข้าเมือง 2 คนด้วยการเดินผ่านประตู (ไม่มี 4310) เห็นกัน ภารกิจ 0/1 ไม่มีช่องลัดโจมตี"
      : "เข้าเมือง 2 คน (ไม่มี ?map= เซิร์ฟเวอร์พาไป 4310) เห็นกัน ภารกิจ 0/1 ไม่มีช่องลัดโจมตี";
    try {
      const both = async () => {
        const [va, vb] = [await a.view(), await b.view()];
        const ok = va?.status === "connected" && vb?.status === "connected" && va.mapId === "town-01" && vb.mapId === "town-01" && me(va) && me(vb) && byName(va, NAMES.b).length === 1 && byName(vb, NAMES.a).length === 1;
        return ok ? { va, vb } : undefined;
      };
      const { va } = await waitFor("ทั้งสองเข้าเมืองและเห็นกัน", both, 30_000);
      const qa = await waitFor("ภารกิจของ ก", async () => (await a.town("quests"))?.[0], 10_000);
      const qb = await waitFor("ภารกิจของ ข", async () => (await b.town("quests"))?.[0], 10_000);
      const npcs = await a.town("npcs");
      await sleep(800); // ให้ภาพพื้นและ NPC โหลดเสร็จก่อนเก็บภาพ
      const ra = await redirects(a);
      const rb = await redirects(b);
      const hudA = await a.eval(HUD_JS);
      // คนประกอบฉาก v69 (manifest.actors 45 ตำแหน่ง) วาดเป็นฉาก · ตัววาดชั่วคราวไม่มีภาพ
      const artA = await a.eval("globalThis.__upclassMapArt?.() ?? null");
      // ผู้เล่นใหม่เดินเข้าประตูเอง ไม่มีการพาไปห้องอื่น · แบบเดิมเซิร์ฟเวอร์พาเข้าเมืองด้วย 4310 wrong-map
      const viaRedirect = NEW_PLAYER
        ? (log) => log.length === 0
        : (log) => log.length === 1 && log[0].reason === "wrong-map" && log[0].from === "field" && log[0].roomName === "town" && log[0].followed;
      await a.shot("01-enter");
      await b.shot("01-enter");
      record(
        1,
        STEP1,
        qa.progress === 0 && qa.goal === 1 && !qa.completed && qb.progress === 0 && npcs.length === npcsOnMap("town-01").length && npcs.length >= 4 && npcs.every((n) => n.drawn) && (ART === "0" || artA?.actors === 45) && viaRedirect(ra) && viaRedirect(rb) && !hudA.hotbar && hudA.help.includes("คุยกับ NPC") && !hudA.help.includes("ตี"),
        `การพาไปห้องอื่น ก ${JSON.stringify(ra)} · ข ${JSON.stringify(rb)} · ช่องลัดโจมตีแสดง ${hudA.hotbar} · คำแนะนำ "${hudA.help}" · ก อยู่ที่ ${JSON.stringify(round(me(va)))} (จุดเกิดผัง ${JSON.stringify({ x: TOWN_01.spawn.x, y: TOWN_01.spawn.y })}) · ก ${qa.title} ${qa.progress}/${qa.goal} · ข ${qb.progress}/${qb.goal} · NPC ${npcs.map((n) => n.id).join(", ")} · คนประกอบฉาก ${artA?.actors ?? "-"}/45`,
      );
    } catch (err) {
      await a.shot("01-enter-fail");
      await b.shot("01-enter-fail");
      const brief = async (p) => {
        const v = await p.view();
        return JSON.stringify({ status: v?.status, mapId: v?.mapId, players: v?.players.map((x) => x.name), redirects: await redirects(p) });
      };
      record(1, STEP1, false, `${err.message} · ก ${await brief(a)} · ข ${await brief(b)}`);
      throw err;
    }

    // 2. คุยกับเจ้าหน้าที่กิลด์
    const portrait = {};
    const clerk = TOWN_01_SPOTS.clerk;
    const nearClerk = snap("town-01", { x: clerk.x - 85, y: clerk.y + 35 });
    try {
      const reached = await walkTo(a, "town-01", nearClerk, 10, 20_000);
      await sleep(300);
      const inRange = await a.town("inRange");
      await a.shot("02-near-clerk");
      const logBefore = (await a.town("interactLog")).length;
      await a.key("KeyE");
      const dlg = await waitFor("กล่องบทพูดเปิด", async () => {
        const d = await a.town("dialog");
        return d?.open ? d : undefined;
      }, 5_000);
      const q1 = await waitFor("ภารกิจเป็น 1/1", async () => {
        const q = (await a.town("quests"))?.[0];
        return q?.completed ? q : undefined;
      }, 5_000);
      // ภาพผู้พูดตัดจากแผ่นท่าพัก อาจมาหลังกล่องเปิด รอให้วาดก่อนถ่าย
      portrait.first = await waitFor("ภาพผู้พูด", async () => {
        const d = await a.town("dialog");
        return d?.speaker ? d : undefined;
      }, 5_000).catch(() => a.town("dialog"));
      await sleep(250);
      await a.shot("03-dialog");
      await a.shotClip("03-dialog-box", { x: Math.round(W / 2 - 340), y: H - 330, width: 680, height: 320 });
      const lines = [dlg.line];
      for (let i = 0; i < 4; i++) {
        await a.key("KeyE");
        await sleep(200);
        const d = await a.town("dialog");
        if (!d?.open) break;
        portrait.lastPage = d;
        lines.push(d.line);
      }
      const closed = !(await a.town("dialog"))?.open;
      // คุยซ้ำ: ส่งใหม่ได้ ภารกิจต้องไม่นับเกิน 1
      await a.key("KeyE");
      await waitFor("กล่องบทพูดเปิดรอบสอง", async () => (await a.town("dialog"))?.open, 5_000);
      await sleep(300);
      portrait.again = await a.town("dialog");
      await a.key("Escape");
      await sleep(300);
      const q2 = (await a.town("quests"))?.[0];
      const ilog = await a.town("interactLog");
      const okTalks = ilog.slice(logBefore).filter((e) => e.ok && e.npcId === "guild-clerk").length;
      const qb = (await b.town("quests"))?.[0];
      const pos = me(await a.view());
      record(
        2,
        "เดินไปคุยเจ้าหน้าที่ กด E ภารกิจเป็น 1/1",
        reached && inRange === "guild-clerk" && dlg.npcId === "guild-clerk" && lines.length >= 2 && closed && q1.progress === 1 && q2.progress === 1 && q2.goal === 1 && okTalks === 2 && qb?.progress === 0,
        `เดินถึง ${reached} ที่ ${JSON.stringify(round(pos))} ห่างเจ้าหน้าที่ ${pos ? dist(pos, clerk).toFixed(0) : "?"} px (ระยะคุย ${TALK_RANGE}) · ปุ่ม E ขึ้นที่ ${inRange} · บทพูดจากเซิร์ฟเวอร์ ${lines.length} บรรทัด: ${lines.map((l) => `"${l}"`).join(" / ")} · E จนปิด ${closed} · ภารกิจ ${q1.progress}/${q1.goal} คุยซ้ำแล้วยัง ${q2.progress}/${q2.goal} (ได้คำตอบคุย ${okTalks} ครั้ง) · ข ยัง ${qb?.progress}/${qb?.goal}`,
      );
    } catch (err) {
      record(2, "เดินไปคุยเจ้าหน้าที่ กด E ภารกิจเป็น 1/1", false, err.message);
    }

    // 2v. ภาพผู้พูด (v72): คนในฉากที่ยืนตรงจุดเจ้าหน้าที่ ใช้ภาพและทิศของตัวนั้น · วาดครั้งเดียว ไม่วาดใหม่ระหว่างเปลี่ยนหน้าหรือคุยซ้ำ
    if (ART !== "0") {
      const want = TOWN_V69_ACTORS.find((x) => Math.hypot(x.x - clerk.x, x.y - clerk.y) <= 4);
      const key = want ? `guild-clerk|${want.sprite}|${want.flip ? 1 : 0}` : "?";
      const { first: f, lastPage: l, again: g } = portrait;
      record(
        "2v",
        "ภาพผู้พูด = คนในฉากตรงจุด NPC วาดครั้งเดียว",
        !!f && f.speaker === key && f.portraitInk > 15 && f.portraitPaints >= 1 && l?.portraitPaints === f.portraitPaints && g?.portraitPaints === f.portraitPaints && g?.speaker === key,
        `คนในฉากตรงจุด ${JSON.stringify(want)} · วาด "${f?.speaker}" (ต้องเป็น "${key}") · พิกเซลทึบ ${f?.portraitInk}% · วาด ${f?.portraitPaints} ครั้ง → หน้าสุดท้าย ${l?.portraitPaints} → คุยซ้ำ ${g?.portraitPaints} (${g?.speaker})`,
      );
    }

    // 3. คลิกยาม = ไม่มีอะไร · คลิกกระดานจากไกล = ไม่ส่ง
    try {
      const before = (await a.town("interactLog")).length;
      const sentBefore = (await a.view())?.hitCount;
      const guard = await a.town("screenOf", "gate-guard-east");
      if (guard) await a.click(guard.x, guard.y);
      await sleep(600);
      const afterGuard = (await a.town("interactLog")).length;
      const dlgGuard = await a.town("dialog");
      const boardAt = await a.town("screenOf", "quest-board");
      let farNotice = [];
      if (boardAt) {
        await a.click(boardAt.x, boardAt.y);
        await sleep(150);
        farNotice = await notices(a);
      }
      await sleep(500);
      const afterBoard = (await a.town("interactLog")).length;
      const boardOpen = (await a.town("board"))?.open;
      const view = await a.view();
      record(
        3,
        "คลิกยามไม่มีผล · คลิกกระดานจากไกลไม่ส่ง",
        before === afterGuard && afterGuard === afterBoard && !dlgGuard?.open && !boardOpen && view?.hitCount === sentBefore && (ART === "0" || farNotice.some((t) => t.includes("ไกล"))),
        `คลิกยามที่จอ ${JSON.stringify(round(guard))}: คำขอคุยเพิ่ม ${afterGuard - before} · คลิกกระดานที่จอ ${JSON.stringify(round(boardAt))} จากระยะ ${me(view) ? dist(me(view), TOWN_01_SPOTS.board).toFixed(0) : "?"} px: คำขอเพิ่ม ${afterBoard - afterGuard} · ข้อความบนจอ ${JSON.stringify(farNotice)} · ไม่มีการโจมตีในเมือง (hitCount ${view?.hitCount})`,
      );
    } catch (err) {
      record(3, "คลิกยามไม่มีผล · คลิกกระดานจากไกลไม่ส่ง", false, err.message);
    }

    // 4. กระดานภารกิจ: E เปิด Esc ปิด · คลิกเปิด Esc ปิด
    try {
      const board = TOWN_01_SPOTS.board;
      const front = snap("town-01", { x: board.x, y: board.y + 48 });
      const reached = await walkTo(a, "town-01", front, 10, 25_000);
      await sleep(300);
      const inRange = await a.town("inRange");
      await a.key("KeyE");
      const opened = await waitFor("แผงกระดานเปิด", async () => {
        const s = await a.town("board");
        return s?.open ? s : undefined;
      }, 5_000);
      await sleep(250);
      await a.shot("04-board");
      await a.shotClip("04-board-panel", { x: Math.round(W / 2 - 300), y: Math.round(H / 2 - 180), width: 600, height: 360 });
      await a.key("Escape");
      await sleep(300);
      const closedByEsc = !(await a.town("board"))?.open;
      const at = await a.town("screenOf", "quest-board");
      await a.click(at.x, at.y);
      const reopened = await waitFor("แผงกระดานเปิดด้วยคลิก", async () => (await a.town("board"))?.open, 5_000).catch(() => false);
      await a.key("Escape");
      await sleep(300);
      const closedAgain = !(await a.town("board"))?.open;
      record(
        4,
        "เปิด/ปิดกระดานภารกิจ",
        reached && inRange === "quest-board" && opened.rows.some((r) => r.includes("ก้าวแรกของนักผจญภัย")) && closedByEsc && reopened && closedAgain,
        `ยืนที่ ${JSON.stringify(round(me(await a.view())))} ปุ่ม E ขึ้นที่ ${inRange} · E เปิด: ${JSON.stringify(opened.rows)} · Esc ปิด ${closedByEsc} · คลิกเปิด ${!!reopened} · Esc ปิด ${closedAgain}`,
      );
    } catch (err) {
      record(4, "เปิด/ปิดกระดานภารกิจ", false, err.message);
    }

    // 4v. แตะตัวติดตามภารกิจ (เมือง) = รายการอ่านอย่างเดียว ไม่ส่งคำขอ · Esc ปิด
    if (ART !== "0") {
      try {
        await a.shotClip("04v-tracker-town", { x: W - 340, y: 0, width: 340, height: 460 });
        const before = (await a.town("interactLog")).length;
        const tr = await a.eval(TRACKER_JS);
        await a.click(tr.x, tr.y);
        const opened = await waitFor("รายการภารกิจจากตัวติดตาม", async () => {
          const s = await a.town("board");
          return s?.open ? s : undefined;
        }, 3_000);
        await sleep(250);
        await a.shot("04v-tracker-list-town");
        const after = (await a.town("interactLog")).length;
        await a.key("Escape");
        await sleep(250);
        const closed = !(await a.town("board"))?.open;
        record(
          "4v",
          "แตะตัวติดตาม (เมือง) = รายการอ่านอย่างเดียว ไม่ส่งคำขอ",
          opened.source === "tracker" && opened.rows.some((r) => r.includes("ก้าวแรกของนักผจญภัย")) && after === before && closed,
          `ตัวติดตาม ${tr.w}×${tr.h} "${tr.text}" · เปิดจาก ${opened.source} แถว ${JSON.stringify(opened.rows)} ท้ายแผง "${opened.note}" · คำขอคุยเพิ่ม ${after - before} · Esc ปิด ${closed}`,
        );
      } catch (err) {
        record("4v", "แตะตัวติดตาม (เมือง) = รายการอ่านอย่างเดียว ไม่ส่งคำขอ", false, err.message);
      }
    }

    // 5. ดันกำแพงหน้าอาคารกิลด์ (ขอบชนตัวอาคาร ขอบล่าง y = โคน + dy + h/2 ≈ 866)
    let pushed;
    try {
      const hall = TOWN_01.props.find((p) => p.id === "guild-hall");
      const body = propDefsOf(TOWN_01)["guild-hall"].colliders[0];
      const wallY = hall.y + body.dy + body.h / 2;
      const below = snap("town-01", { x: hall.x, y: wallY + 150 });
      const reached = await walkTo(a, "town-01", below, 10, 25_000);
      await trackStart(a, NAMES.a);
      const held = new Set();
      await setKeys(a, held, { x: 0, y: -1 });
      await sleep(1_500);
      await setKeys(a, held, { x: 0, y: 0 });
      await sleep(400);
      const samples = await trackStop(a);
      const server = samples.map((s) => ({ x: s.x, y: s.y }));
      const drawn = samples.filter((s) => s.dx !== null).map((s) => ({ x: s.dx, y: s.dy }));
      const serverBlocked = server.filter((p) => !isFree("town-01", p)).length;
      const drawnBlocked = drawn.filter((p) => !isFree("town-01", p)).length;
      const minY = Math.min(...server.map((p) => p.y));
      const end = me(await a.view());
      pushed = end;
      await a.shot("05-wall");
      record(
        5,
        "ดันกำแพงอาคารกิลด์ค้างไม่ทะลุ",
        reached && server.length > 3 && serverBlocked === 0 && drawnBlocked === 0 && minY > wallY && end.y - wallY < PLAYER.bodyRadius + 12,
        `เริ่มที่ ${JSON.stringify(round(below))} กด W ค้าง 1.5 วินาที · หยุดที่ ${JSON.stringify(round(end))} ขอบกำแพง y=${wallY} · y น้อยสุดที่เซิร์ฟเวอร์ส่ง ${minY.toFixed(1)} · จุดเซิร์ฟเวอร์ทับขอบชน ${serverBlocked}/${server.length} · จุดที่วาดทับ ${drawnBlocked}/${drawn.length}`,
      );
    } catch (err) {
      record(5, "ดันกำแพงอาคารกิลด์ค้างไม่ทะลุ", false, err.message);
    }

    // 5b. หลังอาคารกิลด์: อาคารบังตัวเรา ต้องจางลง (จุด (3760,600) อยู่หลังหลังคา: เหนือโคนอาคาร 268 px ห่างกลาง 80 px เดินถึงได้จากหน้ากระดาน)
    try {
      const behind = snap("town-01", { x: 3760, y: 600 });
      const reached = await walkTo(a, "town-01", behind, 16, 40_000);
      await sleep(900);
      const st = await a.eval("globalThis.__upclassMapArt?.() ?? null");
      await a.shot("05b-behind-hall");
      record(
        "5b",
        "เดินหลังอาคารกิลด์ อาคารที่บังจางลง",
        reached && (ART === "0" || (st?.propsFaded ?? 0) > 0),
        `ถึง ${JSON.stringify(round(me(await a.view())))} (${reached ? "ถึง" : "ไม่ถึง"}) · ของที่จางอยู่ ${st?.propsFaded ?? "-"} ชิ้น${ART === "0" ? " (ตัววาดชั่วคราวไม่จาง)" : ""}`,
      );
    } catch (err) {
      record("5b", "เดินหลังอาคารกิลด์ อาคารที่บังจางลง", false, err.message);
    }

    // 6. ข เห็น ก ที่ตำแหน่งเดียวกับเซิร์ฟเวอร์
    try {
      await sleep(300);
      const [va, vb] = [await a.view(), await b.view()];
      const self = me(va);
      const seen = byName(vb, NAMES.a)[0];
      const gap = self && seen ? dist(self, seen) : Infinity;
      const drawnGap = seen?.drawn && self ? dist(seen.drawn, self) : Infinity;
      await b.shot("06-b-sees-a");
      record(6, "ข เห็น ก ตรงตำแหน่งเซิร์ฟเวอร์", gap < 0.01 && drawnGap < 2, `ก (เซิร์ฟเวอร์) ${JSON.stringify(round(self))} · ข ได้ ${JSON.stringify(round(seen))} ห่าง ${gap.toFixed(3)} px · ข วาดห่าง ${drawnGap.toFixed(2)} px`);
    } catch (err) {
      record(6, "ข เห็น ก ตรงตำแหน่งเซิร์ฟเวอร์", false, err.message);
    }

    // 6c. ป้ายชื่อไม่ทับกัน: ข เดินมายืนชิด ก · บนจอ ก ป้ายตัวเองอยู่ที่เดิม ป้าย ข ยกขึ้นเหนือป้าย ก
    if (ART !== "0") {
      try {
        const at = me(await a.view());
        await walkTo(b, "town-01", snap("town-01", { x: at.x + 14, y: at.y + 10 }), 8, 15_000);
        await sleep(500);
        const plates = await a.read("globalThis.__upclassPlates?.() ?? []");
        const mine = plates.find((p) => p.self);
        const other = plates.find((p) => p.name === NAMES.b);
        const gap = dist(me(await a.view()), me(await b.view()));
        await a.shotClip("06c-nameplates", { x: Math.round(W / 2 - 200), y: Math.round(H / 2 - 280), width: 400, height: 380 });
        // กล่องป้ายหลังยก (พิกเซลโลก) ต้องไม่ซ้อนกันทุกคู่ · ป้ายตัวเราไม่ขยับ ป้ายอีกคนถูกยก
        const hit = (p, q) => Math.abs(p.box.x - q.box.x) < (p.box.width + q.box.width) / 2 && p.box.top < q.box.top + q.box.height && q.box.top < p.box.top + p.box.height;
        const boxes = plates.filter((p) => p.box);
        const overlaps = boxes.flatMap((p, i) => boxes.slice(i + 1).filter((q) => hit(p, q)).map((q) => `${p.name}/${q.name}`));
        record(
          "6c",
          "ป้ายชื่อคนยืนชิดกันไม่ทับ",
          boxes.length >= 2 && mine?.lift === 0 && (other?.lift ?? 0) > 0 && overlaps.length === 0,
          `ก กับ ข ห่าง ${gap.toFixed(0)} px · ป้ายทับกัน ${overlaps.length} คู่ · ป้าย ${JSON.stringify(plates)}`,
        );
      } catch (err) {
        record("6c", "ป้ายชื่อคนยืนชิดกันไม่ทับ", false, err.message);
      }
    }

    // 6b. แผนที่ใหญ่ในเมือง: M เปิด เห็นจุดสำคัญ 11 จุด ประตูทุ่ง (เปิด) Esc ปิด
    try {
      await a.key("KeyM");
      const wm = await waitFor("แผนที่ใหญ่เปิด", async () => {
        const r = await a.read("__upclass.worldMap.read()");
        return r?.open ? r : undefined;
      }, 5_000);
      const title = await a.eval(`document.querySelector(".wmap-title")?.textContent`);
      const img = await a.eval(`document.querySelector(".wmap-img")?.getAttribute("src")`);
      await sleep(400);
      await a.shot("06b-town-map");
      await a.key("Escape");
      await sleep(300);
      const closed = !(await a.read("__upclass.worldMap.read()"))?.open;
      const want = TOWN_01.landmarks.map((l) => l.name);
      const gotMarks = want.filter((n) => wm.labels.includes(n)).length;
      // ทางออกบนแผนที่ใหญ่ใช้ชื่อจุดสำคัญที่ตรงกับจุดเชื่อม (ประตูสู่ทุ่งใบอ่อน) ไม่ใช่ชื่อจุดเชื่อม
      const wantExit = worldMapMarkers(TOWN_01).find((m) => m.exit?.id === TOWN_GATE.id && m.exit.open)?.name;
      record(
        "6b",
        "แผนที่ใหญ่ในเมือง (M เปิด Esc ปิด)",
        String(title).includes("หมู่บ้านนักผจญภัย") && want.length === 11 && gotMarks === 11 && !!wm.self && wm.others >= 1 && String(img).includes("v71/map/town-01.webp") && !!wantExit && wm.exits.includes(wantExit) && (wm.closedExits ?? []).length === 0 && !!wm.self && closed,
        `ชื่อ "${title}" · ภาพ ${img} · จุดสำคัญ ${gotMarks}/${want.length} ${JSON.stringify(wm.labels)} · ทางออก ${JSON.stringify(wm.exits)} (ผัง ${wantExit} เปิด · ยังไม่เปิด ${JSON.stringify(wm.closedExits ?? [])}) · ตัวเรา ${!!wm.self} · ผู้เล่นอื่น ${wm.others} · ขนาด ${wm.size.width}×${wm.size.height} · Esc ปิด ${closed}`,
      );
    } catch (err) {
      record("6b", "แผนที่ใหญ่ในเมือง (M เปิด Esc ปิด)", false, err.message);
    }

    // 7. ย้ายแมพไปกลับหลายรอบผ่านประตูเมือง ↔ ประตูทุ่ง
    const tCount = async (p) => (await p.town("transferLog"))?.length ?? 0;
    const inMapOf = (p, mapId) => async () => {
      const v = await p.view();
      return v?.status === "connected" && v.mapId === mapId && me(v) ? v : undefined;
    };
    /** เดินเข้าวงจุดเชื่อมจนได้ตั๋ว แล้วรอถึงแมพปลายทาง (จุดมาถึงอยู่ฝั่งไหนของวง ก็เดินเข้าจากฝั่งนั้น) */
    async function cross(p, fromMap, link, toMap, shotName) {
      const before = await tCount(p);
      let shot;
      const ticket = async () => {
        if ((await tCount(p)) > before) {
          if (shotName && !shot) shot = await p.shot(shotName);
          return true;
        }
        return false;
      };
      const side = Math.sign(link.arrive.y - link.y) || 1;
      await walkTo(p, fromMap, snap(fromMap, { x: link.x, y: link.y + side * (link.radius - 10) }), 6, 45_000, ticket);
      if (!(await ticket())) {
        const held = new Set();
        await setKeys(p, held, { x: 0, y: -side });
        await waitFor("ได้ตั๋วย้ายแมพ", ticket, 4_000).catch(() => false);
        await setKeys(p, held, { x: 0, y: 0 });
      }
      const got = await ticket();
      await waitFor(`ถึง ${toMap}`, inMapOf(p, toMap), 20_000);
      await sleep(700);
      const at = me(await p.view());
      const tl = (await p.town("transferLog")) ?? [];
      const t = tl[tl.length - 1];
      return { got, at: round(at), ms: t?.arrivedAt ? Math.round(t.arrivedAt - t.at) : undefined, heldBlocked: t?.heldBlocked, shot: !!shot };
    }
    if (!flag("no-transfer")) {
      const ROUNDS = Number(opt("rounds", "3"));
      for (let i = 1; i <= ROUNDS; i++) {
        const no = i === 1 ? 7 : `7-${i}`;
        const bInMeadow = i === 2;
        const name = `ย้ายแมพรอบ ${i}: เมือง → ทุ่ง → เมือง (ข ${bInMeadow ? "รอดูที่ทุ่ง" : "ดูอยู่ในเมือง"})`;
        try {
          if (bInMeadow) {
            await cross(b, "town-01", TOWN_GATE, "meadow-01");
            await walkTo(b, "meadow-01", snap("meadow-01", { x: MEADOW_GATE.arrive.x + 170, y: MEADOW_GATE.arrive.y + 110 }), 16, 10_000);
          }
          const out = await cross(a, "town-01", TOWN_GATE, "meadow-01", i === 1 ? "07-transfer-screen" : undefined);
          const hudMeadow = await a.eval(HUD_JS);
          const npcsInMeadow = await a.town("npcs");
          const seenOut = bInMeadow
            ? await waitFor("ข (ทุ่ง) เห็น ก ปรากฏ", async () => byName(await b.view(), NAMES.a)[0], 8_000).catch(() => undefined)
            : await waitFor("ข (เมือง) เลิกเห็น ก", async () => byName(await b.view(), NAMES.a).length === 0, 8_000).catch(() => false);
          const screen1 = await a.town("transferScreen");
          await a.shot(`07-r${i}-meadow-arrive`);
          if (bInMeadow) await b.shot(`07-r${i}-b-sees-a-meadow`);
          const back = await cross(a, "meadow-01", MEADOW_GATE, "town-01", i === 1 ? "07-transfer-screen-back" : undefined);
          const hudTown = await a.eval(HUD_JS);
          const seenBack = bInMeadow
            ? await waitFor("ข (ทุ่ง) เลิกเห็น ก", async () => byName(await b.view(), NAMES.a).length === 0, 8_000).catch(() => false)
            : await waitFor("ข (เมือง) เห็น ก ปรากฏ", async () => byName(await b.view(), NAMES.a)[0], 10_000).catch(() => undefined);
          const quests = (await a.town("quests"))?.[0];
          const screen2 = await a.town("transferScreen");
          await a.shot(`07-r${i}-town-return`);
          if (!bInMeadow) await b.shot(`07-r${i}-b-sees-a-town`);
          if (bInMeadow) await cross(b, "meadow-01", MEADOW_GATE, "town-01");
          const offOut = dist(out.at, MEADOW_GATE.arrive);
          const offBack = dist(back.at, TOWN_GATE.arrive);
          const seeOk = bInMeadow
            ? !!seenOut && dist(seenOut, MEADOW_GATE.arrive) < 60 && seenBack === true
            : seenOut === true && !!seenBack && dist(seenBack, TOWN_GATE.arrive) < 60;
          const shown1 = screen1?.lastShownMs ?? 0;
          const shown2 = screen2?.lastShownMs ?? 0;
          // v71: การ์ดย้ายพื้นที่มีป้ายแมพที่ไปถึง (ทุ่งขาไป เมืองขากลับ)
          const badges = ART === "0" || (String(screen1?.badge).includes("meadow-01-badge") && String(screen2?.badge).includes("town-01-badge"));
          record(
            no,
            name,
            out.got && back.got && offOut < 60 && offBack < 60 && seeOk && quests?.progress === 1 && shown1 >= 400 && shown2 >= 400 && !screen2?.shown && badges &&
              npcsInMeadow?.length === 0 && hudMeadow.hotbar && hudMeadow.help.includes("ตี") && !hudTown.hotbar && hudTown.help.includes("คุยกับ NPC"),
            `ถึงทุ่งที่ ${JSON.stringify(out.at)} ห่างจุดมาถึง ${JSON.stringify(MEADOW_GATE.arrive)} ${offOut.toFixed(0)} px (ตั๋วถึงใน ${out.ms} ms ปุ่มค้างถูกกัน ${out.heldBlocked}) · กลับเมืองที่ ${JSON.stringify(back.at)} ห่าง ${JSON.stringify(TOWN_GATE.arrive)} ${offBack.toFixed(0)} px (${back.ms} ms ปุ่มค้างถูกกัน ${back.heldBlocked}) · ข ${bInMeadow ? `(ทุ่ง) เห็น ก ปรากฏที่ ${JSON.stringify(round(seenOut))} แล้วหาย ${seenBack}` : `(เมือง) เห็น ก หาย ${seenOut} แล้วปรากฏที่ ${JSON.stringify(round(seenBack))}`} · จอเปลี่ยนแมพ ${shown1}/${shown2} ms ปิดแล้ว ${!screen2?.shown} · ช่องลัดโจมตี ทุ่ง ${hudMeadow.hotbar} เมือง ${hudTown.hotbar} · NPC ในทุ่ง ${npcsInMeadow?.length} · ภารกิจ ${quests?.progress}/${quests?.goal}${out.shot ? " · ภาพจอเปลี่ยนแมพเก็บได้" : ""} · ป้ายแมพบนการ์ด ${String(screen1?.badge).split("/").pop()} / ${String(screen2?.badge).split("/").pop()}`,
          );
        } catch (err) {
          await a.shot(`07-r${i}-fail`);
          await b.shot(`07-r${i}-fail`);
          record(no, name, false, err.message);
          // ให้ข้อถัดไปเริ่มจากเมือง
          for (const p of [a, b]) if ((await p.view())?.mapId === "meadow-01") await cross(p, "meadow-01", MEADOW_GATE, "town-01").catch(() => undefined);
        }
      }
    }

    // 7b. ก รีโหลดหน้าโดยไม่มี ?map= : กลับห้องเมืองที่จำไว้ (ห้องล่าสุดที่เดินเข้า) ตัวเดิม ไม่ซ้ำตัว
    if (!flag("no-transfer")) {
      try {
        const url = gameUrl("a", NAMES.a).replace(/([?&])map=town-01&?/, "$1").replace(/[?&]$/, "");
        await a.send("Page.navigate", { url });
        await waitFor("ก กลับเข้าเกมหลังรีโหลด", async () => {
          const x = await a.view();
          return x?.status === "connected" && me(x) ? x : undefined;
        }, 25_000);
        await sleep(1_500);
        // อ่านใหม่หลังรอ: ครั้งแรกที่ต่อติดอาจเร็วกว่าฉากเปลี่ยนแมพ 1 เฟรม
        const v = await a.view();
        const vb = await b.view();
        const copies = byName(vb, NAMES.a).length;
        const quests = (await a.town("quests"))?.[0];
        record(
          "7b",
          "รีโหลด (ไม่มี ?map=) กลับเมืองที่จำไว้ ไม่ซ้ำตัว",
          v.mapId === "town-01" && copies === 1 && quests?.progress === 1,
          `URL ${url.replace(CLIENT, "")} · กลับมาที่แมพ ${v.mapId} ตำแหน่ง ${JSON.stringify(round(me(v)))} · ข เห็นชื่อ ก ${copies} ตัว · ภารกิจ ${quests?.progress}/${quests?.goal}`,
        );
      } catch (err) {
        record("7b", "รีโหลด (ไม่มี ?map=) กลับเมืองที่จำไว้ ไม่ซ้ำตัว", false, err.message);
      }
    }

    // 7c / 7d. ออกเกมตอนอยู่เมือง (ปิดแท็บ) แล้วเปิดแท็บใหม่แบบไม่มี ?map= และไม่มีห้องที่จำไว้ ต้องเข้าเมือง
    const reopen = async (no, name, expectReason, waitMs) => {
      try {
        const before = await a.view();
        if (before?.mapId !== "town-01") throw new Error(`ก ไม่ได้อยู่เมืองก่อนออก (${before?.mapId})`);
        a = await closeGame(A);
        if (waitMs > 0) {
          log(`${no}: รอ ${waitMs / 1000} วินาทีให้หมดเวลารอต่อใหม่`);
          await sleep(waitMs);
        }
        const gone = (await b.view())?.players.filter((p) => p.name === NAMES.a) ?? [];
        const url = gameUrl("a", NAMES.a);
        await a.send("Page.navigate", { url });
        await waitFor("ก เข้าเกมใหม่", async () => {
          const x = await a.view();
          return x?.status === "connected" && me(x) ? x : undefined;
        }, 25_000);
        await sleep(1_500);
        // อ่านใหม่หลังรอ: ครั้งแรกที่ต่อติดอาจเร็วกว่าฉากเปลี่ยนแมพ 1 เฟรม (13 ธ.ค. รอบ 1366 r1 เห็น meadow-01 ทั้งที่ภาพเป็นเมือง)
        const v = await a.view();
        const log2 = await redirects(a);
        const copies = byName(await b.view(), NAMES.a).length;
        const quests = (await a.town("quests"))?.[0];
        const memory = await a.eval(`Object.keys(sessionStorage).filter((k) => k.startsWith("upclass.room")).map((k) => sessionStorage.getItem(k))`);
        await a.shot(`${no}-reopen`);
        record(
          no,
          name,
          v.mapId === "town-01" && log2.length === 1 && log2[0].reason === expectReason && log2[0].from === "field" && log2[0].roomName === "town" && copies === 1 && quests?.progress === 1,
          `URL ${url.replace(CLIENT, "")} · ก่อนเปิดใหม่ ข เห็น ก ${gone.length} ตัว${gone[0]?.disconnected ? " (รอต่อใหม่)" : ""} · การพาไปห้องอื่น ${JSON.stringify(log2)} · เข้าแมพ ${v.mapId} ตำแหน่ง ${JSON.stringify(round(me(v)))} · ห้องที่จำในแท็บ ${JSON.stringify(memory)} · ข เห็นชื่อ ก ${copies} ตัว · ภารกิจ ${quests?.progress}/${quests?.goal}`,
        );
      } catch (err) {
        await a.shot(`${no}-reopen-fail`);
        const page = await a.eval(`({ url: location.href, ready: document.readyState, debug: !!globalThis.__upclass, canvas: !!document.querySelector("canvas"), status: globalThis.__upclass?.link?.status, redirects: globalThis.__upclass?.link?.redirectLog })`).catch((e) => e.message);
        record(no, name, false, `${err.message} · หน้า ${JSON.stringify(page)} · [link] ${JSON.stringify(a.linkLog.slice(-6))}`);
      }
    };
    if (!flag("no-transfer")) {
      await reopen("7c", "ออกเกมในเมือง เปิดใหม่ทันที (ไม่มี ?map=) → เมือง (4310 in-other-room)", "in-other-room", 0);
      if (!flag("no-wait")) await reopen("7d", "ออกเกมในเมือง รอ 33 วินาทีแล้วเปิดใหม่ (ไม่มี ?map=) → เมือง (4310 wrong-map)", "wrong-map", 33_000);
    }

    // 9. ความลื่นและการโหลดภาพที่ ลานกิลด์ ตลาด ประตูเมือง (ฝั่งเมือง) ประตูฝั่งทุ่ง
    if (!flag("no-transfer")) {
      const perf = [];
      // เฟรมช้าตั้งแต่เปิดหน้านี้ (buffered) แยกตามช่วงที่อ่าน
      await a.eval(LOAF_JS);
      const stop = async (label, mapId, at) => {
        const ok = await walkTo(a, mapId, snap(mapId, at), 24, 45_000);
        await sleep(2_500);
        const r = await a.eval(PERF_JS);
        await a.shot(`09-${label}`);
        // หน่วยความจำ JS ที่ถูกใช้อยู่จริง: เก็บขยะก่อนอ่าน (อ่าน FPS ไปก่อนแล้ว การหยุดเก็บขยะจึงไม่นับเป็นเฟรมช้า)
        r.heapAfterGcMB = await a
          .send("HeapProfiler.collectGarbage")
          .then(() => a.eval("Math.round(performance.memory.usedJSHeapSize / 1048576)"))
          .catch(() => null);
        perf.push({ label, ok, at: round(me(await a.view())), ...r });
      };
      const idle = [];
      let meadowMap;
      let meadowList;
      try {
        await stop("plaza", "town-01", { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y + 60 });
        // ท่าพัก NPC ที่ลาน: 3 จังหวะห่างกัน 0.7 วินาที เฟรมเปลี่ยนตามเวลา และคนข้าง ๆ ไม่ขยับพร้อมกัน
        for (let i = 0; i < 3; i++) {
          idle.push((await a.eval("globalThis.__upclassMapArt?.()?.npcFrames ?? []")).slice(0, 20));
          await a.shotClip(`09-plaza-idle-${i}`, { x: Math.round(W / 2 - 560), y: Math.round(H / 2 - 300), width: 1120, height: 600 });
          await sleep(700);
        }
        await stop("market", "town-01", { x: 6060, y: 1740 });
        await stop("town-gate", "town-01", { x: TOWN_GATE.arrive.x, y: TOWN_GATE.arrive.y + 40 });
        // ภาพใกล้ประตู (นอกวงจุดเชื่อม) ให้เห็นตัวประตูและป้ายทางออกที่ลอยสูงเหนือประตู
        await walkTo(a, "town-01", snap("town-01", { x: TOWN_GATE.x + 40, y: TOWN_GATE.y + 140 }), 24, 20_000);
        await sleep(800);
        await a.shot("09b-town-gate-sign");
        await cross(a, "town-01", TOWN_GATE, "meadow-01");
        await stop("meadow-gate", "meadow-01", { x: MEADOW_GATE.arrive.x, y: MEADOW_GATE.arrive.y + 60 });
        // แผนที่ทุ่ง: ทางที่ยังไม่เปิด (ถ้ำ) มีป้าย "ยังไม่เปิด" + กุญแจ · ตัวติดตามในทุ่งแตะได้ (อ่านอย่างเดียว)
        await a.key("KeyM");
        meadowMap = await waitFor("แผนที่ทุ่งเปิด", async () => {
          const r = await a.read("__upclass.worldMap.read()");
          return r?.open ? r : undefined;
        }, 5_000).catch(() => undefined);
        await sleep(500);
        if (meadowMap) {
          meadowMap.lock = await a.eval(`!!document.querySelector(".wmap-closed img")?.complete`);
          meadowMap.img = await a.eval(`document.querySelector(".wmap-img")?.getAttribute("src")`);
        }
        await a.shot("09-meadow-map");
        await a.key("Escape");
        await sleep(300);
        const tr = await a.eval(TRACKER_JS);
        const before = (await a.town("interactLog")).length;
        if (tr) await a.click(tr.x, tr.y);
        await sleep(400);
        meadowList = { ...(await a.town("board")), sent: (await a.town("interactLog")).length - before };
        await a.shot("09-meadow-tracker-list");
        await a.key("Escape");
        await sleep(300);
        meadowList.closed = !(await a.town("board"))?.open;
        const fpsOf = (t) => Number(/FPS ([\d.]+)/.exec(t ?? "")?.[1] ?? 0);
        const moved = idle.length === 3 && idle[0].length >= 10 && idle[0].some((f, i) => f !== idle[2][i]) && new Set(idle[0]).size >= 5;
        record(
          "9v",
          "ท่าพัก NPC · แผนที่ทุ่ง (ถ้ำยังไม่เปิด + กุญแจ) · ตัวติดตามในทุ่ง",
          ART === "0" ||
            (moved && (meadowMap?.closedExits ?? []).length >= 1 && meadowMap.lock && String(meadowMap.img).includes("v71/map/meadow-01.webp") && meadowList?.source === "tracker" && meadowList.sent === 0 && meadowList.closed),
          `เฟรมท่าพัก 3 จังหวะ ${JSON.stringify(idle)} · แผนที่ทุ่ง ภาพ ${meadowMap?.img} ทางออก ${JSON.stringify(meadowMap?.exits)} ยังไม่เปิด ${JSON.stringify(meadowMap?.closedExits)} กุญแจ ${meadowMap?.lock} · รายการจากตัวติดตามในทุ่ง ${meadowList?.source} ${JSON.stringify(meadowList?.rows)} คำขอเพิ่ม ${meadowList?.sent} ปิด ${meadowList?.closed}`,
        );
        record(
          9,
          "ความลื่นและการโหลดภาพ: ลานกิลด์ ตลาด ประตูเมือง ประตูฝั่งทุ่ง",
          perf.length === 4 && perf.every((p) => p.ok && fpsOf(p.fps) >= 30 && (ART === "0" || (p.art && p.art.failures === 0 && p.art.tilesFallback === 0))),
          perf
            .map(
              (p) =>
                `${p.label} ${JSON.stringify(p.at)}: ${p.fps || "ไม่มีกล่อง FPS"} · JS heap ${p.heapMB} MB (หลังเก็บขยะ ${p.heapAfterGcMB ?? "-"} MB) · ภาพถอดรหัสอยู่ ${p.art?.imagesLoaded ?? "-"} ภาพ ${p.art?.decodedMB ?? "-"} MB (แผ่นท่าพัก ${p.art?.npcSheets ?? "-"} แผ่น ${p.art?.npcSheetMB ?? "-"} MB แบบ ${p.art?.npcSheetMode ?? "-"}) · พื้นในจอ ${p.art?.tilesShown ?? "-"} ชิ้น ใช้ภาพรอง ${p.art?.tilesFallback ?? "-"} · ของที่วาด ${p.art?.propsDrawn ?? "-"} · โหลด/คืน ${p.art?.loads ?? "-"}/${p.art?.releases ?? "-"} · เฟรมช้า ${JSON.stringify(p.loaf ?? [])}`,
            )
            .join(" | "),
        );
      } catch (err) {
        record(9, "ความลื่นและการโหลดภาพ: ลานกิลด์ ตลาด ประตูเมือง ประตูฝั่งทุ่ง", false, `${err.message} · ${JSON.stringify(perf)}`);
      }
    }

    // 7e. ปิดแท็บระหว่างย้ายแมพ แล้วเปิดใหม่ (ไม่มี ?map=): เซิร์ฟเวอร์พาไปแมพที่ถูกต้อง ตัวเดียว ภารกิจไม่หาย
    if (!flag("no-transfer")) {
      const name = "ปิดแท็บระหว่างย้ายแมพ (ได้ตั๋วแล้ว ยังไม่ถึง) แล้วเปิดใหม่ → เข้าเกมได้ ตัวเดียว ภารกิจไม่หาย";
      try {
        const from = (await a.view())?.mapId;
        const link = from === "meadow-01" ? MEADOW_GATE : TOWN_GATE;
        const target = from === "meadow-01" ? "town-01" : "meadow-01";
        // หน่วงเน็ตของแท็บนี้ 400 ms: การเข้าห้องใหม่ช้าพอให้ปิดแท็บได้ก่อนถึง
        await a.send("Network.enable", {});
        await a.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: -1, uploadThroughput: -1 });
        const before = await tCount(a);
        let atClose;
        const ticket = async () => {
          const tl = (await a.town("transferLog")) ?? [];
          if (tl.length > before) {
            atClose = tl[tl.length - 1];
            return true;
          }
          return false;
        };
        const side = Math.sign(link.arrive.y - link.y) || 1;
        await walkTo(a, from, snap(from, { x: link.x, y: link.y + side * (link.radius - 10) }), 6, 30_000, ticket);
        if (!(await ticket())) {
          const held = new Set();
          await setKeys(a, held, { x: 0, y: -side });
          await waitFor("ได้ตั๋ว", ticket, 4_000);
          await setKeys(a, held, { x: 0, y: 0 });
        }
        const midway = atClose && atClose.arrivedAt === undefined;
        a = await closeGame(A);
        await sleep(1_000);
        await a.send("Page.navigate", { url: gameUrl("a", NAMES.a) });
        await waitFor("ก เข้าเกมใหม่", async () => {
          const x = await a.view();
          return x?.status === "connected" && me(x) ? x : undefined;
        }, 30_000);
        await sleep(2_000);
        const v = await a.view();
        const log2 = await redirects(a);
        const copies = byName(await b.view(), NAMES.a).length;
        const quests = (await a.town("quests"))?.[0];
        await a.shot("7e-reopen");
        const okMap = v.mapId === "town-01" || v.mapId === "meadow-01";
        const okCopies = v.mapId === "town-01" ? copies === 1 : copies === 0;
        record(
          "7e",
          name,
          midway && okMap && okCopies && quests?.progress === 1,
          `ปิดแท็บตอน ${midway ? "ได้ตั๋วแล้วยังไม่ถึง" : "ถึงแล้ว (ปิดไม่ทัน)"} (${from} → ${target}) · เปิดใหม่เข้า ${v.mapId} ที่ ${JSON.stringify(round(me(v)))} · การพาไปห้องอื่น ${JSON.stringify(log2)} · ข (เมือง) เห็นชื่อ ก ${copies} ตัว · ภารกิจ ${quests?.progress}/${quests?.goal}`,
        );
      } catch (err) {
        await a.shot("7e-fail");
        record("7e", name, false, err.message);
      }
    }

    // 8. ไม่มี error ในหน้าเว็บ
    const errors = [...A.page.errors.map((e) => `ก: ${e}`), ...b.errors.map((e) => `ข: ${e}`)];
    record(8, "ไม่มี error ในหน้าเว็บ", errors.length === 0, errors.length ? errors.slice(0, 5).join(" | ") : "ไม่มี");
    void pushed;
  } catch (err) {
    log(`หยุดกลางทาง: ${err.message}`);
  } finally {
    const passed = results.filter((r) => r.pass).length;
    const md = [
      `# เมือง v69 ฝั่งผู้เล่น${NEW_PLAYER ? " (ผู้เล่นใหม่ เริ่มในทุ่ง)" : ""} · ${W}×${H} · art=${ART}${COLLIDE ? " · debug=collide" : ""}`,
      "",
      `ผ่าน ${passed}/${results.length}`,
      "",
      ...results.map((r) => `- ${r.pass ? "ผ่าน" : "**ไม่ผ่าน**"} · ${r.no}. ${r.name} · ${r.detail}`),
    ].join("\n");
    fs.writeFileSync(path.join(OUT, "results.md"), md);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ size: `${W}x${H}`, art: ART, collide: COLLIDE, newPlayer: NEW_PLAYER, results }, null, 2));
    log(`สรุป ผ่าน ${passed}/${results.length} · ${OUT}`);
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
  return results.length > 0 && results.every((r) => r.pass) ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err);
    process.exit(2);
  },
);
