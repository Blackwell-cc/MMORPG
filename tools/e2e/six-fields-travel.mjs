// (G9.50 · แชมป์ 17 ธ.ค.) ตรวจหกแมปของ Codex (G9.35 G9.39 G9.42 G9.45 G9.47 G9.49) ในเบราว์เซอร์แบบเงียบ
// ตรวจเดียวกับ `tools/e2e/meadow-gates.mjs --west/--camp/--mill/--grove/--crystal/--layers` ของ Codex แต่ใช้ Chrome ผ่าน DevTools
// (ไม่ต้องมี Playwright · ไม่ลงแพ็กเกจเพิ่ม) · เงียบ: --mute-audio และ ?mute=1 · เซฟทิ้งได้ · โปรไฟล์ Chrome อยู่ใน --out
//
// เลือก 1 โหมดต่อรอบ เซิร์ฟเวอร์ทดสอบและ vite ต้องเปิดสวิตช์ชุดเดียวกัน (สวิตช์ต่อกันเป็นลำดับ ดู packages/shared/src/data/west-access.ts)
//   --mode layers  หกแมปเดินไปกลับ 10 ครั้ง ภาพพื้นและวัตถุโหลดครบ แผนที่ใหญ่ทุกแมป รีโหลด (G9.49) · เปิดทุกสวิตช์ · เริ่ม crystal-cavern-01
//   --mode crystal ถ้ำผลึกกับทุ่งและป่ารากอำพัน 4 ครั้ง จุดเด่น 5 จุด รีโหลด 2 ครั้ง (G9.47) · เปิดทุกสวิตช์ · เริ่ม crystal-cavern-01
//   --mode grove   ป่ารากอำพันกับหมู่บ้านและกังหัน ถ้ำผลึกปิด (G9.45) · ปิด UPCLASS_CRYSTAL_CAVERN · เริ่ม amber-root-01
//   --mode mill    กังหันกับค่ายและป่ารากอำพัน (G9.42) · ปิด UPCLASS_CRYSTAL_CAVERN · เริ่ม windmill-bluff-01
//   --mode mill-closed  กังหัน สะพานเหนือปิด (G9.42) · ปิด UPCLASS_AMBER_BRIDGE และ CRYSTAL · เริ่ม windmill-bluff-01
//   --mode camp    ค่ายกระโจมกับหมู่บ้านและหอคอย ทางผาปิด (G9.39) · เปิด HOLLOWWOOD WEST_FIELDS CARAVAN_CAMP · เริ่ม caravan-camp-01
//   --mode west    บันไดป่ากับป่า หมู่บ้าน หอคอย ทางค่ายปิด (G9.35) · เปิด HOLLOWWOOD WEST_FIELDS · เริ่ม forest-stairs-01
//   --mode pines   (แชมป์ G9.59) ทุ่ง ↔ หุบสนระฆังเก่า ด่านเหนือ รีโหลด และคลิกขวาบนแผนที่โลก (G9.56) ไปและกลับ · เปิดเฉพาะ BELL_PINES · เริ่ม meadow-01
//   --mode pines-off (แชมป์ G9.59) ปิดทุกสวิตช์: ด่านเหนือปิด ช่อง n-05 n-04 เป็นเขตรอบนอกที่ล็อก ไม่โหลดภาพหุบสนและเนินเหมย · เริ่ม meadow-01
//   --mode wildwood (แชมป์ G9.67) ซากนคร ↔ ป่าพฤกษาบรรพกาล รีโหลด เดินถึงกวาง ทางเสาเถาวัลย์ปิด และคลิกขวาบนแผนที่โลก w-01 w-02 · เปิด HOLLOWWOOD BELL_PINES PLUM_RIDGE SUN_RUINS WILDWOOD · เริ่ม sun-ruins-01
//   --mode sun     (แชมป์ G9.65) เนินเหมย ↔ ซากนครสุริยศิลา รีโหลด ลานสุริยัน ทางตะวันตกปิด และคลิกขวาบนแผนที่โลก w-02 n-04 · เปิด HOLLOWWOOD BELL_PINES PLUM_RIDGE SUN_RUINS · เริ่ม plum-ridge-01
//   --mode pollen  (แชมป์ G9.74) บันไดป่า ↔ ทุ่งกระดิ่งเกสร (w-05) รีโหลด เดินถึงดอกกระดิ่ง ทางเหนือ/ใต้ปิด และคลิกขวาบนแผนที่โลก · เปิด HOLLOWWOOD WEST_FIELDS POLLEN_BELLS · เริ่ม forest-stairs-01
//   --mode wind    (แชมป์ G9.76) เนินรวงลม (w-03) กับสามประตู: ทุ่งกระดิ่งเกสร ซากนคร ป่าโพรงไม้ ไปและกลับ รีโหลด เดินถึงศิลากระดิ่งลม และคลิกขวาบนแผนที่โลก · เปิด 7 สวิตช์ · เริ่ม pollen-bells-01
//   --mode plum    (แชมป์ G9.61) หุบสน ↔ เนินเหมยชายสน ↔ ป่าโพรงไม้ รีโหลด และคลิกขวาบนแผนที่โลก · เปิด HOLLOWWOOD BELL_PINES PLUM_RIDGE · เริ่ม bell-pines-01
// วิธีรัน (สคริปต์พิมพ์คำสั่งที่ตรงโหมดให้ด้วย --print):
//   (packages/client) <สวิตช์> node ../../node_modules/vite/bin/vite.js --port 5231 --strictPort
//   <สวิตช์> node --import tsx tools/e2e/test-server.mts --port 2735 --start-map <แมพเริ่ม> --save <ไฟล์ทิ้งได้>
//   node tools/e2e/six-fields-travel.mjs --mode layers --client http://localhost:5231 --port 2735 --size 1366x768 --out <โฟลเดอร์>
// ทุกโหมดตรวจปิดท้าย: ไม่มี error ในหน้าเว็บ ไม่มีไฟล์ภาพที่โหลดไม่ได้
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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-six-fields-travel-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if (GAME_PORT === 2567) {
  console.error("ห้ามใช้พอร์ต 2567 (เซิร์ฟเวอร์ที่เจ้าของเล่นอยู่) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

// (แชมป์ 17 ธ.ค.) main มี G1.2 ตั้งชื่อตอนเข้าครั้งแรก: กดยืนยันชื่อที่เติมไว้ (จาก ?name=) ทันทีที่หน้าขึ้น แบบเดียวกับ town.mjs
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;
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

// ---------- โหมดและสวิตช์ (ฝั่งสคริปต์ต้องตรงกับเซิร์ฟเวอร์และ vite) ----------
// (แชมป์ G9.59) BELL_PINES ต่อท้าย: โหมดเดิมนับ on ไม่ถึงตัวนี้จึงปิดเสมอ · โหมด pines ใช้ only (สวิตช์อิสระ ไม่ต่อลำดับ)
// (แชมป์ G9.74) POLLEN_BELLS ต่อท้าย: โหมดที่นับ on ไม่ถึง จึงปิดเสมอ (โหมด west = บันไดป่าแบบเดิม ไม่มีทางทุ่งกระดิ่งเกสร)
const KEYS = ["HOLLOWWOOD", "WEST_FIELDS", "CARAVAN_CAMP", "WINDMILL", "AMBER_BRIDGE", "CRYSTAL_CAVERN", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WILDWOOD", "POLLEN_BELLS", "WIND_RISE"];
const MODES = {
  layers: { on: 6, start: "crystal-cavern-01" },
  crystal: { on: 6, start: "crystal-cavern-01" },
  grove: { on: 5, start: "amber-root-01" },
  mill: { on: 5, start: "windmill-bluff-01" },
  "mill-closed": { on: 4, start: "windmill-bluff-01" },
  camp: { on: 3, start: "caravan-camp-01" },
  west: { on: 2, start: "forest-stairs-01" },
  // (แชมป์ G9.59) หุบสนระฆังเก่า: เปิดเฉพาะ BELL_PINES · ทุ่ง ↔ หุบสน ด่านเหนือของทุ่ง และเดินจากแผนที่โลก (G9.56) · เริ่ม meadow-01
  pines: { only: ["BELL_PINES"], start: "meadow-01" },
  // (แชมป์ G9.59) ปิดทุกสวิตช์ (ค่าเบต้า): ด่านเหนือยังปิด ช่อง n-05 บนแผนที่โลกยังเป็นเขตรอบนอกที่ล็อก ไม่โหลดภาพหุบสน
  "pines-off": { only: [], start: "meadow-01" },
  // (แชมป์ G9.61) เนินเหมยชายสน: เปิด HOLLOWWOOD BELL_PINES PLUM_RIDGE · หุบสน ↔ เนินเหมย ↔ ป่าโพรงไม้ และเดินจากแผนที่โลก · เริ่ม bell-pines-01
  plum: { only: ["HOLLOWWOOD", "BELL_PINES", "PLUM_RIDGE"], start: "bell-pines-01" },
  // (แชมป์ G9.65) ซากนครสุริยศิลา: เปิด HOLLOWWOOD BELL_PINES PLUM_RIDGE SUN_RUINS · เนินเหมย ↔ ซากนคร และเดินจากแผนที่โลก · เริ่ม plum-ridge-01
  sun: { only: ["HOLLOWWOOD", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS"], start: "plum-ridge-01" },
  // (แชมป์ G9.67) ป่าพฤกษาบรรพกาล: เปิด HOLLOWWOOD BELL_PINES PLUM_RIDGE SUN_RUINS WILDWOOD · ซากนคร ↔ ป่าพฤกษา และเดินจากแผนที่โลก · เริ่ม sun-ruins-01
  wildwood: { only: ["HOLLOWWOOD", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WILDWOOD"], start: "sun-ruins-01" },
  // (แชมป์ G9.74) ทุ่งกระดิ่งเกสร: เปิดขั้นต่ำ HOLLOWWOOD WEST_FIELDS POLLEN_BELLS · บันไดป่า ↔ ทุ่งกระดิ่งเกสร และเดินจากแผนที่โลก · เริ่ม forest-stairs-01
  pollen: { only: ["HOLLOWWOOD", "WEST_FIELDS", "POLLEN_BELLS"], start: "forest-stairs-01" },
  // (แชมป์ G9.76) เนินรวงลม: ต้องเปิดครบ 7 สวิตช์ (ทางทุ่งกระดิ่งเกสร + ทางซากนคร) · ไม่เปิด WILDWOOD · เริ่ม pollen-bells-01
  wind: { only: ["HOLLOWWOOD", "WEST_FIELDS", "POLLEN_BELLS", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WIND_RISE"], start: "pollen-bells-01" },
};
const MODE = opt("mode", "");
if (!MODES[MODE]) {
  console.error(`ใส่ --mode ${Object.keys(MODES).join("|")}`);
  process.exit(2);
}
const env = Object.fromEntries(KEYS.map((k, i) => [`UPCLASS_${k}`, (MODES[MODE].only ? MODES[MODE].only.includes(k) : i < MODES[MODE].on) ? "1" : "0"]));
Object.assign(process.env, env);
if (args.includes("--print")) {
  const e = Object.entries(env).map(([k, v]) => `${k}=${v}`).join(" ");
  console.log(`(packages/client) ${e} node ../../node_modules/vite/bin/vite.js --port 5231 --strictPort`);
  console.log(`${e} node --import tsx tools/e2e/test-server.mts --port 2735 --start-map ${MODES[MODE].start} --save <ไฟล์ทิ้งได้>`);
  process.exit(0);
}

const br = await launch();
const page = br.page;
const badArt = [];
await page.send("Network.enable");
br.page.ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method !== "Network.responseReceived") return;
  const { url, status } = msg.params.response;
  if (status >= 400 && url.includes("/art/")) badArt.push(url);
});
const near = (p, t, r) => !!p && dist(p, t) <= r;
const mapNow = (page) => page.read("__upclass.view()?.mapId ?? false");
const monsters = (page) => page.read("__upclass.view()?.monsters.length ?? -1");
async function waitMap(id, timeoutMs = 90_000) {
  return waitFor(`เข้า ${id}`, async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === id && v.players.some((p) => p.self) ? v : undefined;
  }, timeoutMs, 300);
}
let n = 0;
async function step(title, fn) {
  const id = `s${++n}`;
  try {
    const [ok, detail] = await fn(id);
    check(id, title, ok, detail);
  } catch (err) {
    await page.shot(`${id}-fail`).catch(() => undefined);
    check(id, title, false, err.message);
  }
}
const key = async (k, code, vk) => {
  await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk });
  await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk });
};
const label = (g) => `${g.id}→${g.to}`;

// เดินถึงจุด (Codex: ห่างไม่เกิน 30) แล้วถ่ายภาพ
const reach = (t, name, r = 30) => step(`เดินถึง ${name}`, async (id) => {
  const map = await mapNow(page);
  const w = await walk(page, t.x, t.y, 150_000);
  await sleep(900);
  const at = round(await me(page));
  await page.shot(`${id}-${name}`);
  return [near(at, t, r) && (await mapNow(page)) === map, `${w.stop} ที่ ${JSON.stringify(at)} (จุด ${Math.round(t.x)},${Math.round(t.y)} ห่าง ${Math.round(dist(at, t))}/${r}) · ${map}`];
});
// ทางที่ยังปิด: เข้าวง ยืน 2 วินาที ไม่มีตั๋ว ไม่ย้ายแมพ
const locked = (g, name) => step(`ทาง ${g.id} ยังปิด (${name})`, async (id) => {
  const map = await mapNow(page);
  const t0 = await tickets(page);
  const w = await walk(page, g.x, g.y, 150_000);
  await sleep(2000);
  const at = round(await me(page));
  await page.shot(`${id}-${name}`);
  const t1 = await tickets(page);
  return [g.to === null && near(at, g, 30) && (await mapNow(page)) === map && t1 === t0,
    `${w.stop} ที่ ${JSON.stringify(at)} ห่างกลางวง ${Math.round(dist(at, g))} · ${map} · ตั๋ว ${t0}→${t1}`];
});
// ข้ามประตู: ถึงแมพปลายทางที่จุดรับ ±24 ได้ตั๋ว 1 ใบ
const transfer = (g, dest, name) => step(`ประตู ${label(g)} ถึงจุดรับ ${dest.id} (${name})`, async (id) => {
  const t0 = await tickets(page);
  // เหมือน hollowwood-travel h4: เดินถึงจุดรับหน้าประตูก่อน (ไกลได้) แล้วค่อยก้าวเข้าวง (ย้ายห้องแล้วบันทึกการเดินอาจหาย จึงรอสั้น)
  const w = await walk(page, g.arrive.x, g.arrive.y, 150_000).catch((e) => ({ stop: e.message }));
  await walk(page, g.x, g.y, 20_000).catch(() => undefined);
  await waitMap(g.to);
  await sleep(1300);
  const at = round(await me(page));
  await page.shot(`${id}-${name}`);
  const t1 = await tickets(page);
  return [near(at, dest.arrive, 24) && t1 === t0 + 1, `เดิน ${w.stop} · ถึง ${g.to} ที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(dest.arrive)}) · ตั๋ว ${t0}→${t1}`];
});
// แผนที่ใหญ่: ไม่มีมอน ทางออกครบตามผัง ปิดตามที่คาด · ป่ารากอำพันและถ้ำผลึก ป้ายทางใต้ไม่ทับลูกศรตัวเรา
const inspect = (area, closed) => step(`แผนที่ใหญ่ ${area.id}: ทางออก ${area.links.length} ปิด ${closed} ไม่มีมอน`, async (id) => {
  const mobs = await monsters(page);
  await key("m", "KeyM", 77);
  const map = await waitFor("แผนที่ใหญ่เปิด", () => page.read("(() => { const m = __upclass.worldMap.read(); return m.open ? m : false; })()"), 10_000);
  await sleep(1300);
  await page.shot(`${id}-${area.id}-map`);
  let clear = true;
  if (area.id === "amber-root-01" || area.id === "crystal-cavern-01") {
    clear = await page.eval(`(() => { const m = document.querySelector(".wmap-self")?.getBoundingClientRect(); const t = document.querySelector(".wmap-label.bridge-landing .wmap-tag")?.getBoundingClientRect();
      return !!m && !!t && m.width > 0 && t.width > 0 && (m.right < t.left || m.left > t.right || m.bottom < t.top || m.top > t.bottom); })()`);
  }
  await key("Escape", "Escape", 27);
  await sleep(400);
  // (แชมป์ G9.59) ทุ่งใบอ่อนมีมอนจริง ตรวจ "ไม่มีมอน" เฉพาะแมพใหม่
  return [(mobs === 0 || area.id === "meadow-01") && map.exits.length === area.links.length && map.closedExits.length === closed && clear,
    `มอน ${mobs} · ทางออก ${JSON.stringify(map.exits)} · ปิด ${JSON.stringify(map.closedExits)}${clear === true ? "" : " · ลูกศรตัวเราทับป้ายทางใต้"}`];
});
// รีโหลด: กลับห้องเดิมที่จุดรับ ±24 ตัวเราตัวเดียว
const reload = (area, at0, name) => step(`รีโหลดกลับ ${area.id} (${name})`, async (id) => {
  // ป้ายบนหน้าเดิม แล้วรอจนเป็นหน้าใหม่ (ไม่อ่านค่าจากหน้าเดิมก่อนโหลดใหม่)
  await page.eval("globalThis.__sfOld = 1");
  await page.send("Page.reload");
  await waitFor("หน้าใหม่", () => page.eval("globalThis.__sfOld === undefined && !!globalThis.__upclass").catch(() => false), 60_000, 300);
  await waitMap(area.id);
  await sleep(1500);
  const at = round(await me(page));
  const selves = await page.read("__upclass.view()?.players.filter((p) => p.self).length ?? 0");
  await page.shot(`${id}-${name}`);
  return [near(at, at0, 24) && selves === 1, `ที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(at0)}) · ตัวเรา ${selves}`];
});
// ภาพพื้นและวัตถุโหลดครบ (G9.49)
const artReady = (area) => step(`ภาพ ${area.id}: แผ่นพื้นที่เห็นโหลดครบ ไม่ใช้ภาพสำรอง วัตถุวาดแล้ว ไม่มีไฟล์พัง`, async (id) => {
  const s = await waitFor("ภาพพื้นครบ", () => page.eval(`(() => { const s = globalThis.__upclassMapArt?.();
    return s?.ready && s.tilesLoaded >= s.tilesShown && s.tilesShown >= 2 && !s.tilesFallback && s.propsDrawn > 0 ? s : false; })()`), 45_000, 300).catch(() => page.eval("globalThis.__upclassMapArt?.()"));
  await page.shot(`${id}-${area.id}-art`);
  return [!area.paintedInGround && !!s?.ready && s.tilesLoaded >= s.tilesShown && s.tilesShown >= 2 && !s.tilesFallback && s.propsDrawn > 0 && s.failures === 0,
    `แผ่นที่เห็น ${s?.tilesShown} โหลด ${s?.tilesLoaded} สำรอง ${s?.tilesFallback} · วัตถุ ${s?.propsDrawn} · พัง ${s?.failures} · ภาพที่ถอดแล้ว ${s?.decodedMB} MB`];
});

try {
  log(`six-fields-travel.mjs --mode ${MODE} · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const L = await import("@upclass/shared/data/maps.ts");
  const { MEADOW_01: M, TOWN_01: T, HOLLOWWOOD_01: F, FOREST_STAIRS: S, WATCHTOWER: W, CARAVAN_CAMP: C, WINDMILL_BLUFF: B, AMBER_ROOT: A, CRYSTAL_CAVERN: X } = L;
  const START = MODES[MODE].start;
  const q = new URLSearchParams({ mute: "1", slot: `sf${String(Date.now()).slice(-6)}`, name: "FieldCheck", port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  await step(`เข้าเกมที่ ${START} (เซิร์ฟเวอร์เปิดสวิตช์ตรงโหมด)`, async (id) => {
    const v = await waitMap(START, 120_000).catch((e) => ({ err: e.message }));
    await sleep(1500);
    await page.shot(`${id}-start`);
    return [!v.err, v.err ?? `แมพ ${v.mapId} · ${Object.entries(env).map(([k, x]) => `${k.slice(8)}=${x}`).join(" ")}`];
  });
  if (results.at(-1).ok) {
    const byTo = (area, to) => area.links.find((g) => g.to === to.id);
    if (MODE === "layers") {
      // หกแมปที่สร้างใหม่ เดินไปและกลับในเซฟเดียว (Codex: focus คือจุดกลางแมพที่เห็นภาพชัด)
      const maps = [X, A, B, C, W, S];
      const focus = [[2825, 1682], [4253, 2646], [3060, 1675], [3404, 2180], [1180, 1690], [2907, 1700]];
      const visit = async (i) => {
        const [x, y] = focus[i];
        await reach({ x, y }, `${maps[i].id}-play`);
        await artReady(maps[i]);
        await inspect(maps[i], 0);
      };
      const cross = (i, j) => transfer(byTo(maps[i], maps[j]), byTo(maps[j], maps[i]), `${maps[j].id}-from-${maps[i].id}`);
      await visit(0);
      for (let i = 1; i < maps.length; i++) { await cross(i - 1, i); await visit(i); }
      for (let i = maps.length - 1; i > 0; i--) await cross(i, i - 1);
      await reload(maps[0], maps[0].links[1].arrive, "reconnect");
    } else if (MODE === "crystal") {
      const [west, south] = X.links;
      const east = M.links.find((g) => g.id === "crystal-gate");
      const northGate = A.links.find((g) => g.id === "crystal-cave");
      const site = (id) => reach(X.landmarks.find((l) => l.id === id), id);
      await site("geode");
      await site("spring");
      await transfer(west, east, "meadow-east");
      await transfer(east, west, "crystal-west");
      await reload(X, west.arrive, "reconnect-west");
      await site("ruins");
      await site("camp");
      await site("roots");
      await transfer(south, northGate, "grove-north");
      await inspect(A, 0);
      await transfer(northGate, south, "crystal-south");
      await inspect(X, 0);
      await reload(X, south.arrive, "reconnect-south");
      await reach({ x: west.x + 126, y: west.y }, "pass");
      await reach({ x: south.x, y: south.y - 126 }, "arch");
    } else if (MODE === "grove") {
      const [south, west, cave] = A.links;
      const arch = T.links.find((g) => g.id === "amber-gate");
      const bridge = B.links.find((g) => g.id === "amber-bridge");
      await reach({ x: 4690, y: 2325 }, "heart");
      await reach(A.landmarks.find((l) => l.id === "heart"), "roots");
      await transfer(west, arch, "town-east");
      await transfer(arch, west, "grove-west");
      await reload(A, west.arrive, "reconnect-west");
      await reach(A.landmarks.find((l) => l.id === "deer"), "deer");
      await locked(cave, "crystal-closed");
      await reach(A.landmarks.find((l) => l.id === "hut"), "woodcutters");
      await transfer(south, bridge, "mill-north");
      await transfer(bridge, south, "grove-south");
      await inspect(A, 1);
      await reload(A, south.arrive, "reconnect-south");
      await reach({ x: south.x, y: south.y - 135 }, "bridge");
    } else if (MODE === "mill" || MODE === "mill-closed") {
      const amber = MODE === "mill";
      const [west, north] = B.links;
      const cliff = C.links.find((g) => g.id === "cliff-pass");
      await inspect(B, amber ? 0 : 1);
      await reach(B.landmarks.find((l) => l.id === "mill"), "mill");
      await transfer(west, cliff, "camp-east");
      await transfer(cliff, west, "mill-west");
      await reload(B, west.arrive, "reconnect-west");
      if (amber) {
        const [south] = A.links;
        await transfer(north, south, "forest-south");
        await inspect(A, 1);
        await reload(A, south.arrive, "reconnect-forest");
        await reach({ x: south.x, y: south.y - 135 }, "landing");
        await transfer(south, north, "mill-north");
      } else {
        await locked(north, "bridge-closed");
      }
    } else if (MODE === "camp") {
      const [checkpoint, road, cliff] = C.links;
      const townGate = T.links.find((g) => g.id === "camp-gate");
      const caravan = W.links.find((g) => g.id === "caravan");
      await inspect(C, 1);
      await reach(C.landmarks.find((l) => l.id === "tents"), "tents");
      await transfer(checkpoint, townGate, "town-south");
      await transfer(townGate, checkpoint, "camp-north");
      await reload(C, checkpoint.arrive, "reconnect");
      await transfer(road, caravan, "tower-east");
      await transfer(caravan, road, "camp-west");
      await locked(cliff, "cliff-locked");
    } else if (MODE === "pines" || MODE === "pines-off" || MODE === "plum" || MODE === "sun" || MODE === "wildwood" || MODE === "pollen" || MODE === "wind") {
      // (แชมป์ G9.59) หุบสนระฆังเก่า · แผนที่โลก: M → ปุ่มแผนที่โลก → ช่อง .ua-zone[data-key] · คลิกด้วยเมาส์จริงผ่าน DevTools
      const P = L.BELL_PINES, R = L.PLUM_RIDGE, SU = L.SUN_RUINS, W = L.WILDWOOD;
      const reserve = M.links.find((g) => g.id === "reserve-gate");
      const towers = P.links.find((g) => g.id === "meadow-towers");
      const mouse = async (x, y, button) => {
        await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
        for (const type of ["mousePressed", "mouseReleased"]) {
          await page.send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mousePressed" ? (button === "right" ? 2 : 1) : 0, clickCount: 1 });
        }
      };
      const openAtlas = async () => {
        await key("m", "KeyM", 77);
        await waitFor("ปุ่มแผนที่โลก", () => page.eval(`!!document.querySelector(".wmap-continent")?.getClientRects().length`), 10_000);
        await page.eval(`document.querySelector(".wmap-continent").click()`);
        await waitFor("ช่องทุ่งบนแผนที่โลก", () => page.eval(`!!document.querySelector('.ua-zone[data-key="ne"]')?.getClientRects().length`), 10_000);
        await sleep(500);
      };
      const closeAll = async () => {
        for (let i = 0; i < 3; i++) {
          if (!(await page.eval(`!!document.querySelector(".wmap")?.getClientRects().length && !document.querySelector(".wmap").hidden`).catch(() => false))) break;
          await key("Escape", "Escape", 27);
          await sleep(350);
        }
      };
      // จุดในช่อง (ไม่ใช่แค่กลางกรอบ เพราะช่องเป็นรูปทรงอิสระ) + ป้ายอ่านออกเสียง
      const zoneAt = (k) => page.eval(`(() => { const z = document.querySelector('.ua-zone[data-key="${k}"]'); if (!z) return false;
        const b = z.getBoundingClientRect(); const label = z.getAttribute("aria-label");
        for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const x = b.left + b.width * i / 10, y = b.top + b.height * j / 10;
          if (document.elementFromPoint(x, y)?.closest?.(".ua-zone")?.getAttribute("data-key") === "${k}") return { x, y, label }; }
        return { label }; })()`);
      const journey = () => page.eval(`(() => { const j = document.querySelector(".wmap-journey"); return !!j && !j.hidden && j.getClientRects().length > 0 ? j.innerText : false; })()`);
      const aside = () => page.eval(`document.querySelector(".u-atlas aside")?.innerText ?? ""`);
      // G9.56: คลิกขวาช่องบนแผนที่โลก → เดินผ่านประตูถึงแมพปลายทางที่จุดรับ ตั๋ว 1 ใบ
      const atlasWalk = (k, dest, arrive, name, expectAside) => step(`แผนที่โลก: คลิกขวา ${k} เดินไป ${dest.id} (${name})`, async (id) => {
        const t0 = await tickets(page);
        await openAtlas();
        const z = await zoneAt(k);
        if (!z?.x) return [false, `หาจุดในช่อง ${k} ไม่เจอ · ${JSON.stringify(z)}`];
        await mouse(z.x, z.y, "left");
        await sleep(400);
        const card = await aside();
        await page.shot(`${id}-${name}-card`);
        await mouse(z.x, z.y, "right");
        const route = await waitFor("แถบเส้นทาง", journey, 5_000).catch(() => false);
        await waitMap(dest.id, 150_000);
        await waitFor("แถบเส้นทางหาย", async () => !(await journey()), 30_000).catch(() => undefined);
        await sleep(1500);
        const at = round(await me(page));
        await page.shot(`${id}-${name}`);
        await closeAll();
        const t1 = await tickets(page);
        return [!!route && near(at, arrive, 40) && t1 === t0 + 1 && (!expectAside || expectAside.test(card)),
          `ป้าย "${z.label}" · การ์ด "${card.replace(/\s+/g, " ").slice(0, 80)}" · แถบ "${String(route).replace(/\s+/g, " ").slice(0, 60)}" · ถึง ${JSON.stringify(at)} (ควร ${JSON.stringify(arrive)}) · ตั๋ว ${t0}→${t1}`];
      });
      // ช่องวงนอกที่ยังไม่เปิด: ป้าย "เขตรอบนอกเหนือ" การ์ดล็อก ไม่บอกชื่อแมพ คลิกขวาไม่เดิน ไม่มีตั๋ว
      const lockedZone = (k, secret, want = "เขตรอบนอกเหนือ") => step(`แผนที่โลก: ช่อง ${k} ยังเป็นเขตรอบนอกที่ล็อก ไม่บอกชื่อแมพ คลิกขวาไม่เดิน`, async (id) => {
        const t0 = await tickets(page);
        const p0 = await me(page);
        await openAtlas();
        const z = await zoneAt(k);
        if (!z?.x) { await closeAll(); return [false, `หาจุดในช่อง ${k} ไม่เจอ · ${JSON.stringify(z)}`]; }
        await mouse(z.x, z.y, "left");
        await sleep(400);
        const card = await aside();
        await mouse(z.x, z.y, "right");
        await sleep(1500);
        const route = await journey();
        await page.shot(`${id}-atlas-locked-${k}`);
        await closeAll();
        await sleep(800);
        const p1 = await me(page);
        const t1 = await tickets(page);
        return [z.label === `${want} · ยังไม่เปิด` && card.includes(want) && !secret.test(z.label + card) && !route && dist(p0, p1) < 5 && t1 === t0,
          `ป้าย "${z.label}" · การ์ด "${card.replace(/\s+/g, " ").slice(0, 80)}" · แถบ ${route} · ขยับ ${Math.round(dist(p0, p1))} · ตั๋ว ${t0}→${t1}`];
      });
      if (MODE === "wind") {
        // (แชมป์ G9.76) เนินรวงลม 3 คู่ประตู: bells-path ↔ ทุ่งกระดิ่งเกสร wind-pennants · sun-banners ↔ ซากนคร wind-descent · forest-lamps ↔ ป่าโพรงไม้ wind-lamps
        const WR = L.WIND_RISE, PB = L.POLLEN, SU = L.SUN_RUINS, HW = L.HOLLOWWOOD_01;
        const pennants = PB.links.find((g) => g.id === "wind-pennants"), bells = WR.links.find((g) => g.id === "bells-path");
        const descent = SU.links.find((g) => g.id === "wind-descent"), banners = WR.links.find((g) => g.id === "sun-banners");
        const lamps = HW.links.find((g) => g.id === "wind-lamps"), forest = WR.links.find((g) => g.id === "forest-lamps");
        await inspect(PB, PB.links.filter((g) => !g.to).length);
        await transfer(pennants, bells, "wind-from-pollen");
        await artReady(WR);
        await inspect(WR, 0);
        await reload(WR, bells.arrive, "reconnect");
        await reach(WR.landmarks.find((l) => l.id === "chimes"), "chimes");
        await transfer(banners, descent, "sun-from-wind");
        await transfer(descent, banners, "wind-from-sun");
        await transfer(forest, lamps, "hollowwood-from-wind");
        await reach({ x: lamps.x + 150, y: lamps.y }, "west-lamps");
        await transfer(lamps, forest, "wind-from-hollowwood");
        await transfer(bells, pennants, "pollen-from-wind");
        await atlasWalk("w-03", WR, bells.arrive, "atlas-to-wind");
        await atlasWalk("w-05", PB, pennants.arrive, "atlas-to-pollen");
      } else if (MODE === "pollen") {
        // (แชมป์ G9.74) บันไดป่า pollen-path ↔ ทุ่งกระดิ่งเกสร stair-return · ทางเหนือ wind-pennants และใต้ mill-lights ยังไม่มีปลายทาง
        const PB = L.POLLEN;
        const path = S.links.find((g) => g.id === "pollen-path");
        const back = PB.links.find((g) => g.id === "stair-return");
        await inspect(S, S.links.filter((g) => !g.to).length);
        // ข้อมูลเทียบ (ไม่ตัดสิน): หน่วยความจำภาพที่ถอดแล้วของบันไดป่า ขนาดแมพและตารางแผ่นพื้นเท่าทุ่งกระดิ่งเกสร
        await step("ข้อมูลเทียบ: ภาพที่ถอดแล้วในบันไดป่า (MB)", async () => [true, `${(await page.eval("globalThis.__upclassMapArt?.()?.decodedMB ?? null"))} MB`]);
        await transfer(path, back, "pollen-from-stairs");
        await artReady(PB);
        await inspect(PB, PB.links.filter((g) => !g.to).length);
        await reload(PB, back.arrive, "reconnect");
        await reach(PB.landmarks.find((l) => l.id === "bells"), "bells");
        await locked(PB.links.find((g) => g.id === "wind-pennants"), "north-closed");
        await transfer(back, path, "stairs-from-pollen");
        await atlasWalk("w-05", PB, back.arrive, "atlas-to-pollen");
        await atlasWalk("nw", S, path.arrive, "atlas-to-stairs");
      } else if (MODE === "wildwood") {
        const wildGate = SU.links.find((g) => g.id === "wildwood");
        const sunArch = W.links.find((g) => g.id === "sun-arch");
        await inspect(SU, SU.links.filter((g) => !g.to).length);
        await transfer(wildGate, sunArch, "wild-from-sun");
        await artReady(W);
        await inspect(W, W.links.filter((g) => !g.to).length);
        await reload(W, sunArch.arrive, "reconnect");
        await reach(W.landmarks.find((l) => l.id === "stag"), "stag");
        await locked(W.links.find((g) => g.id === "ivy"), "ivy-closed");
        await transfer(sunArch, wildGate, "sun-from-wild");
        await atlasWalk("w-01", W, sunArch.arrive, "atlas-to-wild", /ตะวันออก · ซุ้มรากไม้/);
        await atlasWalk("w-02", SU, wildGate.arrive, "atlas-to-sun", /ตะวันตก · ซุ้มรากไม้/);
      } else if (MODE === "sun") {
        const ruins = R.links.find((g) => g.id === "ruins");
        const plumArch = SU.links.find((g) => g.id === "plum-arch");
        await inspect(R, R.links.filter((g) => !g.to).length);
        await transfer(ruins, plumArch, "sun-from-ridge");
        await artReady(SU);
        await inspect(SU, SU.links.filter((g) => !g.to).length);
        await reload(SU, plumArch.arrive, "reconnect");
        await reach(SU.landmarks.find((l) => l.id === "plaza"), "plaza");
        await locked(SU.links.find((g) => g.id === "wildwood"), "wildwood-closed");
        // (แชมป์ G9.76) WIND_RISE ปิด: ด่านธงสุริยันฝั่งใต้ยังชื่อ caravan และปิดเหมือนเดิม
        await locked(SU.links.find((g) => g.id === "caravan"), "caravan-closed");
        // (แชมป์ G9.67) ป่าพฤกษาปิด: ช่อง w-01 ยังล็อก
        await lockedZone("w-01", /พฤกษา/, "เขตรอบนอกตะวันตก");
        await transfer(plumArch, ruins, "ridge-from-sun");
        await atlasWalk("w-02", SU, plumArch.arrive, "atlas-to-sun", /ตะวันออก · ซุ้มศิลา/);
        await atlasWalk("n-04", R, ruins.arrive, "atlas-to-ridge", /ตะวันตก · ซุ้มศิลา/);
      } else if (MODE === "plum") {
        const F2 = L.HOLLOWWOOD_01;
        const trail = P.links.find((g) => g.id === "trail");
        const pineTrail = R.links.find((g) => g.id === "pine-trail");
        const rootArch = R.links.find((g) => g.id === "root-arch");
        const plumPass = F2.links.find((g) => g.id === "plum-pass");
        await inspect(P, 2);
        await transfer(trail, pineTrail, "ridge-from-pines");
        await artReady(R);
        await inspect(R, 2);
        await reload(R, pineTrail.arrive, "reconnect");
        await reach(R.landmarks.find((l) => l.id === "wish"), "wish");
        // (แชมป์ G9.65) ซากนครปิด: ซุ้มศิลาตะวันตกของเนินเหมยยังปิด ช่อง w-02 ยังล็อก
        await locked(R.links.find((g) => g.id === "ruins"), "ruins-closed");
        await lockedZone("w-02", /สุริย/, "เขตรอบนอกตะวันตก");
        await lockedZone("w-01", /พฤกษา/, "เขตรอบนอกตะวันตก");
        await transfer(rootArch, plumPass, "hollowwood-from-ridge");
        await inspect(F2, F2.links.filter((g) => !g.to).length);
        await reach({ x: plumPass.x, y: plumPass.y + 150 }, "roots-arch");
        await atlasWalk("n-04", R, rootArch.arrive, "atlas-to-ridge", /ใต้ · ซุ้มรากไม้/);
        await atlasWalk("n-05", P, trail.arrive, "atlas-to-pines", /ตะวันตก · ทางเกวียน/);
      } else if (MODE === "pines") {
        await inspect(M, 3);
        await transfer(reserve, towers, "pines-from-meadow");
        await artReady(P);
        await inspect(P, 3);
        await reload(P, towers.arrive, "reconnect");
        await reach(P.landmarks.find((l) => l.id === "bell"), "bell");
        await transfer(towers, reserve, "meadow-from-pines");
        await atlasWalk("n-05", P, towers.arrive, "atlas-to-pines", /ใต้ · ด่านหอคู่/);
        await atlasWalk("ne", M, reserve.arrive, "atlas-to-meadow");
        // (แชมป์ G9.61) เนินเหมยปิด (ต้องเปิดคู่ HOLLOWWOOD): ช่อง n-04 ยังล็อก ทางเกวียนตะวันตกของหุบสนยังปิด
        await lockedZone("n-04", /เนินเหมย|เหมย/);
        await lockedZone("w-02", /สุริย/, "เขตรอบนอกตะวันตก");
        await lockedZone("w-01", /พฤกษา/, "เขตรอบนอกตะวันตก");
        await transfer(reserve, towers, "pines-again");
        await locked(P.links.find((g) => g.id === "trail"), "trail-closed");
      } else {
        await inspect(M, 4);
        await lockedZone("n-05", /หุบสน|ระฆัง/);
        await lockedZone("n-04", /เนินเหมย|เหมย/);
        await lockedZone("w-02", /สุริย/, "เขตรอบนอกตะวันตก");
        await lockedZone("w-01", /พฤกษา/, "เขตรอบนอกตะวันตก");
        await locked(reserve, "reserve-closed");
        await step("ไม่โหลดภาพหุบสนและเนินเหมย (art/…bell-pines-01 meadow-pines plum-ridge-01 hollowwood-plum) ตอนสวิตช์ปิด · vite dev ส่งไฟล์ผังเป็นโมดูลอยู่แล้ว ชุด build ตรวจใน bundle-locked-maps", async () => {
          const hits = await page.eval(`performance.getEntriesByType("resource").map((r) => r.name).filter((u) => u.includes("/art/") && /bell-pines|meadow-pines|plum-ridge|hollowwood-plum|sun-ruins|wildwood|pollen-bells|atlas\/pollen|wind-rise/.test(u))`);
          return [hits.length === 0, hits.slice(0, 3).join(" | ") || "ไม่มี"];
        });
      }
    } else if (MODE === "west") {
      const [north, east, south] = S.links;
      const [bridge, caravan] = W.links;
      const pass = F.links.find((g) => g.id === "moss-pass");
      const village = T.links.find((g) => g.id === "steps-gate");
      await inspect(S, 0);
      await transfer(north, pass, "forest-return");
      await transfer(pass, north, "north");
      await transfer(east, village, "town");
      await transfer(village, east, "east");
      await reach(S.landmarks.find((l) => l.id === "sun"), "sun");
      await transfer(south, bridge, "bridge");
      await inspect(W, 1);
      await reload(W, bridge.arrive, "reconnect");
      await reach(W.spawn, "tower");
      await locked(caravan, "camp-closed");
      await transfer(bridge, south, "south");
    }
  }
  check(`s${++n}`, "ไม่มี error ในหน้าเว็บ ไม่มีภาพที่โหลดไม่ได้", page.errors.length === 0 && badArt.length === 0,
    [...page.errors.slice(0, 3), ...badArt.slice(0, 3)].join(" | ") || "ไม่มี");
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป --mode ${MODE} ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
