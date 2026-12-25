// เทสต์สกิล Warrior สองหน้าต่าง (G5.19 · ตามขั้นตรวจ G5.20 ของ Codex) · เจ้าของไฟล์: แชมป์ (ทีมภาพ/คุม) 16 ธ.ค. 2026
//
// เปิด Chrome แบบไม่มีหน้าจอ 2 ตัว (ก ข) เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบโหมดทดลองเล่น:
//   node --import tsx tools/e2e/test-server.mts --port 2723 --save <ไฟล์ทิ้งได้> --playtest
//   node tools/e2e/skills.mjs --client http://localhost:5229 --port 2723 --size 1366x768 --out <โฟลเดอร์> [--shots]
// โหมดทดลองให้ Job Lv สูงสุด (14 แต้มสกิล · G5.92 ทุกท่าเริ่ม 0) · ก ลงตั้งโล่ระดับ 5 และสกิลครบ 5 ปุ่ม · ข ลงตั้งโล่ระดับ 1
// ตรวจ:
//   s1. ทั้งคู่เข้าทุ่งเดียวกัน ลงแต้มสกิลผ่านคำขอจริง (learnSkills) เซิร์ฟเวอร์ยืนยัน
//   s2. ก กดเลข 1–6 ครั้งแรกของหน้า (ห่าง 3.2 วินาที) ทุกปุ่มออกท่า · เฟรมช้าสุดใน 1.8 วินาทีหลังกด < 50 ms · ข เห็นท่าเดียวกัน
//   s3. ตั้งโล่ของ ก ระดับ 5: เซิร์ฟเวอร์ให้ DEF 30% นาน 10 วินาที เปิดหลังกด ~432 ms · ข เห็นบัฟของ ก · ภาพบัฟเริ่มที่จังหวะเปิด
//   s4. กดตั้งโล่ (5) ซ้ำระหว่างบัฟ: ไม่ออกท่าใหม่ บัฟไม่ต่อเวลา มานาไม่ถูกหักซ้ำ
//   s5. ข รีโหลดกลางบัฟของ ก: กลับมาเห็นบัฟที่เหลือ ภาพบัฟของ ก เป็นช่วงคงที่ (ไม่เล่นตราเปิดซ้ำ)
//   s6. ข ตั้งโล่ระดับ 1: DEF 10% นาน 8 วินาที · ก เห็น
//   s7. บัฟหมดเวลา: ทั้งสองหน้าต่างภาพบัฟหายตามเวลาเซิร์ฟเวอร์
//   s8. ไม่มี error ในหน้าเว็บ
//   --shots: ภาพจอของ ก ที่ซูม 150 ทีละสกิล (ช่อง 2–6) ไว้ให้เจ้าของดู
//   --solo: หน้าต่างเดียว วัดเฉพาะเฟรมตอนกดครั้งแรก (s1 s2 s8) พร้อมเฟรมยาว (long-animation-frame) ที่มีสคริปต์ช้าสุด
//           แยกผลของสกิลออกจากภาระของ Chrome ตัวที่สอง · --runs N ทำซ้ำ N หน้า (ตัวละครใหม่ทุกรอบ)
// ไม่ตรวจ: ดาเมจที่ลดลงตอนโดนตี (เทสต์เซิร์ฟเวอร์ของทีม A ตรวจสูตร) · การตายระหว่างบัฟ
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
const CLIENT = opt("client", "http://localhost:5173").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2567"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const SHOTS = flag("shots");
const SOLO = flag("solo");
const RUNS = Number(opt("runs", "1"));
/** --trace <ปุ่ม>: บันทึก Chrome trace ตอนกดปุ่มนี้ครั้งแรก (--solo) · --repeat: กดทุกปุ่มซ้ำอีกครั้งหลังรอบแรก */
const TRACE_KEY = opt("trace", "");
const REPEAT = flag("repeat");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-skills-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
fs.mkdirSync(OUT, { recursive: true });

if (GAME_PORT === 2567) {
  console.error("ห้ามใช้พอร์ต 2567 (เซิร์ฟเวอร์ที่เจ้าของเล่นอยู่) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const r1 = (v) => Math.round(v * 10) / 10;

const KEYS = [
  // (G5.92) สกิลใช้ด้วยเลขของช่องเท่านั้น: วางเองที่ช่อง 1–6 (placeAll) แล้วกดเลข
  ["1", "Digit1", 49, "warrior.skill1"],
  ["2", "Digit2", 50, "warrior.thrust"],
  ["3", "Digit3", 51, "warrior.bash"],
  ["4", "Digit4", 52, "warrior.cleave"],
  ["5", "Digit5", 53, "warrior.guard"],
  ["6", "Digit6", 54, "warrior.rally"],
];
/** ปุ่มของตั้งโล่ (ช่อง 5) */
const GUARD_KEY = ["Digit5", 53];
/** วางสกิลที่เรียนแล้วลงช่องของตัวเอง · ท่าที่ยังไม่เรียนวางไม่ได้ (ข้าม) */
const placeAll = (page) => page.read(`${JSON.stringify(KEYS.map(([slot, , , id]) => [slot, id]))}.map(([slot, id]) => __upclass.hotbar.place(slot, id))`);
const GUARD = "warrior.guard";
/** (G5.92) ทุกท่าเริ่ม 0 แถบลัดว่าง: ลงแทงเปิดทางและกระแทกโล่ก่อน (รวม 12 จาก 14 แต้ม) แล้ววางดาบกวาดช่อง 1 เอง */
const LEARN_STEPS = [{ "warrior.thrust": 1, "warrior.bash": 1, "warrior.skill1": 3, [GUARD]: 1 }, { "warrior.cleave": 1, "warrior.rally": 1, [GUARD]: 5 }];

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

/** นับเวลาทุกเฟรม (แบบเดียวกับ frame-budget.mjs) และเก็บคำปฏิเสธจากเซิร์ฟเวอร์ */
const INSTRUMENT = `(() => {
  if (globalThis.__fb) return;
  const raf = window.requestAnimationFrame.bind(window);
  const fb = (globalThis.__fb = { frames: [], rejected: [] });
  let last = 0;
  const tick = (t) => {
    if (last) fb.frames.push(t, t - last);
    last = t;
    if (fb.frames.length > 40000) fb.frames.splice(0, 20000);
    raf(tick);
  };
  raf(tick);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) fb.loaf = (fb.loaf ?? []).concat({ startTime: e.startTime, duration: e.duration,
      render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0,
      scripts: (e.scripts ?? []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((x) => ({ ms: Math.round(x.duration), fn: x.sourceFunctionName, src: (x.sourceURL ?? "").split("/").pop()?.split("?")[0], inv: x.invoker })) }).slice(-200); }).observe({ type: "long-animation-frame", buffered: true });
  } catch {}
})()`;

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน (แบบ farm-crowd.mjs): ยืนยันชื่อจาก ?name= ทันที ไม่ได้ทดสอบหน้านั้น */
const AUTO_NAME = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

class Page {
  constructor(ws, label) {
    this.ws = ws;
    this.label = label;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.listeners = new Map();
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method) for (const fn of this.listeners.get(msg.method) ?? []) fn(msg.params);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  on(method, fn) {
    this.listeners.set(method, [...(this.listeners.get(method) ?? []), fn]);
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
  async press(code, vk, holdMs = 50) {
    const key = code.slice(3).toLowerCase();
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(holdMs);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
}

async function launch(label) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const profile = path.join(OUT, `profile-${label}`);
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
  const page = new Page(ws, label);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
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

const SLOT = String(Date.now()).slice(-6);
function gameUrl(who, name) {
  const q = new URLSearchParams({ mute: "1", map: "meadow-01", slot: `sk${who}${SLOT}`, name, port: String(GAME_PORT) });
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 30_000, every = 120) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

/** หลังโหลดหน้า: เก็บคำปฏิเสธของเซิร์ฟเวอร์ไว้ตรวจ (ลิงก์เป็นตัวส่งเหตุการณ์) */
const HOOK_REJECTS = `(() => { const l = __upclass.link; if (l.__skHook) return true; l.__skHook = true; l.on("rejected", (e) => __fb.rejected.push({ at: performance.now(), reason: e.reason, requestId: e.requestId })); return true; })()`;

async function joinMeadow(page, who, name) {
  await page.send("Page.navigate", { url: gameUrl(who, name) });
  const v = await waitFor(`${who} เข้าทุ่ง`, async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
  }, 60_000, 300);
  await page.eval(HOOK_REJECTS);
  return v.players.find((p) => p.self);
}

/** สถานะของผู้เล่นตามเซิร์ฟเวอร์ (ห้อง) ที่หน้านี้เห็น */
const stateOf = (page, id) => page.read(`(() => { const s = __upclass.link.state; let out = null; s?.players.forEach((p) => { if (p.id === ${JSON.stringify(id)}) out = { guardUntil: p.guardUntil ?? 0, guardDefPct: p.guardDefPct ?? 0, hp: p.hp, x: p.x, y: p.y }; }); return out ?? false; })()`);
const serverNow = (page) => page.read("__upclass.serverNow()");
/** ภาพบัฟบนโครงตัวละคร (ArtWorld.players ใช้รหัสในห้อง key → rig.ward) เวลาเป็นวินาทีของหน้า */
const wardOf = (page, id) => page.read(`(() => { const w = __upclass.scene.world?.players?.get(${JSON.stringify(id)}); if (!w) return { none: true }; const ward = w.rig?.ward; return { now: performance.now() / 1000, ward: ward ? { start: ward.start, until: ward.until, rank: ward.rank } : null }; })()`);

async function learn(page, ranks) {
  const before = await page.read("__upclass.growth().log.length");
  const sent = await page.read(`__upclass.growth().requestLearn(${JSON.stringify(ranks)})`);
  if (!sent) return { ok: false, reason: "not-sent" };
  return waitFor("ผลลงแต้มสกิล", async () => {
    const lines = await page.read(`__upclass.growth().log.slice(${before})`);
    return lines?.find((l) => l.kind === "skills");
  }, 10_000);
}

async function waitRanks(page, want) {
  return waitFor("ระดับสกิลที่หน้าต่างรู้", async () => {
    const r = await page.read("__upclass.hotbar.ranks()");
    return r && Object.entries(want).every(([k, v]) => (r[k] ?? 0) >= v) ? r : undefined;
  }, 10_000);
}

async function framesBetween(page, from, to) {
  return page.eval(`(() => { const f = __fb.frames, out = []; for (let i = 0; i < f.length; i += 2) if (f[i] >= ${from} && f[i] <= ${to}) out.push(f[i + 1]); return out; })()`);
}

async function traceStart(page) {
  page.traceEvents = [];
  if (!page.traceHooked) {
    page.on("Tracing.dataCollected", (p) => page.traceEvents.push(...p.value));
    page.traceHooked = true;
  }
  await page.send("Tracing.start", { categories: "devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame,toplevel,v8.execute,blink,gpu,cc,viz,disabled-by-default-devtools.timeline.stack", transferMode: "ReportEvents" });
}
async function traceStop(page, file) {
  const done = new Promise((r) => page.on("Tracing.tracingComplete", r));
  await page.send("Tracing.end");
  await Promise.race([done, sleep(15000)]);
  fs.writeFileSync(file, JSON.stringify({ traceEvents: page.traceEvents }));
  // หน้าที่ช้าสุดของแต่ละเธรด: เหตุการณ์ toplevel ที่ยาวสุด 3 อันดับ
  const names = new Map();
  for (const e of page.traceEvents) if (e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args?.name);
  const longest = page.traceEvents.filter((e) => e.ph === "X" && e.dur > 40_000).sort((p, q) => q.dur - p.dur).slice(0, 12)
    .map((e) => ({ thread: names.get(`${e.pid}:${e.tid}`) ?? e.tid, name: e.name, ms: Math.round(e.dur / 1000), cat: e.cat, src: e.args?.data?.url?.split("/").pop() ?? e.args?.data?.functionName ?? e.args?.src_func ?? undefined }));
  return longest;
}

/** --solo: หน้าต่างเดียว ลงแต้มแล้วกดเลข 1–6 ครั้งแรกของหน้า · คืนรายการต่อปุ่ม */
async function soloRun(run) {
  const A = await launch(`solo${run}`);
  const a = A.page;
  try {
    await joinMeadow(a, `s${run}`, `เฟรม-${SLOT.slice(-3)}${run}`);
    for (const st of LEARN_STEPS) await learn(a, st);
    await waitRanks(a, { "warrior.cleave": 1, "warrior.rally": 1, [GUARD]: 5 });
    await placeAll(a);
    await sleep(3000);
    const out = [];
    const order = REPEAT ? [...KEYS, ...KEYS.map((k) => [`${k[0]}2`, ...k.slice(1)])] : KEYS;
    for (const [label, code, vk, moveId] of order) {
      const tracing = TRACE_KEY === label;
      if (tracing) await traceStart(a);
      const at = await a.eval("performance.now()");
      await a.press(code, vk);
      await sleep(1800);
      const to = await a.eval("performance.now()");
      const trace = tracing ? await traceStop(a, path.join(OUT, `trace-${label}-r${run}.json`)) : undefined;
      const rows = await a.eval(`(() => { const f = __fb.frames, out = []; for (let i = 0; i < f.length; i += 2) if (f[i] >= ${at} && f[i] <= ${to}) out.push([f[i], f[i + 1]]); return out; })()`);
      const gaps = rows.map((r) => r[1]).sort((x, y) => y - x);
      const worstRow = rows.find((r) => r[1] === gaps[0]);
      const loaf = await a.eval(`(__fb.loaf ?? []).filter((e) => e.startTime >= ${at} - 50 && e.startTime <= ${to}).sort((p, q) => q.duration - p.duration).slice(0, 2)`);
      const swing = await a.read(`__upclass.swings.find((s) => s.own && s.moveId === ${JSON.stringify(moveId)} && s.at >= ${at}) ?? false`);
      if (moveId === GUARD && REPEAT) await sleep(11_000); // บัฟและคูลดาวน์ตั้งโล่ 12 วินาที
      const monsters = await a.read("__upclass.view().monsters.length");
      out.push({ key: label, fired: !!swing, worst: r1(gaps[0] ?? 0), worstAt: worstRow ? Math.round(worstRow[0] - at) : null, second: r1(gaps[1] ?? 0), over50: gaps.filter((g) => g >= 50).length, monsters,
        loaf: loaf.map((e) => ({ at: Math.round(e.startTime - at), ms: Math.round(e.duration), render: Math.round(e.render), scripts: e.scripts })), ...(trace ? { trace } : {}) });
      if (trace) log(`trace ${label}: ${trace.map((t) => `${t.thread}/${t.name} ${t.ms}ms${t.src ? ` ${t.src}` : ""}`).join(" · ")}`);
      await sleep(1400);
    }
    return { out, errors: a.errors.slice(0, 5) };
  } finally {
    await closeChrome(A);
    fs.rmSync(path.join(OUT, `profile-solo${run}`), { recursive: true, force: true });
  }
}

async function solo() {
  log(`skills.mjs --solo · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ${RUNS} รอบ · ผลที่ ${OUT}`);
  const runs = [];
  for (let run = 1; run <= RUNS; run++) {
    const r = await soloRun(run).catch((e) => ({ error: String(e?.stack ?? e).slice(0, 400) }));
    runs.push(r);
    if (r.error) log(`รอบ ${run}: หยุด · ${r.error}`);
    else for (const k of r.out) log(`รอบ ${run} ${k.key}: ${k.fired ? "ออก" : "ไม่ออก"} · ช้าสุด ${k.worst} ms (+${k.worstAt} ms) อันดับ 2 ${k.second} · ≥50 ms ${k.over50} · มอนในห้อง ${k.monsters}${k.loaf[0] ? ` · เฟรมยาว ${k.loaf[0].ms} ms (+${k.loaf[0].at}) วาด ${k.loaf[0].render} สคริปต์ ${k.loaf[0].scripts.map((x) => `${x.fn || x.inv}@${x.src} ${x.ms}`).join(", ")}` : ""}`);
  }
  fs.writeFileSync(path.join(OUT, "skills-solo.json"), JSON.stringify({ size: SIZE, runs }, null, 2));
  const all = runs.flatMap((r) => r.out ?? []);
  const ok = runs.every((r) => !r.error && r.errors.length === 0) && all.every((k) => k.fired && k.over50 === 0);
  log(`สรุป --solo: ${ok ? "ผ่าน" : "ไม่ผ่าน"} · ปุ่มที่มีเฟรม ≥ 50 ms ${all.filter((k) => k.over50 > 0).map((k) => k.key).join(" ") || "ไม่มี"}`);
  process.exit(ok ? 0 : 1);
}

async function main() {
  if (SOLO) return solo();
  log(`skills.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const A = await launch("a");
  const B = await launch("b");
  const browsers = [A, B];
  const a = A.page;
  const b = B.page;
  try {
    // ---------- s1 ----------
    const meA = await joinMeadow(a, "a", `สกิลก-${SLOT.slice(-4)}`);
    const meB = await joinMeadow(b, "b", `สกิลข-${SLOT.slice(-4)}`);
    await waitFor("เห็นกัน", async () => {
      const va = await a.read("__upclass.view()");
      const vb = await b.read("__upclass.view()");
      return va?.players.length >= 2 && vb?.players.length >= 2;
    });
    // ทีละขั้นตามเงื่อนไขก่อนหน้า (ดาบกวาด 3 → ผ่าหนัก · กระแทกโล่ 1 → ตั้งโล่ → คำราม)
    const learnA = [];
    for (const s of LEARN_STEPS) learnA.push(await learn(a, s));
    const learnB = await learn(b, { "warrior.bash": 1, [GUARD]: 1 });
    const ranksA = await waitRanks(a, { "warrior.cleave": 1, "warrior.rally": 1, [GUARD]: 5 }).catch(() => undefined);
    const ranksB = await waitRanks(b, { [GUARD]: 1 }).catch(() => undefined);
    await placeAll(b);
    await placeAll(a);
    check("s1", "สองหน้าต่างเข้าทุ่งเดียวกัน ลงแต้มสกิลผ่าน learnSkills เซิร์ฟเวอร์ยืนยัน (ก ตั้งโล่ 5 · ข ตั้งโล่ 1)",
      learnA.every((l) => l?.ok) && learnB?.ok && ranksA && ranksB,
      { learnA, learnB, ranksA, ranksB: ranksB && { [GUARD]: ranksB[GUARD] } });

    // ---------- s2 + s3 ----------
    await sleep(2500);
    const firstUse = [];
    let guardCast;
    for (const [label, code, vk, moveId] of KEYS) {
      const mp0 = await a.read("__upclass.mana().mp");
      const at = await a.eval("performance.now()");
      const atServer = await serverNow(a);
      await a.press(code, vk);
      await sleep(1800);
      const to = await a.eval("performance.now()");
      const gaps = (await framesBetween(a, at, to)).sort((x, y) => y - x);
      const swing = await a.read(`__upclass.swings.find((s) => s.own && s.moveId === ${JSON.stringify(moveId)} && s.at >= ${at}) ?? false`);
      const seen = await waitFor(`ข เห็น ${label}`, () => b.read(`__upclass.swings.find((s) => !s.own && s.actorId === ${JSON.stringify(meA.key)} && s.moveId === ${JSON.stringify(moveId)}) ?? false`), 3000).catch(() => false);
      const mp1 = await a.read("__upclass.mana().mp");
      firstUse.push({ key: label, moveId, fired: !!swing, firedAfterMs: swing ? Math.round(swing.at - at) : null, worst: r1(gaps[0] ?? 0), over50: gaps.filter((g) => g >= 50).length, frames: gaps.length, otherSees: !!seen, mp: [mp0, mp1] });
      if (moveId === GUARD) guardCast = { at, atServer };
      if (moveId === GUARD) {
        // ---------- s3 ทันทีหลังกดตั้งโล่ (บัฟยังเปิดอยู่) ----------
        const own = await stateOf(a, meA.id);
        const other = await stateOf(b, meA.id);
        const ward = await wardOf(a, meA.key);
        const wardB = await wardOf(b, meA.key);
        const lengthMs = own ? own.guardUntil - guardCast.atServer : null;
        // จังหวะเปิดบัฟของภาพ: start − เวลากด (วินาทีของหน้า) ≈ 0.432 + ความหน่วงเครือข่าย
        const openS = ward?.ward ? r1((ward.ward.start - guardCast.at / 1000) * 1000) : null;
        check("s3", "ตั้งโล่ระดับ 5: DEF 30% นาน ~10 วินาทีจากจังหวะเปิด · ข เห็นบัฟของ ก · ภาพบัฟเริ่มที่จังหวะเปิด (~432 ms หลังกด)",
          own?.guardDefPct === 30 && lengthMs > 10_000 && lengthMs < 10_900 && other?.guardDefPct === 30 && Math.abs(other.guardUntil - own.guardUntil) < 1 &&
          ward?.ward?.rank === 5 && openS >= 400 && openS <= 900 && wardB?.ward,
          { own, otherSees: other, lengthMsFromPress: lengthMs, wardRank: ward?.ward?.rank, wardStartAfterPressMs: openS, otherWard: wardB?.ward && { rank: wardB.ward.rank } });
        // ---------- s4 ----------
        const mpBefore = await a.read("__upclass.mana().mp");
        const sentBefore = await a.read("__upclass.link.sentByType?.attack ?? 0");
        const rejBefore = await a.read("__fb.rejected.length");
        const at2 = await a.eval("performance.now()");
        await a.press(...GUARD_KEY);
        await sleep(1200);
        const again = await a.read(`__upclass.swings.filter((s) => s.own && s.moveId === ${JSON.stringify(GUARD)} && s.at >= ${at2}).length`);
        const own2 = await stateOf(a, meA.id);
        const mpAfter = await a.read("__upclass.mana().mp");
        const sentAfter = await a.read("__upclass.link.sentByType?.attack ?? 0");
        const rej = await a.read(`__fb.rejected.slice(${rejBefore})`);
        check("s4", "กดตั้งโล่ซ้ำระหว่างบัฟ: ไม่ออกท่าใหม่ บัฟไม่ต่อเวลา มานาไม่ถูกหักซ้ำ (ไม่ส่ง หรือเซิร์ฟเวอร์ปฏิเสธ cooldown)",
          again === 0 && own2?.guardUntil === own?.guardUntil && mpAfter >= mpBefore && (sentAfter === sentBefore || rej.some((r) => r.reason === "cooldown")),
          { newSwings: again, guardUntilSame: own2?.guardUntil === own?.guardUntil, mp: [mpBefore, mpAfter], sent: sentAfter - sentBefore, rejected: rej.map((r) => r.reason) });
        // ---------- s5 ----------
        await b.send("Page.reload");
        await joinMeadow(b, "b", `สกิลข-${SLOT.slice(-4)}`).catch(() => undefined);
        const back = await waitFor("ข เห็นบัฟของ ก หลังรีโหลด", async () => {
          const st = await stateOf(b, meA.id);
          const w = await wardOf(b, meA.key);
          return st?.guardDefPct === 30 && w?.ward ? { st, w } : undefined;
        }, 8000).catch(() => undefined);
        const left = back ? back.st.guardUntil - (await serverNow(b)) : null;
        const settled = back ? r1(back.w.now - back.w.ward.start) : null;
        check("s5", "ข รีโหลดกลางบัฟ: เห็นบัฟที่เหลือของ ก ภาพเป็นช่วงคงที่ (เริ่มย้อนหลัง ≥ 1 วินาที ไม่เล่นตราเปิดซ้ำ)",
          back && left > 0 && left < 10_000 && settled >= 0.95,
          { leftMs: left && Math.round(left), wardAgeAtFirstSeenS: settled, rank: back?.w.ward.rank });
      }
      await sleep(Math.max(0, 3200 - 1800));
    }
    check("s2", "ก กดสกิลครั้งแรกของหน้า เลข 1–6: ออกท่าทุกปุ่ม · ไม่มีเฟรม ≥ 50 ms ใน 1.8 วินาทีหลังกด · ข เห็นท่าเดียวกัน",
      firstUse.every((f) => f.fired && f.over50 === 0 && f.otherSees),
      firstUse.map((f) => `${f.key} ${f.fired ? `ออก +${f.firedAfterMs}ms` : "ไม่ออก"} ช้าสุด ${f.worst}ms ≥50:${f.over50} ข:${f.otherSees ? "เห็น" : "ไม่เห็น"} MP ${f.mp[0]}→${f.mp[1]}`).join(" · "));

    // ---------- s6 ----------
    await sleep(1500);
    const atB = await serverNow(b);
    await b.press(...GUARD_KEY);
    const bBuff = await waitFor("บัฟของ ข", async () => {
      const st = await stateOf(b, meB.id);
      return st?.guardDefPct > 0 ? st : undefined;
    }, 4000).catch(() => undefined);
    const aSeesB = await waitFor("ก เห็นบัฟของ ข", async () => {
      const st = await stateOf(a, meB.id);
      return st?.guardDefPct > 0 ? st : undefined;
    }, 4000).catch(() => undefined);
    // ภาพตั้งตามสถานะทุกเฟรม: รอเฟรมถัดไปหลังสถานะมาถึง (อ่านทันทีอาจยังไม่ถึงเฟรมวาด)
    const wardBonA = await waitFor("ภาพบัฟของ ข บนจอ ก", async () => {
      const w = await wardOf(a, meB.key);
      return w?.ward ? w : undefined;
    }, 2000).catch(() => undefined);
    const lenB = bBuff ? bBuff.guardUntil - atB : null;
    check("s6", "ข ตั้งโล่ระดับ 1: DEF 10% นาน ~8 วินาที · ก เห็นบัฟของ ข (ภาพระดับ 1)",
      bBuff?.guardDefPct === 10 && lenB > 8_000 && lenB < 8_900 && aSeesB?.guardDefPct === 10 && wardBonA?.ward?.rank === 1,
      { defPct: bBuff?.guardDefPct, lengthMsFromPress: lenB, aSees: aSeesB?.guardDefPct, wardRankOnA: wardBonA?.ward?.rank });

    // ---------- s7 ----------
    const endA = (await stateOf(a, meA.id))?.guardUntil ?? 0;
    const endB = bBuff?.guardUntil ?? 0;
    const last = Math.max(endA, endB);
    const waitMs = last - (await serverNow(a)) + 800;
    if (waitMs > 0) await sleep(waitMs);
    const gone = [];
    for (const [page, who] of [[a, "ก"], [b, "ข"]]) {
      for (const [id, key, owner] of [[meA.id, meA.key, "ก"], [meB.id, meB.key, "ข"]]) {
        const w = await wardOf(page, key);
        const st = await stateOf(page, id);
        const now = await serverNow(page);
        gone.push({ window: who, of: owner, serverOver: st ? st.guardUntil <= now : null, wardShown: !!(w?.ward && w.ward.until > w.now) });
      }
    }
    check("s7", "บัฟหมดเวลา: ทั้งสองหน้าต่างภาพบัฟของทั้งสองคนหายตามเวลาเซิร์ฟเวอร์", gone.every((g) => g.serverOver && !g.wardShown), gone);

    // ---------- shots ----------
    if (SHOTS) {
      await a.read("__upclass.zoom.set(150)");
      await sleep(1500);
      const near = await a.read(`(() => { const v = __upclass.view(); const me = v.players.find((p) => p.self); const m = v.monsters.filter((x) => x.hp > 0).sort((p, q) => Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y))[0]; return m ? { x: m.x, y: m.y, d: Math.round(Math.hypot(m.x - me.x, m.y - me.y)), screen: m.screen } : false; })()`);
      const shots = [];
      // เวลาหลังกด (ms) ที่ภาพของแต่ละท่าเห็นชัด (ใกล้จังหวะโดนตาม StrikeDef)
      const freezeAt = { 2: 330, 3: 300, 4: 560, 5: 700, 6: 520 };
      for (const [label, code, vk, moveId] of KEYS.filter((k) => k[0] !== "1")) {
        if (near?.screen) await a.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.round(near.screen.x), y: Math.round(near.screen.y) });
        await a.press(code, vk);
        await sleep(freezeAt[label]);
        await a.eval("__upclassGame.loop.sleep()");
        const shot = await a.send("Page.captureScreenshot", { format: "png" });
        await a.eval("__upclassGame.loop.wake()");
        const file = path.join(OUT, `skill-${label}-${SIZE}-zoom150.png`);
        fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
        shots.push(path.basename(file));
        await sleep(moveId === GUARD ? 12_500 : 3500);
      }
      await a.read("__upclass.zoom.reset()");
      log(`ภาพจอ ${shots.join(", ")} · มอนใกล้สุด ${near ? `${near.d} px` : "ไม่มี"}`);
    }

    // ---------- s8 ----------
    const errs = [...a.errors.map((e) => `ก: ${e}`), ...b.errors.map((e) => `ข: ${e}`)];
    check("s8", "ไม่มี error ในหน้าเว็บ", errs.length === 0, errs.slice(0, 6).join(" | ") || "-");
  } catch (e) {
    check("x", "สคริปต์หยุดกลางทาง", false, String(e?.stack ?? e).slice(0, 600));
  } finally {
    for (const br of browsers) await closeChrome(br);
    for (const br of browsers) fs.rmSync(path.join(OUT, `profile-${br.page.label}`), { recursive: true, force: true });
  }
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "skills-result.json"), JSON.stringify({ size: SIZE, port: GAME_PORT, results }, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน`);
  process.exit(pass === results.length ? 0 : 1);
}

main();
