// (G18.117 · แชมป์ 31 ธ.ค. 2026) หน่วยความจำของหน้าเกมบนจอมือถือ: โตไหมเมื่อย้ายแมพไปกลับ และแมพไหนใช้มากกว่ากัน
//
//   node --import tsx tools/e2e/test-server.mts --port 2811 --save <ไฟล์ทิ้งได้.sqlite> --start-map town-01 --give currency.coin:99999
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5311 --strictPort --host 127.0.0.1
//   node tools/e2e/phone-memory.mjs --client http://127.0.0.1:5311 --port 2811 --save <ไฟล์เดียวกัน> --out <โฟลเดอร์> [--route a,b,c] [--rounds 5] [--settle 12] [--reload 3] [--query firstwarm=0] [--wait]
// --route รายชื่อแมพต่อหนึ่งรอบ (ค่าเริ่ม meadow-01,town-01) · ย้ายด้วยวาร์ปของเกม · --save = ใส่ว่าเคยไปทุกแมพในไฟล์ทดสอบ
// --reload N = จบเส้นทางแล้วเปิดหน้าใหม่ในแมพนั้น N ครั้ง (ผู้เล่นที่หลุดแล้วกลับเข้ามา) · --query = ต่อท้ายที่อยู่หน้าเกม ไว้ปิดงานเตรียมภาพทีละอย่างแล้วเทียบ
// จอ 393x676 ละเอียด 3 เท่า ปุ่มสัมผัส · เบราว์เซอร์ทีละหน้าต่างผ่านล็อก · เงียบเสมอ · ห้ามพอร์ตของเจ้าของหรือเกมออนไลน์
//
// วัดหลังเก็บขยะทุกแมพ: ภาพที่ยังถืออยู่ (ผืนผ้าใบ + ImageBitmap + พื้นผิว Phaser = กว้าง×สูง×4) ก้อน JS และหน่วยความจำจริงของโปรเซสหน้าเกมกับการ์ดจอ
// ข้อจำกัด: Chrome บน Windows ไม่ใช่ Safari บน iPhone ใช้ดูว่าโตหรือไม่และแมพไหนมากกว่า ไม่ใช่เพดานของ iPhone
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5311").replace(/\/$/, ""), PORT = Number(opt("port", "2811")), SAVE = opt("save", "");
const ROUTE = opt("route", "meadow-01,town-01").split(","), ROUNDS = Number(opt("rounds", "5")), SETTLE = Number(opt("settle", "12")) * 1000, RELOAD = Number(opt("reload", "0"));
const [W, H] = opt("size", "393x676").split("x").map(Number), DPR = Number(opt("dpr", "3"));
const QUERY = opt("query", "");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-phone-memory-${Date.now()}`))), LOCK = opt("lock", "D:/upclass-tmp/browser.lock");
if ([2567, 5173, 8080, 8096, 8097, 18799].some((p) => p === PORT || p === Number(new URL(CLIENT).port))) { console.error("ห้ามใช้พอร์ตของเจ้าของหรือเกมออนไลน์"); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(), log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const freePort = () => new Promise((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
if (!grab()) {
  console.log("ทีมอื่นใช้เบราว์เซอร์อยู่:", LOCK);
  if (!args.includes("--wait")) process.exit(8);
  while (!grab()) await sleep(300);
}
fs.writeFileSync(path.join(LOCK, "who"), `team E phone-memory ${new Date().toISOString()}`);

/** ก่อนโค้ดเกม: จดทุกผืนและ ImageBitmap แบบไม่ยึดไว้ (WeakRef) */
const TRACK = `(() => {
  const canvases = [], bitmaps = [], seen = new WeakSet();
  const add = (list, o) => { if (o && !seen.has(o)) { seen.add(o); list.push(new WeakRef(o)); } return o; };
  const make = Document.prototype.createElement;
  Document.prototype.createElement = function (tag, ...rest) { const el = make.call(this, tag, ...rest); if (el instanceof HTMLCanvasElement) add(canvases, el); return el; };
  const bitmap = globalThis.createImageBitmap;
  globalThis.createImageBitmap = async (...a) => add(bitmaps, await bitmap(...a));
  const data = Object.getOwnPropertyDescriptor(MessageEvent.prototype, "data");
  Object.defineProperty(MessageEvent.prototype, "data", { ...data, get() { const v = data.get.call(this); if (v && typeof v === "object") for (const o of Object.values(v)) if (o instanceof ImageBitmap) add(bitmaps, o); return v; } });
  const live = (list) => { const on = list.map((r) => r.deref()).filter((o) => o && o.width && o.height); return on; };
  const MB = (n) => +(n / 1048576).toFixed(1), size = (l) => l.reduce((n, o) => n + o.width * o.height * 4, 0);
  globalThis.__pm = () => {
    const c = live(canvases), b = live(bitmaps), g = globalThis.__upclassGame, tex = new Set();
    for (const t of Object.values(g?.textures?.list ?? {})) for (const s of t.source ?? []) if (s.glTexture) tex.add(s);
    const by = {}; for (const o of c) { const k = o.width + "x" + o.height; (by[k] ??= { n: 0, mb: 0 }).n++; by[k].mb += o.width * o.height * 4 / 1048576; }
    return { canvases: c.length, canvasMB: MB(size(c)), bitmaps: b.length, bitmapMB: MB(size(b)), textures: tex.size, textureMB: MB(size([...tex])), attached: c.filter((o) => o.isConnected).length, nodes: document.getElementsByTagName("*").length,
      biggest: Object.entries(by).sort((x, y) => y[1].mb - x[1].mb).slice(0, 6).map(([k, v]) => k + " ×" + v.n + " = " + v.mb.toFixed(1) + " MB") };
  };
})()`;

let proc, page, meter, browser;
const errors = [];
async function socketOf(url) {
  const ws = new WebSocket(url), waiting = new Map(), on = [];
  await new Promise((r, j) => (ws.addEventListener("open", r, { once: true }), ws.addEventListener("error", j, { once: true })));
  let id = 0;
  ws.addEventListener("message", (m) => { const msg = JSON.parse(m.data); if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); } else on.forEach((f) => f(msg)); });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id, timer = setTimeout(() => (waiting.delete(i), reject(new Error(`${method} ไม่ตอบ`))), 60_000);
    waiting.set(i, (msg) => (clearTimeout(timer), msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  return { send, on };
}
async function launch() {
  const exe = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
  const debug = await freePort();
  proc = spawn(exe, ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check",
    "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...(process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : []),
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 100 && !target; i++) { await sleep(200); target = await fetch(`http://127.0.0.1:${debug}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => undefined); }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  browser = await socketOf((await (await fetch(`http://127.0.0.1:${debug}/json/version`)).json()).webSocketDebuggerUrl);
  const { send, on } = await socketOf(target.webSocketDebuggerUrl);
  on.push((msg) => { if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300)); if (msg.method === "Inspector.targetCrashed") errors.push("หน้าเกมล้ม"); });
  await send("Page.enable"); await send("Runtime.enable"); await send("Performance.enable"); await send("Inspector.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: TRACK });
  page = { send,
    async eval(expression) { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; },
    async shot(name) { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 70 }); fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(data, "base64")); } };
}
/** หน่วยความจำจริงของโปรเซสหน้าเกมและการ์ดจอ ราวทุก 0.25 วินาที (Windows) */
const real = [];
async function startMeter() {
  if (process.platform !== "win32") return;
  const { processInfo } = await browser.send("SystemInfo.getProcessInfo");
  const ids = processInfo.filter((p) => p.type === "renderer" || p.type === "GPU");
  const kind = new Map(ids.map((p) => [p.id, p.type === "GPU" ? "gpu" : "page"]));
  meter = spawn("powershell", ["-NoProfile", "-NonInteractive", "-Command", `while($true){ $o=@(); foreach($p in (Get-Process -Id ${[...kind.keys()].join(",")} -ErrorAction SilentlyContinue)){ $o += "$($p.Id):$($p.PrivateMemorySize64)" }; [Console]::Out.WriteLine($o -join ' '); Start-Sleep -Milliseconds 200 }`], { stdio: ["ignore", "pipe", "ignore"] });
  let rest = "";
  meter.stdout.on("data", (d) => { const lines = (rest + d).split(/\r?\n/); rest = lines.pop(); for (const l of lines) { const row = { t: Date.now(), page: 0, gpu: 0 }; for (const part of l.split(" ")) { const [id, n] = part.split(":"); if (kind.has(Number(id))) row[kind.get(Number(id))] += Number(n) / 1048576; } if (row.page) real.push(row); } });
}
async function until(what, fn, ms = 90_000, every = 200) { for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) { const v = await fn().catch(() => undefined); if (v) return v; } throw new Error(`รอไม่ไหว: ${what}`); }

const ENTERED = "globalThis.__upclass?.view()?.status === 'connected' && !__upclass.scene.arrival && !document.querySelector('#arrival') && !document.querySelector('.nm-root .nm-submit')?.offsetParent";
/** ระหว่างเข้าเกม: กำลังทำอะไรอยู่ (ไว้เทียบเวลากับหน่วยความจำ) */
const PHASE = `(() => { const p = globalThis.__pm?.(), w = globalThis.__upclassFirstUse, s = globalThis.__upclass?.scene; return { c: p?.canvasMB, b: p?.bitmapMB, bn: p?.bitmaps, t: p?.textureMB, joined: globalThis.__upclass?.view?.()?.status === "connected", warm: w ? w.runs.length : undefined, last: w?.runs.at(-1)?.name, skill: globalThis.__upclassSkillWarm?.steps, cover: !!document.querySelector("#arrival"), map: s?.mapId }; })()`;
const phases = [];
async function enter(from) {
  await until("เข้าเกม", async () => {
    phases.push({ at: Date.now() - T0, since: Date.now() - from, ...(await page.eval(PHASE)) });
    await page.eval(`(() => { const b = document.querySelector(".nm-root .nm-submit"); if (b && b.offsetParent && !b.disabled) b.click(); })()`);
    return page.eval(ENTERED);
  }, 420_000, 200);
}

const rows = [];
async function measure(map, leg, from) {
  await sleep(SETTLE);
  const settledAt = Date.now();
  for (let i = 0; i < 3; i++) { await page.send("HeapProfiler.collectGarbage"); await sleep(400); }
  await sleep(1500);
  const m = Object.fromEntries((await page.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));
  const last = real.slice(-2), top = real.filter((r) => r.t >= from && r.t <= settledAt), avg = (k) => Math.round(last.reduce((n, r) => n + r[k], 0) / (last.length || 1)), max = (k) => Math.round(Math.max(0, ...top.map((r) => r[k])));
  const row = { leg, map, ...(await page.eval("__pm()")), heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), listeners: m.JSEventListeners, pageMB: avg("page"), gpuMB: avg("gpu"), pagePeakMB: max("page"), gpuPeakMB: max("gpu"), art: await page.eval("globalThis.__upclassMapArt?.() ?? null"), at: await page.eval("({ x: Math.round(__upclass.scene.selfPos().x), y: Math.round(__upclass.scene.selfPos().y), dead: !!__upclass.scene.self?.dead })").catch(() => null) };
  rows.push(row);
  log(String(leg).padStart(3), map.padEnd(20), `ผืน ${row.canvases} = ${row.canvasMB} · bitmap ${row.bitmaps} = ${row.bitmapMB} · พื้นผิว ${row.textures} = ${row.textureMB} · JS ${row.heapMB} · หน้า ${row.pageMB} (สูงสุด ${row.pagePeakMB}) · การ์ดจอ ${row.gpuMB} (สูงสุด ${row.gpuPeakMB}) MB`);
}
let failed;
try {
  await launch();
  await startMeter();
  const run = String(Date.now()).slice(-6), started = Date.now();
  await page.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", touch: "1", slot: `pm${run}`, name: `จำ${run.slice(-4)}`, port: String(PORT) })}${QUERY ? "&" + QUERY : ""}` });
  await enter(started);
  if (SAVE) {
    const db = new DatabaseSync(path.resolve(SAVE), { timeout: 5000 }), at = Date.now();
    const add = db.prepare("INSERT OR IGNORE INTO player_maps (player_id, map_id, first_at) SELECT player_id, ?, ? FROM players");
    for (const id of new Set(ROUTE)) add.run(id, at);
    db.close();
  }
  await measure(await page.eval("__upclass.scene.mapId"), 0, started);
  await page.shot("00-start");
  for (let leg = 1; leg <= ROUTE.length * ROUNDS; leg++) {
    const to = ROUTE[(leg - 1) % ROUTE.length], from = Date.now();
    if ((await page.eval("__upclass.scene.mapId")) === to) continue;
    await until(`วาร์ปไป ${to}`, async () => {
      const s = await page.eval("({ map: __upclass.scene.mapId, moving: __upclass.scene.transferTo !== undefined, cover: !!__upclass.town.transferScreen?.()?.shown })");
      if (s.map === to && !s.moving && !s.cover) return true;
      if (s.map !== to && !s.moving) { await page.eval(`(__upclass.scene.requestWarp(${JSON.stringify(to)}), 1)`); await sleep(1500); }
      return false;
    }, 120_000, 300);
    await measure(to, leg, from);
    if (leg <= ROUTE.length) await page.shot(`${String(leg).padStart(2, "0")}-${to}`);
  }
  for (let i = 1; i <= RELOAD; i++) {
    const map = await page.eval("__upclass.scene.mapId"), from = Date.now();
    await page.eval("(globalThis.__upclass = undefined, 1)");
    await page.send("Page.reload");
    await sleep(500);
    await enter(from);
    await measure(map, "เปิดใหม่ " + i, from);
  }
} catch (e) { failed = e; await page?.shot("99-failed").catch(() => {}); }
finally {
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify({ size: [W, H], dpr: DPR, rows, errors, failed: failed?.message, query: QUERY, phases, real: real.map((r) => [r.t - T0, Math.round(r.page), Math.round(r.gpu)]) }, null, 1));
  meter?.kill();
  await browser?.send("Browser.close").catch(() => {});
  await sleep(1500);
  if (proc && proc.exitCode === null) proc.kill();
  fs.rmSync(path.join(OUT, "profile"), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  fs.rmSync(LOCK, { recursive: true, force: true });
}
log(failed ? `ไม่ผ่าน · ${failed.message}` : "จบ", errors.length ? `· ข้อผิดพลาดในหน้า ${errors.length}: ${errors[0]}` : "", "·", OUT);
process.exit(failed ? 1 : 0);
