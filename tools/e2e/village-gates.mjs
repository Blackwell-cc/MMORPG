// ตรวจประตูสี่ทิศของหมู่บ้านในเกมจริง (G9.23) · เจ้าของไฟล์: แชมป์ 16 ธ.ค. 2026
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบของเราเองที่เริ่มในเมือง:
//   node --import tsx tools/e2e/test-server.mts --port 2727 --save <ไฟล์ทิ้งได้> --start-map town-01
//   node tools/e2e/village-gates.mjs --client http://localhost:5229 --port 2727 --size 1366x768 --out <โฟลเดอร์>
// เดินด้วยตัวเดินตามคลิกของเกม (เหมือนคลิกขวาที่พื้น) เซิร์ฟเวอร์ตัดสินตำแหน่งเหมือนเดิม
// ตรวจ:
//   v1. เข้าเมืองที่จุดเกิดหน้ากิลด์ · ผังมีประตู 4 วง (meadow amber camp steps) เปิดเฉพาะเหนือ
//   v2–v4. เดินเข้ากลางวงประตูตะวันออก ใต้ ตะวันตก: ยืนในวงได้ 2 วินาที แมพยังเป็นเมือง ไม่มีตั๋วย้ายแมพ ไม่ถูกดึงไปไหน
//          ภาพจอก่อนเข้าวง (เห็นวงและป้าย) และตอนยืนในวง
//   v5. บันไดตะวันตก: (925,1810) → จุดรับ (730,1810) → กลางวง (480,1810) → ขั้นหิน (100,1810) แล้วเดินย้อนออกถึง (925,1810)
//   v6. ประตูเหนือยังพาไปทุ่ง (ตั๋วย้ายแมพ 1 ใบ ถึง meadow-01) · ภาพจอวงและป้ายก่อนเข้า
//   v7. ไม่มี error ในหน้าเว็บ
// ภาพทั้งหมดไว้ให้ตาดู (วง ป้ายชื่อพื้นที่ เลเวล สีตามเลเวลตัวละคร) · สคริปต์ไม่อ่านสีจากภาพ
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
const CLIENT = opt("client", "http://localhost:5229").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2727"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-village-gates-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if (GAME_PORT === 2567) {
  console.error("ห้ามใช้พอร์ต 2567 (เซิร์ฟเวอร์ที่เจ้าของเล่นอยู่) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const round = (p) => (p ? { x: Math.round(p.x), y: Math.round(p.y) } : p);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${detail}`);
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
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, `${name}-${SIZE}.png`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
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
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const me = (page) => page.read("__upclass.predicted() ?? false");
const mapOf = (page) => page.read("__upclass.scene.link?.state?.mapId ?? false");
const tickets = (page) => page.read("__upclass.town.transferLog().length");

/**
 * เดินไป (x, y) ด้วยตัวเดินตามคลิกของเกม (คลิกขวาที่พื้น) · รอจนหยุด
 * คืน { stop, at } · stop = เหตุที่หยุด (arrived blocked no-route transfer ...)
 */
async function walk(page, x, y, timeoutMs = 40_000) {
  // บันทึกการเดินเข้าไปในรายการตอนหยุด (ไม่ใช่ตอนเริ่ม) จึงจับคู่ด้วยเวลาเริ่ม
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return { stop: "no-route", at: round(await me(page)) };
  const rec = await waitFor(`เดินถึง (${x}, ${y})`, () => page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 200);
  await sleep(400);
  return { stop: rec.stop, at: round(await me(page)) };
}

const br = await launch();
const page = br.page;
try {
  log(`village-gates.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const q = new URLSearchParams({ mute: "1", slot: `vg${String(Date.now()).slice(-6)}`, name: "GateCheck", port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  const v = await waitFor("เข้าเมือง", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === "town-01" && v.players.some((p) => p.self) ? v : undefined;
  }, 60_000, 300);
  await sleep(1500);
  // ผังเดียวกับที่เกมและเซิร์ฟเวอร์ใช้ (shared) · หน้าเว็บบอกจำนวนจุดเชื่อมของแมพที่โหลดอยู่ไว้เทียบ
  const { TOWN_01 } = await import("@upclass/shared/data/town-01.ts");
  const layoutLinks = TOWN_01.links.map((l) => ({ id: l.id, x: l.x, y: l.y, radius: l.radius, arrive: l.arrive, to: l.to }));
  const spawnAt = round(v.players.find((p) => p.self));
  const L = Object.fromEntries(layoutLinks.map((l) => [l.id, l]));
  const ids = Object.keys(L);
  check("v1", "เข้าเมืองที่หน้ากิลด์ ผังมีประตู 4 วง เปิดเฉพาะเหนือ",
    ids.join(",") === "meadow-gate,amber-gate,camp-gate,steps-gate" && L["meadow-gate"].to === "meadow-01" && ["amber-gate", "camp-gate", "steps-gate"].every((id) => L[id].to === null),
    `เกิดที่ ${JSON.stringify(spawnAt)} · ประตู ${layoutLinks.map((l) => `${l.id}→${l.to}`).join(" ")}`);
  await page.shot("v1-spawn");

  const closed = [
    ["v2", "amber-gate", "ตะวันออก · ป่ารากอำพัน"],
    ["v3", "camp-gate", "ใต้ · ค่ายกระโจม"],
    ["v4", "steps-gate", "ตะวันตก · บันไดป่า"],
  ];
  for (const [id, linkId, name] of closed) {
    const l = L[linkId];
    if (!l) {
      check(id, `ประตู${name} ไม่ย้ายผู้เล่น`, false, "ไม่พบจุดเชื่อมในผัง");
      continue;
    }
    try {
      // หยุดที่จุดรับหน้าวงก่อน (เห็นวงและป้ายเต็มจอ) แล้วเดินเข้ากลางวง
      const near = await walk(page, l.arrive.x, l.arrive.y, 60_000);
      await page.shot(`${id}-${linkId}-approach`);
      const before = await tickets(page);
      const inside = await walk(page, l.x, l.y, 20_000);
      await sleep(2000);
      const after = await tickets(page);
      const map = await mapOf(page);
      const at = round(await me(page));
      await page.shot(`${id}-${linkId}-inside`);
      const ok = near.stop === "arrived" && inside.stop === "arrived" && map === "town-01" && after === before && dist(at, l) <= l.radius;
      check(id, `ประตู${name} ไม่ย้ายผู้เล่น`, ok,
        `ถึงหน้าวง ${near.stop} ${JSON.stringify(near.at)} · เข้าวง ${inside.stop} · ยืน 2 วินาทีที่ ${JSON.stringify(at)} ห่างกลางวง ${dist(at, l).toFixed(0)}/${l.radius} px · แมพ ${map} · ตั๋วย้ายแมพ ${before}→${after}`);
    } catch (err) {
      await page.shot(`${id}-fail`);
      check(id, `ประตู${name} ไม่ย้ายผู้เล่น`, false, err.message);
    }
  }

  // v5 บันไดตะวันตก (ตัวละครยืนอยู่ในวงตะวันตกแล้วจากข้อ v4)
  try {
    const legs = [];
    for (const [x, y, label] of [[925, 1810, "หน้าโรงตีเหล็ก"], [730, 1810, "จุดรับ"], [480, 1810, "กลางวง"], [100, 1810, "ขั้นหิน"]]) {
      const r = await walk(page, x, y, 40_000);
      legs.push({ label, ...r, off: Math.round(dist(r.at, { x, y })) });
      if (label === "ขั้นหิน") await page.shot("v5-west-stairs-top");
    }
    const back = await walk(page, 925, 1810, 40_000);
    legs.push({ label: "ย้อนออก", ...back, off: Math.round(dist(back.at, { x: 925, y: 1810 })) });
    await page.shot("v5-west-stairs-back");
    const map = await mapOf(page);
    check("v5", "บันไดตะวันตก: เดินซ้ายขึ้นขั้นหินถึง x 100 แล้วย้อนออกได้", legs.every((l) => l.stop === "arrived" && l.off <= 24) && map === "town-01",
      legs.map((l) => `${l.label} ${l.stop} ${JSON.stringify(l.at)} (${l.off} px)`).join(" · ") + ` · แมพ ${map}`);
  } catch (err) {
    await page.shot("v5-fail");
    check("v5", "บันไดตะวันตก: เดินซ้ายขึ้นขั้นหินถึง x 100 แล้วย้อนออกได้", false, err.message);
  }

  // v6 ประตูเหนือยังพาไปทุ่ง
  try {
    const l = L["meadow-gate"];
    const near = await walk(page, l.arrive.x, l.arrive.y, 60_000);
    await page.shot("v6-meadow-gate-approach");
    const before = await tickets(page);
    await walk(page, l.x, l.y, 20_000).catch(() => undefined);
    const arrived = await waitFor("ถึงทุ่ง", async () => (await mapOf(page)) === "meadow-01", 20_000).catch(() => false);
    const after = await tickets(page);
    await sleep(800);
    await page.shot("v6-meadow-arrive");
    check("v6", "ประตูเหนือยังพาไปทุ่งใบอ่อน", near.stop === "arrived" && arrived === true && after === before + 1,
      `ถึงหน้าวง ${near.stop} ${JSON.stringify(near.at)} · ถึงทุ่ง ${arrived} · ตั๋วย้ายแมพ ${before}→${after}`);
  } catch (err) {
    await page.shot("v6-fail");
    check("v6", "ประตูเหนือยังพาไปทุ่งใบอ่อน", false, err.message);
  }

  check("v7", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
