// (G18.12 · แชมป์ 25 ธ.ค. 2026) วัดเฟรมตอนใช้ของครั้งแรกเทียบครั้งที่สอง: สกิล โดนตี สตัน โล่แตก ตาย ของตก เลเวลอัป หน้าต่าง
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบโหมดทดลองเล่นของเราเอง (Job Lv สูงสุด):
//   node --import tsx tools/e2e/test-server.mts --port 2902 --save <ไฟล์ทิ้งได้> --playtest
//   (Vite ของเราเอง) npx vite --port 5301 --strictPort   (ใน packages/client)
//   node tools/e2e/first-use.mjs --client http://localhost:5301 --port 2902 --out <โฟลเดอร์> [--runs 2] [--query firstwarm=0]
// --query firstwarm=0 = ปิดการเตรียมใต้จอโหลด (วัดเทียบ A/B) · ผลเป็น JSON ที่ <out>/first-use.json · ลบโปรไฟล์ Chrome ทุกรอบ
// ทำอะไร (ราว 1 นาทีต่อรอบ):
//   1. เข้าทุ่งด้วยตัวละครใหม่ · จดเวลาจอโหลด และผลเตรียม (__upclassFirstUse: งานที่ทำ เวลาบนเธรดหลัก ชิ้นที่นานสุด)
//   2. ลงแต้มสกิล แล้วเดินเข้าหามอนใกล้สุด กด Q R T G B Y รอบแรก แล้วรอบสอง (ห่างปุ่มละ ~2.2 วินาที)
//      ระหว่างนั้นจดเวลาจริงของ: ฮิตแรกบนมอน คริติคอล สตัน โล่แตก มอนตาย ของตก เลเวลอัป เราโดนตี (จากเหตุการณ์ของห้อง)
//   3. เปิดหน้าต่าง I K J M P C ครั้งแรกและครั้งที่สอง (Esc ปิด)
//   รายงาน: เฟรมช้าสุดและจำนวนเฟรม ≥ 50 ms ในช่วงหลังเหตุการณ์ ครั้งแรกเทียบครั้งที่สอง
// ข้อจำกัด: เหตุการณ์ที่เกิดพร้อมกัน (สกิลแรกที่ตีโดนครั้งแรก) อยู่ในช่วงเดียวกัน · สตัน/ของตก/เลเวลอัปต้องเกิดจริงจึงมีผล
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2902"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const RUNS = Number(opt("runs", "1"));
const QUERY = opt("query", "");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-first-use-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];

// พอร์ตที่เจ้าของเล่น เกมออนไลน์ และเครื่องมือของทีมอื่น: ไม่แตะเด็ดขาด
const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097]);
const clientPort = Number(new URL(CLIENT).port || 80);
if (FORBIDDEN.has(GAME_PORT) || FORBIDDEN.has(clientPort)) {
  console.error(`ห้ามใช้พอร์ต ${[...FORBIDDEN].join(" ")} (เจ้าของเล่นหรือเกมออนไลน์) · ใส่ --client และ --port ของเครื่องทดสอบเราเอง`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const r1 = (v) => Math.round(v * 10) / 10;

const SKILL_KEYS = [
  ["Q", "KeyQ", 81],
  ["R", "KeyR", 82],
  ["T", "KeyT", 84],
  ["G", "KeyG", 71],
  ["B", "KeyB", 66],
  ["Y", "KeyY", 89],
];
const WINDOW_KEYS = [
  ["I", "KeyI", 73, "กระเป๋า"],
  ["K", "KeyK", 75, "สกิล"],
  ["J", "KeyJ", 74, "เควส"],
  ["M", "KeyM", 77, "แผนที่"],
  ["P", "KeyP", 80, "ปาร์ตี้"],
  ["C", "KeyC", 67, "ตัวละคร"],
];
/** ช่วงที่ดูหลังเหตุการณ์ (ms): G18.12 เฟรมค้างมาที่ 0.4–0.9 วินาทีหลังกด */
const SKILL_WINDOW_MS = 1800;
const EVENT_WINDOW_MS = 1200;
const OPEN_WINDOW_MS = 900;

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

/** เวลาทุกเฟรม (แบบเดียวกับ skills.mjs) และเฟรมยาว (long-animation-frame) */
const INSTRUMENT = `(() => {
  if (globalThis.__fb) return;
  const raf = window.requestAnimationFrame.bind(window);
  const fb = (globalThis.__fb = { frames: [] });
  let last = 0;
  const tick = (t) => {
    if (last) fb.frames.push(t, t - last);
    last = t;
    if (fb.frames.length > 60000) fb.frames.splice(0, 30000);
    raf(tick);
  };
  raf(tick);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) fb.loaf = (fb.loaf ?? []).concat({ startTime: e.startTime, duration: e.duration,
      render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0,
      scripts: (e.scripts ?? []).slice().sort((a, b) => b.duration - a.duration).slice(0, 2).map((x) => ({ ms: Math.round(x.duration), fn: x.sourceFunctionName, src: (x.sourceURL ?? "").split("/").pop()?.split("?")[0], inv: x.invoker })) }).slice(-300); }).observe({ type: "long-animation-frame", buffered: true });
  } catch {}
})()`;

/** หลังเข้าทุ่ง: จดเวลาเหตุการณ์จากห้อง (เซิร์ฟเวอร์ทดสอบมีเราคนเดียว: ฮิตบนมอนคือของเรา) และของตก/เลเวลอัปทุกเฟรม */
const RECORDER = `(() => {
  if (globalThis.__fu) return true;
  const l = __upclass.link;
  const fu = (globalThis.__fu = { ev: [] });
  const mark = (kind) => fu.ev.push([kind, performance.now()]);
  const selfId = __upclass.view().players.find((p) => p.self)?.id;
  l.on("hit", (e) => {
    if (e.targetKind === "monster") {
      mark("hit");
      if (e.critical) mark("crit");
      if (e.stunUntil) mark("stun");
      if (e.broke) mark("break");
      if (e.killed) mark("kill");
    } else if (e.targetId === l.sessionId && e.damage > 0 && !e.dodged) mark("hurt");
  });
  const level = () => { let v = 0; l.state?.players.forEach((p) => { if (p.id === selfId) v = p.level; }); return v; };
  let drops = l.state?.drops.size ?? 0;
  let lvl = level();
  const poll = () => {
    const n = l.state?.drops.size ?? 0;
    if (n > drops) mark("drop");
    drops = n;
    const v = level();
    if (v > lvl) mark("levelup");
    lvl = v;
    requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);
  return true;
})()`;

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.warnings = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && (msg.params.type === "error" || msg.params.type === "warning")) {
        const text = msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300);
        (msg.params.type === "error" ? this.errors : this.warnings).push(text);
      }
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
  async press(code, vk, holdMs = 50) {
    const key = code === "Escape" ? "Escape" : code.slice(3).toLowerCase();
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
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  return { page, proc, debugPort, profile, exited: new Promise((r) => proc.once("exit", r)) };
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

async function waitFor(what, fn, timeoutMs = 30_000, every = 120) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const SLOT = String(Date.now()).slice(-6);
function gameUrl(run) {
  const q = new URLSearchParams({ mute: "1", slot: `fu${run}${SLOT}`, name: `ครั้งแรก-${SLOT.slice(-3)}${run}`, port: String(GAME_PORT) });
  for (const pair of QUERY.split("&").filter(Boolean)) {
    const [k, v = ""] = pair.split("=");
    q.set(k, v);
  }
  return `${CLIENT}/?${q}`;
}

async function learn(page, ranks) {
  const before = await page.read("__upclass.growth().log.length");
  const sent = await page.read(`__upclass.growth().requestLearn(${JSON.stringify(ranks)})`);
  if (!sent) return { ok: false, reason: "not-sent" };
  return waitFor("ผลลงแต้มสกิล", async () => {
    const lines = await page.read(`__upclass.growth().log.slice(${before})`);
    return lines?.find((l) => l.kind === "skills");
  }, 10_000);
}

/** เดินด้วยตัวเดินตามคลิกของเกม · รอหยุด */
async function walk(page, x, y, timeoutMs = 15_000) {
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return "no-route";
  const rec = await waitFor("เดินถึง", () =>
    page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 150).catch(() => ({ stop: "timeout" }));
  return rec.stop;
}
const nearestMonster = (page) =>
  page.read(`(() => { const l = __upclass.scene.link; const me = __upclass.predicted(); if (!me) return false; let best = false;
    l.state.monsters.forEach((m, id) => { if (m.hp <= 0) return; const d = Math.hypot(m.x - me.x, m.y - me.y);
      if (!best || d < best.d) best = { id, typeId: m.typeId, x: m.x, y: m.y, d }; }); return best; })()`);

/** อยู่ติดมอนก่อนกดสกิล (สกิลเล็งตัวที่ใกล้ตัวละครสุด) */
async function closeIn(page) {
  const m = await nearestMonster(page);
  if (!m) return undefined;
  if (m.d > 80) await walk(page, m.x - 40, m.y + 8);
  return m.typeId;
}

const frames = (page, from, to) =>
  page.eval(`(() => { const f = __fb.frames, out = []; for (let i = 0; i < f.length; i += 2) if (f[i] >= ${from} && f[i] <= ${to}) out.push([f[i], f[i + 1]]); return out; })()`);

/** เฟรมช้าสุด อันดับสอง และจำนวนเฟรม ≥ 50 ms ในช่วง [from, to] */
async function windowStats(page, from, to) {
  const rows = await frames(page, from, to);
  const gaps = rows.map((r) => r[1]).sort((x, y) => y - x);
  const worstRow = rows.find((r) => r[1] === gaps[0]);
  const loaf = await page.eval(`(__fb.loaf ?? []).filter((e) => e.startTime >= ${from} - 50 && e.startTime <= ${to}).sort((p, q) => q.duration - p.duration).slice(0, 1)`);
  return {
    worst: r1(gaps[0] ?? 0),
    worstAt: worstRow ? Math.round(worstRow[0] - from) : null,
    second: r1(gaps[1] ?? 0),
    over50: gaps.filter((g) => g >= 50).length,
    frames: rows.length,
    ...(loaf[0] ? { loaf: { at: Math.round(loaf[0].startTime - from), ms: Math.round(loaf[0].duration), render: Math.round(loaf[0].render), scripts: loaf[0].scripts } } : {}),
  };
}

const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");

async function oneRun(run) {
  const br = await launch(`r${run}`);
  const a = br.page;
  try {
    const navAt = Date.now();
    await a.send("Page.navigate", { url: gameUrl(run) });
    await waitFor("เข้าทุ่ง", async () => {
      const v = await a.read("__upclass.view()");
      return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
    }, 60_000, 300);
    await waitFor("จอโหลดหาย", async () => (await coverUp(a)) === false, 40_000, 100);
    const loadMs = Date.now() - navAt;
    const warm = await a.eval("globalThis.__upclassFirstUse ? { off: __upclassFirstUse.off, items: __upclassFirstUse.items(), stat: __upclassFirstUse.stat } : null");
    log(`รอบ ${run}: จอโหลด ${(loadMs / 1000).toFixed(1)} วินาที · เตรียม ${warm ? (warm.off ? "ปิด" : `${warm.stat.done} ชิ้น ${r1(warm.stat.mainMs)} ms นานสุด ${warm.stat.worstKey} ${r1(warm.stat.worstMs)} ms · พัง ${warm.stat.errors}`) : "ไม่มีข้อมูล (ไม่ใช่ Vite dev?)"}`);
    await a.eval(RECORDER);
    for (const st of [{ "warrior.skill1": 3, "warrior.guard": 1 }, { "warrior.cleave": 1, "warrior.rally": 1, "warrior.guard": 5 }]) await learn(a, st);
    await sleep(800);

    // สกิล: รอบแรกทุกปุ่ม แล้วรอบสอง (ตั้งโล่ B คูลดาวน์ 12 วินาที: รอบสองห่างกว่านั้น)
    const skills = [];
    for (const pass of [1, 2]) {
      for (const [key, code, vk] of SKILL_KEYS) {
        const near = await closeIn(a);
        const at = await a.eval("performance.now()");
        await a.press(code, vk);
        await sleep(SKILL_WINDOW_MS);
        const to = await a.eval("performance.now()");
        const hits = await a.eval(`__fu.ev.filter(([k, t]) => k === "hit" && t >= ${at} && t <= ${to}).length`);
        skills.push({ key, pass, near, hits, ...(await windowStats(a, at, to)) });
        await sleep(400);
      }
    }

    // เหตุการณ์จากห้อง: ครั้งแรกเทียบครั้งที่สอง (ครั้งที่สองต้องห่างครั้งแรกเกินช่วงที่ดู)
    const ev = await a.eval("__fu.ev");
    const events = {};
    for (const kind of ["hit", "crit", "stun", "break", "kill", "drop", "levelup", "hurt"]) {
      const times = ev.filter((e) => e[0] === kind).map((e) => e[1]);
      if (!times.length) {
        events[kind] = { seen: 0 };
        continue;
      }
      const first = times[0];
      const second = times.find((t) => t > first + EVENT_WINDOW_MS);
      events[kind] = {
        seen: times.length,
        first: await windowStats(a, first - 30, first + EVENT_WINDOW_MS),
        ...(second !== undefined ? { second: await windowStats(a, second - 30, second + EVENT_WINDOW_MS) } : {}),
      };
    }

    // หน้าต่าง: เปิดครั้งแรกและครั้งที่สอง
    const windows = [];
    for (const pass of [1, 2]) {
      for (const [key, code, vk, name] of WINDOW_KEYS) {
        const at = await a.eval("performance.now()");
        await a.press(code, vk);
        await sleep(OPEN_WINDOW_MS);
        const to = await a.eval("performance.now()");
        windows.push({ key, name, pass, ...(await windowStats(a, at, to)) });
        await a.press("Escape", 27);
        await sleep(450);
      }
    }
    return { loadMs, warm, skills, events, windows, errors: a.errors.slice(0, 8), warnings: a.warnings.slice(0, 8) };
  } finally {
    await closeChrome(br);
    fs.rmSync(br.profile, { recursive: true, force: true });
  }
}

const line = (s) => `ช้าสุด ${s.worst} ms (+${s.worstAt}) อันดับ 2 ${s.second} · ≥50 ms ${s.over50}${s.loaf ? ` · เฟรมยาว ${s.loaf.ms} ms วาด ${s.loaf.render}` : ""}`;

async function main() {
  log(`first-use.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ${RUNS} รอบ · query "${QUERY}" · ผลที่ ${OUT}`);
  const runs = [];
  for (let run = 1; run <= RUNS; run++) {
    const r = await oneRun(run).catch((e) => ({ error: String(e?.stack ?? e).slice(0, 500) }));
    runs.push(r);
    if (r.error) {
      log(`รอบ ${run}: หยุด · ${r.error}`);
      continue;
    }
    for (const s of r.skills) log(`รอบ ${run} สกิล ${s.key} ครั้งที่ ${s.pass}: ${line(s)} · ฮิต ${s.hits}${s.near ? ` · ${s.near}` : " · ไม่มีมอนใกล้"}`);
    for (const [kind, e] of Object.entries(r.events)) {
      if (!e.seen) log(`รอบ ${run} ${kind}: ไม่เกิด`);
      else log(`รอบ ${run} ${kind} (${e.seen} ครั้ง): แรก ${line(e.first)}${e.second ? ` | สอง ${line(e.second)}` : " | ไม่มีครั้งที่สองที่ห่างพอ"}`);
    }
    for (const w of r.windows) log(`รอบ ${run} หน้าต่าง ${w.name} (${w.key}) ครั้งที่ ${w.pass}: ${line(w)}`);
    if (r.errors.length) log(`รอบ ${run} error: ${r.errors.join(" | ")}`);
  }
  fs.writeFileSync(path.join(OUT, "first-use.json"), JSON.stringify({ size: SIZE, query: QUERY, runs }, null, 2));
  // ผ่าน = ไม่มี error · ครั้งแรกของทุกอย่างไม่มีเฟรม ≥ 50 ms (ตัวเลขไว้เทียบ A/B ไม่ใช่เกณฑ์ตัดสินเดียว)
  const firsts = runs.flatMap((r) => [
    ...(r.skills ?? []).filter((s) => s.pass === 1).map((s) => [`สกิล ${s.key}`, s]),
    ...Object.entries(r.events ?? {}).filter(([, e]) => e.first).map(([k, e]) => [k, e.first]),
    ...(r.windows ?? []).filter((w) => w.pass === 1).map((w) => [`หน้าต่าง ${w.key}`, w]),
  ]);
  const slow = firsts.filter(([, s]) => s.over50 > 0).map(([k]) => k);
  const ok = runs.every((r) => !r.error && r.errors.length === 0) && slow.length === 0;
  log(`สรุป: ${ok ? "ผ่าน" : "ไม่ผ่าน"} · ครั้งแรกที่มีเฟรม ≥ 50 ms: ${slow.join(" ") || "ไม่มี"}`);
  process.exit(ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
