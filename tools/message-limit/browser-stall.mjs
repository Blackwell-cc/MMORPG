// (G18.74 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวจำกัดข้อความต่อผู้เล่น: เบราว์เซอร์จริงตอนเน็ตค้าง 6 และ 12 วินาที ที่ 60 Hz และเฟรมไม่จำกัด (แทน 240 Hz)
// เปิดเอง: เซิร์ฟเวอร์ทดสอบ (tools/e2e/test-server.mts อ่านอย่างเดียว) + vite + Chrome ไม่มีหน้าจอ 2 ตัว (เงียบ) + ตัวกลางค้างเน็ต 2 ตัว
// สวิตช์แบบเกมออนไลน์: แมพที่เปิดออนไลน์ + สวิตช์ส่งเฉพาะของใกล้ตัวทั้งสี่ + UPCLASS_COMBAT_STATS=0 (common.mjs liveEnv)
// ต่างจากออนไลน์: ไม่มีบัญชีและ Novice (ตัวละครแบบ ?slot= เริ่มทุ่งใบอ่อน เลเวล 8) · เน็ตค้างด้วยตัวกลางในเครื่อง ไม่ผ่าน tunnel
// แต่ละเบราว์เซอร์: เข้าแมพ · เปิด AUTO ล่าทุกชนิด · เล่น 8 วินาที · ค้าง both 6 s · both 12 s · up 6 s · up 12 s (หลังแต่ละครั้งรอ 10 วินาที)
//   both = เน็ตหลุดทั้งสองทาง · up = ขาขึ้นค้างอย่างเดียว (สถานะยังมา หน้าเกมยังไล่มอน = ก้อนใหญ่ที่สุด)
// ผ่านเมื่อ: ไม่มีบรรทัด "[message-limit] cut" ในบันทึกเซิร์ฟเวอร์เลย · หลังค้างทุกครั้งกลับมาเชื่อมต่อ · ไม่มี error ในหน้าเว็บ
// วัด: เฟรมที่กองไว้แล้วถึงเซิร์ฟเวอร์ทีเดียว (แยกชนิด) · เซิร์ฟเวอร์ตัดซ็อกเก็ตเงียบเองหรือไม่ (ping ws 3 s × 2) · ต่อกลับห้องเดิมหรือเข้าใหม่
//   เฟรมเรตจริง · ข้อความสูงสุดใน 1 วินาทีตอนเล่นปกติ
// ใช้ (ราว 2–3 นาที · ห้ามรันตอนเครื่องไม่ว่าง):
//   node --import tsx tools/message-limit/browser-stall.mjs [--out <โฟลเดอร์>] [--only 60|240] [--client http://127.0.0.1:<พอร์ต vite ที่เปิดอยู่แล้ว>] [--keep]
// ผล: <out>/browser-stall.json · server.log · vite.log · โปรไฟล์ Chrome และไฟล์บันทึกทิ้งได้ลบตอนจบ (--keep = เก็บไว้)
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ROOT, FORBIDDEN_PORTS, cutLines, freePort, liveEnv, makeChecks, makeLog, opts, sleep, startProcess, stopProcess, waitPort } from "./common.mjs";
import { startProxy } from "./stall-proxy.mjs";

const args = process.argv.slice(2);
const opt = opts(args);
const RUN = String(Date.now()).slice(-5);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-ml-stall-${RUN}`)));
const ONLY = opt("only", "all");
if (!["all", "60", "240"].includes(ONLY)) {
  console.error("--only ต้องเป็น 60 หรือ 240");
  process.exit(2);
}
const CLIENT_OPT = opt("client", "").replace(/\/$/, "");
if (CLIENT_OPT && FORBIDDEN_PORTS.has(Number(new URL(CLIENT_OPT).port))) {
  console.error(`ห้ามใช้พอร์ต ${[...FORBIDDEN_PORTS].join(" ")}`);
  process.exit(2);
}
const KEEP = args.includes("--keep");
const PREFIX = "ค้าง";
const PLAN = [
  { mode: "both", ms: 6000 },
  { mode: "both", ms: 12000 },
  { mode: "up", ms: 6000 },
  { mode: "up", ms: 12000 },
];
const WARM_MS = 8000;
const RECOVER_MS = 10_000;
const HARD_LIMIT_MS = 6 * 60_000;
const [W, H] = [1366, 768];
const GL_FLAGS = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

const log = makeLog();
const { results, check } = makeChecks(log);

// ---------- Chrome ผ่าน DevTools (แบบเดียวกับ tools/e2e/steady-walk.mjs) ----------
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
}

function findChrome() {
  return [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean).find((p) => fs.existsSync(p));
}

async function launch(uncapped, profile) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    ...(uncapped ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : []),
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  const exited = new Promise((r) => proc.once("exit", r));
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch { /* ยังไม่พร้อม */ }
  }
  const br = { proc, debugPort, exited, page: null };
  if (!target) return Object.assign(br, { error: "เปิด Chrome ไม่ได้" });
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  br.page = new Page(ws);
  await br.page.send("Page.enable");
  await br.page.send("Runtime.enable");
  await br.page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  return br;
}

async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch { /* ปิดแล้ว */ }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null && br.proc.signalCode === null) {
    if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(br.proc.pid), "/T", "/F"], { stdio: "ignore" });
    else br.proc.kill("SIGKILL");
  }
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

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน: กดยืนยันชื่อจาก ?name= ให้เอง (ชื่อซ้ำเติมตัวเลข) */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

/** นับเฟรมวาด ช่องว่างระหว่างเฟรม และสถานะการเชื่อมต่อ (ทุก 50 ms) · เก็บที่ globalThis เพราะฉากเปลี่ยนได้ตอนเข้าใหม่ */
const MONITOR_JS = `(() => { if (globalThis.__ml) return true;
  const ml = globalThis.__ml = { n: 0, last: 0, gaps: [], status: [] };
  let prevS = "", prevSid = "";
  const tick = (t) => { if (ml.last && t - ml.last > 50) { ml.gaps.push({ t, g: t - ml.last }); if (ml.gaps.length > 4000) ml.gaps.splice(0, 2000); } ml.last = t; ml.n++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  setInterval(() => { const l = globalThis.__upclass?.scene?.link; if (!l) return; const s = l.status, sid = l.sessionId;
    if (s !== prevS || sid !== prevSid) { ml.status.push({ t: performance.now(), s, sid }); prevS = s; prevSid = sid; } }, 50);
  ml.mark = () => ({ t: performance.now(), n: ml.n, sid: globalThis.__upclass?.scene?.link?.sessionId ?? "", status: globalThis.__upclass?.scene?.link?.status ?? "" });
  ml.view = (a, b) => { const gaps = ml.gaps.filter((x) => x.t >= a.t && x.t <= b.t);
    return { fps: Math.round(((b.n - a.n) / Math.max(1, b.t - a.t)) * 1000), maxFrameMs: Math.round(Math.max(0, ...gaps.map((x) => x.g))),
      status: ml.status.filter((x) => x.t >= a.t).map((x) => ({ atMs: Math.round(x.t - a.t), s: x.s, sameSession: x.sid === a.sid })) }; };
  return true; })()`;

async function startAuto(page) {
  await page.eval(`document.querySelector('[data-hunt="settings"]')?.click()`);
  await waitFor("หน้า AUTO เปิด", () => page.eval(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
  await page.eval(`(() => { for (const b of document.querySelectorAll("dialog.auto-window .au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click(); return true; })()`);
  await page.eval(`document.querySelector(".auto-window .au-go")?.click()`);
  await waitFor("AUTO เริ่ม", () => page.eval("globalThis.__upclass?.scene?.auto?.active === true"), 8_000);
  return true;
}
const autoOn = (page) => page.eval("globalThis.__upclass?.scene?.auto?.active === true").catch(() => false);

/** ข้อความขาขึ้นสูงสุดใน 1 วินาทีระหว่างช่วงที่วัด (นับจากตัวกลาง ทุก 250 ms) */
function peakMeter(proxy) {
  const samples = [];
  let on = false;
  const timer = setInterval(() => on && samples.push({ t: performance.now(), n: proxy.upData() }), 250);
  return {
    start: () => (on = true),
    stop: () => (on = false),
    peak() {
      let best = 0;
      for (let i = 0, j = 0; i < samples.length; i++) {
        while (samples[i].t - samples[j].t > 1000) j++;
        best = Math.max(best, samples[i].n - samples[j].n);
      }
      return best;
    },
    reset: () => (samples.length = 0),
    close: () => clearInterval(timer),
  };
}

// ---------- ตัววัด ----------
const procs = [];
const proxies = [];
const browsers = [];
const meters = [];
const report = { run: RUN, startedAt: new Date().toISOString(), plan: PLAN, browsers: {}, cutLines: [], limitLine: null };
let serverLog = "";

async function runBrowser(kind, client, gamePort) {
  const uncapped = kind === "240";
  const out = (report.browsers[kind] = { frames: uncapped ? "uncapped (แทน 240 Hz)" : "60 Hz", stalls: [] });
  const proxy = await startProxy(gamePort, await freePort());
  proxies.push(proxy);
  const meter = peakMeter(proxy);
  meters.push(meter);
  const br = await launch(uncapped, path.join(OUT, `profile-${kind}`));
  browsers.push(br);
  if (!br.page) return check(`${kind}.0`, "เปิด Chrome", false, br.error);
  const page = br.page;
  const name = `${PREFIX}${uncapped ? "B" : "A"}${RUN}`;
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  await page.send("Page.navigate", { url: `${client}/?slot=ml${kind}${RUN}&name=${encodeURIComponent(name)}&mute=1&port=${proxy.port}` });
  const entered = await waitFor("เข้าแมพ", async () => {
    const v = await page.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? { map: sc.mapId } : false; })()");
    const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    return v && clear ? v : undefined;
  }, 240_000, 500).catch((e) => ({ error: e.message }));
  check(`${kind}.0`, "เข้าแมพ", !!entered.map, entered);
  if (!entered.map) return;
  await sleep(2000);
  await page.eval(MONITOR_JS);
  const auto = await startAuto(page).catch((e) => e.message);
  check(`${kind}.1`, "AUTO เริ่ม (ล่าทุกชนิดในแมพ)", auto === true, auto === true ? "เริ่มแล้ว" : auto);
  const warm0 = await page.eval("__ml.mark()");
  meter.start();
  await sleep(WARM_MS);
  meter.stop();
  const warm1 = await page.eval("__ml.mark()");
  out.warm = { ...(await page.eval(`__ml.view(${JSON.stringify(warm0)}, ${JSON.stringify(warm1)})`)), peakPerSec: meter.peak() };
  log(`${kind}: เล่นปกติ ${out.warm.fps} fps · สูงสุด ${out.warm.peakPerSec} ข้อความใน 1 วินาที`);


  for (const s of PLAN) {
    const id = `${kind}.${s.mode}${s.ms / 1000}`;
    const cuts0 = cutLines(serverLog).length;
    const autoBefore = await autoOn(page);
    const a = await page.eval("__ml.mark()");
    const held = await proxy.stall(s.mode, s.ms);
    const b = await page.eval("__ml.mark()").catch(() => null);
    meter.reset();
    meter.start();
    await sleep(RECOVER_MS);
    const connected = await waitFor("กลับมาเชื่อมต่อ", () => page.eval("globalThis.__upclass?.scene?.link?.status === 'connected'"), 20_000).catch(() => false);
    meter.stop();
    const c = await page.eval("__ml.mark()").catch(() => null);
    const during = b ? await page.eval(`__ml.view(${JSON.stringify(a)}, ${JSON.stringify(b)})`).catch(() => null) : null;
    const after = b && c ? await page.eval(`__ml.view(${JSON.stringify(b)}, ${JSON.stringify(c)})`).catch(() => null) : null;
    const cuts = cutLines(serverLog).slice(cuts0);
    const row = {
      ...held,
      autoBefore,
      fpsDuring: during?.fps ?? null,
      maxFrameMsDuring: during?.maxFrameMs ?? null,
      statusAfterRelease: after?.status ?? null,
      sameSessionAtEnd: c ? c.sid === a.sid : null,
      connectedAtEnd: !!connected,
      peakPerSecAfter: meter.peak(),
      cutLines: cuts.length,
    };
    out.stalls.push(row);
    const types = Object.entries(held.heldTypes).sort((x, y) => y[1] - x[1]).map(([t, n]) => `${t} ${n}`).join(", ") || "ไม่มี";
    check(id, `ค้าง ${s.mode} ${s.ms / 1000} วินาที: ไม่โดนตัด · กลับมาเชื่อมต่อ`, cuts.length === 0 && !!connected,
      `กอง ${held.heldUp.data} ข้อความ (${types}) · ${held.lost ? `หาย ${held.lost} (เซิร์ฟเวอร์ตัดซ็อกเก็ตเงียบที่ ${held.serverDroppedAtMs} ms)` : `ถึงเซิร์ฟเวอร์ทีเดียว ${held.delivered}`}`
      + ` · ${row.sameSessionAtEnd ? "ห้องเดิม" : "เข้าใหม่"} · ${row.fpsDuring ?? "?"} fps · หลังปล่อยสูงสุด ${row.peakPerSecAfter}/วินาที · ตัด ${cuts.length}`);
    if (!(await autoOn(page))) {
      await page.eval("document.querySelector('dialog.auto-window[open] .au-close, dialog.auto-window[open] [data-close]')?.click()").catch(() => {});
      row.autoRestarted = (await startAuto(page).catch((e) => e.message)) === true;
    }
    meter.reset();
  }

  check(`${kind}.9`, "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
}

async function cleanup() {
  for (const m of meters) m.close();
  await Promise.all(browsers.map((b) => closeChrome(b).catch(() => {})));
  await Promise.all(proxies.map((p) => p.close().catch(() => {})));
  for (const p of procs.reverse()) await stopProcess(p).catch(() => {});
  if (!KEEP) {
    for (const f of fs.readdirSync(OUT)) {
      if (f.startsWith("profile-") || f.startsWith("stall.sqlite")) fs.rmSync(path.join(OUT, f), { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    }
  }
}

let cleaning = null;
const finish = async (code) => {
  cleaning ??= (async () => {
    report.cutLines = cutLines(serverLog);
    report.checks = results;
    report.endedAt = new Date().toISOString();
    try {
      fs.writeFileSync(path.join(OUT, "browser-stall.json"), JSON.stringify(report, null, 1));
    } catch { /* โฟลเดอร์หาย */ }
    await cleanup();
    const failed = results.filter((r) => !r.ok);
    log(`จบ · ผ่าน ${results.length - failed.length}/${results.length} · ผลที่ ${OUT}`);
    process.exit(code ?? (failed.length ? 1 : 0));
  })();
  return cleaning;
};
process.once("SIGINT", () => void finish(130));
setTimeout(() => {
  check("x", `เกินเวลา ${HARD_LIMIT_MS / 60_000} นาที`, false, "หยุดเอง");
  void finish(1);
}, HARD_LIMIT_MS).unref();

try {
  fs.mkdirSync(OUT, { recursive: true });
  const env = liveEnv();
  const gamePort = await freePort();
  serverLog = path.join(OUT, "server.log");
  log(`browser-stall.mjs · ผลที่ ${OUT}`);
  procs.push(startProcess("server", process.execPath, ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(gamePort), "--save", path.join(OUT, "stall.sqlite"), "--level-for", `${PREFIX}=8`], { env, logFile: serverLog }));
  let client = CLIENT_OPT;
  if (!client) {
    const vitePort = await freePort();
    procs.push(startProcess("vite", process.execPath, [path.join(ROOT, "node_modules/vite/bin/vite.js"), "--port", String(vitePort), "--strictPort", "--host", "127.0.0.1"], { cwd: path.join(ROOT, "packages/client"), env, logFile: path.join(OUT, "vite.log") }));
    client = `http://127.0.0.1:${vitePort}`;
    await waitPort(vitePort, 60_000, "vite");
  }
  await waitPort(gamePort, 90_000, "เซิร์ฟเวอร์ทดสอบ");
  log(`เซิร์ฟเวอร์ทดสอบ ${gamePort} · หน้าเกม ${client}`);
  const kinds = ONLY === "all" ? ["60", "240"] : [ONLY];
  await Promise.all(kinds.map((k) => runBrowser(k, client, gamePort).catch((e) => check(`${k}.x`, "สคริปต์หยุดกลางทาง", false, String(e?.stack ?? e)))));
  report.limitLine = fs.readFileSync(serverLog, "utf8").match(/\[message-limit\] (.+) per player/)?.[1] ?? null;
  check("s.1", "เซิร์ฟเวอร์เปิดตัวจำกัด 200/s burst 1000", report.limitLine === "200/s burst 1000", report.limitLine ?? "ไม่พบบรรทัดประกาศ");
  const all = cutLines(serverLog);
  check("s.2", "ไม่มีผู้เล่นโดนตัดตลอดการวัด", all.length === 0, all.length ? all.slice(0, 3).join(" | ") : "0 บรรทัด");
} catch (err) {
  check("x", "สคริปต์หยุดกลางทาง", false, String(err?.stack ?? err));
}
await finish();
