// (G18.93 แชมป์ 25 ธ.ค. 2026) ภาพคู่ก่อน/หลังของแผ่นรอง filter (filter-plate.ts) ในหน้าเกมจริง
//
// ต่ออาชีพ (มือใหม่ นักรบ นักธนู นักเวท) สร้างแฝดสามตัว รับคำสั่งเดียวกันในนาฬิกาเดียวกัน วาดทุกเฟรมลงช่องของตัวเองบนพื้นหญ้าสีทึบ
//   A = ทางเดิม (plateMode.on = false: ctx.filter ครอบทั้งตัว) · B = แผ่นรอง · C = ทางเดิมอีกตัว (ความต่างที่เกิดเองของภาพ)
//   อาวุธ +9 (แสงอาวุธ lighter) · ถ่ายที่ แสงขาวตอนโดน สะดุ้ง สะดุ้งกลางท่าตี (ริบบิ้น lighter) เลือดหมด กำลังล้ม นอนอยู่
// ผล: ต่อภาพ จำนวนพิกเซลที่ต่างเกิน 1/255 และ 16/255 ค่าต่างสูงสุดและตำแหน่ง ของ A↔B (ผลของแผ่น) และ A↔C (ตัวควบคุม)
//   ไฟล์ <out>/<อาชีพ>-<ท่า>-{old,new}.png · -diff.png (ต่าง ×8) · -zoom6.png (เก่า | ใหม่ | ต่าง ×8 รอบจุดต่างสูงสุด ขยาย 6 เท่า)
// --lie 10: ผู้เล่นนักรบ +9 นอนล้มข้างตัวเราในจอ เกมวาดเองตามปกติ · สลับ เดิม แผ่น แผ่น เดิม ช่องละ 10 วิ (trace ทุกช่อง)
//   ผล: saveLayer ต่อเฟรม เวลางานเธรดการ์ดจอ (CrGpuMain) และเธรดหลักของหน้าต่อวินาที ช่วงห่างเฟรม (เฉลี่ย p95 สูงสุด)
// วางแผ่นตอน clip ยังมีผล (ขอบนุ่มของ clip ซ้ำสองชั้น): นับต่อเฟรมและรวมต่ออาชีพ
// แผ่นที่ต้องวางก่อนเพราะชิ้น lighter: twins.txt คอลัมน์ "แผ่น/เฟรม" = วางแผ่นกี่ครั้ง (ชิ้นที่วาดตรงกี่ชิ้น) ในเฟรมที่ถ่าย และมากสุดทั้งช่วง
// ใช้: เปิด Vite และเซิร์ฟเวอร์ทดสอบ (--playtest) เองก่อน แล้ว
//   node tools/e2e/filter-plate-twins.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์> [--classes novice,warrior] [--dpr 1]
// ไม่แตะเกมจริง · exit 0 = วาดผ่านและ grayscale ที่ทดสอบเปิดแผ่นจริง ไม่มี RGB ต่างเกิน 16 · 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { startTrace, stopTrace, summarizeFrame } from "./frame-trace.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5231");
const PORT = Number(opt("port", "2735"));
const DPR = Number(opt("dpr", "1"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const FORBIDDEN = new Set([2567, 5173, 8080, 8090, 8096, 8097, 20241, 20249]);
if (FORBIDDEN.has(PORT) || FORBIDDEN.has(Number(new URL(CLIENT).port))) throw new Error("พอร์ตของเกมจริงหรือทีมอื่น");
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-plate-twins-${STAMP}`)));
const TMP = path.join(os.tmpdir(), `upclass-plate-twins-tmp-${STAMP}`);
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);

async function freePort() {
  for (;;) {
    const port = await new Promise((resolve, reject) => {
      const srv = net.createServer();
      srv.unref();
      srv.on("error", reject);
      srv.listen(0, "127.0.0.1", () => {
        const { port: p } = srv.address();
        srv.close(() => resolve(p));
      });
    });
    if (!FORBIDDEN.has(port)) return port;
  }
}
async function waitFor(what, fn, timeoutMs = 20_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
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

const AUTO_NAME = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) (this.pending.get(msg.id)(msg), this.pending.delete(msg.id));
    });
  }
  send(method, params = {}, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => (clearTimeout(timer), msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression, timeoutMs) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, timeoutMs);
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

// Vite can suffix imports with a timestamp after a source edit. Bind to the same
// module instance as the renderer, otherwise toggles/stats address an unused module.
const IMPORT_PLATE = `const worldSource = await (await fetch('/src/art/world/world.ts')).text();
  const plateUrl = worldSource.match(/from\\s+["']([^"']*\\/filter-plate\\.ts(?:\\?[^"']*)?)["']/)?.[1];
  if (!plateUrl) throw new Error('cannot resolve the active filter-plate import');
  const plate = await import(plateUrl);`;

/** ในหน้าเกม: แฝด A (เดิม) B (แผ่น) C (เดิม) ต่ออาชีพ · คืนตัวเลขและภาพ (data URL) */
const TWINS = (classes) => `(async () => {
  ${IMPORT_PLATE}
  const w = __upclass.scene.world, img = w.img;
  const me = [...w.players.values()].find((p) => p.isSelf);
  const monster = [...w.monsters.values()].find((m) => m.alive) ?? [...w.monsters.values()][0];
  if (!img || !me) return { error: "ยังไม่มีภาพหรือตัวละคร" };
  const errors = [];
  const origError = console.error;
  console.error = (...a) => { errors.push("console.error: " + a.map((x) => String(x?.message ?? x)).join(" ").slice(0, 200)); origError.apply(console, a); };
  const realNow = performance.now;
  let clock = realNow.call(performance);
  const k = devicePixelRatio * __upclass.scene.cameras.main.zoom;
  const CW = Math.ceil((440 * k) / 16) * 16, CH = Math.ceil(440 * k);
  const cs = document.createElement("canvas"); cs.width = CW * 3; cs.height = CH;
  const ctx = cs.getContext("2d", { willReadFrequently: true });
  const { hasMain } = await import("/src/logic/warrior-look.ts");
  const classOutfit = { body: "top.tracker-outfit", legs: "bottom.tracker-pants" };
  const CLASSES = {
    novice: (s) => { s.setNovice(true); s.setStarterOutfit(true); s.setGear({ body: "top.novice-b-shirt", legs: "bottom.novice-b-pants", "right-hand": "weapon.starter-sword" }); s.setForgeGlow(9); },
    warrior: (s) => { s.setNovice(false); s.setGear({ ...classOutfit, "right-hand": "weapon.training-sword", "left-hand": "offhand.traveler-shield" }); s.setForgeGlow(9); },
    archer: (s) => { s.setNovice(false); s.setArcherTrial(true, 6000, 6000, 3); s.setGear({ ...classOutfit, "right-hand": "weapon.acorn-bow", "left-hand": "offhand.oakwing-quiver" }); s.setForgeGlow(9); },
    mage: (s) => { s.setNovice(false); s.setMageTrial(true); s.setGear({ ...classOutfit, "right-hand": "weapon.leaf-staff", "left-hand": "offhand.puffcap-book" }); s.setForgeGlow(9); },
  };
  const ranged = (name) => name === "archer" || name === "mage";
  // เฟรม (60 ต่อวิ) ที่ถ่าย · โดนตีที่ 20 และ 44 (กลางท่าตีที่ 40) · เลือดหมด 80 · ล้ม 90
  const SHOTS = { flash: 21, flinch: 27, "swing-flash": 45, "swing-flinch": 52, hp0: 84, falling: 96, down: 150 };
  let last = null, most = 0, clipTotal = 0;
  const paint = (p, now, slot) => {
    const b0 = slot === 1 ? { ...plate.plateStats } : null;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, slot * CW, 0);
    ctx.fillStyle = "#5d7f3c"; ctx.fillRect(0, 0, CW, CH);
    ctx.fillStyle = "#a9a07a"; ctx.fillRect(0, CH * 0.6, CW, 18 * k);
    ctx.setTransform(k, 0, 0, k, slot * CW + CW / 2 - p.x * k, CH * 0.72 - p.y * k);
    plate.plateMode.on = slot === 1;
    try { w.drawWarrior(ctx, img, p, now, false); } finally { plate.plateMode.on = true; }
    ctx.restore();
    if (b0) { last = { uses: plate.plateStats.uses - b0.uses, flushes: plate.plateStats.flushes - b0.flushes, direct: plate.plateStats.direct - b0.direct, clip: plate.plateStats.clipFlushes - b0.clipFlushes }; most = Math.max(most, last.flushes); clipTotal += last.clip; }
  };
  const stat = (a, b) => {
    let over1 = 0, over16 = 0, max = 0, at = 0;
    for (let i = 0; i < a.length; i++) { if ((i & 3) === 3) continue; const d = Math.abs(a[i] - b[i]); if (d > 1) over1++; if (d > 16) over16++; if (d > max) { max = d; at = i; } }
    const px = at >> 2;
    return { over1, over16, max, x: px % CW, y: Math.floor(px / CW) };
  };
  const results = {}, shots = {};
  // อุ่นภาพของทุกอาชีพแล้วรอโหลด
  for (const [name, setup] of Object.entries(CLASSES)) {
    if (!${JSON.stringify(classes)}.includes(name)) continue;
    const s = w.createPlayer({ id: "warm-" + name, isSelf: false }); setup(s); s.setPosition(me.wx + 40, me.wy);
    const p = w.players.get("warm-" + name); paint(p, clock / 1000, 0); paint(p, clock / 1000, 1); s.destroy();
  }
  await new Promise((r) => setTimeout(r, 4000));
  const before = { ...plate.plateStats };
  try {
    performance.now = () => clock;
    for (const [name, setup] of Object.entries(CLASSES)) {
      if (!${JSON.stringify(classes)}.includes(name)) continue;
      const ids = ["A", "B", "C"].map((t) => "plate" + t + "-" + name);
      const sprites = ids.map((id) => w.createPlayer({ id, isSelf: false }));
      const views = ids.map((id) => w.players.get(id));
      const x0 = me.wx + 3000, y0 = me.wy;
      sprites.forEach((s) => { setup(s); s.setLabel("Twin", 5); s.setHp(100, 100); s.setPosition(x0, y0); });
      if (!views.every((p) => hasMain(p.rigBits))) throw new Error(name + ": fixture has no equipped main hand");
      const start = clock;
      const all = (fn) => sprites.forEach((s, i) => { try { fn(s, views[i], ids[i]); } catch (e) { errors.push(name + " event: " + String(e?.message ?? e).slice(0, 160)); } });
      const hit = (now) => all((s, p) => { s.setHp(60, 100); p.hurt = { time: now, angle: 2.6, amount: 9, contactX: p.x - 20, contactY: p.y - 37, x: p.x, y: p.y }; });
      const swing = () => all((s, p, id) => ranged(name)
        ? w.rangedCast({ actorId: id, targetId: monster?.id, moveId: name + ".basic", actionId: id + "-cast", startedAt: 0, resolvesAt: 450, kind: "basic", mageRank: 3, angle: 0.4 }, 0)
        : w.playSwing({ actorId: id, moveId: "warrior.basic", kind: "basic", angle: 0.4, own: false, from: { x: p.wx, y: p.wy }, durationMs: 500, reach: 80, arc: 1, comboIndex: 0 }));
      results[name] = {}; most = 0; clipTotal = 0;
      for (let f = 0; f <= 150; f++) {
        clock = start + (f * 1000) / 60;
        const now = clock / 1000;
        if (f === 20 || f === 44) hit(now);
        if (f === 40) swing();
        if (f === 80) all((s) => s.setHp(0, 100));
        if (f >= 90) all((s) => s.setLifePose({ kind: "down", elapsedMs: (f - 90) * 1000 / 60 }));
        views.forEach((p, i) => { try { paint(p, now, i); } catch (e) { errors.push(name + " frame " + f + " " + "ABC"[i] + ": " + String(e?.message ?? e).slice(0, 160)); } });
        const shot = Object.entries(SHOTS).find(([, at]) => at === f)?.[0];
        if (!shot) continue;
        const grab = (i) => ctx.getImageData(i * CW, 0, CW, CH).data;
        const a = grab(0), b = grab(1), c = grab(2);
        const ab = stat(a, b), ac = stat(a, c);
        results[name][shot] = { plate: ab, control: ac, flush: last, life: { ...views[1].life } };
        // ภาพ: เก่า ใหม่ ต่าง ×8 · ซูม 6 เท่ารอบจุดต่างสูงสุด (60×60 px)
        const part = (i) => { const c2 = document.createElement("canvas"); c2.width = CW; c2.height = CH; c2.getContext("2d").drawImage(cs, i * CW, 0, CW, CH, 0, 0, CW, CH); return c2; };
        const diff = document.createElement("canvas"); diff.width = CW; diff.height = CH;
        const dctx = diff.getContext("2d"); const dd = dctx.createImageData(CW, CH);
        for (let i = 0; i < a.length; i += 4) { for (let j = 0; j < 3; j++) dd.data[i + j] = Math.min(255, Math.abs(a[i + j] - b[i + j]) * 8); dd.data[i + 3] = 255; }
        dctx.putImageData(dd, 0, 0);
        const Z = 60, S = 6, zx = Math.max(0, Math.min(CW - Z, ab.x - Z / 2)), zy = Math.max(0, Math.min(CH - Z, ab.y - Z / 2));
        const zoom = document.createElement("canvas"); zoom.width = Z * S * 3 + 8; zoom.height = Z * S;
        const zc = zoom.getContext("2d"); zc.imageSmoothingEnabled = false; zc.fillStyle = "#000"; zc.fillRect(0, 0, zoom.width, zoom.height);
        [part(0), part(1), diff].forEach((src, i) => zc.drawImage(src, zx, zy, Z, Z, i * (Z * S + 4), 0, Z * S, Z * S));
        shots[name + "-" + shot] = { old: part(0).toDataURL(), new: part(1).toDataURL(), diff: diff.toDataURL(), zoom6: zoom.toDataURL() };
      }
      sprites.forEach((s) => s.destroy());
      results[name].mostFlushes = most; results[name].clipFlushes = clipTotal;
    }
  } finally {
    performance.now = realNow;
    console.error = origError;
  }
  const stats = Object.fromEntries(Object.keys(before).map((key) => [key, plate.plateStats[key] - before[key]]));
  return { k, CW, CH, results, shots, errors, plateStats: stats };
})()`;

/** ผู้เล่นนอนล้มในจอ: ช่องละ seconds วิ เดิม แผ่น แผ่น เดิม · trace ทุกช่อง */
async function lie(page, debugPort, seconds) {
  const setup = await page.eval(`(async () => {
    ${IMPORT_PLATE}
    globalThis.__plate = plate;
    const w = __upclass.scene.world, me = [...w.players.values()].find((p) => p.isSelf);
    const s = w.createPlayer({ id: "lie-warrior", isSelf: false });
    s.setNovice(false); s.setGear({ body: "top.tracker-outfit", legs: "bottom.tracker-pants", "right-hand": "weapon.training-sword", "left-hand": "offhand.traveler-shield" }); s.setForgeGlow(9); s.setLabel("Lie", 5); s.setPosition(me.wx + 90, me.wy + 10); s.setHp(0, 100); s.setLifePose({ kind: "down", elapsedMs: 1000 });
    globalThis.__lieSprite = s;
    globalThis.__frames = []; const tick = (t) => { __frames.push(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    return true; })()`);
  if (!setup) throw new Error("ตั้งผู้เล่นนอนไม่ได้");
  await sleep(2500);
  const lines = [`ผู้เล่นนอนล้ม (นักรบ +9) ${seconds} วิต่อช่อง · ลำดับ เดิม แผ่น แผ่น เดิม`, "ช่อง | saveLayer/เฟรม | การ์ดจอ ms/วิ | หลักของหน้า ms/วิ | เฟรม เฉลี่ย p95 สูงสุด (ms) | เฟรม"];
  const details = [];
  for (const [i, on] of [false, true, true, false].entries()) {
    await page.eval(`(__plate.plateMode.on = ${on}, __frames.length = 0, true)`);
    await sleep(300);
    const h = await startTrace(debugPort, ["toplevel", "disabled-by-default-skia", "gpu", "viz", "devtools.timeline"]);
    const mark = `plate-lie-${i + 1}`;
    const start = await page.eval(`(() => { __frames.length = 0; const time = performance.now(); console.timeStamp(${JSON.stringify(mark)}); return { time, stats: { ...__plate.plateStats } }; })()`);
    await sleep(seconds * 1000);
    const end = await page.eval("({ frames: __frames.slice(), stats: { ...__plate.plateStats } })");
    const frames = end.frames;
    const ev = await stopTrace(h, 60_000);
    const names = new Map();
    for (const e of ev) if (e.ph === "M" && e.name === "thread_name") names.set(e.pid + ":" + e.tid, e.args?.name);
    const busy = (thread) => ev.filter((e) => e.ph === "X" && e.name === "ThreadControllerImpl::RunTask" && names.get(e.pid + ":" + e.tid) === thread).reduce((a, e) => a + (e.dur ?? 0), 0) / 1000;
    const layers = ev.filter((e) => e.name === "SkCanvas::saveLayer").length;
    const gaps = frames.slice(1).map((t, j) => t - frames[j]).sort((a, b) => a - b);
    const avg = gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length);
    const p95 = gaps[Math.floor(gaps.length * 0.95)] ?? 0, max = gaps.at(-1) ?? 0;
    const worst = frames.findIndex((t, j) => j > 0 && t - frames[j - 1] === max);
    details.push({
      slot: i + 1, plate: on,
      stats: Object.fromEntries(Object.keys(start.stats).map(k => [k, end.stats[k] - start.stats[k]])),
      worstGapMs: max,
      worstGapOffsetMs: worst > 0 ? frames[worst - 1] - start.time : undefined,
      ...(worst > 0 ? { worstFrame: summarizeFrame(ev, { mark, markPageMs: start.time, from: frames[worst - 1], to: frames[worst] }) } : {}),
    });
    const r1 = (v) => Math.round(v * 10) / 10;
    lines.push(`${i + 1} ${on ? "แผ่น" : "เดิม"} | ${r1(layers / Math.max(1, frames.length))} | ${r1(busy("CrGpuMain") / seconds)} | ${r1(busy("CrRendererMain") / seconds)} | ${r1(avg)} ${r1(p95)} ${r1(max)} | ${frames.length}`);
    log(lines.at(-1));
  }
  await page.eval("(__plate.plateMode.on = true, __lieSprite.destroy(), true)");
  fs.writeFileSync(path.join(OUT, "lie-details.json"), JSON.stringify(details, null, 2) + "\n");
  return lines;
}

async function main() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(TMP, { recursive: true });
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(TMP, "chrome")}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  const exited = new Promise((r) => proc.once("exit", r));
  let code = 0;
  try {
    let target;
    for (let i = 0; i < 60 && !target; i++) {
      await sleep(200);
      target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => undefined);
    }
    if (!target) throw new Error("เปิด Chrome ไม่ได้");
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    const page = new Page(ws);
    await page.send("Page.enable");
    await page.send("Runtime.enable");
    await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
    await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
    const id = `pt${String(Date.now()).slice(-6)}`;
    const q = new URLSearchParams({ mute: "1", port: String(PORT), map: "meadow-01", slot: id, name: id });
    await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
    await waitFor("เข้าทุ่ง", async () => {
      const v = await page.read("(() => { const s = __upclass.scene; return { status: s.link.status, mapId: s.mapId, self: !!s.link.state?.players?.get(s.link.sessionId) }; })()");
      return v?.status === "connected" && v.mapId === "meadow-01" && v.self ? v : undefined;
    }, 90_000, 300);
    await waitFor("จอโหลดหาย", async () => (await page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()")) === false, 60_000, 150);
    await sleep(1500);
    const LIE = Number(opt("lie", "0"));
    if (LIE > 0) {
      const lines = await lie(page, debugPort, LIE);
      fs.writeFileSync(path.join(OUT, "lie.txt"), lines.join("\n") + "\n");
      console.log(lines.join("\n"));
      if (page.errors.length) code = 1;
      return;
    }
    const classes = opt("classes", "novice,warrior,archer,mage").split(",");
    log("ถ่ายภาพคู่", classes.join(" "));
    const r = await page.eval(TWINS(classes), 600_000);
    if (r?.error) throw new Error(r.error);
    for (const [key, set] of Object.entries(r.shots)) for (const [kind, url] of Object.entries(set)) fs.writeFileSync(path.join(OUT, `${key}-${kind}.png`), Buffer.from(url.split(",")[1], "base64"));
    const lines = [`ภาพคู่แผ่นรอง filter · ซูม×dpr ${r.k} · ช่อง ${r.CW}×${r.CH} px · แผ่น: ${JSON.stringify(r.plateStats)}`, "อาชีพ ท่า | แผ่น/เฟรม (ชิ้นตรง) | แผ่น (A↔B): ต่าง>1 ต่าง>16 สูงสุด @x,y | ตัวควบคุม (A↔C): ต่าง>1 สูงสุด"];
    for (const [name, shots] of Object.entries(r.results)) for (const [shot, v] of Object.entries(shots)) {
      if (shot === "mostFlushes") lines.push(`${name}: วางแผ่นมากสุด ${v} ครั้งต่อเฟรม (151 เฟรม)`);
      else if (shot === "clipFlushes") lines.push(`${name}: วางแผ่นตอน clip ยังมีผล รวม ${v} ครั้ง (151 เฟรม)`);
      else {
        lines.push(`${name} ${shot} | แผ่น/เฟรม ${v.flush?.flushes ?? "-"} (ตรง ${v.flush?.direct ?? "-"} ใน clip ${v.flush?.clip ?? "-"}) | ${v.plate.over1} ${v.plate.over16} ${v.plate.max} @${v.plate.x},${v.plate.y} | ${v.control.over1} ${v.control.max}`);
        const grayscale = ["novice", "warrior"].includes(name) && ["hp0", "falling", "down"].includes(shot);
        if (grayscale && (!v.flush?.uses || v.plate.over16 > 0)) {
          lines.push(`${name} ${shot}: grayscale plate verification failed (uses=${v.flush?.uses}, RGB>16=${v.plate.over16})`);
          code = 1;
        }
      }
    }
    const errs = [...r.errors, ...page.errors];
    if (errs.length) (lines.push("ข้อผิดพลาด:"), lines.push(...errs.slice(0, 12)), (code = 1));
    fs.writeFileSync(path.join(OUT, "twins.txt"), lines.join("\n") + "\n");
    fs.writeFileSync(path.join(OUT, "twins.json"), JSON.stringify({ ...r, shots: undefined }, null, 1));
    console.log(lines.join("\n"));
  } catch (e) {
    console.error(String(e?.stack ?? e));
    code = 2;
  } finally {
    proc.kill();
    await Promise.race([exited, sleep(8000)]);
    fs.rmSync(TMP, { recursive: true, force: true });
  }
  process.exit(code);
}
main();
