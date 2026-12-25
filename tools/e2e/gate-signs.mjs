// ป้ายประตูหมู่บ้านปักอยู่กับที่ในโลก (G9.91 แทนการหลบกรอบของ G9.25) · เจ้าของไฟล์: แชมป์ 25 ธ.ค. 2026
//
// Chrome แบบไม่มีหน้าจอ เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบของเราเองที่เริ่มในเมือง:
//   node --import tsx tools/e2e/test-server.mts --port 2727 --save <ไฟล์ทิ้งได้> --start-map town-01
//   node tools/e2e/gate-signs.mjs --client http://localhost:5229 --port 2727 --sizes 1366x768,1920x1080 --huds 50,85,110 --out <โฟลเดอร์>
// ต่อขนาดจอ: เดินไปจุดที่เคยเห็นป้ายถูกบัง (หน้าประตูเหนือ ตะวันออก ใต้ และกลางวงตะวันตก)
// ที่แต่ละจุดเปลี่ยนขนาด HUD ด้วยตัวตั้งค่าของ HUD เอง (ค่าที่ใช้จริงตามช่วงที่ HUD รับ · ต่ำกว่าช่วงจะถูกปัดขึ้น)
// ตรวจ: กล่องป้ายที่วาดจริงในเฟรมล่าสุด (world.gateSignLog) อยู่จุดเดิมในโลกทุกจุดที่ยืนและทุกขนาด HUD
//       ยืนกลางวง (centre) = อยู่ในจอทั้งป้ายและไม่ทับกล่องกลุ่ม HUD ที่วัดแยกจาก __upclassHud.blocks()
//       จุดอื่นป้ายเลยจอหรืออยู่ใต้ HUD ได้ (จดไว้ในรายงาน) · เก็บภาพทุกจุดไว้ให้ตาดู
//   s1… ต่อ (ขนาดจอ, จุด, ขนาด HUD) · สุดท้าย: ไม่มี error ในหน้าเว็บ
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
const SIZES = opt("sizes", "1366x768,1920x1080").split(",");
const HUDS = opt("huds", "50,85,110").split(",").map(Number);
let SIZE = SIZES[0];
let [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-gate-signs-${Date.now()}`)));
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
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, `profile-${SIZE}`)}`, `--window-size=${W},${H}`,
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


const VIEWS = [
  { name: "north", gate: "meadow-gate", where: "arrive" },
  { name: "east", gate: "amber-gate", where: "arrive" },
  { name: "south", gate: "camp-gate", where: "arrive" },
  { name: "west", gate: "steps-gate", where: "centre" },
];
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** จุดของป้ายในโลกที่เห็นครั้งแรก ต่อประตู */
const anchors = new Map();
const { TOWN_01 } = await import("@upclass/shared/data/town-01.ts");
const L = Object.fromEntries((TOWN_01.links ?? []).map((l) => [l.id, l]));
let n = 0;
for (const size of SIZES) {
  SIZE = size;
  [W, H] = size.split("x").map(Number);
  const br = await launch();
  const page = br.page;
  try {
    log(`gate-signs.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · HUD ${HUDS.join("/")} · ผลที่ ${OUT}`);
    const q = new URLSearchParams({ mute: "1", slot: `gs${String(Date.now()).slice(-6)}`, name: "SignCheck", port: String(GAME_PORT) });
    await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
    await waitFor("เข้าเมือง", async () => {
      const v = await page.read("__upclass.view()");
      return v?.status === "connected" && v.mapId === "town-01" && v.players.some((p) => p.self) ? v : undefined;
    }, 60_000, 300);
    await sleep(1500);
    for (const view of VIEWS) {
      const l = L[view.gate];
      const to = view.where === "arrive" ? l.arrive : { x: l.x, y: l.y };
      const walked = await walk(page, to.x, to.y, 60_000).catch((e) => ({ stop: e.message, at: null }));
      for (const hud of HUDS) {
        const id = `s${++n}`;
        const title = `${SIZE} · ${view.name} (${view.gate}) · HUD ${hud}%`;
        try {
          await page.eval(`__upclass.scene.hud.setPercent(${hud})`);
          await sleep(900);
          const got = await page.eval(`(() => {
            const c = __upclass.scene.game.canvas.getBoundingClientRect();
            const raw = globalThis.__upclassHud?.blocks() ?? {};
            const blocks = Object.entries(raw).filter(([, b]) => b).map(([k, b]) => ({ k, x: b.x - c.left, y: b.y - c.top, w: b.w, h: b.h }));
            return { percent: globalThis.__upclassHud?.layout().percent, blocks, signs: __upclass.scene.world.gateSignLog(),
              cam: { x: __upclass.scene.cameras.main.worldView.x, y: __upclass.scene.cameras.main.worldView.y, zoom: __upclass.scene.cameras.main.zoom }, screen: { w: c.width, h: c.height } };
          })()`);
          const file = await page.shot(`${view.name}-hud${hud}`);
          const bad = [], notes = [];
          for (const s of got.signs) {
            const visible = s.box.x < got.screen.w && s.box.x + s.box.w > 0 && s.box.y < got.screen.h && s.box.y + s.box.h > 0;
            if (!visible) continue;
            const world = { x: got.cam.x + (s.box.x + s.box.w / 2) / got.cam.zoom, y: got.cam.y + s.box.y / got.cam.zoom };
            const first = anchors.get(s.id) ?? anchors.set(s.id, world).get(s.id);
            if (Math.abs(world.x - L[s.id].x) > 0.5 || dist(world, first) > 0.5) bad.push(`${s.id} ขยับจากที่ปัก ${JSON.stringify(round(first))} เป็น ${JSON.stringify(round(world))}`);
            const under = got.blocks.filter((b) => overlap(s.box, b)).map((b) => b.k);
            const out = s.box.x < -1 || s.box.y < -1 || s.box.x + s.box.w > got.screen.w + 1 || s.box.y + s.box.h > got.screen.h + 1;
            if (under.length || out) (view.where === "centre" && s.id === view.gate ? bad : notes).push(`${s.id} ใต้ ${under.join("+") || "-"}${out ? " ล้นจอ" : ""}`);
          }
          const shown = got.signs.map((s) => `${s.id}:${Math.round(s.alpha * 100)}%@${Math.round(s.box.x)},${Math.round(s.box.y)}`).join(" ");
          check(id, title, walked.stop === "arrived" && got.blocks.length >= 7 && bad.length === 0,
            `เดิน ${walked.stop} ${JSON.stringify(walked.at)} · HUD ใช้จริง ${got.percent}% · กรอบ ${got.blocks.length} · ป้าย ${shown || "ไม่มีในจอ"} · ปัญหา ${bad.join(" | ") || "ไม่มี"} · จด ${notes.join(" | ") || "-"} · ภาพ ${path.basename(file)}`);
        } catch (err) {
          await page.shot(`${view.name}-hud${hud}-fail`).catch(() => undefined);
          check(id, title, false, err.message);
        }
      }
      await page.eval("__upclass.scene.hud.setPercent(85)").catch(() => undefined);
    }
    check(`e-${SIZE}`, `${SIZE} · ไม่มี error ในหน้าเว็บ`, page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
  } finally {
    await closeChrome(br);
  }
}
const pass = results.filter((r) => r.ok).length;
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
process.exitCode = pass === results.length ? 0 : 1;
