// ป่าโพรงไม้ในเกมจริง (G9.33) · เจ้าของไฟล์: แชมป์ 17 ธ.ค. 2026
// ตรวจเดียวกับ `tools/e2e/meadow-gates.mjs --forest --tour` ของ Codex (G9.32) แต่ใช้ Chrome ผ่าน DevTools ของเราเอง
// (ไม่ต้องมี Playwright · ไม่ลงแพ็กเกจเพิ่ม) · เงียบ: --mute-audio และ ?mute=1
//
// สวิตช์ป่าต้องเปิดทั้งสองฝั่ง (ค่าเริ่มต้นปิด) · vite ตัวแยกและเซิร์ฟเวอร์ทดสอบของเราเอง เซฟทิ้งได้:
//   (packages/client) UPCLASS_HOLLOWWOOD=1 node ../../node_modules/vite/bin/vite.js --port 5231 --strictPort
//   UPCLASS_HOLLOWWOOD=1 node --import tsx tools/e2e/test-server.mts --port 2735 --start-map hollowwood-01 --save <ไฟล์ทิ้งได้>
//   node tools/e2e/hollowwood-travel.mjs --client http://localhost:5231 --port 2735 --size 1366x768 --out <โฟลเดอร์> [--tour]
// ฝั่งปิดสวิตช์ตรวจด้วย meadow-travel.mjs (ข้อ m7: ประตูตะวันตกยังปิด ไม่ออกตั๋ว)
// ตรวจ:
//   h1. เกิดในป่าที่ลานกลางป่า (±24 px) ไม่มีมอนสเตอร์ · ผังป่ามีทาง 2 ทาง: โพรงตะวันออกไปทุ่ง ช่องหินมอสด้านใต้ปิด
//   h2. แผนที่ใหญ่ (M): ทางออก 2 ทาง ยังไม่เปิด 1 · ภาพ
//   h3. ช่องหินมอสด้านใต้: เข้าวง ยืน 2 วินาที ยังอยู่ป่า ไม่มีตั๋ว · ภาพ
//   h4. โพรงตะวันออก → ทุ่งที่จุดมาถึงหน้าประตูตะวันตกของทุ่ง (±24 px) ตั๋ว +1 · ภาพ
//   h5. ประตูตะวันตกของทุ่ง → กลับป่าที่จุดมาถึงหน้าโพรงตะวันออก (±24 px) ตั๋ว +1 · ยืน 3 วินาทีไม่เด้ง · ป้ายแมพป่าโหลดได้
//   h6. รีโหลดหน้าในเวลาเก็บที่นั่ง: กลับห้องป่าที่ตำแหน่งเดิม (±24 px) ตัวเราตัวเดียว
//   h7. (--tour) เดินถึงจุดเด่น ตอไม้ น้ำตก ดงเห็ด ดงเบิร์ช · ภาพแต่ละจุด
//   h8. ไม่มี error ในหน้าเว็บ และไม่มีไฟล์ภาพที่โหลดไม่ได้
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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-hollowwood-travel-${Date.now()}`)));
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

process.env.UPCLASS_HOLLOWWOOD = "1"; // ผังฝั่งสคริปต์ต้องตรงกับเซิร์ฟเวอร์ที่เปิดสวิตช์
const TOUR = args.includes("--tour");
const br = await launch();
const page = br.page;
const badArt = [];
let badgeOk = false;
await page.send("Network.enable");
br.page.ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method !== "Network.responseReceived") return;
  const { url, status } = msg.params.response;
  if (status >= 400 && url.includes("/art/")) badArt.push(url);
  if (url.endsWith("/art/hollowwood/rings.webp") && status < 400) badgeOk = true;
});
const near = (p, t, r) => !!p && dist(p, t) <= r;
const mapNow = (page) => page.read("__upclass.view()?.mapId ?? false");
const selfCount = (page) => page.read("__upclass.view()?.players.filter((p) => p.self).length ?? 0");
async function waitMap(id, timeoutMs = 60_000) {
  return waitFor(`เข้า ${id}`, async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === id && v.players.some((p) => p.self) ? v : undefined;
  }, timeoutMs, 300);
}
async function step(id, title, fn) {
  try {
    const [ok, detail] = await fn();
    check(id, title, ok, detail);
  } catch (err) {
    await page.shot(`${id}-fail`).catch(() => undefined);
    check(id, title, false, err.message);
  }
}
try {
  log(`hollowwood-travel.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const { HOLLOWWOOD_01: F, MEADOW_01: M } = await import("@upclass/shared/data/maps.ts");
  const east = F.links.find((l) => l.id === "meadow-hollow");
  const moss = F.links.find((l) => l.id === "moss-pass");
  const west = M.links.find((l) => l.id === "hollow-gate");
  const q = new URLSearchParams({ mute: "1", slot: `hw${String(Date.now()).slice(-6)}`, name: "ForestCheck", port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });

  await step("h1", "เกิดในป่าที่ลานกลางป่า ไม่มีมอน ผังป่ามี 2 ทาง เปิดเฉพาะโพรงตะวันออก", async () => {
    const v = await waitMap(F.id, 90_000);
    await sleep(1500);
    await page.shot("h1-fork");
    const at = round(await me(page));
    const ok = near(at, F.spawn, 24) && v.monsters.length === 0 && F.links.length === 2 && east.to === M.id && moss.to === null && west.to === F.id;
    return [ok, `เกิดที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(F.spawn)}) · มอน ${v.monsters.length} · ${F.links.map((l) => `${l.id}→${l.to}`).join(" ")} · ทุ่ง hollow-gate→${west.to}`];
  });

  await step("h2", "แผนที่ใหญ่ในป่า: ทางออก 2 ทาง ยังไม่เปิด 1", async () => {
    await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "m", code: "KeyM", windowsVirtualKeyCode: 77 });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "m", code: "KeyM", windowsVirtualKeyCode: 77 });
    const map = await waitFor("แผนที่ใหญ่เปิด", () => page.read("(() => { const m = __upclass.worldMap.read(); return m.open ? m : false; })()"), 10_000);
    await sleep(800);
    await page.shot("h2-forest-map");
    await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(400);
    return [map.exits.length === 2 && map.closedExits.length === 1, `ทางออก ${JSON.stringify(map.exits)} · ยังไม่เปิด ${JSON.stringify(map.closedExits)}`];
  });

  await step("h3", "ช่องหินมอสด้านใต้ปิด: เข้าวง ยืน 2 วินาที ยังอยู่ป่า ไม่มีตั๋ว", async () => {
    const t0 = await tickets(page);
    const w = await walk(page, moss.x, moss.y, 150_000);
    await sleep(2000);
    const at = round(await me(page));
    await page.shot("h3-moss-pass");
    const map = await mapNow(page);
    const t1 = await tickets(page);
    return [w.stop === "arrived" && near(at, moss, moss.radius) && map === F.id && t1 === t0,
      `เดิน ${w.stop} · ยืนที่ ${JSON.stringify(at)} ห่างกลางวง ${Math.round(dist(at, moss))}/${moss.radius} · แมพ ${map} · ตั๋ว ${t0}→${t1}`];
  });

  await step("h4", "โพรงตะวันออกพาไปทุ่ง ถึงหน้าประตูตะวันตกของทุ่ง", async () => {
    const t0 = await tickets(page);
    const a = await walk(page, east.arrive.x, east.arrive.y, 150_000);
    await page.shot("h4-east");
    await walk(page, east.x, east.y, 20_000).catch(() => undefined);
    await waitMap(M.id);
    await sleep(1200);
    const at = round(await me(page));
    await page.shot("h4-meadow");
    const t1 = await tickets(page);
    return [a.stop === "arrived" && near(at, west.arrive, 24) && t1 === t0 + 1,
      `หน้าวง ${a.stop} ${JSON.stringify(a.at)} · ถึงทุ่งที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(west.arrive)}) · ตั๋ว ${t0}→${t1}`];
  });

  await step("h5", "ประตูตะวันตกของทุ่งพากลับป่า ยืน 3 วินาทีไม่เด้ง ป้ายแมพป่าโหลดได้", async () => {
    const t0 = await tickets(page);
    await walk(page, west.x, west.y, 20_000).catch(() => undefined);
    await waitMap(F.id);
    await sleep(1200);
    const at = round(await me(page));
    const t1 = await tickets(page);
    await sleep(3000);
    const after = round(await me(page));
    const map = await mapNow(page);
    const t2 = await tickets(page);
    await page.shot("h5-return");
    return [near(at, east.arrive, 24) && t1 === t0 + 1 && map === F.id && t2 === t1 && !near(after, east, east.radius) && badgeOk,
      `กลับป่าที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(east.arrive)}) · ตั๋ว ${t0}→${t1}→${t2} · หลัง 3 วินาที ${map} ${JSON.stringify(after)} ห่างวง ${Math.round(dist(after, east))}/${east.radius} · ป้ายแมพป่า ${badgeOk}`];
  });

  await step("h6", "รีโหลดหน้า: กลับห้องป่าที่ตำแหน่งเดิม ตัวเราตัวเดียว", async () => {
    const before = round(await me(page));
    await page.send("Page.reload");
    await waitMap(F.id, 90_000);
    await sleep(1500);
    const at = round(await me(page));
    const n = await selfCount(page);
    await page.shot("h6-resume");
    return [near(at, east.arrive, 24) && n === 1, `ก่อน ${JSON.stringify(before)} · หลังรีโหลด ${JSON.stringify(at)} · ตัวเรา ${n}`];
  });

  if (TOUR) {
    for (const id of ["rings", "pool", "caps", "white"]) {
      await step(`h7-${id}`, `เดินถึงจุดเด่น ${id}`, async () => {
        const l = F.landmarks.find((x) => x.id === id);
        const w = await walk(page, l.x, l.y, 150_000);
        const at = round(await me(page));
        await page.shot(`h7-${id}`);
        return [w.stop === "arrived" && near(at, l, 26) && (await mapNow(page)) === F.id, `${w.stop} ที่ ${JSON.stringify(at)} (จุด ${l.x},${l.y})`];
      });
    }
  }

  check("h8", "ไม่มี error ในหน้าเว็บ ไม่มีภาพที่โหลดไม่ได้", page.errors.length === 0 && badArt.length === 0,
    [...page.errors.slice(0, 3), ...badArt.slice(0, 3)].join(" | ") || "ไม่มี");
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
